# skeinlet product roadmap & development plan

Open-source growth plan for skeinlet, the measurable MCP harness for LLM coding agents.
A living document: release targets move only via a maintainer PR; metrics are re-read each release.

---

## 1. Product positioning (from research findings)

**skeinlet** is a local, zero-dependency MCP server that routes a request to the right packs, compresses context to a token budget, guards actions, and measures its own routing accuracy and token savings.

- **Differentiator**: self-benchmarked, not marketed. The repo ships `benchmarks/run.mjs`, which reproduces every number each run: about 1,496 tokens of work context per task against 34,763 for the full catalog (95.7% less), 45% less than planning with every suggested pack, and routing accuracy on two development sets plus the untuned-probe figure.
- **Scope**: original clean-room catalog (133 packs across agents/skills/commands/workflows/rules + guardrails), 27 typed MCP tools, localhost-only by default, Node stdlib only (no npm), desktop Command Deck at `/ui`, self-improvement loop (`improve_propose`).
- **Distribution**: install via `bash install.sh` (default `~/.skeinlet`, port 9999) or release tarball; GitHub Pages site at `https://ujas-dev.github.io/skeinlet/`; npm publish is the one backlog item from v0.1.0.
- **License**: MIT. Clean-room provenance documented (`PROVENANCE.md`, `CLEAN-ROOM-POLICY.md`). No third-party code bundled.

Target audience: LLM coding-agent users (Claude Code, Cursor, Continue, Windsurf, Codex, Hermes, OpenCode, Copilot) who want measurable, local context management without npm bloat.

---

## 2. Baseline, v0.1.0 (released 2026-12-07)

| Area | Verified state |
|---|---|
| Version | `0.1.0`, GitHub release with `skeinlet-0.1.0.tgz` attached |
| Catalog | 133 original packs (37 agents, 59 skills, 20 commands, 10 workflows, 7 rules, guardrails) |
| MCP tools | 25, typed `inputSchema`, stdio + Streamable HTTP |
| Benchmarks | 95.7% less work context per task, 45% less than loading all suggested packs, routing 26/26 dev sets / 75% untuned probe |
| Tests | `test.mjs` (27 tools), `validate-packs.mjs` (133 packs), `scan-secrets.mjs` (0 hits), `check-site.mjs` (10 pages), all green |
| CI | Node 20 + 26 matrix, shell syntax, `npm pack --dry-run`, CLI smoke; green on main; Pages deploys |
| Security | Same-origin CORS, cross-site blocked, optional `SKEINLET_TOKEN`, secrets scan gates releases |
| Backlog (v0.1.0) | Publish to npm |

---

## 3. Feature prioritization framework

Prioritize with a lightweight RICE-style score (Reach × Impact × Confidence / Effort), applied per release:

- **Reach**: % of installs/clients touched (installer, CLI, MCP, UI, catalog).
- **Impact**: moves a success metric (stars, contributors, active installs, routing accuracy, token savings).
- **Confidence**: verified by benchmark/test output, not speculation.
- **Effort**: contributor-days, bounded by "zero-dependency" and "clean-room" constraints.

Buckets:
- **P0 (release blocker)**: security, core routing/compression correctness, install/uninstall, validation gates.
- **P1 (next release)**: features that grow adoption (npm, more clients, pack authoring guide, telemetry opt-in).
- **P2 (later releases)**: ecosystem (registries, language clients, desktop app packaging, enterprise auth).

---

## 4. Release roadmap

### v0.2.0, "npm + stability" (target: ~4–6 weeks)
Goal: remove the last install friction and harden the core so every new user gets a green first run.

P0:
- Publish `skeinlet` to npm (public access), keep GitHub Release tarball as parallel asset.
- `skeinlet start/stop/status/doctor` CLI parity for all install paths (tarball + npm).
- Idempotent install: re-running `install.sh` upgrades in place without duplicating wrapper entries.
- All validation gates green on Node 20 and 26; `npm pack --dry-run` in CI.

