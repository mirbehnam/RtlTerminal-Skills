# Discovery and Candidate Management

Discovery turns approved publisher repositories into **review candidates**. It never publishes a skill directly and never changes a pinned catalog revision.

## 1. Two source concepts

| Concept | File | Purpose |
| --- | --- | --- |
| **Catalog Sources** | `sources.json` | Catalogs that a consumer may display or adapt (native, custom JSON, Markdown, unsupported) |
| **Discovery Sources** | `discovery-sources.json` | Publisher repositories that the automation may scan for new skills and revisions |

Enabling a catalog source does not add its contents to this repository. Enabling a discovery source does not make any discovered skill installable.

## 2. Configuration contract

`discovery-sources.json` contains a global `policy` and an ordered `sources` array.

### Policy

| Field | Meaning |
| --- | --- |
| `maxSourcesPerRun` | Hard limit on sources processed per run |
| `maxSkillsPerSource` | Hard limit on skill directories inspected per source |
| `maxCandidatesPerRun` | Global candidate cap |
| `maxFilesPerSource` | File-count cap per skill |
| `maxFileBytes` | Per-file download cap |
| `maxTotalBytesPerSource` | Total download cap per skill |
| `timeoutMs` | Network timeout |
| `concurrency` | Maximum parallel file fetches |
| `requireImmutableCommit` | Must remain `true`; candidates use full commit SHAs |
| `discoveryBranch` | Stable automation branch (`automation/skill-discovery`) |

### Source

| Field | Meaning |
| --- | --- |
| `id` | Stable discovery source ID, not a catalog source ID |
| `publisher` | Publisher ID, display name and HTTPS URL |
| `repository` | GitHub repository URL |
| `ref` | Branch or ref used to resolve a commit |
| `allowedPaths` | Directories that may contain skills |
| `excludePaths` | Explicitly ignored directories |
| `catalog` | Publisher and source slug used to construct catalog IDs |
| `license` | `skill-directory`, `repository-root` or `unknown`, plus a hint path |
| `discovery` | `enabled`, `includeNew`, `includeUpdates`, `maxSkills` |
| `limits` | Per-source timeout, file, byte and concurrency limits |
| `priority` | Stable processing order; lower first |

Adding a publisher is a configuration change, not an engine rewrite. The default source set covers Anthropic, OpenAI, Vercel Labs, Microsoft and HeyGen.

### Current exclusions

Anthropic's `claude-api` is excluded because its upstream frontmatter description exceeds the Agent Skills 1024-character limit. `doc-coauthoring` is excluded because no license file was detected at the audited revision. Other low-relevance Anthropic demos are excluded to keep the candidate queue focused.

## 3. Discovery flow

```text
configured source
      │
      ├─ resolve ref → immutable commit
      ├─ fetch Git tree (bounded)
      ├─ filter SKILL.md under allowedPaths
      ├─ quick fingerprint per skill directory
      ├─ skip unchanged cataloged revisions
      ├─ full snapshot for new/changed skills
      │    ├─ SHA-256 every file
      │    ├─ deterministic tree hash
      │    ├─ frontmatter parse + name/path check
      │    ├─ license text detection
      │    └─ static security scan
      ├─ compare with catalog entry
      └─ write candidate / update report
```

The full snapshot is produced by `scripts/lib/skill-source.mjs`. No downloaded content is executed.

### Quick fingerprint vs full tree hash

- **Quick fingerprint** is computed from Git tree entries (`mode`, `type`, `size`, blob SHA, path). It avoids downloading unchanged skills.
- **Full tree hash** is `sha256-tree-v1` over per-file SHA-256 values. It is stored in the catalog for install-time verification.

A repository can change without changing a particular skill. Discovery compares per-skill content and does not emit an update when the skill's full content ID is unchanged.

## 4. Candidate records

Candidates live in `discovery/candidates.json` and are validated against `schemas/candidates.schema.json`.

Each candidate includes:

- deterministic `candidateId`;
- `kind` (`new-skill`, `update`, `license-change`, `dependency-change`, `metadata-correction`, `broken-source`, `deprecation`);
- `status` (`pending`, `approved`, `rejected`, `blocked`, `superseded`);
- logical ID, source identity, source path, from/to revision;
- a proposed catalog entry;
- file change summary;
- license, frontmatter and security-scan evidence;
- blockers and reasons.

`pending` candidates are review artifacts. They are not returned by the published catalog and are not installable.

### Blocked candidates

A candidate is blocked when:

- frontmatter is invalid;
- no license file is detected;
- license text cannot be matched;
- the static scan reports a high-severity finding;
- the generated ID collides with a different source identity.

A blocked candidate must be fixed at the source or explicitly assessed. The promotion tool refuses blocked candidates.

### Candidate status changes

