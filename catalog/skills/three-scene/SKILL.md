---
name: three-scene
description: Build a three.js scene — camera, lights, geometry, controls, and performance budget — host-library optional.
---

# Three Scene

## Procedure
1. Scene, PerspectiveCamera, WebGLRenderer (size + DPR capped at 2).
2. Lights: ambient + directional/key; shadows only if needed.
3. Geometry/materials: reuse, dispose on teardown.
4. Controls: OrbitControls-like; constrain movement.
5. Animation loop with delta time; pause when tab hidden.
6. Performance: instancing for many objects, LOD, texture size limits.

## Rules
- three.js is a host/optional dependency; do not vendor it in core.
- Dispose geometries/materials/textures.
- Respect reduced motion for auto-rotation.

## Output
Scene skeleton + asset list + perf budget.

## Evidence
Object/texture counts and the frame-time note.
