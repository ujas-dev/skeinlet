---
name: icon-illustration
description: Choose and produce icons/illustrations consistently — style, stroke, sizing, and SVG accessibility.
---

# Icon Illustration

## Procedure
1. Pick one icon family/stroke style and stick to it.
2. Size from the token scale; align to the pixel grid.
3. Color via `currentColor` so icons inherit theme.
4. For illustrations, match line weight and palette.
5. Accessibility: decorative icons `aria-hidden`; meaningful icons get a label.

## Rules
- Do not vendor large icon runtimes in core; use inline SVG.
- No mixed icon families in one surface.

## Output
Icon set/style spec + accessible usage.
