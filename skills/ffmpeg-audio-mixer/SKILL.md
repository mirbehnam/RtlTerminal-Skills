---
name: ffmpeg-audio-mixer
description: Mix local dialogue, background music and sound effects with FFmpeg and export synchronized video. Use for soundtrack assembly, volume balancing and final muxing.
---

# FFmpeg Audio Mixer

Use local media supplied or licensed by the user. No cloud API, account or paid service is required. Do not download or generate assets automatically. Verify FFmpeg and FFprobe on PATH before starting.

1. Inspect every input with `ffprobe -v error -show_streams -show_format -of json "input.mp4"`. Confirm duration, codecs, sample rates, channel layout and whether video already has audio. Preserve all original files.
2. Make a cue sheet with each track's role, start time, duration, gain, fades and intended balance. Keep dialogue intelligible, music beneath it and effects at the intended moments. Use `adelay`, `atrim`, `asetpts`, `afade`, `volume`, `amix` and optionally `sidechaincompress` as appropriate. For a cue at 1500 ms, use `adelay=1500:all=1`. Resample and align channels where required.
3. Example for a silent video, a voice track and music (adjust gains and duration after listening):
   ```sh
   ffmpeg -i input.mp4 -i voice.wav -i music.wav -filter_complex "[1:a]aresample=48000,volume=1.0[a];[2:a]aresample=48000,volume=0.18[b];[a][b]amix=inputs=2:duration=longest:normalize=0,alimiter=limit=0.95,apad[m]" -map 0:v:0 -map "[m]" -c:v copy -c:a aac -b:a 192k -shortest -movflags +faststart output.mp4
   ```
   Add SFX as separate inputs and timed filter branches. If original video audio is wanted, explicitly include it as another track. If video codec is incompatible with MP4, use an available suitable video encoder instead of stream copy. Do not overwrite existing outputs.
4. Measure peak and loudness with FFmpeg's `ebur128` or `loudnorm` analysis; choose a target based on the delivery platform and adjust if necessary. Confirm audio/video duration, streams and decode using FFprobe and FFmpeg. Listen or request manual listening for distortion, intelligibility and synchronization.
5. Deliver the mixed video and cue sheet, plus an honest QA report. Never claim listening-based quality was verified unless it was.
