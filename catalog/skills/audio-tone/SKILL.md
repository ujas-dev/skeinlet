---
name: audio-tone
description: Design and implement web audio — sound design, scheduling, and offline rendering — with Tone.js/WebAudio when available.
---

# Audio Tone

## Procedure
1. Start the AudioContext on a user gesture (browsers block autoplay).
2. Route: sources → effects → destination; keep a master gain for mute.
3. Schedule precisely with the audio clock, not setTimeout.
4. Provide mute/volume and respect reduced-sensory preferences.
5. For export, render offline (OfflineAudioContext) to a buffer.
6. Clean up nodes on teardown.

## Rules
- No autoplay audio; require a gesture.
- Host libraries (Tone.js) optional; WebAudio is standard.
- Respect licensing for samples.

## Output
Audio graph spec + lifecycle (gesture/cleanup) + export plan.

## Evidence
The gesture-gated start and any render output.