- Discovery sets new findings to `pending` or `blocked`.
- A newer revision supersedes an older pending candidate.
- Approved and rejected history is preserved.
- Running the same discovery twice does not rewrite unchanged records.

## 5. State and idempotency

`discovery/state.json` records the resolved commit and quick fingerprint per source skill. It is an optimization, not published catalog data.

- No candidates → no candidate/report/state write in the repository.
- Same source commit → source is skipped.
- Content-identical change → no update candidate.
- Same candidate → no file rewrite.
- A stale state can be bypassed with `--force`.
- The GitHub Actions workflow restores/saves `discovery/state.json` with the Actions cache, so an unchanged source does not require a commit just to advance optimization state.
- Local runs do not use the Actions cache. A content-identical repository change may be rescanned on the next local run; this is a performance cost, not a correctness issue.

## 6. Promotion

Publication is a maintainer action.

```bash
# Inspect a proposed entry
npm run candidate:promote -- --candidate "<candidate-id>" --category <category-id>

# Apply after review
npm run candidate:promote -- --candidate "<candidate-id>" --category <category-id> --write
npm run normalize
npm run snapshot:build
npm run check
```

The promotion tool:

1. requires a `pending` candidate with no blockers;
2. requires a valid category;
3. requires matched license evidence and a completed scan;
4. checks that the catalog revision has not changed since discovery;
5. builds the catalog entry and bumps the catalog version (minor for a new skill, patch for an update);
6. validates in memory before writing;
7. writes the catalog, candidate approval, and snapshot;
8. rolls back on any full-repository validation failure.

It never merges a PR and never publishes a release.

The maintainer workflow **Promote candidate** wraps the same tool in a draft PR. It defaults to dry-run.

## 7. Automation workflow

`.github/workflows/discovery.yml` runs daily and on manual dispatch.

- Offline validation runs before network discovery.
- A stable branch `automation/skill-discovery` is reused.
- No changes → no commit and no PR.
- Changes → commit `discovery/`, push branch, create/update one draft PR.
- The PR body is the generated discovery report.
- The workflow never merges.
- Dry-run is the manual default.

### GitHub token limitation

GitHub does not start new workflow runs for events caused by the repository `GITHUB_TOKEN`. A candidate PR created with `GITHUB_TOKEN` may therefore not trigger the normal `pull_request` validation workflow.

This repository handles that honestly:

1. The discovery job validates the catalog and candidate schema before pushing.
2. `validate-automation.yml` runs after the discovery workflow and checks out `automation/skill-discovery` with a read-only token.
3. For required PR checks, configure a GitHub App token as documented in [MAINTAINER-GUIDE.md](MAINTAINER-GUIDE.md). An App-created PR triggers normal workflows.

No security setting is bypassed. No long-lived PAT is stored.

## 8. Update detection details

The engine distinguishes:

| Change | Candidate |
| --- | --- |
| New `SKILL.md` under an allowed path and `includeNew` | `new-skill` |
| Existing skill content changes | `update` |
| Existing skill license text/SPDX changes | `license-change` |
| `requirements.txt`, `package.json`, `pyproject.toml`, etc. changes | `dependency-change` |
| Existing catalog path disappears from a successful tree | `broken-source` |
| Repo commit changes but skill content is identical | **No candidate** |
| Network timeout/rate limit/404 | **No candidate and no deprecation** |
| Skill path renamed | New/broken candidates for review; provenance must be resolved manually |

Lifecycle states are never changed automatically by a failed network check.

## 9. Security boundaries

- Discovery reads only configured GitHub repositories and allowed paths.
- HTTPS only; no localhost, private IPs, link-local or metadata endpoints.
- Bounded timeout, size, concurrency and candidate count.
- No redirects outside the host allowlist.
- GitHub credentials are sent only to `api.github.com`.
- No shell command is built from repository metadata.
- No skill script is executed.
- High-severity static findings block a candidate.

The static scan is heuristic. It is not a security approval, malware scanner or sandbox.

## 10. Scaling

Current limits keep daily runs cheap:

- six approved sources;
- one GitHub tree request per changed repository;
- per-skill content downloads only for new/changed entries;
- state-based source skipping;
- candidate cap.

If the catalog grows to thousands of entries:

1. shard discovery state by source;
2. store source state in an Actions cache or artifact;
3. add a per-source candidate cap;
4. split snapshots only when measured size requires it;
5. keep local search fields in the catalog.

Do not add a database, search server or queue until measurements justify it.

## 11. Manual commands

```bash
npm run discovery:dry
npm run discovery:dry -- --source anthropic-official --force
npm run discovery:run -- --limit 5 --write
npm run candidate:promote -- --candidate "<id>" --category <category> --write
npm run check
npm run check:upstream -- --strict
npm run check:sources -- --strict
```

`npm run discovery:dry` is safe by default: it writes nothing.
