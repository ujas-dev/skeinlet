---
name: implement
description: Implement the approved task list with TDD, inside approved files, and report real test output.
---

# /implement — test-first build

**What it does**
- Executes an approved task list Red → Green → Refactor.
- Stays inside the approved files; no drive-by refactors or new deps.
- Reports every file touched and the real test output.

**CLI**
- `skeinlet implement` — run the current approved task list.
- `skeinlet implement --task=3` — run one numbered task.

**Steps**
1. Read each target file fully.
2. Red: failing test first; run; paste output.
3. Green: minimal code; run; paste output.
4. Refactor: tests still green; re-run.
5. Extend to sibling call paths sharing the defect class.
6. Report files, commands, exit codes, deviations.

**Rules**
- Failing test first; minimal code second.
- No new dependency without approval.
- Paste real output — never claim "tests pass" unrun.
- Stop and ask if a task needs work outside scope.

**Output**
Implementation report: `tasks_done`, `files_touched`, `tests`, `deviations`, `blockers`.
