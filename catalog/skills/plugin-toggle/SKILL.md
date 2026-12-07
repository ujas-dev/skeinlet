---
name: plugin-toggle
description: Enable or disable packs/plugins at runtime and persist the choice, so capabilities can be turned on/off without editing code.
---

# Plugin Toggle

## Procedure
1. Use `pack_disable`/`pack_enable` (or the UI toggles) to hide/show a pack from the index this process.
2. Understand disabled packs are filtered out of listings, not flagged.
3. To persist across restarts, set `DISABLED_PACKS` (env) or the config file.
4. Confirm the effect: `list_packs` / `/api/packs` no longer (or again) shows the name.

## Rules
- Disabling is non-destructive (the body stays on disk).
- Never disable guardrails.

## Evidence
Before/after `list_packs` showing the name toggled.
