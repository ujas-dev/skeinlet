# Tiny clean-room edition — development and implementation plan

**Branch:** `tiny/clean-room`  
**Edition name:** skeinlet tiny (working title: **as-core**)  
**Constraint:** default install **< 5 MiB on disk** (app files, uncompressed tree of the *core* package) and **low host RAM/CPU**, while remaining a full MCP harness for coding agents.  
**Method:** [`CLEAN-ROOM-POLICY.md`](CLEAN-ROOM-POLICY.md). This document is the abstract design. Implementers must not copy upstream source, prompts, file trees, or distinctive wording from the consulted repositories.

This is a **new product line on a branch**, not a deletion of `main`. `main` keeps the current 94/464 catalog and Node MCP. Tiny lives beside it until it is proven.

---

## 0. Honesty about the 5 MB / low-RAM target

Measured on `main` (2026-12-05, this WSL):

| Today | Size / RAM |
|--------|------------|
| Catalog + server source | ~26–28 MiB (skills ~24 MiB) |
| `npm ci --omit=dev` | ~86 MiB |
| Node v26 empty process RSS | ~42 MiB |
| Full MCP RSS after warm | ~108–110 MiB |

**Therefore:**

1. **5 MiB cannot include Node, Chromium, FFmpeg, Blender, Whisper, Three.js, Langflow, AutoGen, or 464 full skill folders.** Those are *host tools* or *optional packs*.
2. **50 MiB RSS is below empty Node + MCP SDK on this host.** A Node core will sit ~80–110 MiB. Hitting ~20–40 MiB RSS requires a **Go (or Rust) MCP binary**, not V8.
3. **Purpose is preserved** if the *index* of capabilities stays complete and *bodies* load on demand. Purpose is *lost* if we ship Blender inside the 5 MB tarball.

**Accepted definition of “tiny” for this edition:**

| Artifact | Budget |
|----------|--------|
| Core git tree / release tarball (server + index + core markdown + CLI + desktop *page*, no node_modules, no fonts, no XSD, no .git) | **≤ 5 MiB** |
| Optional: single static Go binary of the same core | **≤ 8–12 MiB** (Go `net/http` + embed; still far under npm) |
| Default RAM (Go core, idle HTTP) | **target ≤ 40 MiB RSS**; Node fallback documented as ~80–110 MiB |
| Idle CPU | ~0% event loop / Go scheduler |
| Optional packs (social, office-xsd, fonts) | downloaded into `~/.skeinlet/packs/`, **not** in the 5 MB core |

If a later measurement exceeds 5 MiB, **cut pack bodies from core**, never the protocol.

---

## 1. Abstract product (what we are building)

**as-core** is a **harness**, not a model and not a media suite.

The LLM stays in the client (VS Code, Hermes, OpenCode, Codex, …). This process:

1. Accepts MCP (stdio + Streamable HTTP on loopback).
2. **Routes** a user query to a small plan (mode, agents, skills, workflow, guardrails).
3. **Loads only the named bodies** from a compressed catalog.
4. **Records** traces so a self-improvement loop can propose *local* harness edits (prompts, skill text, tool descriptions) with evidence — model weights stay fixed (AHE idea, independently specified).
5. Exposes a **tiny local control surface** (CLI + one HTML page) to enable/disable packs, see RSS/CPU, tail logs.
6. Registers itself into many coding clients via **data-driven snippets** (already the `unified.json` idea).

It does **not**: post to social networks, place broker orders, scrape against ToS, or bundle FFmpeg/Blender/Whisper.

---

## 2. Clean-room research — capability contracts (consulted, not copied)

Consulted public READMEs / papers / product pages only. **No source checkout as a template.** Each row is an *abstract requirement* we may implement in our own words and files.

### 2.1 Harness / orchestration (core)

