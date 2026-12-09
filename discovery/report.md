# Discovery Report - 2026-12-09

Run status: **completed**. Candidate limit: 20. Candidates are review artifacts and are not installable.

## Sources

| Source | Status | Observed commit | Checked commit | Skills | Total | Candidates | Blocked | Failed |
| --- | --- | --- | --- | ---: | ---: | ---: | ---: | ---: |
| anthropic-official | checked | c82f95bc9d46 | c82f95bc9d46 | 14 | 14 | 2 | 0 | 0 |
| openai-official | checked | 49f948faa925 | 49f948faa925 | 5 | 5 | 0 | 0 | 0 |
| vercel-agent-browser | checked | 95bad4a1944e | 95bad4a1944e | 1 | 1 | 0 | 0 | 0 |
| vercel-agent-desktop | checked | 8cbc43a1c6a7 | 8cbc43a1c6a7 | 5 | 5 | 5 | 0 | 0 |
| microsoft-playwright-cli | checked | 57a222af808c | 57a222af808c | 1 | 1 | 0 | 0 | 0 |
| heygen-hyperframes | checked | 01015863d379 | 01015863d379 | 9 | 9 | 7 | 0 | 0 |

## Candidates

| Candidate | Kind | Status | License | Findings (H/C) |
| --- | --- | --- | --- | --- |
| New skill: Internal Comms | new-skill | pending | Apache-2.0 | 0/0 |
| New skill: Slack GIF Creator | new-skill | pending | Apache-2.0 | 0/0 |
| Update vercel-labs/agent-desktop/agent-desktop | update | pending | Apache-2.0 | 0/0 |
| New skill: Agent Desktop FFI | new-skill | pending | Apache-2.0 | 0/0 |
| New skill: Agent Desktop Linux | new-skill | pending | Apache-2.0 | 0/0 |
| New skill: Agent Desktop macOS | new-skill | pending | Apache-2.0 | 0/0 |
| New skill: Agent Desktop Windows | new-skill | pending | Apache-2.0 | 0/0 |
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
