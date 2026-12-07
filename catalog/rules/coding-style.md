---
name: coding-style
description: Coding style and structure — immutability, small focused files, clear names, explicit errors, no swallowed exceptions, and feature-oriented layout.
---

# Coding style rules (binding)

1. **Immutability by default.** Return new objects; avoid in-place mutation of shared state.
2. **Small and focused.** Functions < ~50 lines, files < ~800; one responsibility. Split rather than grow.
3. **Clear names.** Names say intent, not type. No abbreviations that obscure meaning.
4. **Explicit errors.** Handle at every level; never swallow; user-facing message + server-side context (no secrets).
5. **No deep nesting.** > 4 levels → extract; early returns over nested conditionals.
6. **Feature-oriented layout.** Organize by domain, high cohesion, low coupling.
7. **No magic values.** Named constants; no hardcoded secrets/paths.
8. **Match neighbours.** Follow the file's existing conventions before importing your own.
