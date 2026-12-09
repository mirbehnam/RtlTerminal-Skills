# Discovery Report - 2026-12-09

Run status: **completed**. Candidate limit: 20. Candidates are review artifacts and are not installable.

## Sources

| Source | Status | Observed commit | Checked commit | Skills | Total | Candidates | Blocked | Failed |
| --- | --- | --- | --- | ---: | ---: | ---: | ---: | ---: |
| anthropic-official | unchanged | c82f95bc9d46 | c82f95bc9d46 | - | - | 0 | - | - |
| openai-official | unchanged | 49f948faa925 | 49f948faa925 | - | - | 0 | - | - |
| vercel-agent-browser | unchanged | 95bad4a1944e | 95bad4a1944e | - | - | 0 | - | - |
| vercel-agent-desktop | unchanged | 8cbc43a1c6a7 | 8cbc43a1c6a7 | - | - | 0 | - | - |
| microsoft-playwright-cli | unchanged | 57a222af808c | 57a222af808c | - | - | 0 | - | - |
| heygen-hyperframes | checked | 66c411858395 | 66c411858395 | 9 | 9 | 7 | 0 | 0 |

## Candidates

| Candidate | Kind | Status | License | Findings (H/C) |
| --- | --- | --- | --- | --- |
| Update heygen-com/hyperframes/hyperframes | update | pending | Apache-2.0 | 0/0 |
| Update heygen-com/hyperframes/hyperframes-cli | update | pending | Apache-2.0 | 0/0 |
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
