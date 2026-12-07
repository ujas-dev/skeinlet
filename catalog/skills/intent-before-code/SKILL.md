---
name: intent-before-code
description: Confirm the intended behavior and acceptance criteria before writing any code; restate the goal and get agreement on ambiguity.
---

# Intent Before Code

## When to use
Before implementation on any ambiguous or consequential request.

## Procedure
1. Restate the goal in one sentence and the acceptance criteria as testable statements.
2. List explicit assumptions; mark each `observed`/`inferred`/`unknown`.
3. Identify ambiguity that would change the implementation; resolve the material ones (ask or pick a safe default and state it).
4. Confirm scope: files to touch, files out of scope, dependencies allowed.
5. Only then begin the TDD loop.

## Rules
- Do not start coding on an unstated assumption that could be wrong.
- Prefer a stated safe default over blocking on a low-stakes question.

## Output
`goal`, `acceptance[]`, `assumptions[]`, `scope`.
