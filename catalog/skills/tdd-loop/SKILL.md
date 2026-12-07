---
name: tdd-loop
description: Enforce Red-Green-Refactor: a failing test first, minimal code to pass, then refactor with tests green.
---

# Tdd Loop

## Procedure
1. **Red** — write the smallest test that fails for the right reason; run it; paste failing output.
2. **Green** — write the minimal code to pass; run; paste passing output.
3. **Refactor** — improve structure with tests still green; re-run.
4. Extend coverage to sibling call paths that share the defect class.
5. Report files touched and real test output.

## Rules
- Never write production code without a failing test first (except throwaway spikes you delete).
- One behavior per test; assertions must be meaningful, not just "runs".
- No dependency additions without approval.

## Evidence
The `test` command, exit code, and output tail for each cycle.

## When NOT to use / Red flags
- Not for throwaway spikes (delete them) or pure docs/config one-liners.
- Red flag: writing production code before a failing test.
- Red flag: a test that only asserts "it runs" or matches a snapshot you updated to pass.
- Red flag: changing the test to make it green when the behavior is wrong.
