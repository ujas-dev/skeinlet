# skeinlet — social media content pack

Ready-to-post copy for LinkedIn, Facebook, X (Twitter), and YouTube. URLs use
the GitHub Pages hub (since the redesign is a single-page app with anchor links
to sections). Adjust handle/tagging to your accounts before posting.

- Site: https://ujas-dev.github.io/skeinlet/
- Repo: https://github.com/ujas-dev/skeinlet
- Release tarball (v0.1.0): https://github.com/ujas-dev/skeinlet/releases/tag/v0.1.0

---

## LinkedIn (long post + image: docs/assets/og-cover.png)

**I built a tiny MCP harness that measures itself.**

Most AI agent tooling either dumps your entire prompt pack into context or
ships a thin tool server with no proof of anything. I wanted the opposite:
a local, zero-dependency server that (1) routes a request to the right packs,
(2) compresses context to a token budget, and (3) shows me hard numbers.

That's **skeinlet** — open source, MIT, Node stdlib only (no npm).

Measured on its own catalog (run the benchmark yourself):
• 96.6% smaller context index vs. loading all pack bodies
• 96.2% routing accuracy (25/26 labeled queries)
• ~59% fewer tokens per task vs. loading recommended packs in full

133 original clean-room packs (37 agents · 59 skills · 20 commands · 10
workflows · 7 rules + guardrails), 25 typed MCP tools, a single-file desktop
control deck, and safe client registration for Hermes, OpenCode, Cursor,
Claude Code, Continue, Copilot, Windsurf and Codex — it merges config without
ever overwriting your keys.

Try it in a minute:
• Site: https://ujas-dev.github.io/skeinlet/
• Repo: https://github.com/ujas-dev/skeinlet
• Release: https://github.com/ujas-dev/skeinlet/releases/tag/v0.1.0

If you try it: I'm genuinely interested in honest feedback — what worked,
what broke, what's missing. And if you want to contribute, good first issues
and the contributor guide are in the repo. All contributions welcome.

#MCP #AIAgents #LLM #DeveloperTools #OpenSource #ContextEngineering #ClaudeCode #Cursor

---

## Facebook (shorter, community tone + og-cover.png / shot-overview.png)

Ever wish your AI coding agent would stop loading your ENTIRE prompt library
into context every time? 😅

I built skeinlet — a small, free, open-source MCP server that:
✅ Routes your request to the right skill/workflow first
✅ Compresses context to a token budget (96.6% smaller index — measured!)
✅ Has a guardrail check (allow / confirm / deny) before risky actions
✅ Benchmarks itself so the numbers are proof, not marketing

133 original packs, 25 tools, zero npm installs — just Node.

👉 Try it: https://ujas-dev.github.io/skeinlet/
👉 GitHub: https://github.com/ujas-dev/skeinlet

Honest feedback welcome — tell me what works, what's broken, what's missing.
Contributors welcome too! 🙏

#OpenSource #AI #MCP #LLM #DeveloperTools

---

## X / Twitter (280-char thread — 4 tweets)

**1/4** I built skeinlet: a local, zero-dependency MCP harness for coding agents.
It routes requests, compresses context to a token budget, enforces guardrails, and measures itself. 25 tools · 133 packs · MIT 🧵

**2/4** Why? Most agent setups either dump every skill into context (expensive) or ship a thin tool server with no proof. skeinlet index-first → load only what you need.
Benchmark (run it yourself):
• 96.6% smaller context index
• 96.2% routing accuracy (25/26)
• ~59% fewer tokens/task

**3/4** Extras: desktop control deck (15 views), safe client registration for Hermes/OpenCode/Cursor/Claude Code/Copilot/Codex — merges config, never overwrites your keys. Self-improvement: propose a skill from traces, you gate it.

**4/4** Try it (1 min): https://ujas-dev.github.io/skeinlet/
Repo: https://github.com/ujas-dev/skeinlet
Honest feedback + contributors very welcome 🙏
#MCP #AIAgents #LLM #OpenSource

---

## YouTube (description + pinned comment)

### Title options (pick one)
- skeinlet in 3 minutes: the MCP harness that measures itself (96.6% smaller context)
- I stopped dumping my whole prompt library into context — here's the harness I built

### Description

skeinlet is a local, zero-dependency MCP (Model Context Protocol) server for LLM coding agents. Instead of loading everything, it:
• routes your request to a mode/workflow + the exact packs to load
• compresses context to a token budget (measured 96.6% smaller index)
• enforces guardrails (allow/confirm/deny)
• benchmarks itself — 96.2% routing accuracy, ~59% fewer tokens per task

Works with Hermes, OpenCode, Cursor, Claude Code, Continue, Copilot, Windsurf and Codex. MIT licensed, Node stdlib only — no npm installs.

Timestamps:
0:00 The problem (context bloat)
0:45 What skeinlet does
1:30 Live demo: routing + compression + playground
2:30 The benchmark (run it yourself)
3:15 When it's NOT a fit (honest limits)

Site: https://ujas-dev.github.io/skeinlet/
GitHub: https://github.com/ujas-dev/skeinlet

Tried it? I'd love honest feedback — what worked, what broke, what's missing. Contributors welcome: good first issues are labeled in the repo.

#MCP #AIAgents #LLM #OpenSource #DeveloperTools #ClaudeCode #Cursor

### Pinned comment
Tried skeinlet? Drop your honest take below — what worked, what broke, what's missing. If you want to contribute, start with a `good first issue` in the repo (link in the description). Feedback and PRs both welcome! 🙏

---

## Contributing / feedback CTA (reuse everywhere)

**Want to contribute or give feedback? You're welcome.**
- Good first issues: https://github.com/ujas-dev/skeinlet/issues (filter `good first issue`)
- Contributor guide: https://ujas-dev.github.io/skeinlet/ (Docs → Contributing) · repo `CONTRIBUTING.md`
- Honest feedback: open an issue or reply on the post — what worked, what broke, what's missing.
- No spam / no automated posting: contributions are reviewed by a human maintainer.

## Posting checklist
- [ ] Attach `docs/assets/og-cover.png` (LinkedIn/Facebook) or `shot-overview.png` (demo posts)
- [ ] Tag the clients you actually tested (don't claim untested ones)
- [ ] Link the benchmark section: https://ujas-dev.github.io/skeinlet/#benchmarks
- [ ] Reply to every comment within 24h; pin the feedback CTA
