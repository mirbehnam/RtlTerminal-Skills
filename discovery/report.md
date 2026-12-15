# Discovery Report - 2026-12-15

Run status: **partial**. Candidate limit: 20. Candidates are review artifacts and are not installable.

## Sources

| Source | Status | Observed commit | Checked commit | Skills | Total | Candidates | Blocked | Failed |
| --- | --- | --- | --- | ---: | ---: | ---: | ---: | ---: |
| anthropic-official | checked | c82f95bc9d46 | c82f95bc9d46 | 14 | 14 | 0 | 0 | 0 |
| openai-official | checked | 49f948faa925 | 49f948faa925 | 5 | 5 | 0 | 0 | 0 |
| vercel-agent-browser | checked | d0f06133e8e3 | d0f06133e8e3 | 1 | 1 | 0 | 0 | 0 |
| vercel-agent-desktop | checked | e0f9adf237f3 | e0f9adf237f3 | 5 | 5 | 5 | 5 | 0 |
| microsoft-playwright-cli | checked | d959ce0253a7 | d959ce0253a7 | 1 | 1 | 0 | 0 | 0 |
| heygen-hyperframes | checked | 30545857db2c | 30545857db2c | 10 | 10 | 9 | 9 | 0 |
| el4cteo-blender-skills | truncated | 0ccf5df775b9 | ab56338e2c78 | 12 | 12 | 6 | 6 | 0 |
| janestreet-agent-skills | truncated | - | - | - | - | - | - | - |

## Candidates

| Candidate | Kind | Status | License | Findings (H/C) |
| --- | --- | --- | --- | --- |
| Update vercel-labs/agent-desktop/agent-desktop | update | blocked | Apache-2.0 | 0/0 |
| New skill: Agent Desktop FFI | new-skill | blocked | Apache-2.0 | 0/0 |
| New skill: Agent Desktop Linux | new-skill | blocked | Apache-2.0 | 0/0 |
| New skill: Agent Desktop macOS | new-skill | blocked | Apache-2.0 | 0/0 |
| New skill: Agent Desktop Windows | new-skill | blocked | Apache-2.0 | 0/0 |
| New skill: Agent Wrapped | new-skill | blocked | Apache-2.0 | 0/0 |
| Update heygen-com/hyperframes/hyperframes | metadata-correction | blocked | Apache-2.0 | 0/0 |
| Update heygen-com/hyperframes/hyperframes-cli | update | blocked | Apache-2.0 | 0/0 |
| Update heygen-com/hyperframes/media-use | metadata-correction | blocked | Apache-2.0 | 0/0 |
| New skill: Figma | new-skill | blocked | Apache-2.0 | 0/0 |
| New skill: Remotion to HyperFrames | new-skill | blocked | Apache-2.0 | 0/0 |
| New skill: Reverse Any Video | new-skill | blocked | Apache-2.0 | 0/0 |
| New skill: Slideshow | new-skill | blocked | Apache-2.0 | 0/0 |
| New skill: Style Sampling | new-skill | blocked | Apache-2.0 | 0/0 |
| Update el4cteo/blender-skills/blender-core | update | blocked | MIT | 0/0 |
| Update el4cteo/blender-skills/blender-hardsurface-modeling | update | blocked | MIT | 0/0 |
| Update el4cteo/blender-skills/blender-lighting-lookdev | update | blocked | MIT | 0/0 |
| Update el4cteo/blender-skills/blender-pbr-materials | update | blocked | MIT | 0/0 |
| Update el4cteo/blender-skills/blender-rendering | update | blocked | MIT | 0/0 |
| Update el4cteo/blender-skills/blender-scene-setup | update | blocked | MIT | 0/0 |

## Review

- `pending` candidates may be reviewed and promoted with `npm run candidate:promote -- --candidate <id> --write`.
- `blocked` candidates must resolve their blockers first.
- Discovery never changes a published revision or deletes an installed skill.
- Failed or partial sources are retried; they are never treated as successful checks.
