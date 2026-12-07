# Third-party notices

This distribution bundles **no third-party source code, fonts, or assets**. The server uses
only the Node.js standard library (no npm dependencies).

## Host-optional tools (not distributed)

Some catalog skills invoke host tools **only if the user has installed them**. These tools
are not shipped with skeinlet and remain under their own licenses; installing and using
them is the user's responsibility:

| Tool | Purpose | Typical license |
|------|---------|-----------------|
| ffmpeg / ffprobe | video/audio | LGPL/GPL (depends on build) |
| Blender | 3D / render | GPL |
| Chromium / Chrome / Edge | browser automation | BSD-style / proprietary |
| Whisper | speech-to-text | MIT |
| rembg | background removal | MIT |
| Python 3 | helper scripts | PSF |

If a tool is absent, the corresponding skill reports it as unavailable and does not fail the
server.

## Runtime

Node.js is user-provided and governed by its own license.
