# Maintainer Guide

The [statistics workflow](REPOSITORY-STATISTICS.md#scheduled-publication) is independent of content review and writes to `data/repository-stats`. Check its summary for stale or unavailable entries. The content pipeline retains its normal review and promotion flow. Use the [coverage report](PACK-COVERAGE.md) before changing curated pack membership.

This guide covers routine operation of the self-maintaining catalog. The agent/automation can prepare changes; a maintainer owns publication.

## 1. Daily / weekly routine

### Daily (automated)

- **Discovery and update detection** runs at `02:23 UTC`.
- It validates offline, resolves configured refs, detects content changes and writes candidates to `automation/v2-skill-discovery`.
- If only internal state changed, it is stored in the Actions cache and no commit or PR is created.
- If candidates changed, one draft PR is created or updated.
- If a previous run pushed the branch but failed to create its PR, the next run recovers the PR from the existing branch diff.
- A PR closed for the exact same branch revision is not recreated automatically; new commits allow a new PR.
- Conflicts while merging `catalog-v2` into an automation branch fail the job with a clear message; no force-push or blind conflict resolution is used.

### Weekly (automated)

- **Catalog health** runs Monday at `03:17 UTC`.
- Checks external catalog formats and fully verifies every published skill manifest, entry-point hash and license text.
- Uploads a machine-readable report and writes a job summary.
- Fails the health gate on hard source failures or any upstream mismatch. Transient source failures are recorded but do not fail the gate.

### Per pull request (automated)

- **Validate catalog** checks schemas, references, security invariants, snapshot freshness and tests.
- It runs with `contents: read` and does not execute skill content.

## 1.1 Current contract

- Read `catalogVersion` from the exact checkout. Follow [Free Local Mode](FREE-LOCAL-MODE.md) for admission and refresh.
- Schema version: `2`; v1 reference schemas remain under `schemas/v1/`.
- Snapshot `base` uses `branch` on `main` and `commit` in release bundles.
- Promotion is transactional and validates the exact candidate revision before writing.
- See [MIGRATION-v1-to-v2.md](MIGRATION-v1-to-v2.md) before connecting a v1-only consumer.

## 2. Reviewing a discovery PR

1. Open the draft PR created by **Discovery and update detection**.
2. Read `discovery/report.md`.
3. Inspect `discovery/candidates.json` for the proposed entries.
4. Check:
   - source repository and commit;
   - license detection and evidence;
   - file change summary;
   - security findings;
   - blockers and reasons.
5. Reject irrelevant candidates by marking them `rejected` (with a note) or simply do not promote them.
6. For a valid candidate, assign a category and run promotion.

Candidates with high-severity findings, missing licenses or invalid frontmatter are blocked and cannot be promoted.

## 3. Promoting a candidate

### Local

```bash
npm run discovery:dry
npm run candidate:promote -- --candidate "<candidate-id>" --category <category-id>
npm run candidate:promote -- --candidate "<candidate-id>" --category <category-id> --write
npm run normalize
npm run snapshot:build
npm run check
```

Review the diff and open a pull request.

### GitHub workflow

Run **Promote candidate** with:

- `candidate_id` (required);
- `category` (required unless the proposed entry already has one);
- optional `version`;
- optional `notes`;
- `dry_run` (default `true`).

Setting `dry_run` to `false` creates/updates a draft PR on `automation/candidate-promotion`. The workflow validates before and after promotion and never merges.

### Lifecycle changes

A lifecycle candidate (`broken-source`, `deprecation` or any non-active proposed status) preserves the last valid content revision and its integrity, license and scan evidence. Promotion does not require the content to still exist at the target revision. If the skill is removed from a pack, `packs.json` and `packsVersion` are updated in the same transaction; a pack that would fall below two skills blocks promotion until a maintainer updates it.

### Security status downgrade

If a new automated assessment finds a serious problem in unchanged published content, discovery creates a pending `metadata-correction` security-status candidate. It preserves the published revision, integrity and license, records the flagged findings, and proposes `needs-review`. This candidate is not blocked by the unsafe finding because it does not publish changed content. Promotion removes the skill from packs; for this security downgrade only, a pack that would fall below two skills is removed instead of blocking the safety update. Normal unsafe-content candidates remain blocked and cannot be promoted.

### Batch review

The daily automation runs **Batch promotion review** after a successful scheduled Discovery. It consumes the discovery candidate queue and creates/updates a single draft `automation/catalog-batch` PR:

- eligible active candidates are revalidated against upstream;
- new skills get a confident category suggestion;
- stale, blocked, ambiguous or invalid candidates are skipped with a reason and remain pending;
- catalog version is bumped once per batch;
- catalog, candidate approvals, superseded history and snapshot are updated together;
- no auto-merge or release is performed.

Manual review remains required before merging the draft batch PR. The older single-candidate **Promote candidate** workflow is still available for exceptional cases.

### Test-only bypass

`--skip-upstream-verify` is available only with `RTL_PROMOTION_TEST_MODE=1` and a temporary root outside the repository. It cannot be used against the real repository and is not exposed by the maintainer workflow.

## 4. Required GitHub repository settings

The agent cannot and did not change repository settings. A maintainer must verify:

### Actions

- Actions are enabled.
- Scheduled workflows are allowed.
- Default workflow permissions are at least read. The workflows request only the scopes they need.
- Critical Actions are pinned to immutable commit SHAs with version comments so dependency updaters can propose updates.
- If using the repository `GITHUB_TOKEN` to create pull requests, enable **Allow GitHub Actions to create and approve pull requests** under **Settings → Actions → General**.
- Branch protection should require **Validate catalog** and disallow direct pushes to `main` if that matches project policy.
- Do not enable auto-merge for automation PRs.

### Optional GitHub App for fully triggered checks

GitHub does not start workflows for events caused by `GITHUB_TOKEN`. If you require normal `pull_request` checks on automation PRs:

1. Create a GitHub App installed on this repository.
2. Grant repository permissions:
   - Contents: read and write
   - Pull requests: read and write
   - Metadata: read
3. Add repository secrets:
   - `DISCOVERY_APP_ID`
   - `DISCOVERY_APP_PRIVATE_KEY`
   - optionally `PROMOTE_APP_ID` and `PROMOTE_APP_PRIVATE_KEY`
4. The workflows use the App token when present. Without it, `validate-automation.yml` validates the automation branch with a read-only token.

Do not store a long-lived PAT in the repository.

### Release

- Releases are created only by the tag workflow (`v*`).
- No release is created by discovery or promotion runs.
- `npm run build:release -- --expect-tag vX.Y.Z` enforces that the tag matches the catalog version.

## 5. Adding a discovery source

1. Confirm the publisher repository and allowed skill paths.
2. Add an entry to `discovery-sources.json`.
3. Define license scope and limits.
4. Run `npm run validate`.
5. Run `npm run discovery:dry -- --source <id> --force`.
6. Review candidates before enabling a write run.

Do not add a source by editing workflow logic. The engine is configuration-driven.

## 6. Adding or changing a catalog source

Catalog sources live in `sources.json`. A source must have a verified static URL and format. If no stable catalog exists:

- `catalogUrl: null`;
- `catalogFormat: "unknown"`;
- `providerType: "unknown"`;
- `usableAs: "unsupported"`;
- `defaultEnabled: false`.

Tech Leads Club currently follows this path.

## 7. Health failures

Inspect the **Catalog health** job summary and artifacts.

| Status | Action |
| --- | --- |
| `healthy` | None |
| `temporarily-unavailable` | Retry next run; do not edit catalog |
| `rate-limited` | Check token/rate limits; do not edit catalog |
| `invalid-format` | Inspect source or upstream parser; candidate/PR may be needed |
| `unsupported-schema` | Adapter/schema update required |
| `integrity-mismatch` | Do not trust the revision; investigate content change |
| `license-changed` | Review license text; block publication until resolved |
| `unknown` | Inspect logs manually; do not guess |

Network failures never delete or deprecate a skill automatically.

## 8. Source outages and deprecation

- A failed check is not a deprecation signal.
- A missing path in a successfully fetched tree produces a `broken-source` candidate for review.
- Only a maintainer can set `status: "deprecated"`, `"archived"`, `"moved"`, `"temporarily-unavailable"` or `"needs-review"`.
- Deprecated entries remain in the catalog for installed-version resolution but are excluded from packs and new installs.

## 9. Rollback

If a promoted catalog is wrong:

1. Revert the promotion commit on `main` (including `catalog.json`, `packs.json`, `snapshot.json` and `discovery/candidates.json` when changed).
2. Rebuild and validate:

   ```bash
   npm run validate
   npm run snapshot:build
   npm run check
   ```

3. If a release was published, publish a new patch release; do not delete a release silently.
4. Keep the previous snapshot available as last-known-good.

Consumers must retain installed skills even if a catalog entry is removed. This repository does not manage installed copies.

## 10. Scheduled workflow limitations

GitHub scheduled workflows:

- may start late;
- are disabled after 60 days of repository inactivity;
- run on the default branch;
- share runner capacity;
- can be manually triggered with `workflow_dispatch`.

A maintainer should run discovery and health manually after long inactivity.

## 11. Manual command reference

```bash
npm ci --ignore-scripts
npm run check
npm run snapshot:check
npm run discovery:dry
npm run discovery:run -- --source anthropic-official --force --output artifacts/discovery-run.json
npm run discovery:gate -- artifacts/discovery-run.json
npm run candidate:promote -- --candidate "<id>" --category <category>
npm run verify:skill -- --skill <id> --dir <downloaded-directory>
npm run check:upstream -- --strict
npm run check:sources -- --strict
npm run build:release -- --expect-tag v<catalogVersion>
```

## 12. What remains manual by design

- Candidate approval and category selection.
- Security review and compatibility verification.
- Catalog source additions.
- Release publication.
- Repository settings and GitHub App setup.
- Any change to the published catalog revision.

No automation may silently publish unreviewed content or update an installed skill.

## Publication channels

Keep the `main` distribution frozen at `0.7.0`; CI checks its exact bytes against `compat/0.7.0/snapshot.json`. Content work and all promotion PRs target `catalog-v2`, whose `catalog-channel.json` sets `branch` to `catalog-v2`. Scheduled workflows remain defined on the default branch but check out the active channel. New automation branches use the `automation/v2-` namespace so old pending branches cannot leak into this channel. Keep shared tooling fixes synchronized between both branches without merging current content into `main`. Never redirect the existing legacy feed. Run `node scripts/check-channel.mjs --expected <target-branch>` before merging.
