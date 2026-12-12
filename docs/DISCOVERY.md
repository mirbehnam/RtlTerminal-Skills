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
| `license` | `skill-directory` requires a notice in the Skill, `repository-root` reads the pinned repository notice, and `unknown` checks the Skill directory before falling back to the repository notice |

UI/UX Pro Max and Software Engineering Books monitor approved directories for updates after their initial import. Godot Prompter discovers new and changed entries within `skills/` while pack membership stays curated. The same source rotation and per-source Skill budget cover large inventories over successive runs.

An observation-only source can opt into `discovery.watchReleaseZip`. Discovery compares the resolved commit, release ID and ZIP asset IDs, sizes and digests, even when the tag or branch commit stays unchanged. Cangjie uses this mode. The report is a review signal and does not create an installable tree or bypass release review.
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

### Effective fingerprint vs full tree hash

- **Quick tree fingerprint** is computed from Git tree entries (`mode`, `type`, `size`, blob SHA, path).
- **Effective license fingerprint** covers the actual license path, scope, evidence SHA-256 and detected SPDX. A repository-root license change therefore changes the effective fingerprint of every skill using it; a skill-local license change affects only that skill.
- **Combined fingerprint** combines the quick tree fingerprint, effective license fingerprint and parser/scanner/config versions.
- **Full tree hash** is `sha256-tree-v1` over per-file SHA-256 values. It is stored in the catalog for install-time verification.

A repository can change without changing a particular skill. Discovery compares per-skill content **and effective license evidence**. It does not emit an update when both content and license are unchanged. A license text change with the same SPDX identifier still changes the evidence hash and produces a `license-change` candidate.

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
- `observation` (run ID, observed commit) and `revisionRelation`;
- explicit `supersedes` / `supersededBy` relationships;
- current blockers and review/invalidation history.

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
- Superseding is explicit and uses Git ancestry or direct revision relationships, never SHA string ordering.
- If revision ancestry is divergent or unknown, both candidates remain for review; neither is auto-superseded.
- Automated blockers are replaced by the current assessment on every merge.
- A previously approved candidate that receives a new blocker becomes `blocked` with an invalidation record.
- A resolved blocker can return a candidate to `pending`.
- Approved/rejected history is preserved, but a decision is never transferred to a different revision.
- Running the same discovery twice does not rewrite unchanged records.

## 5. State and idempotency

`discovery/state.json` is schema version 2 and records:

- engine, parser and scanner versions;
- a configuration fingerprint;
- the observed commit and the fully checked commit;
- source/skill status, attempts, last error and next retry run;
- the checked revision for each skill, so bounded runs resume;
- per-skill status: `complete`, `failed`, `missing` or `security-status`;
- quick, effective-license and combined fingerprints;
- last checked run for fairness.

It is an optimization and retry ledger, not published catalog data.

- Same source commit is skipped only when the source is **complete**, the configuration/version fingerprint matches and every relevant skill is current for that revision.
- A source is complete only when every relevant skill was checked successfully and no candidate/skill/lifecycle limit truncated the run.
- A large source with more skills than `maxSkills` completes across consecutive runs; checked skills are not reprocessed, and `checkedCommit` advances only when the revision is fully checked.
- Failed skills are retried on later runs even when the source commit is unchanged.
- Retry has bounded attempts and a small next-retry-run backoff; it is not an infinite loop.
- Fair ordering prioritizes failed skills, then unseen skills, then the least-recently-checked skills, preventing starvation. Source ordering uses the same oldest-first/backoff rule.
- A truncated Git tree is never used to infer deletion.
- A content-identical change with unchanged license and security outcome produces no candidate, but state may still advance.
- A changed license, scanner outcome, structural result or review outcome produces a candidate even when the content ID is unchanged.
- Transient license fetch failures are not cached as missing licenses and do not poison other skills sharing the same license.
- State is written after candidate results; state-only changes are cached/artifacts and do not create a repository commit or PR.
- Cached state is reconciled against the actual candidate queue. If candidates are lost, the affected skills are re-evaluated; a rejected candidate is not recreated.
- A stale state can be bypassed with `--force`. Force still respects source/skill/candidate limits, but it does not skip completed paths based on prior state; selected paths are re-read from upstream.
- A security regression on unchanged published content creates a pending `metadata-correction` security-status candidate instead of a blocked content candidate. It preserves the last valid revision and asks the maintainer to downgrade the skill to `needs-review`.
- The GitHub Actions workflow restores `discovery/state.json` into `$RUNNER_TEMP/rtl-discovery-state/state.json`, never into the Git working tree. The cache is applied only after the automation branch is checked out.
- Cached and repository-branch state are validated separately. The repository branch wins when its `runCounter` is newer or equal; the cache wins only when it is strictly newer. Invalid cache data is ignored.
- After discovery, the current `discovery/state.json` is copied back into the temp cache path and saved under a per-run/per-attempt key. Losing or rejecting the cache only causes a rescan; it never deletes candidates or changes the catalog.
- Dry-run writes no catalog, candidate, state or permanent report file.

