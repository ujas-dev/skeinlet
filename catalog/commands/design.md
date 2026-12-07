---
name: design
description: Turn a design brief or Figma handoff into a token-based, accessible, responsive UI spec and build.
---

# /design — Turn a design brief or Figma handoff into a token-based, accessible, responsive UI spec and build.

**What it does**
- Extracts tokens/components/states from a design and produces an implementation spec.
- Builds the UI with all states and accessibility; verifies contrast and responsiveness.

**Steps**
1. Get the design/creation brief; define tokens (`frontend-design-system`).
2. Inventory components and states; resolve missing states.
3. Build primitives then compose; mobile-first responsive (`responsive-layout`).
4. Audit accessibility (`accessibility-audit`).
5. Verify: contrast, keyboard, no horizontal overflow.

**Rules**
- Real data, real states; no lorem shipped.
- No vendored UI kits in core.
- Respect right to assets.

**Output**
Spec + build + a11y/contrast report.
