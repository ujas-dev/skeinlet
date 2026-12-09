#!/usr/bin/env node
// Zero-dependency integrity check for the GitHub Pages site.
// Fails CI if the SPA loses required SEO/social tags, a redirect stub breaks,
// a local asset goes missing, or the sitemap/robots files disappear.
//
// Site architecture (single-page app):
//   docs/index.html ......... the one canonical SPA (all sections, #anchors)
//   docs/*.html (except index/404)  redirect stubs -> index.html#<section>
//   index.html (repo root) .. legacy root landing -> redirects to docs/index.html
//   404.html ................ GitHub Pages fallback (repo root + docs copy)
import fs from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve(import.meta.dirname, '..');
const DOCS = path.join(ROOT, 'docs');
const errors = [];

function read(p) {
  return fs.readFileSync(p, 'utf8');
}

function localRefs(html) {
  return [...html.matchAll(/(?:href|src)="([^"]+)"/g)].map((m) => m[1]);
}

// Pages that must carry the full SEO/social surface.
const FULL_PAGES = [
  path.join(DOCS, 'index.html'), // the SPA
  path.join(ROOT, '404.html'),
  path.join(DOCS, '404.html'),
];

// Redirect stubs: must point at the SPA, must not present as duplicate content.
const REDIRECTS = fs.readdirSync(DOCS)
  .filter((f) => f.endsWith('.html') && f !== 'index.html' && f !== '404.html')
  .map((f) => path.join(DOCS, f));

// Repo-root landing is now a redirect to the SPA (kept for the branch build).
const ROOT_LANDING = path.join(ROOT, 'index.html');

for (const file of [...FULL_PAGES, ...REDIRECTS, ROOT_LANDING]) {
  const rel = path.relative(ROOT, file);
  if (!fs.existsSync(file)) { errors.push(`missing page: ${rel}`); }
}