## 6. Promotion

Publication is a maintainer action.

```bash
# Inspect a proposed entry
npm run candidate:promote -- --candidate "<candidate-id>" --category <category-id>

# Review all eligible candidates without writing
npm run batch:promote -- --source-candidates discovery/candidates.json --dry-run

# Apply a reviewed batch
npm run batch:promote -- --source-candidates discovery/candidates.json --write

# Apply after review
npm run candidate:promote -- --candidate "<candidate-id>" --category <category-id> --write
npm run normalize
npm run snapshot:build
npm run check
```

The promotion tool:

1. requires a `pending` candidate with no blockers and matching source identity;
2. requires a valid category;
3. verifies exact license path and evidence hash, plus a completed, complete-coverage scan for active content;
4. checks that the catalog revision has not changed since discovery;
5. verifies the pinned content, entry-point hash, license text and fresh scan against upstream unless explicit test mode is enabled;
6. builds the catalog entry and bumps the catalog version (minor for a new skill, patch for an update);
7. validates in memory before writing;
8. writes catalog, candidate approval, packs (when a lifecycle change removes a skill from a pack) and snapshot;
9. rolls back all written files on any full-repository validation failure.

Lifecycle candidates (`broken-source`, `deprecation` or any non-active proposed status) preserve the last valid content revision, integrity, license evidence and scan evidence. They do not require the content to still exist at the new revision. A non-active skill is removed from packs transactionally; a pack that would fall below two skills blocks promotion until a maintainer updates it.

`--skip-upstream-verify` is test-only. It requires `RTL_PROMOTION_TEST_MODE=1` and a temporary root outside the repository, so it cannot bypass production checks.

It never merges a PR and never publishes a release.

The maintainer workflow **Promote candidate** wraps the same tool in a draft PR. It defaults to dry-run.

### Batch review and promotion

`npm run batch:promote -- --source-candidates <path> --write` reviews all pending candidates and applies the eligible ones in one transaction:

- candidates must be active, pending, unblocked and free of stale revision/identity/integrity/license/security evidence;
- new skills need a confident category suggestion; updates keep their valid category;
- low-confidence categories, validation failures, stale upstream content and blocking findings are skipped with a reason;
- one catalog version bump is applied for the whole batch (minor when any new skill is added, otherwise patch);
- catalog, candidate approvals, superseded history and snapshot are written together with rollback;
- skipped active candidates remain pending so the batch PR never erases the review queue.

The default is a dry run. `--write` is used by the **Batch promotion review** workflow. That workflow maintains one draft PR when there is a catalog diff and never merges it.

## 7. Automation workflow

`.github/workflows/discovery.yml` runs daily and on manual dispatch.

