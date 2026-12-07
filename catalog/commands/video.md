---
name: video
description: Plan and render video edits with host tools (ffmpeg/remotion) when available.
---

# /video — Plan and render video edits with host tools (ffmpeg/remotion) when available.

**What it does**
- Produces a story outline, cut list, captions, and export settings.
- Executes via ffmpeg/remotion only if installed; otherwise outputs the spec.

**Steps**
1. Confirm footage/target/length; write the story + hook.
2. Build the cut list and caption plan.
3. Detect host tools (`command -v ffmpeg` etc.).
4. Render with an explicit command; capture exit + tail (`video-ffmpeg`/`video-remotion`).
5. Verify duration/resolution; watch the output.

**Rules**
- Host-optional; never vendor binaries.
- License music/footage.

**Output**
Spec + rendered file(s) or spec-only if no host tool.
