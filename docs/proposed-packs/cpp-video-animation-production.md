# C++ Video & Animation Production Pack

Pack published only on the current `catalog-v2` channel: [pack definition](cpp-video-animation-production.json).

Client work: [short agent handoff](../CPP-VIDEO-CLIENT-HANDOFF.md). Publication is intentionally held until the client compatibility gate below is resolved.

| Skill | Source | Role |
| --- | --- | --- |
| code-to-video-cpp | [petergpt/cpp-3d-styles](https://github.com/petergpt/cpp-3d-styles/tree/main/skills/code-to-video-cpp) | Original C++ render recipes and animation; no upstream instructions are modified. |
| video-storyboard-planner | [conectlens/lenserfight](https://github.com/conectlens/lenserfight/tree/main/.lenserfight/lenses/video-storyboard-planner) | Shot-by-shot storyboard. Include shot sizes, camera angles and motion, lighting, duration, action and audio cues. |
| video-frame-qa | [native skill](../../skills/video-frame-qa/SKILL.md) | Local frame extraction and visual/technical QA. |
| ffmpeg-audio-mixer | [native skill](../../skills/ffmpeg-audio-mixer/SKILL.md) | Local audio mixing and final muxing. |

Required tools requested for the pack: C++ compiler (g++ or clang++; Windows alternatives include WinLibs/MinGW-w64 or compatible Visual Studio Build Tools), FFmpeg, Git. FFprobe normally ships with FFmpeg. The upstream C++ skill also documents Python and other prerequisites for particular commands; do not hide them or assume all compiler variants are tested.

Keep upstream skill content intact, including its independent-review recommendation/requirement. If the specified independent reviewer is unavailable, the separate frame-QA skill can produce a limited report; it cannot certify the upstream independent picture-and-sound review. Use local tools and the existing agent; do not purchase access or transmit media automatically. Report any unverified review.

## Publication gate

Discovery entries are configured for all four skills. This is a proposal, not a change to the published catalog. The original C++ skill has a large mixed text/binary tree; full inventory, hashes, license, security scan and scoped local-mode admission must pass the existing checks before active publication. If unavailable, do not bypass or weaken those checks. The two native skills must also be reviewed at a pinned commit. Run discovery separately for the three new source IDs, review candidates and add the required pinned local review evidence. Promote all four IDs, then add this pack definition to packs.json (use order 1 and featured true; shift existing pack orders without changing memberships), bump versions and normalize/rebuild the snapshot per the maintainer guide. Add a matching pack icon and verify the catalog and tests before merging. Existing packs and upstream files remain unchanged.

## Consumer compatibility gate (2026-12-14)

The reviewed upstream commit `839fc738a85513fc7bd14fb36076029e3d6ac89f` contains 3,870 files totalling 46,387,316 bytes (largest file: 2,228,224 bytes). Discovery hashed the complete tree and scanned all 1,585 eligible text files with no findings. The 2,285 unsupported files remain in the manifest and are not claimed as text-scanned.

Retrieval limits for this source are 4,000 files, 3,000,000 bytes per file and **60,000,000 bytes total**. Verification must use those maintainer-owned bounds; candidate metadata cannot enlarge them. Existing source defaults, public URLs, distribution files and JSON schemas stay unchanged.

The [RTL Terminal manifest validator](https://github.com/mirbehnam/RtlTerminal/blob/251f41d15dbac7da4a0123ca0b7f7bdba24b5a38/src/RtlTerminal/Features/Skills/SkillIntegrity.cs#L36) currently accepts at most 2,048 entries per skill, even while loading the catalog. Publishing this full manifest to the shared main catalog would therefore break that consumer version. Do not publish this pack until a compatible consumer and an appropriate rollout path exist. No asset may be silently omitted from upstream to meet the old cap.

Publication is now authorized only on `catalog-v2`. The legacy `main` feed stays byte-for-byte unchanged; updated clients explicitly opt into the new branch as described in the handoff.
