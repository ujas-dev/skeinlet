# skeinlet — todo ledger

## In progress
- (none)

## Backlog
- Publish to npm + create the GitHub Release for `v0.1.0` (tag is pushed; needs
  `npm login` and either `gh auth login` or the web UI).
- Fill the repo About panel: description, website, topics.

## Done
- **CLI banner: gradient chip** (commit a3ae682) — half-block pixel wordmark on a
  `#38bdf8 → #a78bfa` ramp inside a prompt chip, `◆` glyph, generated detail line
  (live node version, real tool/pack counts, explicit dep count). Shared by
  `cli.mjs` and `server.mjs`, asserts 60 columns per row, plain UTF‑8 under
  `NO_COLOR`. Desktop app already used the same accent pair.
- **End-to-end install→uninstall (33/33)** — custom install dir, custom install
  port, `PORT` env override, `config --set port`, add `ponytail` from CLI and from
  the desktop action API, retrieve via MCP `get_pack` + `search_catalog`, visible
  in `server.log`, `traces.jsonl` and catalog counts (skills 59→60), clean uninstall.
- **Fixed by the E2E run** — wrapper pinned PORT/HOST so env overrides and
  `config --set port` were silently ignored; pack mutations emitted no log event;
  only two tools were traced so adds/fetches were invisible in Traces.
- **Brand: twist mark** (commit 2ad8db3) — braided-strand mark replacing the old
  stacked chevrons; favicon/logo/apple-icon/OG cover regenerated; deep links
  (`?view=&theme=&q=&run=1`); 6 docs screenshots re-shot.
- **Brand sweep** (commit 8012f96) — repo had no `agent stack` text references;
  port comments/defaults 666 → 9999.
- **Full codebase read & analysis** — every tracked file mapped (193 files).
- **Validation gates green** — test.mjs (25 tools), validate-packs.mjs (133 packs),
  scan-secrets.mjs (0 hits), check-site.mjs (10 pages), benchmarks (96.2% routing
  accuracy, 96.6% catalog reduction, 59.3% avg task reduction).
