# skeinlet, todo ledger

## In progress
- (none)

## Backlog
- Publish to npm (`npm login` then `npm publish`). The GitHub Release already
  ships the same tarball as a downloadable asset.

## Done
- **Zoomed image no longer hides behind the header**: medium-zoom ships
  z-index auto, so the 97px sticky header (z-index 50) painted over the top of
  the opened image; the overlay is now 1000 and the image 1001. Also dropped the
  scrollOffset option, which medium-zoom applies even at scrollY 0 and which
  shifted the image to top -6. Measured live: image top 28, bottom gap 28,
  elementFromPoint at the top returns the overlay, not the header.
- **Images are readable now**: every page loads medium-zoom 1.1.2 from jsDelivr
  with an SRI hash; screenshots and the architecture diagram open at full size,
  the nav logo and share card stay static, an "Open original" bar gives 100% in a
  new tab, and Esc closes. Verified on the deployed site with the cache disabled.
- **Actions pinned and Dependabot tuned**: checkout and setup-node pinned to
  commit SHAs with version comments; Dependabot runs weekly, grouped, labelled
  ci, so the next bump is one reviewed PR.
- **Share widget re-verified end to end** (224/224 checks over 8 pages): copy
  post/link/tweet, all seven networks with correctly encoded URLs, Project home,
  Download image, LinkedIn first with an aria-label, no stale Tip paragraph.
- **OG cover rebuilt with real detail**: wordmark and badges, headline, four stat
  cards, four capability rows, a terminal card (install, start, MCP and UI URLs,
  benchmark) and a footer with the pack breakdown plus the project URL. Verified
  by OCR of the generated PNG, and the flex layout was replaced with absolute
  positioning because the footer was being dropped entirely.
- **Share toolkit verified end to end** (selftest harness, 8 pages x 24 checks):
  copy post/link/tweet return the right text, all seven network URLs carry the
  correctly encoded canonical, Project home opens the site root in a new tab,
  Download image is present, click-safe and always reports back. A page with no
  canonical (404.html) now shares the project home instead of a dead URL.
- **Pages crawl**: 11 unique internal links all return 200, 46 external links
  across the 8 expected hosts, no empty or "#" anchors, and no forms or inputs
  anywhere on the site.
- **Open-source file set completed**: issue templates (bug, feature, config),
  pull request template, dependabot (actions only), .editorconfig, .nvmrc,
  package.json homepage/bugs/author/contributors. Discussions enabled, empty
  wiki disabled.
- **CI hardened and green**: permissions: contents read, concurrency cancel,
  Node 20 + 26 matrix, plus shell syntax, npm pack --dry-run and a CLI smoke
  test alongside the five existing gates. Runs are green on main for both
  versions, and Pages deploys successfully.
- **GitHub configured** (a9d55b5 and earlier): About panel filled (description,
  Pages homepage, 10 topics); release `v0.1.0` published with notes and
  `skeinlet-0.1.0.tgz` attached; tag and Pages confirmed live.
- **Site URLs repaired** (a9d55b5): Pages serves `/docs` as the root, so 78
  absolute URLs (og/twitter images, JSON-LD, canonicals) pointed at `/docs/...`
  and 404'd. All rewritten, plus a `check-site.mjs` guard against regressing.
- **Em dashes removed** (a9a1fd7): 430 across 130 files, with no aggressive
  punctuation pass (an earlier attempt broke a spread operator).
- **Share toolkit fixed** (a9a1fd7): the download button never worked because a
  cross-origin `download` attribute is ignored; it now fetches the image and
  saves it via a blob URL. Added a Project home button plus Home/Code lines in
  the suggested post and tweet.
- **CLI banner: gradient chip** (commit a3ae682), half-block pixel wordmark on a
  `#38bdf8 → #a78bfa` ramp inside a prompt chip, `◆` glyph, generated detail line
  (live node version, real tool/pack counts, explicit dep count). Shared by
  `cli.mjs` and `server.mjs`, asserts 60 columns per row, plain UTF‑8 under
  `NO_COLOR`. Desktop app already used the same accent pair.
- **End-to-end install→uninstall (33/33)**: custom install dir, custom install
  port, `PORT` env override, `config --set port`, add `ponytail` from CLI and from
  the desktop action API, retrieve via MCP `get_pack` + `search_catalog`, visible
  in `server.log`, `traces.jsonl` and catalog counts (skills 59→60), clean uninstall.
- **Fixed by the E2E run**: wrapper pinned PORT/HOST so env overrides and
  `config --set port` were silently ignored; pack mutations emitted no log event;
  only two tools were traced so adds/fetches were invisible in Traces.
- **Brand: twist mark** (commit 2ad8db3), braided-strand mark replacing the old
  stacked chevrons; favicon/logo/apple-icon/OG cover regenerated; deep links
  (`?view=&theme=&q=&run=1`); 6 docs screenshots re-shot.
- **Brand sweep** (commit 8012f96), repo had no `agent stack` text references;
  port comments/defaults 666 → 9999.
- **Full codebase read & analysis**: every tracked file mapped (193 files).
- **Validation gates green**: test.mjs (27 tools), validate-packs.mjs (133 packs),
  scan-secrets.mjs (0 hits), check-site.mjs (10 pages), benchmarks (95.7% less work context per task, 45% less than loading every
  suggested pack, routing 26/26 on the development sets).
