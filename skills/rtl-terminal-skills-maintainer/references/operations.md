# Repository operations

All repository paths below are relative to the **target checkout**, not this installed skill. Run repository commands from that checkout. These are starting points: read current `package.json`, configuration and CLI argument parsers before using a flag. Several CLIs do not implement `--help`.

Channel names and branch-specific examples here describe the original repository. For an independent catalog, apply its configured identity and branch policy using [new-repository.md](new-repository.md).

## Data map

| Work | Files / implementation |
| --- | --- |
| Channel and legacy freeze | `catalog-channel.json`, `compat/`, `scripts/lib/channels.mjs`, `scripts/check-channel.mjs` |
| Installable identities and full upstream manifests | `catalog.json`, `schemas/catalog.schema.json` |
| Packs and ordering | `packs.json`, `schemas/packs.schema.json`, `assets/packs/` |
| External catalog registry | `sources.json`; distinct from publisher Discovery configuration |
| Upstream discovery | `discovery-sources.json`, `scripts/lib/discovery.mjs` |
| Review queue / cache | `discovery/candidates.json`, `discovery/state.json`, `discovery/report.md` |
| Independent local admission | `local-reviews.json`, `scripts/lib/local-mode.mjs` |
| Transactional publication | `scripts/promote-candidate.mjs`, `scripts/batch-promote.mjs` |
| Cross-file rules and formatting | `scripts/lib/validation.mjs`, `scripts/lib/repository.mjs` |
| Pinned upstream reads and scans | `scripts/lib/skill-source.mjs`, `scripts/lib/security-scan.mjs`, `scripts/lib/verification-limits.mjs` |
| Snapshot and bundle | `scripts/lib/snapshot.mjs`, `scripts/build-release.mjs` |
| Statistics | `repository-stats.json`, `scripts/repository-stats.mjs`, `docs/REPOSITORY-STATISTICS.md` |

## Local verification

Use `npm.cmd` instead of `npm` if PowerShell blocks the `.ps1` shim. Node 22+ is the repository's declared runtime; inspect the current package for changes.

```sh
npm ci --ignore-scripts
npm run check
npm run snapshot:check
node scripts/check-channel.mjs --expected catalog-v2
```

For legacy tooling work, the last command targets `main`. If data changed on the current channel, normalize and rebuild **before** those checks:

```sh
npm run normalize
npm run snapshot:build
```

Normalization and Snapshot rebuilding write files. Do not use them to bless changed legacy data. Preserve catalog and pack versioning rules independently; a metadata/pack-only operation should not invent upstream skill versions. Build a local release bundle when distribution/assets changed using `npm run build:release`; that command writes `dist/` and does not authorize or publish a release.

## Discovery and review

```sh
npm run discovery:dry -- --source <source-id> --force --output artifacts/discovery-review.json
```

Inspect the configured allowed/excluded paths, selected commit, full file inventory, entrypoint, license evidence, scan coverage and all blockers. Source-specific file/byte limits are maintainer-owned; never enlarge them from untrusted candidate metadata. Consumer bounds are separate. Network/rate-limit failures preserve last-known-good data and do not justify deprecation or bypasses.

When candidate persistence is part of the task:

```sh
npm run discovery:run -- --source <source-id> --write --output artifacts/discovery-run.json
npm run local:review
```

The second command checks the review ledger; it does not create independent evidence. After actually reviewing a workflow and pinning its tree in `local-reviews.json`, `npm run local:review -- --write` recomputes queue assessments. This does not approve or publish candidates.

## Promotion and packs

```sh
npm run candidate:promote -- --candidate <candidate-id> --category <category-id>
npm run candidate:promote -- --candidate <candidate-id> --category <category-id> --write
npm run batch:promote -- --dry-run --output artifacts/batch-review.json
```

Run the write form only for the requested selection. A filtered `--source-candidates <file>` is a reconciliation input, **not an eligibility allowlist**: inspect the batch plan because the existing root queue is also considered. Prefer single-candidate promotion when the task names only one or a few IDs and other eligible pending records exist. Do not edit away review history to force a desired batch result.

After additions, ensure pack IDs reference active entries and that artwork has recorded license attribution. Shift ordering without changing unrelated memberships; preserve featured placement and maintainer metadata across updates. Then normalize, rebuild Snapshot, run checks and replay promotion to verify no-op behavior. Regression fixtures live under `scripts/tests/`; never weaken production validation to accommodate a fixed fixture count.

For focused upstream verification, use `npm run check:upstream -- --only <skill-id> --strict`; use the full strict check when changes warrant it. A quick entrypoint check does not verify a complete tree. Source/consumer health uses `npm run check:sources -- --strict`.

## Publication

Inspect live workflow YAML; scheduled workflows execute from the default branch but check out `catalog-v2`. Content PRs target `catalog-v2`, automation branches use `automation/v2-`, and statistics publish separately to `data/repository-stats`. Do not reuse stale legacy automation branches or force-resolve unrelated conflicts.

Create/update a reviewable PR, inspect exact-head CI and merge only within current authorization. Following publication, resolve the target branch to one immutable commit, fetch its Snapshot and listed files, check sizes/hashes/aggregate ID, and verify the legacy feed against its frozen baseline. Do not change IPs, API hosts or the existing legacy URL to perform a channel upgrade. Consumer changes belong to `docs/CPP-VIDEO-CLIENT-HANDOFF.md` and the separate application repository.
