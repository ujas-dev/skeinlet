# Clean-room record — tiny edition (research phase)

**Date:** 2026-12-05  
**Branch:** `tiny/clean-room`  
**Implementer:** Skeinlet Intelligence  

## 1. Abstract design and acceptance

See `docs/TINY-CLEAN-ROOM-PLAN.md`. Acceptance for the first slice: core tree `< 5 MiB`, MCP health + tools/list, no copied upstream skill/agent text.

## 2. Sources consulted (public README / product / paper only)

No source trees used as implementation templates. Consulted:

- china-qijizhifeng/agentic-harness-engineering (AHE paper/README)
- Jakeschincariol instagram/youtube/linkedin/replica/founder/day-trader skill READMEs
- msitarzewski/agency-agents README
- Panniantong/agent-reach README
- deepseek-ai/deepseek-harness README + architecture page
- obra/superpowers README
- mattpocock/skills README
- affaan-m/ECC README
- langflow-ai/langflow README
- garrytan/gstack README
- stablyai/orca README
- microsoft.com Agent Framework / AutoGen migration docs
- code-yeongyu/oh-my-openagent README
- pydantic.dev harness capability lists (sandbox/browser as *optional host* capabilities)
- Existing skeinlet `docs/CLEAN-ROOM-POLICY.md` and measured resource notes

Remaining listed URLs (Blender, FFmpeg, Three.js, Remotion, Obsidian, shadcn, etc.) were classified from **public identity** (known runtimes / design systems) as **host tools or optional packs**, not core.

## 3. Independent implementation decision

- New Go (preferred) or zero-dep Node MCP core; original markdown catalog ≤ ~60 short files.
- Index + lazy packs; UI = one HTML file.
- Domain skills rewritten from *capability lists*, never from SKILL.md contents of those repos.

## 4. Copied / adapted / excluded

- **Copied:** none of upstream skill/agent prompt text.
- **Written original (this branch):** `tiny/catalog/**`, `tiny/server.mjs` (stdlib MCP), CLI, install/uninstall, HTML UI.
- **Excluded from core:** npm, fonts, XSD, FFmpeg, Blender, scrapers, posting automation.

## 4b. Comprehensive pack rewrite (original, capability-based)

All core packs were rewritten from the abstract capability contracts in section 2 of the
plan plus general software-engineering practice. No upstream repository was cloned, and no
upstream prompt/skill/code text was read into the packs or reproduced.

- **Scope rewritten:** 15 agents, 28 skills, 7 commands, 5 workflows, 2 rules, guardrails
  (8 clauses). Added `catalog/scripts/validate-packs.mjs` (stdlib-only) as an original quality gate.
- **Method:** each pack was authored from its abstract capability (mandate, when-to-use,
  inputs, procedure, rules, output contract, evidence, handoff) in original words.
- **Copied:** none. **Adapted:** none from upstream text. **Consulted:** the capability table
  in `TINY-CLEAN-ROOM-PLAN.md` §2 and public software-engineering practice only.
- **Validation:** `node catalog/scripts/validate-packs.mjs` -> 57 packs, all frontmatter +
  descriptions present; `node test.mjs` -> green; server serves parsed descriptions and bodies.


## 4c. Capability-map expansion (original, clean-room)

At the user's request, the catalog was expanded to cover the capability domains of a large
public reference list (harness/orchestration, agency rosters, spec-kit, ECC/superpowers/omc,
social/marketing, replica/founder/trading, design systems, animation/3D/video/audio, notes,
browser/sandbox, deep research). No repository was cloned; no upstream file, prompt, or code
was read into the packs or reproduced. Each pack was authored from the *abstract capability*
plus general practice.

- **Added:** 12 agents (frontend/backend/data/devops-sre/qa/product/ux-research/ml/marketing/
  social/video/motion), 30 skills (design system, a11y, responsive, motion, canvas/three/blender,
  ffmpeg/remotion/tone/whisper/rembg, obsidian/jsoncanvas/web-clipper, browser/sandbox, deep
  research/trends, social IG/LI/YT + repurpose, api/sql/observability/orchestration), 8 commands
  (/design /social /video /notes /research /market /infra /data), 5 workflows (design-to-code,
  social-campaign, video-pipeline, notes-capture, research-to-brief), 2 rules (content-and-ip,
  data-privacy), 2 scripts (check-host-tools, scan-secrets). Guardrails extended to 10 clauses.
- **Host-optional & legal:** media/3D/browser skills call host binaries only if present
  (`command -v`) and never vendor them; social packs are write-only (user publishes); trading
  is paper-default; content/IP rules forbid copying.
- **Copied:** none. **Cloned:** none. **Consulted:** the repo list as a capability map only.
- **Validation:** `validate-packs.mjs` -> 114 packs, all frontmatter+descriptions, 10 clauses;
  `scan-secrets.mjs` -> 0 secrets / 137 files; `check-host-tools.mjs` runs; `node test.mjs` green.

## 4d. Research-driven upgrade (repos read, original synthesis)

At the user's request the reference repos were actually downloaded (shallow-cloned 37
prompt/skill/agent repos into the gitignored `.research/`, and README-fetched 48 large
library repos) and read: SKILL.md and AGENTS.md across superpowers, ECC, ruflo,
oh-my-claudecode (OMC), gstack, spec-kit, impeccable, anthropics/skills, nextlevelbuilder
ui-ux, marketingskills, linkedin/instagram agent skills, remotion, browser-harness, agency-agents.
Patterns extracted (structure/ideas, not text): trigger-rich "use when / not for" descriptions;
XML-style agent cards (Role / Why / Success criteria / Constraints / Protocol / Output / Red flags /
Handoff); agent rosters with lanes; decision-gate framing; "when to activate"; validation discipline.

Applied as ORIGINAL content (no upstream text copied):
- +10 specialist agents: a11y-architect, performance-optimizer, silent-failure-hunter,
  type-design-analyzer, refactor-cleaner, build-error-resolver, spec-miner, harness-optimizer,
  agent-evaluator, seo-specialist (all with success-criteria/constraints/protocol/red-flags).
- +3 rules: testing, api-conventions, coding-style. +5 commands: /brainstorm /spec /a11y /perf /ship.
- +1 skill: red-flags (rationalization checkpoint). "When NOT to use / Red flags" added to the
  6 highest-traffic core skills.
- All new descriptions are trigger-rich for router quality.
- Catalog now 133 packs (37 agents, 59 skills, 20 commands, 10 workflows, 7 rules), 500K, 10 clauses.
- Validation: validate-packs OK; scan-secrets 0/137+; node test.mjs green; live API serves new bodies.
- **Copied from repos: none.** The cloned `.research/` trees were deleted after analysis.

## 5. Scans

Not applicable until code lands. Phase 7 of the plan requires similarity + secret scans before any tiny release.