- Offline validation runs before network discovery.
- A stable branch `automation/skill-discovery` is reused.
- No changes → no commit and no PR.
- Candidate/report changes → commit only `discovery/candidates.json`, `discovery/report.md` and `discovery/state.json`; push branch; create/update one draft PR.
- State-only changes are written to the Actions cache/artifact and do not create a commit or PR.
- A failed discovery step does not push partial candidates and does not run PR recovery.
- PR creation is independent of whether the current run committed anything. A missing PR is recovered from the remote branch diff.
- A closed PR for the same candidate diff or the exact same remote branch HEAD is not recreated automatically; the diff marker survives merge commits.
- A branch with no candidate diff closes a stale open PR and creates no duplicate.
- The PR body is the generated discovery report from the remote branch, with a content-addressed marker.
- Recovery diffs `origin/<branch>` against `origin/main` and resolves the remote SHA; a local, unpushed merge commit is never used for PR decisions.
- A Git fetch/query failure fails the step; it is never treated as an absent branch.
- The workflow never merges and never force-pushes.
- Dry-run is the manual default and creates no commit or PR.

`.github/workflows/batch-promote.yml` runs after a **successful scheduled** Discovery run, and on manual dispatch. It consumes the latest `automation/skill-discovery` candidate queue, revalidates upstream content, and writes eligible candidates into a single `automation/catalog-batch` draft PR. If nothing changes, it creates no commit or PR. An existing open batch PR is updated in place; a closed PR for the same diff is not recreated. PR #5 remains the discovery review queue; the batch PR is a separate catalog proposal.

### GitHub token limitation

GitHub does not start new workflow runs for events caused by the repository `GITHUB_TOKEN`. A candidate PR created with `GITHUB_TOKEN` may therefore not trigger the normal `pull_request` validation workflow.

This repository handles that honestly:

1. The discovery job validates the catalog and candidate schema before pushing.
2. `validate-automation.yml` runs after discovery **and** promotion, resolves both automation branches, checks out the exact SHA, merges current `main`, and validates with a read-only token.
3. The exact SHA is recorded in the job summary; if the branch moves during validation, the result is marked as applying only to the old SHA.
4. This fallback is **not equivalent** to a required PR check. For normal required checks, configure a GitHub App token as documented in [MAINTAINER-GUIDE.md](MAINTAINER-GUIDE.md). An App-created PR triggers normal workflows.

No security setting is bypassed. No long-lived PAT is stored.

## 8. Update detection details

The engine distinguishes:

| Change | Candidate |
| --- | --- |
| New `SKILL.md` under an allowed path and `includeNew` | `new-skill` |
| Existing skill content changes | `update` |
| Existing skill license text/SPDX changes | `license-change` |
| `requirements.txt`, `package.json`, `pyproject.toml`, etc. changes | `dependency-change` |
| Scanner/parser/policy change with a different security or structural outcome | `metadata-correction` or blocked candidate |
| Security regression for unchanged published content | pending `metadata-correction` security-status candidate to `needs-review` |
| Unsafe changed content | blocked candidate; never published automatically |
| Scanner-version change with an identical outcome | **No candidate** |
| Existing catalog path disappears from a successful tree | `broken-source` lifecycle candidate |
| Repo commit changes but skill content and effective license are identical | **No candidate** |
| Repository-root license text changes | `license-change` for every skill using it |
| Skill-local license text changes | `license-change` only for that skill |
| License removed/renamed/unknown | Blocked candidate with explicit reason |
| Network timeout/rate limit/404/truncated tree | **No candidate, no deprecation, retry later** |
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
- Scan coverage records total, eligible, scanned, skipped, binary, unsupported and oversized files, plus truncated findings.
- `coverage.complete` means every eligible text file was scanned. Binary, unsupported and oversized files are reported separately and are not treated as reviewed.
- An incomplete scan is marked `partial`, flagged for maintainer review and blocks active promotion.
- Reaching the findings limit is never reported as a complete scan.

The static scan is heuristic and bounded. It is not a security approval, malware scanner, sandbox or complete prompt-injection detector.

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

## Local admission

The target checkout supplies `local-reviews.json`. An unknown commit or changed tree requires independent review. An optional API alone cannot establish eligibility. The engine includes the review ledger in its cache fingerprint and reassesses the merged queue, including unchanged observations. A blocked proposal remains outside active publication. Lifecycle and security downgrades can still proceed.

After an evidence review, run `npm run local:review -- --write` and inspect the queue diff before committing it with the ledger. This operation grants no approval. See [Free Local Mode](FREE-LOCAL-MODE.md) for the required evidence and fail-closed behavior.
