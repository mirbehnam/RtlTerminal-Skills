# Changelog

## 0.9.0 — Sculta local asset integration (2026-12-15)

- Add the independently authored `sculta-local-assets` adapter to C++ Video & Animation Production, Godot Game Development, Godot Prompter and Unity Game Development. Preserve the upstream original skill and GPL-3.0-or-later license.
- Pin reviewed official Node/WASM runtime files and disclose the bounded local smoke-test results. The engine is not bundled; full applications, servers, unreviewed releases and editor/renderer compatibility remain outside the verified route.
- Extend the existing native publisher scope with per-skill GPL detection and repository MIT fallback; keep existing native video profiles and the legacy feed intact.
- Restrict Discovery lifecycle/cache reconciliation to the configured path scope so an added allowed path cannot mark sibling skills missing.


## Pack collection 0.4.1

- Remove `phaser-core` and `phaser-arcade-physics` from Godot Game Development; retain their standalone catalog entries and the separate Godot Prompter pack.
- Describe Godot as user-installed and user-managed. Pack installation copies skill files; full applications and engines are manual prerequisites, not automatic helper-tool installs.
- Add a focused client handoff for enforcing helper-only installation, while preserving required-dependency disclosures and skill-files-only installation.


## 0.8.0 — Current channel (2026-12-14)

- Publish the C++ Video & Animation Production Pack first, with four independently pinned local workflow skills.
- Keep the existing `main` distribution frozen at `0.7.0`; updated clients opt into `catalog-v2` and verify its own immutable Snapshot.
- Bound C++ retrieval to 4,000 files / 60,000,000 bytes total. Preserve upstream instructions and the excluded independent cloud-review requirement.
- Route content automation to the current channel and add legacy freeze, channel locator and workflow routing regression checks.


