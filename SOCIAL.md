# skeinlet, social media content pack (launch-ready)

Ready-to-post copy for LinkedIn, Facebook, X (Twitter), and YouTube.
All URLs verified live (200). Numbers match README/benchmarks exactly.
Adjust handle/tagging to your accounts before posting.

- Site: https://ujas-dev.github.io/skeinlet/
- Repo: https://github.com/ujas-dev/skeinlet
- Release tarball (v0.1.0): https://github.com/ujas-dev/skeinlet/releases/tag/v0.1.0

## Before you post (2-minute checklist, do these first)

- [ ] **Publish to npm**, currently `npm view skeinlet` → 404. Until then, do NOT
      say "npx skeinlet" anywhere. The install-from-clone / release-tarball path works.
- [ ] **File your first issues**, the repo currently has **0 issues**. The
      `good first issue` label exists, but there is nothing labeled yet. Forks need
      a reason to exist: file ~10 scoped issues (see "Seed issues" below) BEFORE posting.
- [ ] **Record the demo**, 60–90s screen recording (see YouTube section). LinkedIn
      and X both reward native video/document posts over bare link posts by a wide margin.

## The 48-hour launch sequence (order matters)

GitHub Trending rewards velocity across channels in the same 24–48h window.
A burst beats the same total spread over weeks. Do all of these close together:

| Hour | Channel | Post | Why |
|---|---|---|---|
| 0 | X | 4-tweet thread (below) + demo video | X converts to stars best |
| 1 | LinkedIn | Native video (or document carousel) + link in **first comment** | Link posts are LinkedIn's weakest format |
| 8–9am ET | Hacker News | `Show HN: skeinlet, a zero-dependency MCP harness that measures itself` | HN is the #1 star engine (avg +121 stars/24h for successful AI-tool launches) |
| Same day | Product Hunt | Launch listing (repo link + demo GIF) | Day-traffic spike |
| Same week | Reddit | 2–3 subreddits you genuinely participate in (r/LocalLLaMA, r/ClaudeAI, r/cursor) | Only post where you're already a member |
| Day 2–3 | Facebook + YouTube | Posts below | Backfill reach, catch stragglers |

Reply to every comment within the first hours. Fast replies convert to stars.

---

## LinkedIn (post the video/document; NEVER lead with a bare link)

**Format:** native video (60–90s demo) or document carousel (3–5 slides:
problem → benchmark numbers → install). Put the repo/site link in the
**first comment**, not the post body, LinkedIn suppresses external links in posts.

> **I built a tiny MCP harness that measures itself, and it cut per-task context by 95.7%.**
>
> Most AI agent tooling either dumps your entire prompt pack into context or
> ships a thin tool server with no proof of anything. I wanted the opposite:
> a local, zero-dependency server that (1) routes a request to the right packs,
> (2) compresses context to a token budget, and (3) shows me hard numbers.
>
> That's **skeinlet**, open source, MIT, Node stdlib only.
>
> Measured on its own catalog (run the benchmark yourself):
> • 1,496 tokens per task instead of 34,763 for the whole catalog (95.7% less)
> • 45% less than a plan that loads every pack it suggests
> • 26/26 routing accuracy on the development sets, and 75% on the first untuned probe
>
> 133 original clean-room packs (37 agents · 59 skills · 20 commands · 10
> workflows · 7 rules + guardrails), 27 typed MCP tools, a single-file desktop
> control deck, and safe client registration for Hermes, OpenCode, Cursor,
> Claude Code, Continue, Copilot, Windsurf and Codex, it merges config without
> ever overwriting your keys.
>
> 👉 **Try it (first comment has the links):** site, repo, and v0.1.0 release tarball.
>
> If you try it: I'm genuinely interested in honest feedback, what worked,
> what broke, what's missing. And if you want to contribute, there are
> labeled starter issues in the repo. All contributions welcome.
>
> #MCP #AIAgents #LLM #DeveloperTools #OpenSource #ContextEngineering #ClaudeCode #Cursor

