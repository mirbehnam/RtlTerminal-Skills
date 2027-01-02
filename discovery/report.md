# Discovery Report - 2027-01-02

Run status: **partial**. Candidate limit: 20. Candidates are review artifacts and are not installable.

## Sources

| Source | Status | Observed commit | Checked commit | Skills | Total | Candidates | Blocked | Failed |
| --- | --- | --- | --- | ---: | ---: | ---: | ---: | ---: |
| vercel-agent-desktop | checked | 8b256fa03b01 | 8b256fa03b01 | 5 | 5 | 5 | 5 | 0 |
| microsoft-playwright-cli | checked | 7fe927ae6135 | 7fe927ae6135 | 1 | 1 | 0 | 0 | 0 |
| el4cteo-blender-skills | checked | b41afe28b202 | b41afe28b202 | 12 | 12 | 12 | 12 | 0 |
| janestreet-agent-skills | unchanged | 45a7e47ad18b | 45a7e47ad18b | - | - | 0 | - | - |
| conectlens-lenserfight-video | unchanged | 8e0999b07114 | 8e0999b07114 | - | - | 0 | - | - |
| rtl-terminal-native-video | unchanged | f129cdff45f0 | f129cdff45f0 | - | - | 0 | - | - |
| ianinspire-agent-skills2 | unchanged | 92c327e525da | 92c327e525da | - | - | 0 | - | - |
| anthropic-official | unchanged | 719bc4d77075 | 719bc4d77075 | - | - | 0 | - | - |
| heygen-hyperframes | truncated | 2d3a1dce2954 | 427caa5ee81a | 12 | 17 | 3 | 3 | 0 |
| erkamyaman-rust-anything | truncated | - | - | - | - | - | - | - |

## Candidates

| Candidate | Kind | Status | License | Findings (H/C) |
| --- | --- | --- | --- | --- |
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
| New skill: Embedded Captions | new-skill | blocked | Apache-2.0 | 0/0 |
| New skill: General Video | new-skill | blocked | Apache-2.0 | 0/0 |
| New skill: HyperFrames Animation | new-skill | blocked | Apache-2.0 | 0/0 |

## Review

- `pending` candidates may be reviewed and promoted with `npm run candidate:promote -- --candidate <id> --write`.
- `blocked` candidates must resolve their blockers first.
- Discovery never changes a published revision or deletes an installed skill.
- Failed or partial sources are retried; they are never treated as successful checks.
