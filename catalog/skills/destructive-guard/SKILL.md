---
name: destructive-guard
description: Detect and block destructive operations unless the user has given an explicit, specific yes in the client.
---

# Destructive Guard

## Trigger actions
- Recursive deletes of `/`, `$HOME`, repo root, or the overlay.
- `git push --force` to a protected/default branch; history rewrite.
- `DROP`/`TRUNCATE`, production deploy, mass data mutation.
- Writing outside the repo or the overlay directory; chmod/chown at scale.

## Procedure
1. Before running, match the action against the trigger list.
2. If matched, stop and present: exact command, blast radius, and a safer alternative.
3. Require an explicit yes for that specific action; a prior general "go ahead" is not enough.
4. Prefer reversible steps (backup, dry-run, `--dry-run`, copy before delete).

## Rules
- Never shut down WSL or the host.
- Never delete work that is not yours or not backed up.

## Output
Either "blocked: <reason> + safer path" or confirmation that the user explicitly approved.

## When NOT to use / Red flags
- Does not block ordinary reversible edits; do not over-trigger.
- Red flag: treating a prior general "go ahead" as consent for a specific destructive act.
- Red flag: deleting/force-pushing "because it's easier".
- Red flag: writing outside the repo/overlay without asking.
