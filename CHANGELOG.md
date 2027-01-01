# Changelog

All notable changes are documented here. Format: Keep a Changelog; versions follow SemVer.

## [Unreleased]

## [0.1.0] - 2026-12-07
### Changed
- **New mark**: the stacked-chevron glyph (the old "stack" metaphor) is replaced by two
  braided strands, a skein is twisted yarn, and the product's job is interleaving packs into
  one context. Applies to `favicon.svg`, `logo-mark.svg`, the inline mark and base64 favicon
  in `ui/index.html`, `apple-touch-icon.png` and `og-cover.png`.
- **Deep links**: the command deck now honours `?view=<view>&theme=<dark|light>&q=<query>&run=1`,
  so any view is bookmarkable and shareable.
### Added
- npm packaging: `publishConfig.access = public`, `files` allow-list. `npm pack` produces a
  154-file, 112 kB tarball (338 kB unpacked) with the `skeinlet` bin entry.
- Zero-dependency MCP server (stdio + Streamable HTTP) with 27 tools.
- 133 original packs: agents, skills, commands, workflows, rules, guardrails.
- Desktop "Command Deck" control UI at `/ui` (15 views: overview, metrics, playground,
  evolve, catalog, create, tools, clients, guardrails, traces, doctor, logs, update, config,
  settings).
- `benchmarks/run.mjs`: measures routing accuracy and token savings.
- `compress_context`: relevance-ranked, token-budgeted index.
- Tool input schemas for reliable clients.
- `guardrail_check` returns an explicit `allow`/`confirm`/`deny` decision.
- `catalog/scripts/validate-packs.mjs` and `scan-secrets.mjs` quality gates.

### Fixed
- The installer requires Node.js 20 or newer. If `node` is missing or older, it prints a warning and exits before it copies any files.
- Install and uninstall reload the shell rc they edit (`~/.bashrc`, `~/.profile`, or `~/.zshrc`), so `skeinlet` is available, or gone, in the current session.

### Security
- Same-origin CORS only; cross-site requests blocked; optional `SKEINLET_TOKEN`.
- Fixed: `pack_add kind=script` crash, unguarded tool exceptions, `pack_remove` path bug.

### Notes
- Provenance/legal review (see `PROVENANCE.md`) is required before a commercial release.