P1:
- Pack authoring guide (`docs/packs.html` + `CONTRIBUTING.md` section) with frontmatter + validation requirements.
- `pack_add`/`pack_remove` idempotency + overlay conflict warnings.
- Self-contained offline benchmark (`benchmarks/run.mjs` works without network).

Success gate: `node test.mjs && node benchmarks/run.mjs` exit 0 on fresh clone; npm `skeinlet --version` returns `0.2.0`.

### v0.3.0, "telemetry & self-improvement" (target: ~8–10 weeks)
Goal: make the harness improve from real traces and give maintainers/contributors signal without PII.

P0:
- Opt-in anonymous usage telemetry (install count, pack usage mix, routing mode distribution; no PII, no prompts, no code bodies). Exposed via `server_stats` and a `/metrics` endpoint.
- `improve_propose` gains trace-backed confidence scores; propose → gate → apply flow documented in the Evolve view.
- Trace retention + `trace_clear`/`trace_read` hardening; traces never written to git.

P1:
- Catalog health dashboard in `/ui` Doctor view (stale packs, missing frontmatter, disabled packs).
- `guardrail_check` per-kind policies configurable via overlay (without weakening clauses 1–9 of the charter).

Success gate: telemetry opt-in rate measurable; `improve_propose` produces at least one accepted overlay skill per maintainer per release cycle.

### v0.4.0, "client ecosystem" (target: ~12–14 weeks)
Goal: meet users inside their coding clients, not just the desktop deck.

P0:
- `skeinlet client_snippet` adds registration entries for Hermes, OpenCode, Cursor, Claude Code, Continue, Copilot, Windsurf, Codex (merge-only, never overwrite keys), harden idempotency and error messages.
- One-command client registration: `skeinlet register --client=<name>`.
- MCP inspector-compatible dev mode (`TRANSPORT=stdio` debugging path).

P1:
- Official listing in MCP server registries (modelcontextprotocol.io) once trademark clears.
- VS Code / Cursor extension skeleton (community-owned, optional; core stays zero-dependency).

Success gate: ≥5 distinct client types registered via `client_snippet` in CI smoke; registration merge tested against a real client config fixture.

### v0.5.0, "pack platform" (target: ~16–18 weeks)
Goal: turn the overlay into a real user pack ecosystem.

P0:
- Overlay pack discovery: `search_catalog` ranks overlay + core together; `pack_list_detail` shows source (core vs overlay).
- Pack dependency declarations + `pack_add` validation against existing overlay names.
- Pack removal safety: `pack_remove` refuses core packs; overlay removals reversible via uninstall backup.

P1:
- Community pack index (opt-in, user-submitted overlay packs shared via GitHub discussion template).
- `pack_export`/`pack_import` for sharing overlay packs as single files.

Success gate: 25+ community overlay packs in the wild; `search_catalog` returns mixed core/overlay results ranked by relevance.

### v1.0.0, "stable harness" (target: ~24–30 weeks)
Goal: semver stability promise + long-term support posture.

P0:
- API stability: 25 core tools keep signatures; breaking changes require minor version + changelog entry.
- Trademark attorney clearance (USPTO class 9/42, EUIPO, UKIPO); domains `skeinlet.dev` + `.com` registered.
- Security audit review (optional third-party) before 1.0.
- LTS branch policy: last two minor versions receive security fixes.

P1:
- Governance docs: `GOVERNANCE.md` (maintainer roles, decision making) and `COMMUNITY.md` (chat strategy, where to get help) referenced from CONTRIBUTING.
- Release cadence: time-based minor releases every 6–8 weeks; patch releases as needed.

Success gate: v1.0.0 tag cut with all gates green; no P0 backlog items older than 60 days.

---

## 5. Milestones (cross-release)

