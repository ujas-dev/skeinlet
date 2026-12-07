---
name: host-tools
description: Detect and call host-provided media/browser binaries (ffmpeg, blender, chromium) only if present on PATH — never vendor them.
---

# Host Tools

## Procedure
1. Detect with `command -v <tool>`; if absent, report the tool is unavailable and suggest install.
2. Use the host binary via its documented CLI; capture exit code and output tail.
3. Keep generated artifacts out of the core tree (write to a work dir or the user's path).
4. Never ship the binary; the core only holds a capability flag + invocation guidance.

## Rules
- If the tool is absent, fail clearly — do not silently skip.
- Respect resource limits (time, memory) on heavy renders.

## Evidence
`command -v` result, the exact invocation, exit code, and output tail.
