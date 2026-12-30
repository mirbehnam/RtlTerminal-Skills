# Discovery Report - 2026-12-30

Run status: **completed**. Candidate limit: 20. Candidates are review artifacts and are not installable.

## Sources

| Source | Status | Observed commit | Checked commit | Skills | Total | Candidates | Blocked | Failed |
| --- | --- | --- | --- | ---: | ---: | ---: | ---: | ---: |
| erkamyaman-rust-anything | checked | ef777c506aca | ef777c506aca | 1 | 1 | 1 | 1 | 0 |
| wshobson-agents | unchanged | 6bd882757248 | 6bd882757248 | - | - | 0 | - | - |
| jayrha-agent-skills | unchanged | 090f63b75984 | 090f63b75984 | - | - | 0 | - | - |
| heydamir-unslop | checked | 86c7e48a902b | 86c7e48a902b | 1 | 1 | 1 | 1 | 0 |
| ibelick-skills | unchanged | 301548b627b2 | 301548b627b2 | - | - | 0 | - | - |
| unity-technologies-skills | unchanged | e1193de64328 | e1193de64328 | - | - | 0 | - | - |
| timelapsetech-mediaskills | checked | 54ef0f7bc136 | 54ef0f7bc136 | 3 | 3 | 3 | 3 | 0 |
| android-skills | unchanged | c3391a1fd074 | c3391a1fd074 | - | - | 0 | - | - |
| anthropic-official | unchanged | 719bc4d77075 | 719bc4d77075 | - | - | 0 | - | - |
| heygen-hyperframes | checked | 427caa5ee81a | 427caa5ee81a | 10 | 10 | 10 | 10 | 0 |

## Candidates

| Candidate | Kind | Status | License | Findings (H/C) |
| --- | --- | --- | --- | --- |
| New skill: Rust Anything | new-skill | blocked | MIT | 0/0 |
| New skill: Unslop | new-skill | blocked | CC-BY-4.0 | 0/0 |
| Update timelapsetech/mediaskills/audio | update | blocked | MIT | 0/0 |
| Update timelapsetech/mediaskills/image | update | blocked | MIT | 0/0 |
| New skill: Speech Captions | new-skill | blocked | MIT | 0/0 |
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
