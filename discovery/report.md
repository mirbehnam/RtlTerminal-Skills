# Discovery Report - 2026-12-19

Run status: **completed**. Candidate limit: 20. Candidates are review artifacts and are not installable.

## Sources

| Source | Status | Observed commit | Checked commit | Skills | Total | Candidates | Blocked | Failed |
| --- | --- | --- | --- | ---: | ---: | ---: | ---: | ---: |
| ianinspire-agent-skills2 | checked | 92c327e525da | 92c327e525da | 1 | 1 | 1 | 1 | 0 |

## Candidates

| Candidate | Kind | Status | License | Findings (H/C) |
| --- | --- | --- | --- | --- |
| New skill: Ffmpeg | new-skill | blocked | MIT | 0/0 |

## Review

- `pending` candidates may be reviewed and promoted with `npm run candidate:promote -- --candidate <id> --write`.
- `blocked` candidates must resolve their blockers first.
- Discovery never changes a published revision or deletes an installed skill.
- Failed or partial sources are retried; they are never treated as successful checks.
