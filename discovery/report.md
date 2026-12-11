# Discovery Report - 2026-12-11

Run status: **completed**. Candidate limit: 20. Candidates are review artifacts and are not installable.

## Sources

| Source | Status | Observed commit | Checked commit | Skills | Total | Candidates | Blocked | Failed |
| --- | --- | --- | --- | ---: | ---: | ---: | ---: | ---: |
| anthropic-official | unchanged | c82f95bc9d46 | c82f95bc9d46 | - | - | 0 | - | - |
| openai-official | unchanged | 49f948faa925 | 49f948faa925 | - | - | 0 | - | - |
| vercel-agent-browser | checked | 773f26e7a891 | 773f26e7a891 | 1 | 1 | 0 | 0 | 0 |
| vercel-agent-desktop | checked | 4a6ac0680c5c | 4a6ac0680c5c | 5 | 5 | 5 | 0 | 0 |
| microsoft-playwright-cli | checked | 9d4d8e9a9070 | 9d4d8e9a9070 | 1 | 1 | 1 | 0 | 0 |
| heygen-hyperframes | checked | 18d67e145a3e | 18d67e145a3e | 9 | 9 | 8 | 0 | 0 |

## Candidates

| Candidate | Kind | Status | License | Findings (H/C) |
| --- | --- | --- | --- | --- |
| Update vercel-labs/agent-desktop/agent-desktop | update | pending | Apache-2.0 | 0/0 |
| New skill: Agent Desktop FFI | new-skill | pending | Apache-2.0 | 0/0 |
| New skill: Agent Desktop Linux | new-skill | pending | Apache-2.0 | 0/0 |
| New skill: Agent Desktop macOS | new-skill | pending | Apache-2.0 | 0/0 |
| New skill: Agent Desktop Windows | new-skill | pending | Apache-2.0 | 0/0 |
| Update microsoft/playwright-cli/playwright-cli | update | pending | Apache-2.0 | 0/0 |
| Update heygen-com/hyperframes/hyperframes | update | pending | Apache-2.0 | 0/0 |
| Update heygen-com/hyperframes/hyperframes-cli | update | pending | Apache-2.0 | 0/0 |
| Update heygen-com/hyperframes/media-use | update | pending | Apache-2.0 | 0/0 |
| New skill: Figma | new-skill | pending | Apache-2.0 | 0/0 |
| New skill: Remotion to HyperFrames | new-skill | pending | Apache-2.0 | 0/0 |
| New skill: Reverse Any Video | new-skill | pending | Apache-2.0 | 0/0 |
| New skill: Slideshow | new-skill | pending | Apache-2.0 | 0/0 |
| New skill: Style Sampling | new-skill | pending | Apache-2.0 | 0/0 |

## Review

- `pending` candidates may be reviewed and promoted with `npm run candidate:promote -- --candidate <id> --write`.
- `blocked` candidates must resolve their blockers first.
- Discovery never changes a published revision or deletes an installed skill.
- Failed or partial sources are retried; they are never treated as successful checks.
