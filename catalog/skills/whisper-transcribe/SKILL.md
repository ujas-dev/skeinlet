---
name: whisper-transcribe
description: Transcribe audio/video with Whisper when installed — model choice, timestamps, and SRT output.
---

# Whisper Transcribe

## Procedure
1. Detect a Whisper CLI (`command -v whisper` or `whisper-ctranslate2`); if absent, report.
2. Extract audio: `ffmpeg -i in.mp4 -ar 16000 -ac 1 audio.wav`.
3. Run: `whisper audio.wav --model base --output_format srt --language auto`.
4. Model tradeoff: tiny/base fast/low-accuracy; small/medium accurate/slower.
5. Review transcripts for names/numbers; fix with context.
6. Output SRT/VTT with timestamps.

## Rules
- Host-optional; never bundle models.
- Respect privacy of recordings; do not upload to third parties without consent.

## Output
Transcript + subtitle file + model used.

## Evidence
The ffmpeg extract command, whisper command, exit code, and output file.
