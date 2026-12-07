# skeinlet

A zero-dependency **MCP server** that helps LLM coding agents *route to the right packs,
compress context to a token budget, and measure themselves*, backed by a local desktop
control deck.

## Why it stands out (measured, not marketing)

The repo ships its own benchmark. `node benchmarks/run.mjs` on this catalog reports:

| Metric | Result |
|--------|--------|
| Context index vs. full catalog of pack bodies | **≈97% smaller** (34,832 → 1,174 tokens) |
| Routing accuracy on a labeled query set | **≈96%** (25/26; SOLO/FIX/VERIFY/PIPELINE) |
| Per-task tokens vs. loading recommended packs in full | **≈59% smaller** on average |

These numbers are produced by the harness each run; they are not hardcoded.

## What it does

- **Route** a request to a mode + workflow + packs (`route_user_query`, `auto_orchestrate`).
- **Compress** context to a token budget, ranked by relevance (`compress_context`).
- **Serve 130+ original packs**: agents, skills, commands, workflows, rules, guardrails.
- **Improve the harness** from its own traces (`improve_propose`, the Evolve view).
- **Control deck** at `/ui`: overview, metrics, playground, evolve, catalog, traces, doctor, …

## Quickstart

```bash
# install locally (default home ~/.skeinlet, port 9999)
bash install.sh
skeinlet start
skeinlet desktop        # opens the /ui control deck

# or run directly
TRANSPORT=http PORT=9999 node server.mjs
# open http://127.0.0.1:9999/ui
```

**Or install from the release tarball.** No clone, no npm registry, nothing to build:

```bash
curl -LO https://github.com/ujas-dev/skeinlet/releases/download/v0.1.0/skeinlet-0.1.0.tgz
tar -xzf skeinlet-0.1.0.tgz && cd package
bash install.sh --dir ~/.skeinlet --port 9999
skeinlet start
```

Every installer flag is optional: `--dir` picks the install location, `--port` and `--host`
set the bind address, `-y` skips the prompt. The same values can be changed later with
`skeinlet config --set port=9000`, and an explicit `PORT=9000` environment variable always
wins for a single run.

Register into a client with `skeinlet` CLI or the desktop **Clients** view (Hermes,
OpenCode, Cursor, Claude Code, Continue, Copilot, Windsurf, Codex). Registration merges a
single entry and never overwrites your keys.

## MCP endpoint

```
POST http://127.0.0.1:9999/mcp      # JSON-RPC: initialize, tools/list, tools/call
GET  http://127.0.0.1:9999/health
GET  http://127.0.0.1:9999/ui       # desktop control deck
```

`initialize` returns protocolVersion 2024-11-05 with instructions to call `route_user_query`
first with the full user text, then `compress_context` before loading many packs.

## Tools (25)

Routing/orchestration: `route_user_query`, `auto_orchestrate`, `auto_orchestrate_execute`,
`search_catalog`, `list_packs`, `get_pack`, `compress_context`, `echo_instruction`.
Guardrails: `guardrail_check`, `get_guardrails`. Ops: `health_check`, `metrics`,
`server_stats`. Packs: `pack_add`, `pack_remove`, `pack_list_detail`, `pack_enable`,
`pack_disable`, `overlay_add`, `overlay_status`. Traces: `trace_read`, `trace_clear`,
`loop_capture`, `improve_propose`. Clients: `client_snippet`.

## Architecture

- `server.mjs`, stdlib-only MCP server (stdio + Streamable HTTP), catalog loader, 25 tools.
- `catalog/`, original packs (agents, skills, commands, workflows, rules, guardrails).
- `lib/clients.mjs`, safe client-config registration (never overwrites user keys).
- `ui/index.html`, single-file control deck (no external assets).
- `benchmarks/run.mjs`, routing accuracy + token-savings benchmark.
- `catalog/scripts/`, `validate-packs.mjs`, `scan-secrets.mjs`, `check-host-tools.mjs`.

## Security

Localhost-only by default. CORS is **same-origin only**; cross-site requests are blocked.
Set `SKEINLET_TOKEN` to require a bearer token from non-loopback clients. See
[SECURITY.md](SECURITY.md). No secrets in the repo; `scan-secrets.mjs` gates releases.

## Packs & overlay

The core catalog is original and read-only to users. Add your own packs in the overlay
(`~/.skeinlet/overlay`) via `overlay_add` or the **Create** view, they take effect
immediately without restart.

## Development checks

```bash
node catalog/scripts/validate-packs.mjs   # frontmatter + descriptions
node catalog/scripts/scan-secrets.mjs .    # secret scan
node test.mjs                              # smoke tests
node benchmarks/run.mjs                    # accuracy + token savings
```

## License & provenance

MIT for original material (see [LICENSE](LICENSE)). No third-party code is bundled; host
tools are optional ([THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md)). The catalog is
original, authored clean-room ([PROVENANCE.md](PROVENANCE.md), [CLEAN-ROOM-POLICY.md](CLEAN-ROOM-POLICY.md)).
Contributions follow [CONTRIBUTING.md](CONTRIBUTING.md) and the [Code of Conduct](CODE_OF_CONDUCT.md).
