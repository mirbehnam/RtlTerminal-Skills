# Discovery Report - 2027-01-01

Run status: **partial**. Candidate limit: 20. Candidates are review artifacts and are not installable.

## Sources

| Source | Status | Observed commit | Checked commit | Skills | Total | Candidates | Blocked | Failed |
| --- | --- | --- | --- | ---: | ---: | ---: | ---: | ---: |
| expo-skills | unchanged | 759923e0f388 | 759923e0f388 | - | - | 0 | - | - |
| skydoves-compose-performance-skills | unchanged | 1b32f81724c0 | 1b32f81724c0 | - | - | 0 | - | - |
| microsoft-winui-gallery | unchanged | 4b8855ba14c7 | 4b8855ba14c7 | - | - | 0 | - | - |
| nextlevelbuilder-ui-ux-pro-max | checked | c5bf3c9af749 | c5bf3c9af749 | 7 | 7 | 5 | 5 | 0 |
| ciembor-agent-rules-books | unchanged | 893a88a6fce3 | 893a88a6fce3 | - | - | 0 | - | - |
| kangarooking-cangjie-skill | unchanged | 9ebc23b8733e | 9ebc23b8733e | - | - | 0 | - | - |
| petergpt-cpp-3d-styles | unchanged | 21d98c164488 | 21d98c164488 | - | - | 0 | - | - |
| jame581-godot-prompter | truncated | 30da60cd25a6 | 27fb5b28aadc | 16 | 60 | 2 | 2 | 0 |
| openai-official | unchanged | 49f948faa925 | 49f948faa925 | - | - | 0 | - | - |
| vercel-agent-browser | checked | e8d8cd2531f4 | e8d8cd2531f4 | 1 | 1 | 1 | 1 | 0 |

## Candidates

| Candidate | Kind | Status | License | Findings (H/C) |
| --- | --- | --- | --- | --- |
| Update nextlevelbuilder/ui-ux-pro-max-skill/brand | update | blocked | MIT | 0/0 |
| Update nextlevelbuilder/ui-ux-pro-max-skill/design | metadata-correction | blocked | MIT | 0/0 |
| Update nextlevelbuilder/ui-ux-pro-max-skill/design-system | update | blocked | MIT | 0/0 |
| Update nextlevelbuilder/ui-ux-pro-max-skill/ui-styling | update | blocked | Apache-2.0 | 0/0 |
| Update nextlevelbuilder/ui-ux-pro-max-skill/ui-ux-pro-max | update | blocked | MIT | 0/0 |
| Update jame581/godotprompter/rendering-pipeline | update | blocked | MIT | 0/0 |
| Update jame581/godotprompter/ai-navigation | update | blocked | MIT | 0/0 |
| Update vercel-labs/agent-browser/agent-browser | update | blocked | Apache-2.0 | 0/0 |

## Review

- `pending` candidates may be reviewed and promoted with `npm run candidate:promote -- --candidate <id> --write`.
- `blocked` candidates must resolve their blockers first.
- Discovery never changes a published revision or deletes an installed skill.
- Failed or partial sources are retried; they are never treated as successful checks.