function checkFull(file) {
  const html = read(file);
  const rel = path.relative(ROOT, file);
  const is404 = path.basename(file) === '404.html';

  const need = [
    ['title', /<title>[^<]+<\/title>/],
    ['meta description', /<meta name="description" content="[^"]+"/],
    ['meta keywords', /<meta name="keywords" content="[^"]+"/],
    ['og:image', /property="og:image" content="https:\/\/[^"]+"/],
    ['og:title', /property="og:title" content="[^"]+"/],
    ['twitter card', /name="twitter:card" content="summary_large_image"/],
    ['favicon svg', /rel="icon"[^>]+favicon\.svg/],
    ['apple touch icon', /rel="apple-touch-icon"/],
    ['share toolkit', /src="[^"]*share\.js"/],
    ['zoom toolkit', /src="[^"]*zoom\.js"/],
    ['logo', /class="logo"|brand[^>]*><svg|logo-mark\.svg/],
  ];
  for (const [label, re] of need) if (!re.test(html)) errors.push(`${rel}: missing ${label}`);
  if (!is404 && !/<link rel="canonical" href="https:\/\//.test(html)) errors.push(`${rel}: missing canonical`);

  // Pages publishes /docs as the site root, so an absolute URL that still
  // contains "/docs/" resolves to a 404 and breaks social previews.
  if (/https:\/\/ujas-dev\.github\.io\/skeinlet\/docs\//.test(html)) {
    errors.push(`${rel}: absolute URL points into /docs (404 once published)`);
  }

  const ld = html.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/);
  if (!ld) errors.push(`${rel}: missing JSON-LD`);
  else { try { JSON.parse(ld[1]); } catch (e) { errors.push(`${rel}: invalid JSON-LD (${e.message})`); } }

  const base = path.dirname(file);
  for (const ref of localRefs(html)) {
    if (!ref || /^(https?:|\/\/|mailto:|data:|#)/.test(ref)) continue;
    const target = ref.split('#')[0].split('?')[0];
    if (!target) continue;
    if (!fs.existsSync(path.normalize(path.join(base, target)))) errors.push(`${rel}: broken ref ${ref}`);
  }
}

function checkRedirect(file, expectedTarget) {
  const html = read(file);
  const rel = path.relative(ROOT, file);
  if (!/<meta http-equiv="refresh"/i.test(html)) errors.push(`${rel}: missing meta-refresh redirect`);
  if (!/location\.replace/i.test(html)) errors.push(`${rel}: missing JS redirect`);
  if (expectedTarget && !html.includes(expectedTarget)) errors.push(`${rel}: redirect target missing (${expectedTarget})`);
  if (!/<link rel="canonical"/.test(html)) errors.push(`${rel}: missing canonical`);
  // A stub must not look like a second indexable page.
  if (/<meta name="description"/.test(html)) errors.push(`${rel}: redirect stub must not carry a meta description`);
}

for (const file of FULL_PAGES) if (fs.existsSync(file)) checkFull(file);

// docs stubs redirect to index.html#<section>
const SECTION_STUBS = ['features', 'benchmarks', 'compare', 'docs', 'cli', 'security', 'faq'];
for (const name of SECTION_STUBS) {
  const file = path.join(DOCS, `${name}.html`);
  if (fs.existsSync(file)) checkRedirect(file, `index.html#${name}`);
}
// Any other docs/*.html stub just needs a valid redirect into index.html.
for (const file of REDIRECTS) {
  const base = path.basename(file, '.html');
  if (!SECTION_STUBS.includes(base)) checkRedirect(file, 'index.html');
}
// Root landing redirects to the SPA.
if (fs.existsSync(ROOT_LANDING)) checkRedirect(ROOT_LANDING, 'docs/index.html');

// SPA must define every section the stubs point at, and keep a single scrollbar
// (document flow only: overflow-y belongs on <html>, never a nested scroller).
const spaPath = path.join(DOCS, 'index.html');
if (fs.existsSync(spaPath)) {
  const spa = read(spaPath);
  for (const id of ['home', 'features', 'benchmarks', 'compare', 'docs', 'security', 'faq']) {
    if (!new RegExp(`id="${id}"`).test(spa)) errors.push(`docs/index.html: missing section #${id}`);
  }
  if (/overflow-y\s*:\s*(auto|scroll)/.test(spa) && !spa.includes('overflow-y:scroll')) {
    errors.push('docs/index.html: scroll must live on <html> only (single scrollbar)');
  }
  if (!/overflow-y:\s*scroll/.test(spa)) errors.push('docs/index.html: missing html overflow-y:scroll (single scrollbar)');
  if (/\.(app|wrap)\s*\{[^}]*overflow/.test(spa)) errors.push('docs/index.html: nested scroll container (.app/.wrap) reintroduces double scrollbars');
}

for (const asset of ['og-cover.png', 'apple-touch-icon.png', 'favicon.svg', 'logo-mark.svg', 'architecture.svg', 'share.js', 'zoom.js', 'site.css']) {
  if (!fs.existsSync(path.join(DOCS, 'assets', asset))) errors.push(`missing asset docs/assets/${asset}`);
}

for (const f of ['robots.txt', 'sitemap.xml']) {
  if (!fs.existsSync(path.join(ROOT, f))) errors.push(`missing ${f}`);
}
const sitemap = fs.existsSync(path.join(ROOT, 'sitemap.xml')) ? read(path.join(ROOT, 'sitemap.xml')) : '';
if (sitemap && !sitemap.includes('https://ujas-dev.github.io/skeinlet/')) errors.push('sitemap.xml has no canonical URLs');
if (sitemap && !/<urlset/.test(sitemap)) errors.push('sitemap.xml is not a urlset');

if (errors.length) {
  console.error(`site check FAILED (${errors.length}):`);
  errors.forEach((e) => console.error(' -', e));
  process.exit(1);
}
console.log(`site check OK, SPA + ${REDIRECTS.length + 1} redirects, assets, robots, sitemap, JSON-LD all valid`);
