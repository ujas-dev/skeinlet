---
name: route-and-plan
description: First tool call for any non-trivial request — route the full user text through the MCP router and load only the named packs.
---

# Route And Plan

## When to use
Every non-trivial request, before any file read or edit. Skip only for a trivial fact or yes/no.

## Procedure
1. Call `route_user_query` with the user's **full, verbatim text** — never trim, summarize, or drop clauses.
2. Read the returned `mode` (`SOLO`/`FIX`/`VERIFY`/`PIPELINE`), `workflow`, and suggested packs.
3. Call `auto_orchestrate` with the same text to get `agents`, `required_skills`, and `suggested` packs.
4. Load only the selected pack bodies via `get_pack(kind, name)` — never invent a pack or agent name.
5. If the plan spans many packs, call `compress_context` first and load bodies lazily.
6. Execute the workflow; stop only at genuine approval gates.

## Rules
- The routed text must include every clause the user gave; the router echoes it back as `verbatim` — compare.
- One routing call per request; do not re-route mid-task unless the goal changes.
- Trivial requests (a fact, a yes/no) may skip routing.

## Evidence to report
The `mode`, chosen `workflow`, and the exact pack names loaded.

## When NOT to use / Red flags
- Do not route a trivial fact or yes/no question; answer it.
- Do not re-route mid-task because you got stuck — that hides the real failure.
- Do not drop clauses to make routing "cleaner"; the verbatim text is the contract.
- Red flag: inventing a pack/agent name the router did not return.
