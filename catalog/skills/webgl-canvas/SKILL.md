---
name: webgl-canvas
description: Build performant canvas/WebGL visuals — setup, render loop, DPR, resize, and cleanup.
---

# Webgl Canvas

## Procedure
1. Set canvas size in device pixels (`width = clientWidth * dpr`).
2. Choose 2D context or WebGL; for WebGL, handle context loss.
3. Render loop with `requestAnimationFrame`; pause when hidden.
4. Resize: recompute size and redraw; debounce.
5. Clean up (cancel RAF, release GL resources) on teardown.
6. Cap work: limit particles/draw calls; measure frame time.

## Rules
- No unbounded loops; respect reduced motion.
- Handle high-DPI without blur.

## Output
Canvas setup + loop + resize/cleanup plan.

## Evidence
Frame-time/FPS note and DPR handling.
