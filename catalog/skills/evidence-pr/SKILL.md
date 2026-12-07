---
name: evidence-pr
description: Write a PR/commit body that states what changed, why, the tests run with results, and risks — evidence, not adjectives.
---

# Evidence Pr

## Template
1. **What** — one line summary.
2. **Why** — the problem/requirement.
3. **How** — approach in 2-4 bullets.
4. **Tests** — commands run + exit codes + relevant output tail.
5. **Risk / rollback** — what could break, how to revert.
6. **Screenshots/links** — if UI.

## Rules
- No claims without the supporting test output.
- Preserve identifiers/commands exactly.
- Keep it scannable.

## Output
The PR body in Markdown.
