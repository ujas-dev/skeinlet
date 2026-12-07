---
name: blender-pipeline
description: Automate Blender work via its CLI/headless mode when Blender is installed — model prep, render, and export.
---

# Blender Pipeline

## Procedure
1. Detect: `command -v blender`. If absent, report unavailability and stop.
2. Use `blender --background --python script.py` for headless automation.
3. Script: import/open, set render engine/samples, camera, output path, render/export (glTF/FBX).
4. Keep scripts idempotent; write outputs to a work dir, not the core tree.
5. Capture exit code and output tail.

## Rules
- Never vendor Blender; host-optional.
- Heavy renders: warn about time/resources; avoid runaway samples.

## Output
The Blender script + invocation + output artifacts.

## Evidence
`command -v blender`, the exact command, exit code, and output file list.
