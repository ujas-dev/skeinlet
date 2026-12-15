# skeinlet, marketing & SEO strategy

Open-source marketing plan for the skeinlet MCP harness. Goals: GitHub SEO, product-page ranking,
discoverability across MCP/AI tool directories, and community growth. All claims are evidence-based
(match the repo's "evidence over adjectives" rule); no em dashes in repo text.

## Positioning

One line: a zero-dependency MCP server that routes requests to the right packs, compresses context to
a token budget, and measures its own routing accuracy and token savings.

Differentiators (all measurable):
- Self-benchmarked: `node benchmarks/run.mjs` reports routing accuracy (~96%) and token savings
  (about 1,496 tokens per task vs 34,763 for the full catalog, 95.7% less), reproducible, not marketing.
- Zero dependencies: Node stdlib only, nothing to build, no npm required (release tarball works).
- Clean-room provenance: 133 original packs authored in-house; PROVENANCE.md + CLEAN-ROOM-POLICY.md.
- Local by default: binds 127.0.0.1, same-origin CORS only, optional SKEINLET_TOKEN.
- Desktop control deck: single-file `/ui` with 15 views (overview, metrics, playground, evolve,
  catalog, traces, doctor, logs, config, …).

Target audience: LLM coding agent users (Claude Code, Cursor, Continue, Copilot, Windsurf, Codex,
Hermes, OpenCode) who hit context limits and want a local, measurable harness rather than a prompt
folder.

## GitHub SEO (done / in progress)

- Repository description: keyword-rich, names MCP, LLM coding agents, routing, compression, token
  savings, 27 tools, 133 packs, MIT.
- Homepage URL set to https://ujas-dev.github.io/skeinlet/
- Topics: ai-agents, claude-code, context-engineering, cursor, developer-tools, llm, mcp,
  model-context-protocol, token-optimization, zero-dependency, ai-coding-assistant,
  context-compression, local-mcp-server, mcp-server
- Release v0.1.0 published with `skeinlet-0.1.0.tgz` asset and release notes.
- README optimized: badge row (CI, release, license, stars, forks, issues, PRs, Node), measured
  results table, quickstart, MCP client JSON snippet, verified-client list, architecture, security,
  community, license/provenance, star call-to-action.
- Discussions enabled, wiki disabled, issue templates (bug, feature, config), pull request template,
  Dependabot weekly grouped CI label, conventional-commit guidance.

## Product page ranking (site: ujas-dev.github.io/skeinlet)

Every page has: title, meta description, meta keywords, robots index/follow, canonical URL,
theme-color, Open Graph (type/site/title/description/url/image 1200x630/alt/locale), Twitter card
summary_large_image, JSON-LD (WebSite + SoftwareApplication + BreadcrumbList), favicon +
apple-touch-icon, share + zoom toolkits. robots.txt and sitemap.xml present; `scripts/check-site.mjs`
gates regressions in CI.

Product pages: Overview, Features, Benchmarks, Compare, Docs, CLI, Security, FAQ. The Compare page
gives an honest dimension-by-dimension table vs. prompt-pack repos, generic MCP servers, and manual
context, captures "skeinlet vs" search traffic. Benchmarks page publishes the methodology and raw
numbers, captures "MCP benchmark" and "context compression" search traffic.

Bug fixed in this session: root index.html had a broken Security nav link
(`href="docs/security.html">` missing its opening `<a>`), now `<a href="docs/security.html">Security</a>`.

## Discoverability

- npm: package.json is publishable (publishConfig.access=public, files allow-list, 112 kB tarball);
  publishing to npm is a backlog item (todo.md).
- MCP registry: skeinlet searched and cleared (0 existing entries); submit to
  registry.modelcontextprotocol.io at launch.
- Directories: list on Awesome MCP servers, MCP client community lists, and LLM coding agent
  tool directories (Cursor, Claude Code, Continue, Windsurf).
- Cross-posts: release announcement on relevant dev communities; link from the site and README.

## Community growth

- Contributing guide with clean-room, zero-dependency, evidence rules and pre-PR gates
  (validate-packs, scan-secrets, test, benchmarks).
- Code of Conduct, Security policy (private vulnerability reporting), Provenance policy, Changelog.
- 30/60/90: weeks 1-4 harden gates + first external contributor; weeks 5-8 publish npm + MCP registry
  + first community pack in overlay; weeks 9-12 documented adopters + case-study benchmarks.

## Metrics to track

- GitHub: stars, forks, issues, PRs, contributors, release downloads.
- Site: Pages visitors, referrers, benchmark page visits, `?run=1` deep-link usage.
- Downloads: release tarball, npm (once published).
- Community: packs added to overlay, issues closed, PRs merged, repeat contributors.
