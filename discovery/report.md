# Discovery Report - 2026-12-29

Run status: **partial**. Candidate limit: 20. Candidates are review artifacts and are not installable.

## Sources

| Source | Status | Observed commit | Checked commit | Skills | Total | Candidates | Blocked | Failed |
| --- | --- | --- | --- | ---: | ---: | ---: | ---: | ---: |
| openai-official | unchanged | 49f948faa925 | 49f948faa925 | - | - | 0 | - | - |
| vercel-agent-browser | checked | e461e8e92fc8 | e461e8e92fc8 | 1 | 1 | 1 | 1 | 0 |
| vercel-agent-desktop | unchanged | 433a9ca3624e | 433a9ca3624e | - | - | 0 | - | - |
| microsoft-playwright-cli | checked | 030f1f2d2e94 | 030f1f2d2e94 | 1 | 1 | 0 | 0 | 0 |
| el4cteo-blender-skills | checked | d26a1324ab74 | d26a1324ab74 | 12 | 12 | 12 | 12 | 0 |
| conectlens-lenserfight-video | unchanged | 8e0999b07114 | 8e0999b07114 | - | - | 0 | - | - |
| rtl-terminal-native-video | unchanged | f129cdff45f0 | f129cdff45f0 | - | - | 0 | - | - |
| ianinspire-agent-skills2 | unchanged | 92c327e525da | 92c327e525da | - | - | 0 | - | - |
| jame581-godot-prompter | truncated | c44b1fef14b5 | 27fb5b28aadc | 16 | 60 | 6 | 6 | 0 |
| janestreet-agent-skills | unchanged | 45a7e47ad18b | 45a7e47ad18b | - | - | 0 | - | - |

## Candidates

| Candidate | Kind | Status | License | Findings (H/C) |
| --- | --- | --- | --- | --- |
| Update vercel-labs/agent-browser/agent-browser | update | blocked | Apache-2.0 | 0/0 |
| Update el4cteo/blender-skills/blender-core | update | blocked | MIT | 0/0 |
| Update el4cteo/blender-skills/blender-geometry-nodes | update | blocked | MIT | 0/0 |
| Update el4cteo/blender-skills/blender-hardsurface-modeling | update | blocked | MIT | 0/0 |
| Update el4cteo/blender-skills/blender-lighting-lookdev | update | blocked | MIT | 0/0 |
| Update el4cteo/blender-skills/blender-pbr-materials | update | blocked | MIT | 0/0 |
| Update el4cteo/blender-skills/blender-rendering | update | blocked | MIT | 0/0 |
| Update el4cteo/blender-skills/blender-retopology-uv | update | blocked | MIT | 0/0 |
| Update el4cteo/blender-skills/blender-scene-setup | update | blocked | MIT | 0/0 |
| Update el4cteo/blender-skills/blender-sculpting | update | blocked | MIT | 0/0 |
| New skill: Blender Animation | new-skill | blocked | MIT | 0/0 |
| New skill: Blender Character Rigging | new-skill | blocked | MIT | 0/0 |
| New skill: Blender Simulation | new-skill | blocked | MIT | 0/0 |
| New skill: Terrain3d | new-skill | blocked | MIT | 0/0 |
| Update jame581/godotprompter/godot-project-setup | update | blocked | MIT | 0/0 |
| Update jame581/godotprompter/input-handling | update | blocked | MIT | 0/0 |
| Update jame581/godotprompter/math-essentials | update | blocked | MIT | 0/0 |
| Update jame581/godotprompter/mobile-development | update | blocked | MIT | 0/0 |
| Update jame581/godotprompter/multithreading | update | blocked | MIT | 0/0 |

## Review

- `pending` candidates may be reviewed and promoted with `npm run candidate:promote -- --candidate <id> --write`.
- `blocked` candidates must resolve their blockers first.
- Discovery never changes a published revision or deletes an installed skill.
- Failed or partial sources are retried; they are never treated as successful checks.
