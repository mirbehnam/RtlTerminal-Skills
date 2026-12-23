# Discovery Report - 2026-12-23

Run status: **partial**. Candidate limit: 20. Candidates are review artifacts and are not installable.

## Sources

| Source | Status | Observed commit | Checked commit | Skills | Total | Candidates | Blocked | Failed |
| --- | --- | --- | --- | ---: | ---: | ---: | ---: | ---: |
| erkamyaman-rust-anything | checked | b6bc1c31c7d6 | b6bc1c31c7d6 | 1 | 1 | 1 | 1 | 0 |
| timelapsetech-mediaskills | checked | e7b62ca5dff7 | e7b62ca5dff7 | 3 | 3 | 1 | 1 | 0 |
| flutter-skills | checked | 4525385100af | 4525385100af | 4 | 4 | 3 | 3 | 0 |
| semgrep-skills | checked | 68177b8830f9 | 68177b8830f9 | 2 | 2 | 2 | 2 | 0 |
| j4flmao-agent-skills | checked | bee4cfce5854 | bee4cfce5854 | 4 | 4 | 4 | 4 | 0 |
| agmmnn-desktop-feel | checked | e70bff15684f | e70bff15684f | 3 | 3 | 0 | 0 | 0 |
| omansour-local-voice-skill | checked | 9fc549b3d5a3 | 9fc549b3d5a3 | 1 | 1 | 1 | 1 | 0 |
| xiongxianfei-skillsmith | checked | ae71fc8cbb06 | ae71fc8cbb06 | 3 | 3 | 0 | 0 | 0 |
| netresearch-security-audit-skill | checked | c5d1431193fe | c5d1431193fe | 1 | 1 | 1 | 1 | 0 |
| jame581-godot-prompter | truncated | d791c0eb50ef | 27fb5b28aadc | 16 | 59 | 0 | 0 | 0 |

## Candidates

| Candidate | Kind | Status | License | Findings (H/C) |
| --- | --- | --- | --- | --- |
| New skill: Rust Anything | new-skill | blocked | MIT | 0/0 |
| New skill: Speech Captions | new-skill | blocked | MIT | 0/0 |
| Update flutter/skills/flutter-add-widget-test | update | blocked | BSD-3-Clause | 0/0 |
| Update flutter/skills/flutter-build-responsive-layout | update | blocked | BSD-3-Clause | 0/0 |
| Update flutter/skills/flutter-setup-localization | update | blocked | BSD-3-Clause | 0/0 |
| New skill: Code Security | new-skill | blocked | unknown | 0/0 |
| New skill: Semgrep | new-skill | blocked | unknown | 0/0 |
| New skill: Electron | new-skill | blocked | MIT | 0/0 |
| New skill: Qt | new-skill | blocked | MIT | 0/0 |
| New skill: Desktop Tauri | new-skill | blocked | MIT | 1/0 |
| New skill: Wpf | new-skill | blocked | MIT | 0/0 |
| New skill: Voice Local Mode | new-skill | blocked | MIT | 0/0 |
| New skill: Security Audit | new-skill | blocked | MIT | 7/0 |

## Review

- `pending` candidates may be reviewed and promoted with `npm run candidate:promote -- --candidate <id> --write`.
- `blocked` candidates must resolve their blockers first.
- Discovery never changes a published revision or deletes an installed skill.
- Failed or partial sources are retried; they are never treated as successful checks.
