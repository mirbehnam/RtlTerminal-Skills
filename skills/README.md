# Skills directory

This catalog does **not** vendor third-party skills.

Every skill remains in its publisher's repository and is resolved through the `source` object in `catalog.json`:

```json
{
  "repository": "https://github.com/anthropics/skills",
  "commit": "c82f95bc9d46711013adb11f692bcd915f559ce0",
  "path": "skills/frontend-design",
  "entryPoint": "SKILL.md"
}
```

## Why

- Preserve the publisher's license and attribution.
- Avoid stale copies and silent divergence.
- Keep this repository small.
- Let consumers fetch the exact revision they chose.
- Avoid implying that listing equals endorsement or review.

## Skill layout

Skills follow the [Agent Skills specification](https://agentskills.io/specification):

```text
skill-name/
├── SKILL.md          # Required: YAML frontmatter + instructions
├── scripts/          # Optional: executable code
├── references/       # Optional: on-demand documentation
└── assets/           # Optional: templates and static resources
```

A skill submission adds a metadata entry, not skill files. See [CONTRIBUTING.md](../CONTRIBUTING.md).
