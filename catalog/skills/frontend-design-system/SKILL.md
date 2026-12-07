---
name: frontend-design-system
description: Define and apply a coherent design system — tokens, primitives, spacing, type, and component states.
---

# Frontend Design System

## Procedure
1. **Tokens**: semantic color roles, spacing scale, radius, elevation, type scale; light/dark by reassigning the same tokens.
2. **Primitives**: button, input, card, table, badge, dialog — each with variants and all states.
3. **Composition**: build screens from primitives; no one-off styling.
4. **Consistency**: one spacing rhythm; one radius family; one type scale.
5. **Contrast**: verify AA; document token pairs.
6. **Motion**: define transition tokens (duration/easing); respect reduced motion.

## Rules
- Semantic token names, not literal colors.
- Every interactive primitive has focus/disabled/error states.
- No hardcoded hex in components.

## Output
Token block, primitive list, state matrix.

## Evidence
Contrast values and the state coverage table.
