---
name: motion-guidelines
description: Define purposeful motion — durations, easing, choreography, and a reduced-motion fallback.
---

# Motion Guidelines

## Procedure
1. Assign motion a job (state change, attention, continuity).
2. Durations: UI 120-300ms; larger surfaces longer; stagger sequences.
3. Easing: ease-out for entrances, ease-in for exits; avoid linear for UI.
4. Choreograph entrance/exit and interruption.
5. Provide `@media (prefers-reduced-motion: reduce)` fallback.
6. Measure FPS; animate transform/opacity only.

## Rules
- No decorative motion that blocks tasks.
- Every animation has a reduced-motion path.

## Output
Motion spec table (element, trigger, duration, easing) + fallback.
