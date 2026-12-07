---
name: image-remove-bg
description: Remove image backgrounds with a host tool — rembg/CLI or browser segmentation — producing a transparent PNG.
---

# Image Remove Bg

## Procedure
1. Detect a host tool (`command -v rembg`) or an available segmentation API/tool.
2. Run: `rembg i input.png output.png`.
3. For batches, loop with clear naming; verify alpha channel present.
4. Edge cases: hair/fur/transparency — inspect and refine mask if poor.
5. Keep originals; write outputs to a work dir.

## Rules
- Host-optional; no bundled models.
- Respect image rights; do not process others' protected images without permission.

## Output
Transparent PNG(s) + tool used.

## Evidence
The command, exit code, and a note that the alpha channel exists.
