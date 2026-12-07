---
name: video-remotion
description: Compose programmatic video with Remotion when installed — React scenes, props, and a render command.
---

# Video Remotion

## Procedure
1. Detect the host Remotion project/toolchain; if absent, output the scene spec only.
2. Define compositions: id, dimensions, fps, duration (frames).
3. Build components with `useCurrentFrame`/`interpolate`; keep animations deterministic.
4. Parameterize with props/schema for reuse.
5. Render: `npx remotion render <id> out.mp4`; capture exit + tail.
6. Verify duration/frames match intent.

## Rules
- Remotion is host-optional; never vendor its runtime in core.
- Keep scenes data-driven; no fake metrics in visuals.

## Output
Composition spec + component sketch + render command.

## Evidence
The render command, exit code, and output metadata.
