---
name: testing
description: Testing rules — test-first, prove with real runs, cover behavior not lines, fix flakes, and add a regression test for every bug.
---

# Testing rules (binding)

1. **Test-first.** Write the failing test before the code (Red → Green → Refactor). A test that never failed proved nothing.
2. **Prove, don't claim.** Never report "tests pass" without the command, exit code, and output tail. One green test is not the suite.
3. **Behavior, not lines.** Assert observable behavior and error paths; coverage % is a proxy, not a goal. Meaningful assertions only.
4. **Regression test for every bug.** The test must fail before the fix and pass after; cite both.
5. **Deterministic.** No sleeps for timing, no network/clock dependence in unit tests; isolate fixtures; clean up.
6. **Flakes are failures.** Retry once and log it; do not silently rerun until green or lower thresholds.
7. **Test pyramid.** Many fast unit tests, fewer integration, few e2e for critical flows.
8. **Failure paths.** Test errors, boundaries, authz, empty/large inputs — not only the happy path.