| Milestone | Target release | Exit criteria |
|---|---|---|
| M1: install parity | v0.2.0 | npm publish done; install → uninstall E2E green on Linux/macOS/WSL |
| M2: measurable improvement | v0.3.0 | telemetry dashboard live; ≥1 accepted improve_propose per cycle |
| M3: client coverage | v0.4.0 | 8 client snippets verified; register command works |
| M4: community packs | v0.5.0 | 25+ community overlay packs; mixed catalog search |
| M5: stability | v1.0.0 | trademark cleared, API stable, LTS policy published |

---

## 6. Success metrics, open source growth

Reviewed each release; numbers are real command output, not targets dressed as facts.

### Adoption
- GitHub stars (baseline: post-v0.1.0; track delta per release).
- Forks and watchers.
- npm weekly downloads (from v0.2.0).
- GitHub Release tarball downloads (v0.1.0 baseline).
- `skeinlet start` success rate: % of installs that reach `/health` `ok` within 30s (measured via telemetry opt-in).
- Active installs: telemetry heartbeats over trailing 28 days (opt-in only).

### Contributor health
- Contributors per release (new + returning).
- PRs opened / merged per month; median time-to-first-review.
- Issues opened vs closed; `good first issue` label uptake.
- Community overlay packs published (target 25+ by v0.5.0).

### Quality (the "measurable" promise)
- Routing accuracy ≥ 96% (benchmark threshold; gate fails CI below 80%).
- Catalog reduction ≥ 95.7%; avg per-task reduction ≥ 55%.
- Zero secrets in repo (`scan-secrets.mjs` = 0 hits, release blocker).
- CI green on Node 20 + 26; all five validation gates pass.

### Reach
- Client types registered via `client_snippet` (target 8 by v0.4.0).
- Docs page views (GitHub Pages analytics / plausible-lite if added).
- Discussions started; questions answered within 48h.

---

## 7. Development process & cadence

- **Branch**: `main` is always releasable; feature branches from `main`, squash-merged.
- **CI**: every push/PR runs shell syntax, `npm pack --dry-run`, CLI smoke, `validate-packs.mjs`, `scan-secrets.mjs`, `test.mjs`, `benchmarks/run.mjs`. A red benchmark (routing < 80%) blocks merge.
- **Releases**: time-based minors every 6–8 weeks; patches for security/regressions. Cut from `main` with changelog entry and GitHub Release + tarball.
- **Conventional commits**: `feat:`, `fix:`, `docs:`, `test:`, `chore:`.
- **No em dashes** in repo text; clean-room provenance policy applies to all new packs.
- **Security**: report privately per `SECURITY.md`; `SKEINLET_TOKEN` required before exposing beyond `127.0.0.1`.

---

## 8. Risks & mitigations

| Risk | Mitigation |
|---|---|
| npm publish delays auth/2FA | Do it in v0.2.0 while tarball remains the primary download; don't block other features on it. |
| Trademark conflict | Attorney clearance before v1.0; keep `skeinlet` lowercase mark usage consistent now. |
| Contributor burnout | One concern per PR; `good first issue` labels; maintainer rotates release-cutting duty. |
| Telemetry privacy pushback | Opt-in only, no PII, published schema, easy to disable (`SKEINLET_TELEMETRY=0`). |
| Pack ecosystem fragmentation | Keep overlay add/remove validated; community index is opt-in, never auto-merged. |

---

## 9. Immediate next steps (this cycle)

1. Cut `ROADMAP.md` (this file) and link it from `README.md` and `CONTRIBUTING.md`.
2. File GitHub issues for v0.2.0 P0 items (npm publish, CLI parity, idempotent install) with labels `release:v0.2.0`, `P0`.
3. Publish npm package (`npm login` then `npm publish`); keep GitHub Release tarball as parallel asset.
4. Re-run all five validation gates and `benchmarks/run.mjs`; paste real output in the v0.2.0 release PR.

Maintainer: skeinlet contributors (Ujas Dev). License: MIT. Site: https://ujas-dev.github.io/skeinlet/. Repo: https://github.com/ujas-dev/skeinlet.
