---
name: video-frame-qa
description: Extract representative frames with FFmpeg and inspect rendered video for lighting, composition, graphical artifacts, continuity and technical problems. Use before approving a video export.
---

# Video Frame QA

Work with the user's local video or frame sequence. Never upload assets or require an additional paid service. Use the existing agent's vision capability if available; otherwise report visual review as unverified.

1. Check that FFmpeg and FFprobe are available. Inspect video streams, duration, dimensions, frame rate and audio with:
   `ffprobe -v error -show_format -show_streams -of json "input.mp4"`
2. Make a new workspace QA directory. Extract 6–12 frames distributed over the timeline (including the first and last usable frames) and additional frames before/after each shot boundary or suspect moment. For an individual timestamp:
   `ffmpeg -v error -ss 2.5 -i "input.mp4" -frames:v 1 "qa/frame-002.png"`
   Choose actual timestamps from the duration and storyboard. Do not overwrite files without permission.
3. Open the extracted images with the existing agent's image-reading capability. Inspect lighting exposure, contrast, color, composition, clipping, aliasing, missing geometry/textures, malformed text, shadows and camera framing. Compare adjacent frames and the storyboard. Note timestamps, severity, evidence and proposed correction. Do not infer that unexamined frames are correct.
4. Check decode errors with `ffmpeg -v error -i "input.mp4" -f null -`. Use additional sampling or review the relevant clip for temporal issues. A still-frame review cannot establish sound quality or smooth motion; report these limitations.
5. Return a report with technical status, visual status (pass/issues/unverified), sampled timestamps, findings and fixes. If the agent cannot view images, provide the extracted frames for manual review and mark visual status unverified. Never claim a review was performed when it was not.

Retain the input and use a separate output for corrections. Re-run QA after a new render.