**First comment (paste immediately after posting):**
> Links: site https://ujas-dev.github.io/skeinlet/ · repo https://github.com/ujas-dev/skeinlet · release https://github.com/ujas-dev/skeinlet/releases/tag/v0.1.0
> Benchmark section: https://ujas-dev.github.io/skeinlet/#benchmarks, run `node benchmarks/run.mjs` yourself, numbers are measured not hardcoded.

---

## Facebook (shorter, community tone)

Ever wish your AI coding agent would stop loading your ENTIRE prompt library
into context every time? 😅

I built skeinlet, a small, free, open-source MCP server that:
✅ Routes your request to the right skill/workflow first
✅ Loads only the packs a task needs (95.7% less context per task, measured)
✅ Has a guardrail check (allow / confirm / deny) before risky actions
✅ Benchmarks itself so the numbers are proof, not marketing

133 original packs, 27 tools, zero npm dependencies, just Node.

👉 Try it: https://ujas-dev.github.io/skeinlet/
👉 GitHub: https://github.com/ujas-dev/skeinlet

Honest feedback welcome, tell me what works, what's broken, what's missing.
Contributors welcome too! 🙏

#OpenSource #AI #MCP #LLM #DeveloperTools

---

## X / Twitter (4-tweet thread)

**1/4** I built skeinlet: a local, zero-dependency MCP harness for coding agents.
It routes requests, compresses context to a token budget, enforces guardrails, and measures itself. 27 tools · 133 packs · MIT 🧵

**2/4** Why? Most agent setups either dump every skill into context (expensive) or ship a thin tool server with no proof. skeinlet index-first → load only what you need.
Benchmark (run it yourself):
• 1,496 tokens per task, not 34,763 (95.7% less)
• 45% less than planning with all 8 suggested packs
• 26/26 on the dev sets, 75% on the first untuned probe

**3/4** Extras: desktop control deck (15 views), safe client registration for Hermes/OpenCode/Cursor/Claude Code/Copilot/Codex, merges config, never overwrites your keys. Self-improvement: propose a skill from traces, you gate it.

**4/4** Try it (1 min): https://ujas-dev.github.io/skeinlet/
Repo: https://github.com/ujas-dev/skeinlet
Honest feedback + contributors very welcome 🙏
#MCP #AIAgents #LLM #OpenSource

*Attach the 60–90s demo video to tweet 1. Without video, this thread underperforms.*

---

## YouTube (description + pinned comment)

### Title options (pick one)
- skeinlet in 3 minutes: the MCP harness that measures itself (95.7% less context per task)
- I stopped dumping my whole prompt library into context, here's the harness I built

### Description

skeinlet is a local, zero-dependency MCP (Model Context Protocol) server for LLM coding agents. Instead of loading everything, it:
• routes your request to a mode/workflow + the exact packs to load
• loads only the packs a task needs (1,496 tokens instead of 34,763)
• enforces guardrails (allow/confirm/deny)
• benchmarks itself: 95.7% less context per task, 45% less than a plan that loads everything

Works with Hermes, OpenCode, Cursor, Claude Code, Continue, Copilot, Windsurf and Codex. MIT licensed, Node stdlib only, no npm dependencies.

Timestamps:
0:00 The problem (context bloat)
0:45 What skeinlet does
1:30 Live demo: routing + compression + playground
2:30 The benchmark (run it yourself)
3:15 When it's NOT a fit (honest limits)

Site: https://ujas-dev.github.io/skeinlet/
GitHub: https://github.com/ujas-dev/skeinlet

Tried it? I'd love honest feedback, what worked, what broke, what's missing. Contributors welcome: starter issues are labeled in the repo.

#MCP #AIAgents #LLM #OpenSource #DeveloperTools #ClaudeCode #Cursor

### Pinned comment
Tried skeinlet? Drop your honest take below, what worked, what broke, what's missing. If you want to contribute, start with a labeled starter issue in the repo (link in the description). Feedback and PRs both welcome! 🙏

---

## Seed issues to file BEFORE posting (so contributors land somewhere)

The repo has the `good first issue` label but zero labeled issues. Forks stay at
0 without something to pick up. File ~10 scoped, beginner-friendly issues first, e.g.:

