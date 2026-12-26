# Discovery Report - 2026-12-26

Run status: **partial**. Candidate limit: 20. Candidates are review artifacts and are not installable.

## Sources

| Source | Status | Observed commit | Checked commit | Skills | Total | Candidates | Blocked | Failed |
| --- | --- | --- | --- | ---: | ---: | ---: | ---: | ---: |
| android-skills | checked | c3391a1fd074 | c3391a1fd074 | 3 | 3 | 3 | 3 | 0 |
| janestreet-agent-skills | unchanged | 45a7e47ad18b | 45a7e47ad18b | - | - | 0 | - | - |
| wshobson-agents | checked | 6bd882757248 | 6bd882757248 | 1 | 1 | 0 | 0 | 0 |
| jayrha-agent-skills | unchanged | 090f63b75984 | 090f63b75984 | - | - | 0 | - | - |
| heydamir-unslop | unchanged | 7b01aa91a3f0 | 7b01aa91a3f0 | - | - | 0 | - | - |
| ibelick-skills | checked | 301548b627b2 | 301548b627b2 | 7 | 7 | 0 | 0 | 0 |
| unity-technologies-skills | unchanged | e1193de64328 | e1193de64328 | - | - | 0 | - | - |
| jame581-godot-prompter | truncated | d791c0eb50ef | 27fb5b28aadc | 16 | 59 | 0 | 0 | 0 |
| erkamyaman-rust-anything | checked | 7274a4e974b9 | 7274a4e974b9 | 1 | 1 | 1 | 1 | 0 |
| timelapsetech-mediaskills | unchanged | e7b62ca5dff7 | e7b62ca5dff7 | - | - | 0 | - | - |

## Candidates

| Candidate | Kind | Status | License | Findings (H/C) |
| --- | --- | --- | --- | --- |
| New skill: Migrate Xml Views to Jetpack Compose | new-skill | blocked | Apache-2.0 | 0/0 |
| New skill: Adaptive | new-skill | blocked | Apache-2.0 | 0/0 |
| New skill: Jetpack Compose Performance | new-skill | blocked | Apache-2.0 | 0/0 |
| New skill: Rust Anything | new-skill | blocked | MIT | 0/0 |

## Review

- `pending` candidates may be reviewed and promoted with `npm run candidate:promote -- --candidate <id> --write`.
- `blocked` candidates must resolve their blockers first.
- Discovery never changes a published revision or deletes an installed skill.
- Failed or partial sources are retried; they are never treated as successful checks.
