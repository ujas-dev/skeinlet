---
name: responsive-layout
description: Build fluid, responsive layouts with a token-based spacing/grid system and tested breakpoints.
---

# Responsive Layout

## Procedure
1. Choose a layout model (flow, grid, flex) that matches content.
2. Define breakpoints from the token scale; mobile-first.
3. Use fluid sizing (clamp/minmax) for type and containers.
4. Handle content overflow: long words, wide tables, images.
5. Test at narrow, mid, wide; verify no horizontal scroll.
6. Ensure touch targets ≥ 44px.

## Rules
- No fixed pixel widths that break on small screens.
- Content-driven breakpoints, not device names.

## Output
Layout spec + breakpoint list + overflow strategy.

## Evidence
Dimensions tested and a no-horizontal-overflow check.
