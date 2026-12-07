---
name: spec
description: Write a complete, testable specification before implementation — problem, users, scope, acceptance, out-of-scope, risks.
---

# /spec — Write a complete, testable specification before implementation — problem, users, scope, acceptance, out-of-scope, risks.

**What it does**
- Produces a spec a planner can turn into tasks without guessing.
- Makes scope and non-goals explicit.

**Steps**
1. Problem: who hurts, how much, what outcome.
2. Users and JTBD; constraints.
3. Scope (MoSCoW) and explicit out-of-scope.
4. Acceptance criteria as testable statements (given/when/then).
5. Risks/unknowns and how to resolve them.
6. Hand to `/plan` for task breakdown.

**Rules**
- No acceptance criterion you cannot test.
- State assumptions and unknowns; do not invent requirements.
- Keep scope small enough to ship and learn.

**Output**
Spec (problem, users, scope, acceptance, out-of-scope, risks).
