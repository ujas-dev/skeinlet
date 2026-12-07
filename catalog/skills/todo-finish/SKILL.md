---
name: todo-finish
description: Track work in a ledger and drive it to done — no task marked complete until it is committed/pushed with evidence.
---

# Todo Finish

## Procedure
1. Maintain `todo.md` at repo root: In progress / Backlog / Done.
2. Move an item to Done only when committed/pushed (uncommitted work stays in progress).
3. Each Done item names the commit/evidence.
4. Before finishing, re-read the ledger and confirm every asked item is Done.
5. Report asked-vs-shipped as a table when the user asks "is it complete".

## Rules
- The ledger is the source of truth for remaining work.
- Do not claim done on intent.

## Output
Updated ledger + a done/remaining summary.
