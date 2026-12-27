# Discovery Report - 2026-12-27

Run status: **completed**. Candidate limit: 20. Candidates are review artifacts and are not installable.

## Sources

| Source | Status | Observed commit | Checked commit | Skills | Total | Candidates | Blocked | Failed |
| --- | --- | --- | --- | ---: | ---: | ---: | ---: | ---: |
| flutter-skills | unchanged | 4525385100af | 4525385100af | - | - | 0 | - | - |
| semgrep-skills | unchanged | 68177b8830f9 | 68177b8830f9 | - | - | 0 | - | - |
| j4flmao-agent-skills | unchanged | bee4cfce5854 | bee4cfce5854 | - | - | 0 | - | - |
| agmmnn-desktop-feel | unchanged | e70bff15684f | e70bff15684f | - | - | 0 | - | - |
| omansour-local-voice-skill | unchanged | 9fc549b3d5a3 | 9fc549b3d5a3 | - | - | 0 | - | - |
| xiongxianfei-skillsmith | unchanged | ae71fc8cbb06 | ae71fc8cbb06 | - | - | 0 | - | - |
| netresearch-security-audit-skill | checked | dee53eae9ed1 | dee53eae9ed1 | 1 | 1 | 1 | 1 | 0 |
| anthropic-official | unchanged | 719bc4d77075 | 719bc4d77075 | - | - | 0 | - | - |
| heygen-hyperframes | checked | 8e8987097b96 | 8e8987097b96 | 10 | 10 | 10 | 10 | 0 |
| testland-qa | unchanged | cfa6817f796f | cfa6817f796f | - | - | 0 | - | - |

## Candidates

| Candidate | Kind | Status | License | Findings (H/C) |
| --- | --- | --- | --- | --- |
| New skill: Security Audit | new-skill | blocked | MIT | 7/0 |
| Update heygen-com/hyperframes/hyperframes | metadata-correction | blocked | Apache-2.0 | 0/0 |
| Update heygen-com/hyperframes/hyperframes-cli | update | blocked | Apache-2.0 | 0/0 |
| Update heygen-com/hyperframes/hyperframes-registry | update | blocked | Apache-2.0 | 0/0 |
| Update heygen-com/hyperframes/media-use | metadata-correction | blocked | Apache-2.0 | 0/0 |
| New skill: Agent Wrapped | new-skill | blocked | Apache-2.0 | 0/0 |
| New skill: Figma | new-skill | blocked | Apache-2.0 | 0/0 |
| New skill: Remotion to HyperFrames | new-skill | blocked | Apache-2.0 | 0/0 |
| New skill: Reverse Any Video | new-skill | blocked | Apache-2.0 | 0/0 |
| New skill: Slideshow | new-skill | blocked | Apache-2.0 | 0/0 |
| New skill: Style Sampling | new-skill | blocked | Apache-2.0 | 0/0 |

## Review

- `pending` candidates may be reviewed and promoted with `npm run candidate:promote -- --candidate <id> --write`.
- `blocked` candidates must resolve their blockers first.
- Discovery never changes a published revision or deletes an installed skill.
- Failed or partial sources are retried; they are never treated as successful checks.
