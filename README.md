# skeinlet

[![CI](https://github.com/ujas-dev/skeinlet/actions/workflows/ci.yml/badge.svg)](https://github.com/ujas-dev/skeinlet/actions/workflows/ci.yml)
[![GitHub release](https://img.shields.io/github/v/release/ujas-dev/skeinlet?include_prereleases)](https://github.com/ujas-dev/skeinlet/releases)
[![License: MIT](https://img.shields.io/github/license/ujas-dev/skeinlet)](LICENSE)
[![GitHub stars](https://img.shields.io/github/stars/ujas-dev/skeinlet)](https://github.com/ujas-dev/skeinlet/stargazers)
[![GitHub forks](https://img.shields.io/github/forks/ujas-dev/skeinlet)](https://github.com/ujas-dev/skeinlet/network/members)
[![GitHub issues](https://img.shields.io/github/issues/ujas-dev/skeinlet)](https://github.com/ujas-dev/skeinlet/issues)
[![GitHub pull-requests](https://img.shields.io/github/issues-pr/ujas-dev/skeinlet)](https://github.com/ujas-dev/skeinlet/pulls)
[![Node >= 20](https://img.shields.io/badge/node-%3E=20-blue)](package.json)

A zero-dependency **MCP server** for LLM coding agents. It routes a request to the few packs that
request needs, enforces guardrails, and **ships a benchmark you can rerun**. It serves 133 original
clean-room packs and includes a single-file desktop control deck. MIT.

Site: https://ujas-dev.github.io/skeinlet/ · Repo: https://github.com/ujas-dev/skeinlet

## Measured results (run it yourself)

`node benchmarks/run.mjs` on this catalog reports:

| Metric | Result | What it actually compares |
|--------|--------|---------------------------|
| Work context per task | **95.7% smaller** (1,496 vs 34,763 tokens) | route answer plus the 4 or 5 packs a task needs, against every pack body in the catalog |
| Against plan-with-everything | **45% smaller** (1,496 vs 2,737 tokens) | the capped default (`max_packs=4`) against a plan that loads all 8 packs it suggests |
| Browsing the catalog | **97% smaller** (1,193 vs 34,763 tokens) | the index, names and descriptions only, against every body |
| Routing accuracy | **26/26 and 12/12 on the development sets** | keyword classifier across SOLO, FIX, VERIFY and PIPELINE |

These numbers are produced by the harness each run; they are not hardcoded.

**Read the numbers carefully.** The saving comes from loading only the packs a task needs, not from
compressing prose. The browse index contains no pack bodies, so it is a map rather than work context,
which is why it is listed on its own row instead of being compared to full bodies. Accuracy is
development-set accuracy: both query sets were used while tuning the classifier. The first untuned
held-out probe scored 75%, so expect roughly 75 to 90 percent on arbitrary phrasing, and check the
mode before trusting it on an unusual request.

## What it does

- **Route** a request to a mode, a workflow and a small set of packs (`route_user_query`, `auto_orchestrate`).
- **Load only what the task needs**, capped by `max_packs`, then read a body with `get_pack` (`compress_context` gives a relevance-ranked index when you want to browse first).
- **Serve 133 original packs**: 37 agents, 59 skills, 20 commands, 10 workflows, 7 rules, guardrails.
- **Improve the harness** from its own traces (`improve_propose`, the Evolve view).
- **Control deck** at `/ui`: overview, metrics, playground, evolve, catalog, traces, doctor, and more (15 views).

## Limits

- **Routing is keyword-based.** It is not an embedding model or a learned router. It handles the common
  shapes well (fix, verify, build, improve) and misses on unusual phrasing, including some creative and
  conversational requests. Treat the mode as a suggestion, not a verdict.
- **Single user and local.** Loopback by default, no multi tenant support and no hosted mode.
- **The catalog is opinionated.** 133 packs written by the maintainers. They are procedures and role
  briefs, not guaranteed-correct advice for your codebase.
- **Token figures are estimates** at `ceil(chars / 4)`, not a specific tokenizer's count.

## Quickstart

```bash
# Node.js >= 20 required. Default home ~/.skeinlet, port 9999.
bash install.sh
skeinlet start
skeinlet desktop          # opens the /ui control deck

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

Every installer flag is optional: `--dir` picks the install location, `--port` and `--host` set the bind
address, `-y` skips the prompt. If Node.js is missing or older than 20, the installer warns and stops
before it writes anything. A successful install reloads `~/.bashrc`, `~/.profile`, or `~/.zshrc`, so
`skeinlet` is on `PATH` in this session; uninstall removes that snippet and reloads the same file.
Change values later with `skeinlet config --set port=9000`; an explicit `PORT=9000` always wins for a
single run.

Register `skeinlet` as an MCP server in your client:

```json
{
  "mcpServers": {
    "skeinlet": {
      "command": "skeinlet",
      "args": ["start"],
      "env": { "TRANSPORT": "stdio", "PORT": "9999" }
    }
  }
}
```

Or point any client at the HTTP endpoint: `http://127.0.0.1:9999/mcp`.

Verified clients: Hermes, OpenCode, Claude Code, Cursor, Continue, Copilot, Windsurf, Codex.

## MCP endpoint

```
POST http://127.0.0.1:9999/mcp      # JSON-RPC: initialize, tools/list, tools/call
GET  http://127.0.0.1:9999/health
GET  http://127.0.0.1:9999/ui       # desktop control deck
```

`initialize` returns protocolVersion 2024-11-05 with instructions to call `route_user_query` first with
the full user text, then `compress_context` before loading many packs.

## Tools (27)

Routing/orchestration: `route_user_query`, `auto_orchestrate`, `auto_orchestrate_execute`,
`search_catalog`, `list_packs`, `get_pack`, `compress_context`, `echo_instruction`.
Guardrails: `guardrail_check`, `get_guardrails`. Ops: `health_check`, `metrics`, `server_stats`.
Packs: `pack_add`, `pack_remove`, `pack_list_detail`, `pack_enable`, `pack_disable`,
`overlay_add`, `overlay_status`. Traces: `trace_read`, `trace_clear`, `loop_capture`,
`improve_propose`. Clients: `client_snippet`.

Every tool ships a real JSON `inputSchema`, so clients validate before calling and failures return
`isError` data, never crash.

## Architecture

- `server.mjs`, stdlib-only MCP server (stdio + Streamable HTTP), catalog loader, 27 tools.
- `catalog/`, original packs (agents, skills, commands, workflows, rules, guardrails).
- `lib/clients.mjs`, safe client-config registration (never overwrites user keys).
- `ui/index.html`, single-file control deck (no external assets).
- `benchmarks/run.mjs`, routing accuracy + token-savings benchmark.
- `catalog/scripts/validate-packs.mjs`, `scan-secrets.mjs`, `check-host-tools.mjs`.

## Packs & overlay

The core catalog is original and read-only to users. Add your own packs in the overlay
(`~/.skeinlet/overlay`) via `overlay_add` or the **Create** view; they take effect immediately without
restart. Overlay packs are never merged into core, so updates stay clean.

## Security

Localhost-only by default. CORS is **same-origin only**, and cross-site requests are blocked. Set
`SKEINLET_TOKEN` to require a bearer token from non-loopback clients, and name any additional origin
in `SKEINLET_ALLOW_ORIGINS`. See [SECURITY.md](SECURITY.md) for the verified matrix.
No secrets in the repo; `scan-secrets.mjs` gates releases.

## Development checks

```bash
node catalog/scripts/validate-packs.mjs   # frontmatter + descriptions
node catalog/scripts/scan-secrets.mjs .    # secret scan
node test.mjs                              # smoke tests (27 tools, security, pack caps)
node benchmarks/run.mjs                    # accuracy + token accounting
node scripts/verify-claims.mjs              # 41 checks: every tool, endpoint and security claim
node scripts/check-site.mjs                # site SEO/social integrity
```

## Community

- [CONTRIBUTING.md](CONTRIBUTING.md), how to add packs, open PRs, run the gates.
- [CODE_OF_CONDUCT.md](CODE_OF_CONDUCT.md), community expectations.
- [SECURITY.md](SECURITY.md), vulnerability reporting.
- [PROVENANCE.md](PROVENANCE.md), clean-room authorship of the catalog.
- [CHANGELOG.md](CHANGELOG.md), release history.
- [ROADMAP.md](ROADMAP.md), release targets and open-source growth metrics.
- [TRADEMARK.md](TRADEMARK.md), naming rules, clearance results and what is still unchecked.

Ground rules: clean-room original words and code, Node stdlib only, evidence over adjectives
(command + exit code + output for any claim), conventional commits (`feat:`, `fix:`, `docs:`, `test:`,
`chore:`). No em dashes in repo text.

## Trademarks

`skeinlet` is an unregistered trademark of the skeinlet contributors. Write it lowercase in running
text, and do not alter it (`SkeinletJS`, `skein_let` and similar variants are not permitted). Forks
must ship under their own name and say "forked from skeinlet".

Product names mentioned here belong to their owners. The project registers into the config files of
Hermes, OpenCode, Cursor, Claude Code, Continue, Copilot, Windsurf and Codex, which is factual
compatibility use. There is no partnership, certification or sponsorship, and no third-party logo is
included in this repository or on the site. Full policy and clearance record: [TRADEMARK.md](TRADEMARK.md).

## License & provenance

MIT for original material (see [LICENSE](LICENSE)). No third-party code is bundled; host tools are optional
([THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md)). The catalog is original, authored clean-room
([PROVENANCE.md](PROVENANCE.md), [CLEAN-ROOM-POLICY.md](CLEAN-ROOM-POLICY.md)).

---

If skeinlet helps you ship smaller, safer agent contexts, please [star the repo](https://github.com/ujas-dev/skeinlet/stargazers) and share your setup.
