---
name: verify
description: Independently prove acceptance criteria with real test runs and scenario reproduction before sign-off.
---

# /verify — prove it works

**What it does**
- Runs the full relevant suite and reproduces the user scenario.
- Confirms the original failure no longer reproduces and no regressions.
- Signs off only with evidence for every criterion.

**CLI**
- `skeinlet verify`
- (MCP) load `verify-before-done`; run the suite.

**Steps**
1. Convert each acceptance criterion to a concrete check.
2. Run the full suite; paste command/exit/tail.
3. Reproduce the original scenario end to end.
4. Negative check + regression sweep.
5. Edge cases: empty, large, concurrent, unauthorized, malformed.
6. Sign off only if every criterion has evidence.

**Rules**
- Never pass on an unrun result.
- One green test is not the suite.
- Report flakiness; retry once and note it.

**Output**
`criteria[]`, `suite`, `regressions`, `verdict`.
