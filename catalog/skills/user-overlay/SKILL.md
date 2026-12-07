---
name: user-overlay
description: Add or change user packs in the overlay directory only, leaving the core catalog untouched, and make them take effect immediately.
---

# User Overlay

## Procedure
1. Identify the overlay path (`OVERLAY_DIR` or `~/.skeinlet/overlay`).
2. Use `overlay_add` / `pack_add` to write a pack (agent/skill/command/workflow/rule/guardrail/script).
3. Skills go to `overlay/skills/<name>/SKILL.md`; others to their folder with correct extension.
4. Confirm it appears via `list_packs` (overlay source).
5. Never edit the core catalog for user content.

## Rules
- Overlay only; core stays pristine.
- Overlay cannot override guardrails.
- Validate frontmatter `name`/`description`.

## Evidence
The written path and a `list_packs` re-read showing the pack with `source: overlay`.
