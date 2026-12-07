---
name: design-tokens
description: Define a semantic design-token set (color, spacing, radius, type) as the single source of truth for a UI.
---

# Design Tokens

## Procedure
1. Colors by role: `--bg`, `--panel`, `--card`, `--border`, `--text`, `--muted`, `--accent`, `--ok`, `--warn`, `--danger`.
2. Spacing scale (4/8/12/16/24/32), radius scale, type scale (size/weight/leading).
3. Provide a light and dark variant by reassigning the same semantic tokens.
4. Ensure contrast ≥ WCAG AA for text and interactive elements.
5. Reference tokens everywhere; no hardcoded hex in components.

## Rules
- Semantic names, not literal ("accent" not "blue").
- One source of truth; components consume tokens.

## Output
The token block plus contrast notes.