| Source (consulted) | Abstract capability we may implement | In 5 MB core? |
|--------------------|--------------------------------------|---------------|
| agentic-harness-engineering (AHE) | Fixed model; evolve *file-level harness parts*; evaluate → analyze → improve; traces distilled before the improver reads them | **Yes** — tiny loop over *our* traces, not their Python/E2B stack |
| DeepSeek Harness / Cordis | Everything a **plugin** (tools, skills, session log, loop); append-only session log; enable/disable by config | **Yes** — our plugin table, not Cordis |
| AutoGen / Agent Framework | Sequential / concurrent / handoff graphs; MCP as tools | **Yes** — YAML workflows we already have, rewritten |
| oh-my-openagent | Orchestrator + cheap explore + librarian; don’t stop until todos done; truncate tool output | **Yes** — policies, not their agents |
| ECC | Agent-first, TDD, security checklist, skills-on-demand, install/doctor/uninstall | **Yes** — we already have native CLI |
| Superpowers / mattpocock/skills | Intent before code; small composable skills; TDD | **Yes** — original short skills |
| spec-kit | Spec → plan → tasks → implement; no Python CLI in core | **Yes** — 4–5 markdown workflows |
| gstack | Review that cites evidence; warn on destructive commands; PR body carries checks | **Yes** — guardrail + review skill |
| agency-agents | Roster of *roles* (frontend, review, ops), not 170k-star dump | **Yes** — ~12 original role files |
| Langflow | Visual graph of tools | **No in core** — optional later; MCP remains the API |
| Orca | Fleet of bots / mobile | **Out of scope** for tiny |
| ruflo | (not expanded) treat as generic workflow runner | Optional pack |

### 2.2 Self-improvement (core)

Abstract loop (independent of AHE source):

1. Persist every MCP tool call: name, args hash, duration, error, catalog revision.
2. Nightly or on `/improve`: cluster failures (routing miss, missing skill, guardrail block, client timeout).
3. Propose a **diff to a local pack file** with predicted impact; never auto-merge without user enable.
4. Next session can A/B the pack (`packs.enabled`).

This is the existing `skill-forger` / `loop_*` *idea*, rewritten as three files + jsonl. No E2B, no 10M-token debugger.

### 2.3 Auto research / auto orchestrate (core)

Abstract:

- `route_user_query` → SOLO | FIX | VERIFY | PIPELINE (already on main).
- `search_catalog` over a **sqlite FTS index** of names+descriptions (not 464 full files).
- Optional `research` mode: client’s web tools first; our server only *plans* which questions to ask. We do **not** ship Agent Reach scrapers.

### 2.4 Client registration (core)

Keep data-driven install: one JSON map of client config paths (Kilo, OpenCode, Antigravity, Claude Code, Continue, Cursor, Windsurf, Copilot, Codex, Hermes, plus Grok/xkcode/Command Code **when their schema is documented**). Stdio vs HTTP. No per-client code generators.

### 2.5 Desktop UI (core = one HTML file, not Electron)

Hermes desktop is a full app (hundreds of MB). Tiny UI:

- `ui/index.html` — single file, no bundler, talks to `GET /health`, `GET /metrics`, `GET /logs?n=200`, `POST /packs` (enable/disable).
- Open with the OS browser or `skeinlet ui` (serves the file from the MCP HTTP port under `/ui/`).
- Shows: process RSS, CPU %, uptime, pack toggles, log tail, copy-paste MCP snippet.

**Not** Electron, Tauri, or DeepSeek’s web app.

### 2.6 Domain packs (optional, never in 5 MB)

Each pack is **original markdown + optional stdlib Python** we write after reading *behavior*, not files.

| Domain | Consulted | Pack id | Hard rules |
|--------|-----------|---------|------------|
| Instagram / LinkedIn / YouTube writing | Jakeschincariol *agent-skill | `pack-social-write` | Skills **write**; user posts. No login automation. No ToS scraping. Local humanize heuristics OK if we write them. |
| Replica / founder / day-trader | replica, founder, day-trader-skill | `pack-venture`, `pack-replica-method`, `pack-trading-paper` | Replica: **features/flows only**, never brand/code/assets. Trading: **paper default**, no order until explicit yes; not advice. Founder: simulated panel ≠ customers. |
| Reach / social research | agent-reach, scrape-creators, etc. | **out** of first tiny; document “use client web tools” | Scrapers + dedicated browsers explode size and ToS risk |
| Design systems | frontend-design, shadcn, tailwind, lucide, stitch, figma MCP, magicui, impeccable, hallmark, design.md, astryx, ui-ux-pro-max | `pack-design` | Original short skills: tokens, a11y, anti-slop checklist. **Do not vendor** Tailwind/shadcn/Excalidraw/tldraw. |
| Motion / 3D / video | three.js, p5, pixi, matter, d3, GSAP, lottie, remotion, blender, ffmpeg, RIFE, audiocraft, whisper, InvokeAI, anime.js, react-spring, motion-canvas, hyperframes, … | `pack-media-host` | Skills that **call host binaries** (`ffmpeg`, `blender`) if present; never ship those binaries. |
| Knowledge | Obsidian skills, jsoncanvas, clipper | `pack-notes` | Markdown vault conventions; no Electron Obsidian. |
| Browser / sandbox | agent-browser, browser-harness, OpenSandbox, agent-infra | `pack-browser` / `pack-sandbox` | Optional; require user-installed Chromium/sandbox. Core only has a **capability flag**. |

