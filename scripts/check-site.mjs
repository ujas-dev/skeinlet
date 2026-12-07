#!/usr/bin/env node
// Zero-dependency integrity check for the GitHub Pages site.
// Fails CI if a page loses required SEO/social tags, a local asset goes
// missing, or the sitemap/robots files disappear.
import fs from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve(import.meta.dirname, '..');
const DOCS = path.join(ROOT, 'docs');
const errors = [];
const warn = [];

const htmlFiles = [
  path.join(ROOT, 'index.html'),
  path.join(ROOT, '404.html'),
  ...fs.readdirSync(DOCS).filter((f) => f.endsWith('.html')).map((f) => path.join(DOCS, f)),
];

function read(p) {
  return fs.readFileSync(p, 'utf8');
}

function localRefs(html) {
  return [...html.matchAll(/(?:href|src)="([^"]+)"/g)].map((m) => m[1]);
}

for (const file of htmlFiles) {
  if (!fs.existsSync(file)) { errors.push(`missing page: ${path.relative(ROOT, file)}`); continue; }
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
    ['logo', /class="logo"/],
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

for (const asset of ['og-cover.png', 'apple-touch-icon.png', 'favicon.svg', 'logo-mark.svg', 'architecture.svg', 'share.js', 'zoom.js', 'site.css']) {
  if (!fs.existsSync(path.join(DOCS, 'assets', asset))) errors.push(`missing asset docs/assets/${asset}`);
}

for (const f of ['robots.txt', 'sitemap.xml']) {
  if (!fs.existsSync(path.join(ROOT, f))) errors.push(`missing ${f}`);
}
const sitemap = fs.existsSync(path.join(ROOT, 'sitemap.xml')) ? read(path.join(ROOT, 'sitemap.xml')) : '';
if (sitemap && !sitemap.includes('https://ujas-dev.github.io/skeinlet/')) errors.push('sitemap.xml has no canonical URLs');
if (sitemap && !/<urlset/.test(sitemap)) errors.push('sitemap.xml is not a urlset');

if (warn.length) warn.forEach((w) => console.warn('warn:', w));
if (errors.length) {
  console.error(`site check FAILED (${errors.length}):`);
  errors.forEach((e) => console.error(' -', e));
  process.exit(1);
}
console.log(`site check OK, ${htmlFiles.length} pages, assets, robots, sitemap, JSON-LD all valid`);
