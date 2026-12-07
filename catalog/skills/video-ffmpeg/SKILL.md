---
name: video-ffmpeg
description: Edit and transform video/audio with ffmpeg when installed — trim, concat, transcode, captions, and compress.
---

# Video Ffmpeg

## Procedure
1. Detect: `command -v ffmpeg ffprobe`. If absent, report and stop.
2. Probe inputs: `ffprobe -v error -show_streams` for codec/resolution/fps/duration.
3. Compose the command (example patterns):
   - Trim: `ffmpeg -ss 00:00:05 -to 00:00:20 -i in.mp4 -c copy out.mp4`
   - Scale: `-vf "scale=1280:-2"`
   - Burn captions: `-vf "subtitles=captions.srt"`
   - Compress (H.264): `-c:v libx264 -crf 23 -preset medium -c:a aac -b:a 128k`
4. Use `-c copy` when no re-encode is needed (fast, lossless).
5. Verify output: duration/resolution via ffprobe; watch a sample.

## Rules
- Host-optional; never bundle ffmpeg.
- No copyrighted media without license.
- Report the exact command and exit code.

## Output
Command(s), output files, and settings used.

## Evidence
ffprobe of input/output and the render command's exit code + tail.