### 2.7 Explicitly excluded from tiny core

Blender, FFmpeg, Whisper, Audiocraft, RIFE, InvokeAI, Three.js, PixiJS, p5, D3, GSAP, Lottie, Remotion runtime, Langflow, AutoGen runtime, DeepSeek Harness, Orca, ECC full tree, agency-agents full roster, Office XSD, TTF fonts, Node `node_modules`.

---

## 3. Architecture (independent)

```
┌─────────────┐     MCP HTTP :666 or stdio      ┌──────────────────────┐
│ Coding      │ ◄──────────────────────────────► │ as-core (Go or Node) │
│ client      │                                  │  router + catalog    │
└─────────────┘                                  │  /ui  /metrics /logs │
                                                 └──────────┬───────────┘
                       ~/.skeinlet/                      │
                       packs/*.tar.zst  (optional)          │
                       traces.jsonl                         │
                       config.yaml (enabled plugins)        │
```

### 3.1 Runtime choice (decide in phase 0 spike)

| Option | Disk | Idle RSS | Verdict |
|--------|------|----------|---------|
| A. Node + MCP SDK | +86 MiB npm | ~110 MiB | **Fails 5 MB** unless we assume Node is preinstalled *and* we still can’t ship npm |
| B. Go binary, stdlib `net/http`, hand-rolled JSON-RPC MCP subset | 8–12 MiB binary **or** ~2–4 MiB source | ~20–40 MiB | **Meets spirit of tiny**; 5 MB source tree still OK |
| C. Node with **zero npm**: stdio JSON-RPC only, no SDK | source < 5 MiB | ~50–80 MiB | Disk OK if Node not counted; RAM still high |

**Plan default: B for the tiny edition binary; keep a Node shim on `main`.** Spike must prove Streamable HTTP + initialize/tools/list/tools/call against one real client (Hermes or OpenCode).

### 3.2 Catalog format

Single file `catalog.zst` (or sqlite):

```
packs/
  core/                 # always extracted
    agents/*.md         # ≤ 15 original roles
    skills/*/SKILL.md   # ≤ 25 original skills
    commands/*.md       # ≤ 20
    workflows/*.yaml    # 5
    rules/*.md          # discipline + security
    guardrails.md
  index.json            # ALL known pack ids + 1-line descriptions + sha256 + size
```

`index.json` lists social/design/media packs **without bodies**. `skeinlet pack install social-write` fetches a zst from GitHub releases of *this* repo.

### 3.3 Core MCP tools (keep small)

Front door: `route_user_query`, `auto_orchestrate`, `auto_orchestrate_execute` (bounded `max_chars`).  
Catalog: `search_catalog`, `get_pack`, `list_packs`.  
Safety: `guardrail_check`, `get_guardrails`.  
Improve: `loop_capture`, `loop_status`, `improve_propose` (returns a diff, does not apply).  
Ops: `health_check`, `metrics` (rss, cpu, uptime), `pack_enable` / `pack_disable`.

Drop from default tiny: full grounding/benchmark store until first use (lazy).

### 3.4 Config (`~/.skeinlet/config.yaml`)

```yaml
plugins:
  router: true
  traces: true
  improve: false          # user toggle in UI
  social_write: false
  design: false
  media_host: false
http:
  host: 127.0.0.1
  port: 666
```

UI and CLI both edit this file; server watches it (SIGHUP or 2s poll).

---

## 4. Original core catalog (write ourselves)

Do **not** copy ECC/superpowers/omc text. Each file: short, original, ≤ ~80 lines.

**Agents (~12):** orchestrator, researcher, planner, implementer, reviewer, verifier, debugger, security, designer, writer, skill-forger, loop-operator.

**Skills (~20):** route-and-plan, spec-to-tasks, tdd-loop, verify-before-done, minimal-diff, evidence-claims, destructive-guard, human-prose-lint (original heuristics), pack-install, self-improve-protocol, catalog-search, client-register, metrics-read, ui-control, research-questions (plan web queries for the *client*), …

