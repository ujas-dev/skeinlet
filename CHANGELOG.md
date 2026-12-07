# Changelog

All notable changes are documented here. Format: Keep a Changelog; versions follow SemVer.

## [Unreleased]

## [0.1.0] - 2026-12-06
### Added
- Zero-dependency MCP server (stdio + Streamable HTTP) with 25 tools.
- 133 original packs: agents, skills, commands, workflows, rules, guardrails.
- Desktop "Command Deck" control UI at `/ui` (15 views: overview, metrics, playground,
  evolve, catalog, create, tools, clients, guardrails, traces, doctor, logs, update, config,
  settings).
- `benchmarks/run.mjs`: measures routing accuracy and token savings.
- `compress_context`: relevance-ranked, token-budgeted index.
- Tool input schemas for reliable clients.
- `guardrail_check` returns an explicit `allow`/`confirm`/`deny` decision.
- `catalog/scripts/validate-packs.mjs` and `scan-secrets.mjs` quality gates.

### Security
- Same-origin CORS only; cross-site requests blocked; optional `SKEINLET_TOKEN`.
- Fixed: `pack_add kind=script` crash, unguarded tool exceptions, `pack_remove` path bug.

### Notes
- Provenance/legal review (see `PROVENANCE.md`) is required before a commercial release.
