---
name: review
description: Review a diff against the task and standards, cite file:line evidence, and separate blockers from nits.
---

# /review — evidence-citing review

**What it does**
- Confirms the diff does exactly the approved task.
- Checks correctness, tests, security, performance, and conventions.
- Classifies findings and cites `path:line`.

**CLI**
- `skeinlet review` — review the working diff.
- (MCP) route as `VERIFY`; load `evidence-claims` + `evidence-pr`.

**Steps**
1. Confirm intent and scope of the diff.
2. Correctness: logic, edge cases, error paths, async/race.
3. Tests: real assertions covering behavior.
4. Security lens: input validation, authz, secrets, injection, SSRF.
5. Performance: only material issues (N+1, unbounded growth).
6. Classify: blocker / should-fix / nit with `path:line`.
7. Verdict: approve or request changes.

**Rules**
- Every finding cites `path:line` and the concrete failure.
- Do not block on taste; do not request unrelated refactors.
- If you cannot verify a claim, say so.

**Output**
`verdict`, `blockers[]`, `should_fix[]`, `nits[]`.
