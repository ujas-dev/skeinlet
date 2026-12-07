---
name: accessibility-audit
description: Audit a UI for WCAG issues — contrast, keyboard, semantics, labels, focus, and motion — with located fixes.
---

# Accessibility Audit

## Procedure
1. **Semantics**: headings order, landmarks, roles; no div-buttons.
2. **Keyboard**: tab path, visible focus, no traps; Enter/Space activate.
3. **Labels**: every input has a label; buttons have accessible names; images have alt.
4. **Contrast**: text and UI controls ≥ AA (4.5:1 text, 3:1 large/UI).
5. **Motion**: respect prefers-reduced-motion; no seizure-inducing flashing.
6. **Forms**: errors announced, instructions associated.

## Rules
- Cite the element and the failing check.
- Provide the concrete fix (attribute/snippet), not just "improve a11y".

## Output
`findings[]` (issue, location, WCAG ref, fix), `verdict`.
