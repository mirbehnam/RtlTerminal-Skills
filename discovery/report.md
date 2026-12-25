# Discovery Report - 2026-12-25

Run status: **partial**. Candidate limit: 20. Candidates are review artifacts and are not installable.

## Sources

| Source | Status | Observed commit | Checked commit | Skills | Total | Candidates | Blocked | Failed |
| --- | --- | --- | --- | ---: | ---: | ---: | ---: | ---: |
| openai-official | unchanged | 49f948faa925 | 49f948faa925 | - | - | 0 | - | - |
| vercel-agent-browser | checked | 335ab46ba904 | 335ab46ba904 | 1 | 1 | 1 | 1 | 0 |
| vercel-agent-desktop | checked | 433a9ca3624e | 433a9ca3624e | 5 | 5 | 5 | 5 | 0 |
| microsoft-playwright-cli | checked | e21cc1fbaaff | e21cc1fbaaff | 1 | 1 | 0 | 0 | 0 |
| el4cteo-blender-skills | checked | 04fbfe6f4e93 | 04fbfe6f4e93 | 12 | 12 | 12 | 12 | 0 |
| conectlens-lenserfight-video | unchanged | 8e0999b07114 | 8e0999b07114 | - | - | 0 | - | - |
| rtl-terminal-native-video | unchanged | f129cdff45f0 | f129cdff45f0 | - | - | 0 | - | - |
| ianinspire-agent-skills2 | unchanged | 92c327e525da | 92c327e525da | - | - | 0 | - | - |
| gamedev-skills-awesome-gamedev-agent-skills | truncated | 2edd54a2af72 | 38c4a0267b7f | 14 | 35 | 2 | 2 | 0 |
| android-skills | truncated | - | - | - | - | - | - | - |

## Candidates

| Candidate | Kind | Status | License | Findings (H/C) |
| --- | --- | --- | --- | --- |
| Update vercel-labs/agent-browser/agent-browser | update | blocked | Apache-2.0 | 0/0 |
| Update vercel-labs/agent-desktop/agent-desktop | update | blocked | Apache-2.0 | 0/0 |
| New skill: Agent Desktop FFI | new-skill | blocked | Apache-2.0 | 0/0 |
| New skill: Agent Desktop Linux | new-skill | blocked | Apache-2.0 | 0/0 |
| New skill: Agent Desktop macOS | new-skill | blocked | Apache-2.0 | 0/0 |
| New skill: Agent Desktop Windows | new-skill | blocked | Apache-2.0 | 0/0 |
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
| Update gamedev-skills/awesome-gamedev-agent-skills/procedural-gen | update | blocked | Apache-2.0 | 0/0 |
| Update gamedev-skills/awesome-gamedev-agent-skills/save-systems | update | blocked | Apache-2.0 | 0/0 |

## Review

- `pending` candidates may be reviewed and promoted with `npm run candidate:promote -- --candidate <id> --write`.
- `blocked` candidates must resolve their blockers first.
- Discovery never changes a published revision or deletes an installed skill.
- Failed or partial sources are retried; they are never treated as successful checks.
