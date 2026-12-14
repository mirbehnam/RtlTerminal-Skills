# C++ Video & Animation Production Pack

Proposed pack (not yet installable): [pack definition](cpp-video-animation-production.json).

| Skill | Source | Role |
| --- | --- | --- |
| code-to-video-cpp | [petergpt/cpp-3d-styles](https://github.com/petergpt/cpp-3d-styles/tree/main/skills/code-to-video-cpp) | Original C++ render recipes and animation; no upstream instructions are modified. |
| video-storyboard-planner | [conectlens/lenserfight](https://github.com/conectlens/lenserfight/tree/main/.lenserfight/lenses/video-storyboard-planner) | Shot-by-shot storyboard. Include shot sizes, camera angles and motion, lighting, duration, action and audio cues. |
| video-frame-qa | [native skill](../../skills/video-frame-qa/SKILL.md) | Local frame extraction and visual/technical QA. |
| ffmpeg-audio-mixer | [native skill](../../skills/ffmpeg-audio-mixer/SKILL.md) | Local audio mixing and final muxing. |

Required tools requested for the pack: C++ compiler (g++ or clang++; Windows alternatives include WinLibs/MinGW-w64 or compatible Visual Studio Build Tools), FFmpeg, Git. FFprobe normally ships with FFmpeg. The upstream C++ skill also documents Python and other prerequisites for particular commands; do not hide them or assume all compiler variants are tested.

Keep upstream skill content intact, including its independent-review recommendation/requirement. If the specified independent reviewer is unavailable, the separate frame-QA skill can produce a limited report; it cannot certify the upstream independent picture-and-sound review. Use local tools and the existing agent; do not purchase access or transmit media automatically. Report any unverified review.

## Publication gate

Discovery entries are configured for all four skills. This is a proposal, not a change to the published catalog. The original C++ skill has a large mixed text/binary tree; full inventory, hashes, license, security scan and scoped local-mode admission must pass the existing checks before active publication. If unavailable, do not bypass or weaken those checks. The two native skills must also be reviewed at a pinned commit. Run discovery separately for the three new source IDs, review candidates and add the required pinned local review evidence. Promote all four IDs, then add this pack definition to packs.json (choose the next available order), bump versions and normalize/rebuild the snapshot per the maintainer guide. Add a matching pack icon and verify the catalog and tests before merging. Existing packs and upstream files remain unchanged.