All notable changes to this catalog are documented here. The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and catalog releases use [Semantic Versioning](https://semver.org/).

Schema changes and catalog changes are versioned independently. See [docs/CATALOG-SPECIFICATION.md](docs/CATALOG-SPECIFICATION.md).

## [Unreleased] — 2026-12-12

### Catalog 0.7.0 and Packs 0.3.0

- Add dedicated UI/UX Pro Max, Software Engineering Books and Godot Prompter packs with seven, fourteen and thirty-six Skills respectively. Keep the existing Godot Game Development pack and its Phaser members together.
- Track the Cangjie source and release ZIP as review evidence. Compare asset identities and digests independently of the tag.
- Add a separate GitHub repository statistics feed, schema, integrity checks and daily automation. Counts leave content versions and the catalog snapshot independent.

### Catalog 0.6.0 and Packs 0.2.0

- Add 13 curated Free Local packs and 70 individually installable Skills covering creative, learning, research, game development, software engineering and media workflows.
- Add static Material artwork for all packs, bundle checksums and a commit-pinned retrieval contract. Document skill-files-only installation with user-managed runtimes and SDKs.
- Rotate bounded Discovery by oldest eligible source. Prefer a skill-local notice for mixed-license sources and verify the exact requested license path during promotion.

### Catalog 0.5.0

- Batch #7 adds internal-comms and slack-gif-creator and updates Playwright CLI to 0.1.26. The catalog contains 26 entries, of which 21 are active.
- Preserve the complete queue and keep unverified revisions blocked. Repeated promotion leaves the catalog unchanged.
- Verify automation branch merges with the discovery resolver, prevent state-only commits and use read-only GitHub authentication for pinned tree health checks.

### Free Local Mode and automation

- Catalog 0.4.0 extends schema v2 with scoped free capabilities, cloud exclusions, pinned tool versions, execution restrictions and evidence. The 0.3.1 compatibility snapshot retains the original file hashes.
- Discovery and both promotion paths require independent local evidence. Preserve optional cloud disclosures, curated metadata, review history and security downgrades.
- Isolate mutation tests in temporary repositories. Validate actual publication data, repeated batch runs, conflict reconciliation and exact automation branch commits.

### Fixed

- Discovery state cache is stored under `$RUNNER_TEMP`, not the Git working tree, eliminating the scheduled workflow checkout conflict.
- Cached state is applied only after automation branch preparation; repository branch state wins unless the cache has a strictly newer `runCounter`.
- Invalid or missing cache/state falls back safely without deleting candidates.
- Batch promotion never drops skipped active candidates from the review queue.

### Added

- Batch review and promotion (`npm run batch:promote`) with upstream revalidation, category suggestions, single version bump, candidate superseding and transactional catalog/candidate/snapshot writes.
- `Batch promotion review` workflow that creates or updates one draft `automation/catalog-batch` PR after a successful scheduled Discovery.
- Static workflow tests for cache isolation, remote-based recovery, batch PR behavior and pinned Actions.

### Tests

- 95 offline tests pass, including cache precedence, cache CLI fallback, batch promotion, batch rollback, category suggestions, workflow structure and Git merge-conflict regressions.

## [0.3.1] — 2026-12-09

Final bug-fix and operational-verification pass on top of the unreleased `0.3.0` stabilization target. Catalog schema remains **version 2**.

### Fixed

- Transient license fetch failures are no longer cached as missing licenses; missing, unknown, temporarily unavailable and verified states are distinct.
- Security outcomes are re-evaluated for unchanged content when scanner, parser, rules or policy changes; identical outcomes do not create candidates.
- Static scan coverage now reports total, eligible, scanned, skipped, binary, unsupported and oversized files plus truncated findings. Incomplete scans are `partial`, flagged and blocked from active promotion.
- Large sources complete across bounded runs; per-skill checked revisions and candidate-queue reconciliation prevent permanent truncation and lost candidates.
- Lifecycle candidates preserve the last valid revision and remove non-active skills from packs transactionally without requiring content at the new revision.
- Promotion verifies exact license path/evidence hash, fresh findings and coverage, source identity, SemVer and pack references; writes and rollback cover catalog, candidates, packs and snapshot.
- `--skip-upstream-verify` is test-only and cannot be used against the repository root.
- Automation branch preparation fails on Git query/fetch errors; closed PRs are content-addressed; recovery does not run after a failed step and does not misreport recovered changes as a new promotion.
- `--force` rechecks selected skills from upstream even when their stored state is complete.
- PR recovery diffs the remote automation branch against remote `main`; local unpushed merge commits are never used for PR, diff or SHA decisions.
- A security regression on unchanged published content creates a pending security-status candidate that can downgrade the skill to `needs-review` without publishing changed content; normal unsafe-content candidates remain blocked.
- Critical Actions are pinned to immutable commit SHAs with version comments for dependency updaters.

### Changed

- All 24 published entries were re-enriched with scanner coverage metadata and a rules hash; `catalogVersion` is `0.3.1`.
- Discovery queue refreshed to 37 records (14 pending, 23 superseded historical records).

### Tests

- 81 offline tests pass, including transient-license-cache, scan-coverage, multi-run completion, queue-loss, force-discovery, security-status, lifecycle-promotion, workflow-recovery and Action-pinning regressions.

## [0.3.0] — 2026-12-09

Final stabilization and production-readiness milestone. Catalog schema is now **version 2**; v1 schemas remain under `schemas/v1/`.

### Fixed

- Repository-root and skill-local license changes are detected through effective license fingerprints (path, scope, evidence hash, detected SPDX).
- License text changes with an unchanged SPDX identifier produce a license-change candidate.
- Discovery no longer advances a fully checked commit after a skill failure, timeout, rate limit or truncated tree.
- Failed skills are retried with bounded attempts/backoff even when the source commit is unchanged.
- Discovery state is written independently of candidate creation; state-only changes use the Actions cache and do not create a commit or PR.
- Skill selection uses fairness ordering to prevent starvation.
- Candidate superseding no longer compares commit SHA strings; it uses explicit revision ancestry/observation and leaves unknown/divergent histories for review.
- Automated blockers replace stale blockers; approved candidates are invalidated by new findings; resolved blockers can return to pending.
- Discovery and promotion PR creation is decoupled from commit creation, so a missing PR can be recovered on the next run.
- Closed PRs for the same branch revision are not recreated automatically.
- Automation validation covers both discovery and promotion branches at exact commit SHAs and tests compatibility with current `main`.
- Candidate promotion verifies source identity, revision, content integrity, exact license path/evidence hash and current scan findings; writes are transactional with full rollback.
- Lifecycle candidates preserve the last valid content revision, integrity, license and scan evidence; non-active skills are removed from packs transactionally.
- Snapshot distribution has a non-circular immutable `base` contract for branch, commit and release distribution.
- Windows/WSL verification documents and detects file-mode, CRLF, reserved-name, case-collision and link limitations.
- Discovery reporting distinguishes completed, partial, failed, rate-limited, unavailable, truncated, unchanged and skipped states, with a non-success gate for hard failures.
- Transient license fetch failures are no longer cached as missing licenses and cannot poison other skills sharing the same license.
- Security changes are re-evaluated even when content and license are unchanged; scanner/parser/policy changes with an identical outcome do not create candidates.
- Static scan coverage now reports total, eligible, scanned, skipped, binary, unsupported and oversized files plus truncated findings; incomplete scans are `partial`, flagged and blocked from active promotion.
- Large sources complete across bounded runs using per-skill checked revisions; cached state is reconciled with the candidate queue and lifecycle candidates are not lost to candidate limits.
- Automation branch preparation fails on Git query/fetch errors, closed PRs are content-addressed so merge commits do not recreate them, and recovery does not run after a failed step.

### Changed

- Catalog schema bumped from 1 to 2 because v1 used `additionalProperties: false` and cannot validate the new fields/enums.
- Sources schema bumped to 2; native format is `rtl-terminal-catalog-v2`.
- Snapshot schema bumped to 2 with `base`.
- Candidates schema bumped to 2 with observation, revision relation, superseding and review history.
- `catalogVersion` was the `0.3.0` stabilization target; the final data version after coverage re-enrichment is `0.3.1`. Tooling/package version is independent.
- Release manifest schema is 2 and includes the snapshot base/content ID.

### Added

- `schemas/v1/` reference contract and [MIGRATION-v1-to-v2.md](docs/MIGRATION-v1-to-v2.md).
- [PLATFORM-INTEGRITY.md](docs/PLATFORM-INTEGRITY.md) for Windows/WSL rules.
- Discovery gate and run-summary scripts.
- Real-file promotion and rollback tests.
- License-change, retry, candidate-security and SHA-order regression tests.

### Tests

- 72 offline tests pass (validation, foundations, discovery, promotion and reporting).
- Promotion dry-run, successful write, double-promotion refusal, lifecycle promotion with pack update and simulated post-write rollback are covered.
- License-change, transient-license-cache, retry, rate-limit/truncated-tree, divergent-revision, candidate-security, scan-coverage and multi-run completion regressions are covered.
- Full upstream and source-health checks are run before release publication.

### Known limitations

- No manual security review or agent execution test.
- Required PR checks for bot-created PRs still need the documented GitHub App setup.
- Write workflows have not been dispatched in the live GitHub environment.
- No public `0.3.1` release is published.
- No candidate has been promoted in this milestone.

## [0.2.0] — 2026-12-09

Self-maintaining, production-readiness milestone. `schemaVersion` remains `1`; new fields are additive and backward-compatible.

### Added

- Full `sha256-tree-v1` content manifests for all 24 published skills, covering every file, mode, size and SHA-256 hash.
- Deterministic entry-point hashes retained for backward compatibility.
- License text detection and revision-bound evidence for all 24 entries (`24/24` matched Apache-2.0).
- Static security scanning for `SKILL.md`, scripts and references, with rule IDs, severity, file/line findings and summaries. No skill code is executed.
- Stable identity metadata separating logical, catalog-entry, source, revision and content identity.
- Independent per-skill revisions; a repository may now contain skills pinned to different commits.
- Lifecycle states for `moved`, `temporarily-unavailable` and `needs-review`, plus provenance fields.
- `snapshot.json` with per-file SHA-256 values and a deterministic `contentId`.
- Source capability metadata: native, adapter-ready, discovery-only, reference-only and unsupported.
- `discovery-sources.json` for six approved publisher repositories.
- Configuration-driven discovery engine with allowed paths, bounded network operations, quick fingerprints, full revision snapshots, license checks and static scans.
- Candidate review queue `discovery/candidates.json` with pending, approved, rejected, blocked and superseded states.
- Initial discovery run produced pending candidates from Anthropic, Vercel Labs and HeyGen; none are published. Current queue counts are tracked in `README.md`.
- Maintainer-only candidate promotion tool with category validation, in-memory validation and rollback.
- Offline `verify:skill` tool for comparing a downloaded skill directory against its pinned manifest.
- Scheduled/manual discovery workflow, draft candidate PR creation, automation-branch validation, manual promotion workflow and health gating.
- Full-manifest upstream verification, license-text verification and snapshot-aware health reporting.
- New documentation: [DISCOVERY.md](docs/DISCOVERY.md), [SNAPSHOT.md](docs/SNAPSHOT.md), [MAINTAINER-GUIDE.md](docs/MAINTAINER-GUIDE.md).

### Changed

- Catalog version and tooling/package version are independent.
- `check:upstream` now verifies full content manifests, license text and frontmatter, not only HTTP status and `SKILL.md`.
- `catalog-health` reports real statuses and fails on hard failures instead of always succeeding.
- `sources.json` now distinguishes install-resolvable, discovery-only, reference-only and unsupported catalogs.
- Release bundles include `snapshot.json` and the additional schemas.

### Security

- All 24 published entries are `metadata-checked` with a completed static scan; none are manually security-reviewed.
- Static scan summary: 0 high, 0 critical, 13 medium, 2 low findings at the audited revisions.
- Automated scan results are tied to the exact source commit and invalidated when content changes.
- High-severity candidate findings block promotion.
- Discovery and health workflows have bounded timeouts, sizes, concurrency and redirect allowlists.
- Only the native catalog source remains enabled by default.

### Tests and validation

- 37 automated tests pass offline.
- All 24 full skill manifests, entry-point hashes and license texts matched upstream on 2026-12-09.
- Four external catalog URLs were healthy; Tech Leads Club remained unsupported; one source was skipped by design.
- Snapshot freshness, schema, cross-reference, lifecycle, scan, license and independent-revision invariants are validated offline.

### Known limitations

- No manual security review, malware scan, dependency audit or agent execution test was performed.
- Automated scans are heuristics and can produce false positives or miss issues.
- No agent compatibility is marked `verified`.
- Dependency metadata remains documentation-derived; `registryId` remains `null`.
- OpenAI entries still point to the deprecated `openai/skills` repository and remain `deprecated`.
- Tech Leads Club still has no verified static skill catalog URL and remains unsupported.
- Automated PR checks may require the optional GitHub App configuration documented in [MAINTAINER-GUIDE.md](docs/MAINTAINER-GUIDE.md).
- No release is published by this change.

## [0.1.0] — 2026-12-09

Initial public catalog and schema version `1`.

### Added

- Native static catalog with **24 curated skills** from Anthropic, OpenAI, Vercel Labs, Microsoft and HeyGen.
- **20 stable categories** with framework-neutral icon identifiers.
- **6 skill packs**: Full-Stack Developer, Frontend Designer, AI Agent Developer, Document Processing, Video Creator and Browser Quality.
- **5 external source definitions**: RTL Terminal Skills (native, enabled), Agentic Awesome Skills, Agent Skill Exchange, Tech Leads Club and VoltAgent Awesome Agent Skills.
- JSON Schemas (draft 2020-12) for catalog, categories, sources and packs.
- Offline validation for schema, IDs, cross-references, stable sorting, licenses, revisions, hashes, security claims, compatibility evidence and pack integrity.
- Deterministic normalizer and canonical JSON formatting.
- Bounded source-health checks with timeout and size limits.
- Pinned upstream verification for entry-point hash, frontmatter and license URL.
- Deterministic release bundle with a manifest and SHA-256 checksums.
- GitHub Actions for validation, scheduled catalog health and tagged releases.
- Issue and pull request templates for skills, sources, packs, broken links, metadata updates and security reports.
- Documentation for architecture, catalog semantics, source providers, integration and upstream audit.

### Cataloged skills

| Publisher | Skills |
| --- | --- |
| Anthropic | Frontend Design, Web Application Testing, MCP Builder, Skill Creator, PDF, DOCX, PPTX, XLSX, Canvas Design, Web Artifacts Builder, Theme Factory, Algorithmic Art |
| OpenAI | Skill Creator, PDF, Speech, Transcribe, Security Best Practices *(deprecated upstream)* |
| Vercel Labs | Agent Browser, Agent Desktop |
| Microsoft | Playwright CLI |
| HeyGen | HyperFrames, HyperFrames CLI, HyperFrames Registry, Media Use |

### Security

- Every entry was originally marked `reviewStatus: not-reviewed`; no security review was performed.
- **13 skills** contain bundled scripts; each records a script count and an unreviewed-scripts concern.
- Every published entry pins a full commit and a SHA-256 `SKILL.md` hash.
- Every published entry declares an Apache-2.0 upstream license with commit-pinned evidence.
- No upstream script was executed during validation, source checks or catalog construction.
- Only the native source is enabled by default.
- No skill claims verified agent compatibility.

### Verified

All 24 pinned entry points and license URLs returned HTTP 200 and matched their recorded hashes on 2026-12-09. Three external catalog URLs were verified; Tech Leads Club has no verified static skill catalog URL and is documented as unsupported; the native raw URL is verified after publication.

### Excluded

- `anthropics/skills/claude-api` was reviewed but excluded because its upstream frontmatter description exceeds the Agent Skills 1024-character limit.
- No skill from a source without a clear upstream license was published.
- The OpenAI `openai/skills` repository is deprecated upstream; its entries are retained for discovery with `status: deprecated` and pinned revisions, and they are excluded from packs.

### Known limitations

- No agent or runtime execution tests were performed.
- No dependency installation or runtime dependency test was performed.
- Dependency metadata is derived from pinned documentation and file inventory.
- OpenAI entries point to a deprecated repository.
- Tech Leads Club cannot be adapted until a stable static catalog contract is published.
- The catalog is curated, not exhaustive.

[0.2.0]: https://github.com/mirbehnam/RtlTerminal-Skills/releases/tag/v0.2.0
[0.1.0]: https://github.com/mirbehnam/RtlTerminal-Skills/releases/tag/v0.1.0
