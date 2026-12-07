---
name: component-api-design
description: Design clean, composable component APIs — props, slots/children, states, and defaults that are hard to misuse.
---

# Component Api Design

## Procedure
1. Define the component's job in one sentence.
2. Props: required vs optional with sensible defaults; controlled vs uncontrolled.
3. Composition: slots/children over boolean soup.
4. States: loading/empty/error/disabled as first-class props or variants.
5. A11y built in (roles, keyboard, labels), not bolted on.
6. Document usage with one minimal and one full example.

## Rules
- Prefer composition over configuration flags.
- Defaults should produce a usable component.
- No prop that silently does nothing.

## Output
API table (prop, type, default, purpose), states, examples.