1. `good first issue` + `documentation`, Fix a typo / improve a README section
2. `good first issue`, Add a YAML example pack (agent or rule) to `catalog/`
3. `good first issue`, Translate README intro to [language]
4. `good first issue`, Add a screenshot to the docs gallery section
5. `enhancement`, `skeinlet demo` interactive first-run tour
6. `enhancement`, `skeinlet bench --history` trend sparkline + badge JSON
7. `enhancement`, Shell completions generator (bash/zsh/fish/powershell)
8. `enhancement`, UI budget slider (compress_context live preview)
9. `question`, "Show your harness setup" discussion thread (seed the conversation)
10. `documentation`, Windows/WSL install walkthrough with screenshots

Each needs: what/why/how/verification steps (the template already asks for these).

## Contributing / feedback CTA (reuse everywhere)

**Want to contribute or give feedback? You're welcome.**
- Starter issues: https://github.com/ujas-dev/skeinlet/issues (filter `good first issue`)
- Contributor guide: repo `CONTRIBUTING.md`
- Honest feedback: open an issue or reply on the post, what worked, what broke, what's missing.
- No spam / no automated posting: contributions are reviewed by a human maintainer.

## Posting checklist

- [ ] npm published (`npm view skeinlet` returns a version), or remove any npm claims
- [ ] ≥10 issues filed, several labeled `good first issue`
- [ ] 60–90s demo recorded (native video for LinkedIn/X, full video for YouTube)
- [ ] Attach `docs/assets/og-cover.png` (LinkedIn/Facebook) or demo video (X/LinkedIn)
- [ ] Tag only clients you actually tested (don't claim untested ones)
- [ ] Link the benchmark section: https://ujas-dev.github.io/skeinlet/#benchmarks
- [ ] LinkedIn: link in first comment, NOT in post body
- [ ] Reply to every comment within hours on launch day; pin the feedback CTA


---

## Video voiceover script (Saturday launch)

Read it out loud once before recording. Timestamps match the YouTube description.
Aim for a calm, conversational pace. Pauses are marked [pause]. On-screen cues are in [brackets].
Total length: about 3 minutes 30 seconds.

**0:00 The problem** [screen: a long prompt overflowing a context window]

If you use an AI coding agent, you have probably hit this. You keep adding skills and prompts so it does the job right, and then every request drags your entire prompt library into context. It gets slow, it gets expensive, and half of what you sent was never relevant.

**0:45 What skeinlet does** [screen: the GitHub Page hero, then the terminal]

So I built skeinlet. It is a small MCP server that runs on your own machine. No npm packages, just Node. Instead of loading everything, it does three things. It routes your request to the right workflow and the exact packs you need. It compresses the rest down to a token budget you set. And it checks a set of guardrails before anything risky, returning allow, confirm, or deny.

**1:30 Live demo** [screen: terminal, then the /ui playground]

Let me show you. I start the server. [type: skeinlet start] The dashboard comes up at localhost, port 9999. In the playground I paste a real request. [paste a query] It comes back with a mode, a workflow, and the specific packs to load. Not the whole catalog. Just what this task needs. Then compress_context shrinks that down to fit the budget.

**2:30 The benchmark** [screen: benchmarks/run.mjs output]

And it measures itself, so you do not have to take my word for it. Run node benchmarks/run.mjs and you get the numbers on your own machine. A task costs about seventeen hundred tokens here, against thirty four thousand for the whole catalog. That is ninety five point seven percent less. And it is forty five percent less than a plan that loads every pack it suggests. Routing matched the expected mode on both development sets, and seventy five percent on the first probe I had not tuned against, which is the honest expectation. These are measured every run, not hardcoded.

**3:15 When it is not a fit** [screen: back to the page]

Honest limits. This is a local, single user server. It is not a hosted multi tenant service, and the control deck is a browser page, not a native app. If that is what you need, this is probably not it.

**3:30 Close** [screen: repo URL and the good first issue list]

If it is what you need, the repo is on screen. It is MIT licensed, and I would genuinely like to hear what works, what breaks, and what is missing. There are starter issues labeled if you want to contribute. Thanks for watching.

### Short cut (60 to 90 seconds, for LinkedIn and X)

Use only the 0:45, 1:30, and 2:30 beats, then end on the repo URL. Drop the problem intro and the limits section. Target about 75 seconds.
