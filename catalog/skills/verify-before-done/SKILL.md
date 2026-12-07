---
name: verify-before-done
description: Prove the work meets acceptance criteria by running the real tests and reproducing the scenario before claiming done.
---

# Verify Before Done

## Procedure
1. Re-read acceptance criteria; convert each to a concrete check.
2. Run the full relevant suite (not only the touched test); paste command/exit/tail.
3. Reproduce the original scenario end to end.
4. Negative check: original failure no longer reproduces; a guard prevents regression.
5. Regression sweep: adjacent tests/features still pass.
6. Sign off only when every criterion has evidence.

## Rules
- Never claim "passing" without running it.
- One green test is not the suite.
- Report flakiness honestly; retry once and note it.

## Evidence
Every command, exit code, and output tail used to decide.

## When NOT to use / Red flags
- Not a substitute for writing the tests in the first place.
- Red flag: claiming "all tests pass" after running one file.
- Red flag: passing a flaky test you did not fix.
- Red flag: reproducing a proxy instead of the user's actual scenario.
