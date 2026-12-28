# Discovery Report - 2026-12-28

Run status: **partial**. Candidate limit: 20. Candidates are review artifacts and are not installable.

## Sources

| Source | Status | Observed commit | Checked commit | Skills | Total | Candidates | Blocked | Failed |
| --- | --- | --- | --- | ---: | ---: | ---: | ---: | ---: |
| expo-skills | unchanged | 759923e0f388 | 759923e0f388 | - | - | 0 | - | - |
| skydoves-compose-performance-skills | unchanged | 1b32f81724c0 | 1b32f81724c0 | - | - | 0 | - | - |
| microsoft-winui-gallery | unchanged | 4b8855ba14c7 | 4b8855ba14c7 | - | - | 0 | - | - |
| nextlevelbuilder-ui-ux-pro-max | checked | 336a501bafa5 | 336a501bafa5 | 7 | 7 | 5 | 5 | 0 |
| ciembor-agent-rules-books | unchanged | 893a88a6fce3 | 893a88a6fce3 | - | - | 0 | - | - |
| kangarooking-cangjie-skill | unchanged | 9ebc23b8733e | 9ebc23b8733e | - | - | 0 | - | - |
| petergpt-cpp-3d-styles | unchanged | 21d98c164488 | 21d98c164488 | - | - | 0 | - | - |
| gamedev-skills-awesome-gamedev-agent-skills | truncated | 07bce98d05ba | 38c4a0267b7f | 35 | 35 | 15 | 15 | 0 |
| openai-official | truncated | - | - | - | - | - | - | - |

## Candidates

| Candidate | Kind | Status | License | Findings (H/C) |
| --- | --- | --- | --- | --- |
| Update nextlevelbuilder/ui-ux-pro-max-skill/brand | update | blocked | MIT | 0/0 |
| Update nextlevelbuilder/ui-ux-pro-max-skill/design | metadata-correction | blocked | MIT | 0/0 |
| Update nextlevelbuilder/ui-ux-pro-max-skill/design-system | update | blocked | MIT | 0/0 |
| Update nextlevelbuilder/ui-ux-pro-max-skill/ui-styling | update | blocked | Apache-2.0 | 0/0 |
| Update nextlevelbuilder/ui-ux-pro-max-skill/ui-ux-pro-max | update | blocked | MIT | 0/0 |
| Update gamedev-skills/awesome-gamedev-agent-skills/platformer | update | blocked | Apache-2.0 | 0/0 |
| Update gamedev-skills/awesome-gamedev-agent-skills/godot-2d-movement | update | blocked | Apache-2.0 | 0/0 |
| Update gamedev-skills/awesome-gamedev-agent-skills/godot-3d-essentials | update | blocked | Apache-2.0 | 0/0 |
| Update gamedev-skills/awesome-gamedev-agent-skills/godot-animation | update | blocked | Apache-2.0 | 0/0 |
| Update gamedev-skills/awesome-gamedev-agent-skills/godot-export | update | blocked | Apache-2.0 | 0/0 |
| Update gamedev-skills/awesome-gamedev-agent-skills/godot-gdscript | update | blocked | Apache-2.0 | 0/0 |
| Update gamedev-skills/awesome-gamedev-agent-skills/godot-gdscript-headless-testing | update | blocked | Apache-2.0 | 0/0 |
| Update gamedev-skills/awesome-gamedev-agent-skills/godot-nodes-scenes | update | blocked | Apache-2.0 | 0/0 |
| Update gamedev-skills/awesome-gamedev-agent-skills/godot-physics | update | blocked | Apache-2.0 | 0/0 |
| Update gamedev-skills/awesome-gamedev-agent-skills/audio-design | update | blocked | Apache-2.0 | 0/0 |
| Update gamedev-skills/awesome-gamedev-agent-skills/camera-systems | update | blocked | Apache-2.0 | 0/0 |
| Update gamedev-skills/awesome-gamedev-agent-skills/dialogue-systems | update | blocked | Apache-2.0 | 0/0 |
| Update gamedev-skills/awesome-gamedev-agent-skills/game-ai | update | blocked | Apache-2.0 | 0/0 |
| Update gamedev-skills/awesome-gamedev-agent-skills/game-feel | update | blocked | Apache-2.0 | 0/0 |
| Update gamedev-skills/awesome-gamedev-agent-skills/game-ui-ux | update | blocked | Apache-2.0 | 0/0 |

## Review

- `pending` candidates may be reviewed and promoted with `npm run candidate:promote -- --candidate <id> --write`.
- `blocked` candidates must resolve their blockers first.
- Discovery never changes a published revision or deletes an installed skill.
- Failed or partial sources are retried; they are never treated as successful checks.
