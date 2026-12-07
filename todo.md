# skeinlet tiny — todo ledger

## In progress
- **brand review & renaming sweep** — full codebase audit for "agent stack / agent-stack / AGENT_STACK / AgentStack / agent_stack"; repo text already clean; binary SVG assets decoded/verified (skeinlet label); instll.sh + server.mjs port-comment fixed 666→9999; runtime checked (.agent-stack-tiny home, .skeinlet home, ~/.config/skeinlet/install.json missing → nothing to migrate); Pages site 200 w/ no brand leaks; validation gates green; pending: kill background server, purge Edge CDP profile + temp scripts, commit + push.

## Backlog
- (none)

## Done
- **Full codebase read & analysis** — every tracked file mapped (193 files); docs, pages, install/uninstall, cli, server, ui, desktop all inspected
- **Brand references: zero found in repo text** (agent stack / agent-stack / AGENT_STACK / AgentStack / agent_stack all absent); old-name strings only survive in NAMING-RESEARCH.md (deliberately kept per rename recipe — documents the rejected mark)
- **Image assets regenerated** — all 6 screenshots (shot-overview, shot-metrics, shot-catalog, shot-traces, shot-playground, shot-overview-light) re-captured at 1440x900 from the live `skeinlet` command deck with real traffic (26 traces, 25 tools); inline favicon aria-label = "skeinlet"; SVG logo/favicon/svg brand = skeinlet
- **Server port-comment bug fixed** — install.sh `PORT=${PORT:-666}` → `9999`; server.mjs header `PORT=666` → `9999`; install comment "default port 666" → "9999" (aligns install/cli/server/open.sh standing default)
- **Validation gates green** — node test.mjs (25 tools), validate-packs.mjs (133 packs), scan-secrets.mjs (0 hits), scripts/check-site.mjs (10 pages valid), benchmarks/run.mjs (96.2% routing accuracy, 96.6% catalog reduction, 59.3% avg task reduction)
