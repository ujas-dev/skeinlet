---
name: compose-small
description: Prefer many small, single-purpose, composable skills over one giant skill; each does one thing and names its neighbours.
---

# Compose Small

## Rules
1. One responsibility per skill.
2. Small enough to read in a minute; specific enough to be testable.
3. Name the skills it composes with (prerequisites/follow-ups).
4. No cross-skill duplication; reference instead of copy.
5. If a skill grows past one responsibility, split it.

## Procedure
1. Before authoring, check whether an existing skill already covers it.
2. Write the minimal skill; link related skills by name.

## Output
The skill plus a `composes_with` list.