**Commands:** `/plan` `/implement` `/review` `/verify` `/improve` `/packs`.

**Workflows:** spec-to-code, fix-defect, verify-loop, improve-harness, accuracy-gate.

**Guardrails:** secrets, confirmation, no ToS scrape, no unattended social post, paper-trading only unless user opts in.

---

## 5. Desktop UI (tiny)

Acceptance:

- `skeinlet ui` prints `http://127.0.0.1:666/ui/`
- Page shows RSS MiB, CPU %, enabled plugins, last 100 log lines
- Toggle `improve` / packs without editing YAML by hand
- No build step; no npm in UI

Hermes-like **command** in CLI:

```
skeinlet status    # rss, cpu, port, packs
skeinlet logs
skeinlet doctor
```

---

## 6. Implementation phases

### Phase 0 — Spike (1–2 days)

- Empty Go MCP: `initialize`, `tools/list`, `tools/call` echo, HTTP `/health`.
- Connect **one** client (Hermes or OpenCode).
- Measure binary size and RSS. **Go/no-go** on runtime B.

### Phase 1 — Catalog + router (3–5 days)

- `index.json` + sqlite FTS.
- Port *behavior* of `classifyQuery` / `STACK_MAP` as original code (rewrite).
- Core markdown set. `du -sh` **must be < 5 MiB**.

### Phase 2 — Native CLI (2 days)

- Reuse install.sh *ideas*: `--dir`, locator, uninstall.sh.
- `start|stop|status|doctor|packs`.

### Phase 3 — Control UI + metrics (2 days)

- `/metrics` from `/proc/self/stat` (Linux/WSL) or `GetProcessMemoryInfo`.
- HTML UI.

### Phase 4 — Self-improve + traces (3 days)

- jsonl traces.
- `improve_propose` produces a unified diff of one skill file.
- User applies via UI or `skeinlet improve apply`.

### Phase 5 — Client matrix (2 days)

- unified.json for documented clients only.
- Unknown clients (xkcode, Command Code, Grok Build): add when a public schema exists; until then HTTP URL snippet.

### Phase 6 — Optional packs (ongoing)

- One pack per domain, each with CLEAN-ROOM record: sources consulted, original files, license.
- Social/trading packs: legal/ToS section in the pack README.

### Phase 7 — Gate

- `du -sh` core < 5 MiB
- RSS measurement script
- `validate-catalog` equivalent
- similarity scan vs consulted repos (jscpd / copydetect) — **release blocker if high**
- secret scan

---

## 7. What “full featured” means in tiny

| User ask | Tiny edition |
|----------|----------------|
| Auto orchestrate | Yes — router + workflows |
| Auto research | Plans research; **client** fetches the web |
| Self-improvement | Trace → propose pack diffs |
| Desktop UI | One HTML page + CLI |
| RAM/CPU/logs | `/metrics` + `/logs` |
| Many coding clients | HTTP MCP + install map |
| Skills/agents/tools/commands/guardrails/rules/workflows | **Core set original**; domain via packs |
| Blender / FFmpeg / Whisper / Three.js | **Host optional**; skills detect `command -v` |
| Instagram/LinkedIn posting | **Never automated** |
| Live brokerage | Pack may draft tickets; default paper |

---

## 8. Risks

- **5 MB vs Go binary:** if the binary exceeds 5 MiB, ship source core as 5 MiB and binary as a separate GitHub release asset.
- **MCP subset:** hand-rolled protocol can miss session/SSE quirks; spike against real clients first.
- **Legal:** social/trading/replica packs need ToS and “not advice” in the pack, not just this plan.
- **Clean-room leakage:** do not open ECC/omc `SKILL.md` while writing tiny skills.

---

## 9. Definition of done (this branch’s first mergeable slice)

Not the entire optional-pack universe. First mergeable slice:

1. Branch exists (`tiny/clean-room`).
2. This plan + research table committed.
3. Phase 0 spike: either a Go stub or a documented Node-zero-dep stub that answers `/health` and `tools/list`.
4. Core tree `du -sh` excluding `.git` **< 5 MiB** (even if tools are stubs).
5. CLEAN-ROOM record filled for the slice.

Optional packs and a Hermes-parity Electron shell are **explicitly later** and must not be stuffed into the 5 MB core.
