---
name: packs
description: List, add, remove, enable, or disable packs (core + overlay) from the CLI or desktop UI.
---

# /packs — catalog management

**What it does**
- Lists core + overlay packs with kind/source/description.
- Adds/removes packs in the overlay; enables/disables packs at runtime.
- Reflects changes immediately (no restart for overlay writes).

**CLI**
- `skeinlet packs` — list.
- `skeinlet packs --add=kind:name --body=<content> [--desc=...]`
- `skeinlet packs --remove=kind:name`
- `skeinlet packs --enable=kind:name` / `--disable=kind:name`

**Steps**
1. List to inspect current packs and counts.
2. Add writes to the overlay with correct folder/extension.
3. Remove deletes the overlay file.
4. Enable/disable toggles index visibility for this process.
5. Verify with a re-list.

**Rules**
- Never edit the core catalog for user content.
- Disabling is non-destructive; never disable guardrails.
- Kinds: agent, skill, command, workflow, rule, guardrail, script.

**Output**
Current pack table and the result of the action.
