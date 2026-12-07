---
name: plan
description: Route a request and produce an executable, testable task plan with scope, risks, and a verification plan.
---

# /plan — spec to an executable task list

**What it does**
- Routes the full user text (`route_user_query` + `auto_orchestrate`).
- Produces acceptance criteria, an ordered task list, file scope, risks, and a verification plan.
- Stops before implementation; nothing is written to source.

**CLI**
- `skeinlet plan "<request>"`
- (MCP) call `route_user_query` then `auto_orchestrate` with the verbatim text.

**Steps**
1. Route the verbatim request; capture mode/workflow/packs.
2. Restate goal + acceptance criteria as testable statements.
3. Map files to create/modify and out-of-scope files.
4. Break into single-responsibility tasks with done-checks.
5. List risks and the exact verification commands.
6. Present the plan; wait for approval before `/implement`.

**Rules**
- No task without a runnable done-check.
- Flag new dependencies as needing approval.
- Do not start coding.

**Output**
`acceptance[]`, `tasks[]`, `risks`, `verify`, `out_of_scope`.
