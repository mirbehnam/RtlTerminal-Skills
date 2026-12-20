# Discovery Report - 2026-12-20

Run status: **partial**. Candidate limit: 20. Candidates are review artifacts and are not installable.

## Sources

| Source | Status | Observed commit | Checked commit | Skills | Total | Candidates | Blocked | Failed |
| --- | --- | --- | --- | ---: | ---: | ---: | ---: | ---: |
| ianinspire-agent-skills2 | checked | 92c327e525da | 92c327e525da | 1 | 1 | 0 | 0 | 0 |
| conectlens-lenserfight-video | checked | 8e0999b07114 | 8e0999b07114 | 1 | 1 | 0 | 0 | 0 |
| rtl-terminal-native-video | checked | f129cdff45f0 | f129cdff45f0 | 3 | 3 | 0 | 0 | 0 |
| el4cteo-blender-skills | checked | 164b01d081a3 | 164b01d081a3 | 12 | 12 | 12 | 12 | 0 |
| anthropic-official | checked | c82f95bc9d46 | c82f95bc9d46 | 14 | 14 | 0 | 0 | 0 |
| openai-official | checked | 49f948faa925 | 49f948faa925 | 5 | 5 | 0 | 0 | 0 |
| vercel-agent-browser | checked | bd5d91b1a0c5 | bd5d91b1a0c5 | 1 | 1 | 0 | 0 | 0 |
| vercel-agent-desktop | checked | 5cea3a7d4a06 | 5cea3a7d4a06 | 5 | 5 | 5 | 5 | 0 |
| microsoft-playwright-cli | checked | d699ce8a1bab | d699ce8a1bab | 1 | 1 | 0 | 0 | 0 |
| heygen-hyperframes | truncated | c28af4456f7b | 30545857db2c | 10 | 10 | 3 | 3 | 0 |

## Candidates

| Candidate | Kind | Status | License | Findings (H/C) |
| --- | --- | --- | --- | --- |
| Update el4cteo/blender-skills/blender-sculpting | update | blocked | MIT | 0/0 |
| Update el4cteo/blender-skills/blender-core | update | blocked | MIT | 0/0 |
| Update el4cteo/blender-skills/blender-geometry-nodes | update | blocked | MIT | 0/0 |
| Update el4cteo/blender-skills/blender-hardsurface-modeling | update | blocked | MIT | 0/0 |
| Update el4cteo/blender-skills/blender-lighting-lookdev | update | blocked | MIT | 0/0 |
| Update el4cteo/blender-skills/blender-pbr-materials | update | blocked | MIT | 0/0 |
| Update el4cteo/blender-skills/blender-rendering | update | blocked | MIT | 0/0 |
| Update el4cteo/blender-skills/blender-retopology-uv | update | blocked | MIT | 0/0 |
| Update el4cteo/blender-skills/blender-scene-setup | update | blocked | MIT | 0/0 |
| New skill: Blender Animation | new-skill | blocked | MIT | 0/0 |
| New skill: Blender Character Rigging | new-skill | blocked | MIT | 0/0 |
| New skill: Blender Simulation | new-skill | blocked | MIT | 0/0 |
| Update vercel-labs/agent-desktop/agent-desktop | update | blocked | Apache-2.0 | 0/0 |
| New skill: Agent Desktop FFI | new-skill | blocked | Apache-2.0 | 0/0 |
| New skill: Agent Desktop Linux | new-skill | blocked | Apache-2.0 | 0/0 |
| New skill: Agent Desktop macOS | new-skill | blocked | Apache-2.0 | 0/0 |
| New skill: Agent Desktop Windows | new-skill | blocked | Apache-2.0 | 0/0 |
| Update heygen-com/hyperframes/hyperframes | metadata-correction | blocked | Apache-2.0 | 0/0 |
| Update heygen-com/hyperframes/hyperframes-cli | update | blocked | Apache-2.0 | 0/0 |
| Update heygen-com/hyperframes/hyperframes-registry | update | blocked | Apache-2.0 | 0/0 |

## Review

- `pending` candidates may be reviewed and promoted with `npm run candidate:promote -- --candidate <id> --write`.
- `blocked` candidates must resolve their blockers first.
- Discovery never changes a published revision or deletes an installed skill.
- Failed or partial sources are retried; they are never treated as successful checks.
