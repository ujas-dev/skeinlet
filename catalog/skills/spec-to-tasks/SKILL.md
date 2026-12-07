---
name: spec-to-tasks
description: Convert an approved spec into an ordered, testable task list with file scope, done-checks, and risks.
---

# Spec To Tasks

## Procedure
1. Turn each acceptance criterion into given/when/then tests.
2. Map files to create/modify; list out-of-scope files.
3. Break work into single-responsibility tasks, ordered by dependency.
4. For each task: intent, files, approach, test, done-check.
5. List risks (migration, data loss, perf, security, rollback) and the verification commands.

## Rules
- No task without a runnable done-check.
- Keep tasks independently reviewable.

## Output
`acceptance[]`, `tasks[]` (id, intent, files, approach, test, done), `risks`, `verify`, `out_of_scope`.
