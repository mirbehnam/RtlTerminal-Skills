# Discovery Report - 2026-12-31

Run status: **partial**. Candidate limit: 20. Candidates are review artifacts and are not installable.

## Sources

| Source | Status | Observed commit | Checked commit | Skills | Total | Candidates | Blocked | Failed |
| --- | --- | --- | --- | ---: | ---: | ---: | ---: | ---: |
| flutter-skills | unchanged | 4525385100af | 4525385100af | - | - | 0 | - | - |
| semgrep-skills | unchanged | 68177b8830f9 | 68177b8830f9 | - | - | 0 | - | - |
| j4flmao-agent-skills | unchanged | bee4cfce5854 | bee4cfce5854 | - | - | 0 | - | - |
| agmmnn-desktop-feel | unchanged | e70bff15684f | e70bff15684f | - | - | 0 | - | - |
| omansour-local-voice-skill | unchanged | 9fc549b3d5a3 | 9fc549b3d5a3 | - | - | 0 | - | - |
| xiongxianfei-skillsmith | unchanged | ae71fc8cbb06 | ae71fc8cbb06 | - | - | 0 | - | - |
| testland-qa | unchanged | cfa6817f796f | cfa6817f796f | - | - | 0 | - | - |
| netresearch-security-audit-skill | checked | e8807831ac50 | e8807831ac50 | 1 | 1 | 1 | 1 | 0 |
| gamedev-skills-awesome-gamedev-agent-skills | truncated | 87a50afff22b | 38c4a0267b7f | 35 | 35 | 19 | 19 | 0 |
| expo-skills | truncated | - | - | - | - | - | - | - |

## Candidates

| Candidate | Kind | Status | License | Findings (H/C) |
| --- | --- | --- | --- | --- |
| New skill: Security Audit | new-skill | blocked | MIT | 7/0 |
| Update gamedev-skills/awesome-gamedev-agent-skills/level-design | update | blocked | Apache-2.0 | 0/0 |
| Update gamedev-skills/awesome-gamedev-agent-skills/performance-optimization | update | blocked | Apache-2.0 | 0/0 |
| Update gamedev-skills/awesome-gamedev-agent-skills/godot-shaders | update | blocked | Apache-2.0 | 0/0 |
| Update gamedev-skills/awesome-gamedev-agent-skills/godot-signals-groups | update | blocked | Apache-2.0 | 0/0 |
| Update gamedev-skills/awesome-gamedev-agent-skills/godot-tilemap | update | blocked | Apache-2.0 | 0/0 |
| Update gamedev-skills/awesome-gamedev-agent-skills/unity-animation | update | blocked | Apache-2.0 | 0/0 |
| Update gamedev-skills/awesome-gamedev-agent-skills/unity-build-pipeline | update | blocked | Apache-2.0 | 0/0 |
| Update gamedev-skills/awesome-gamedev-agent-skills/unity-build-size | update | blocked | Apache-2.0 | 0/0 |
| Update gamedev-skills/awesome-gamedev-agent-skills/unity-input-system | update | blocked | Apache-2.0 | 0/0 |
| Update gamedev-skills/awesome-gamedev-agent-skills/unity-navmesh | update | blocked | Apache-2.0 | 0/0 |
| Update gamedev-skills/awesome-gamedev-agent-skills/unity-physics | update | blocked | Apache-2.0 | 0/0 |
| Update gamedev-skills/awesome-gamedev-agent-skills/unity-scriptableobjects | update | blocked | Apache-2.0 | 0/0 |
| Update gamedev-skills/awesome-gamedev-agent-skills/unity-tilemap-2d | update | blocked | Apache-2.0 | 0/0 |
| Update gamedev-skills/awesome-gamedev-agent-skills/phaser-arcade-physics | update | blocked | Apache-2.0 | 0/0 |
| Update gamedev-skills/awesome-gamedev-agent-skills/phaser-core | update | blocked | Apache-2.0 | 0/0 |
| Update gamedev-skills/awesome-gamedev-agent-skills/procedural-gen | update | blocked | Apache-2.0 | 0/0 |
| Update gamedev-skills/awesome-gamedev-agent-skills/save-systems | update | blocked | Apache-2.0 | 0/0 |
| Update gamedev-skills/awesome-gamedev-agent-skills/audio-design | update | blocked | Apache-2.0 | 0/0 |
| Update gamedev-skills/awesome-gamedev-agent-skills/camera-systems | update | blocked | Apache-2.0 | 0/0 |

## Review

- `pending` candidates may be reviewed and promoted with `npm run candidate:promote -- --candidate <id> --write`.
- `blocked` candidates must resolve their blockers first.
- Discovery never changes a published revision or deletes an installed skill.
- Failed or partial sources are retried; they are never treated as successful checks.
