# RTL Terminal Skills — Living Development Roadmap

This file is the authoritative development state for the **self-maintaining, production-ready catalog** milestone. It is updated with every logical implementation phase. Completed tasks stay visible; blocked or partial work is never marked complete.

**Baseline:** catalog `0.1.0`, schema `1`, 24 skills, 20 categories, 5 sources, 6 packs.  
**Target:** catalog `0.2.0`, schema `1` with backward-compatible additive fields, discovery/candidate pipeline, independent revisions, full content integrity, snapshot consistency, automated PRs and honest health reporting.

**Current status (2026-12-09):** catalog `0.2.0` with full SHA-256 manifests, license-text evidence, static scan results, snapshot contract, discovery configuration, discovery engine, 11 pending candidates, health gating and automation workflows. Offline tests, full upstream verification, source health and discovery idempotency passed locally. GitHub Actions execution and final report remain after the final push.

---

# Milestone 2 — Final Stabilization & Production Readiness

Baseline reviewed commit: `cd2d1934`. This milestone fixes correctness and recovery issues without rebuilding the architecture.

## M2.0 Audit

- [x] Re-audit discovery, state, candidate ordering, promotion, workflows and schema compatibility
- [x] Confirm repository-root license changes can be missed by the skill-only quick fingerprint
- [x] Confirm failed skills can be skipped after source state advances
- [x] Confirm state/report writes are coupled to candidate creation
- [x] Confirm candidate superseding uses lexicographic commit SHA ordering
- [x] Confirm blockers/status are preserved without current-security re-evaluation
- [x] Confirm PR creation is coupled to same-run changes
- [x] Confirm automation validation only covers `automation/skill-discovery`
- [x] Confirm schema v1 uses `additionalProperties: false` and is incompatible with v0.2 fields
- [x] Add this milestone to the living roadmap before implementation

## M2.1 License change detection

- [ ] Add effective license fingerprint (path, scope, evidence hash, detected SPDX) to discovery state and quick comparison
- [ ] Detect repository-root license changes for every skill using that license
- [ ] Detect skill-local license changes without affecting unrelated skills
- [ ] Detect license text changes even when SPDX is unchanged
- [ ] Detect license removal, rename and unknown license states
- [ ] Report license changes as a distinct candidate/change reason
- [ ] Invalidate prior license evidence on any effective license change
- [ ] Add fixture tests for repository-root, skill-local, text-only, removed and renamed licenses
- [ ] Ensure unrelated repository files do not create candidates

## M2.2 Incomplete discovery state and retries

- [ ] Distinguish observed commit from fully checked commit
- [ ] Track per-source and per-skill check status, attempts, last error and next retry
- [ ] Never advance full-check state after a skill failure, timeout, rate limit or truncated tree
- [ ] Preserve valid prior catalog/candidate data when a new check fails
- [ ] Retry failed skills even when the source commit is unchanged
- [ ] Isolate one source/skill failure from other sources
- [ ] Bound retries with backoff and resource limits
- [ ] Add tests for transient failure, retry, rate limit and truncated tree

## M2.3 State persistence, limits and fairness

- [ ] Decouple discovery state/report persistence from candidate creation
- [ ] Persist internal state when changed even if no candidate is produced
- [ ] Avoid repository commits/PRs for state-only changes; use Actions cache/artifacts
- [ ] Track partial/truncated checks and continue them on later runs
- [ ] Prevent starvation of skills at the end of a source
- [ ] Invalidate state on parser/scanner/policy/config version changes
- [ ] Ensure dry-run writes no catalog, candidate, state or permanent report
- [ ] Add tests for state-only runs, limits, resume and starvation prevention

## M2.4 Candidate revision ordering

- [ ] Remove lexicographic commit SHA comparison for “newer”
- [ ] Use observation order, ancestry evidence or explicit revision relation
- [ ] Handle force push, divergent history, branch rewrite and rollback safely
- [ ] Do not auto-supersede when revision relation is unknown
- [ ] Preserve approved/rejected history across revisions
- [ ] Add tests for SHA ordering, divergent histories and unknown relationships

## M2.5 Candidate state and security re-evaluation

- [ ] Separate maintainer decisions from automated findings
- [ ] Preserve approval/rejection history without transferring it across revisions
- [ ] Replace stale blockers with current findings
- [ ] Allow resolved blockers to become pending again with a review trail
- [ ] Bind blockers to candidate revision and content ID
- [ ] Re-run security evaluation on every candidate merge
- [ ] Add tests for new blockers, resolved blockers, changed revisions and approved candidates

## M2.6 Automated PR recovery

- [ ] Decouple commit/push from PR creation
- [ ] Detect branch diff versus `main`
- [ ] Recover a missing PR after a failed creation step
- [ ] Avoid duplicate PRs
- [ ] Handle permission, temporary network and closed-PR states explicitly
- [ ] Apply the same recovery to candidate promotion
- [ ] Add dry-run/recovery tests

## M2.7 Automation branch consistency

- [ ] Rebase/merge automation branches onto current `main` safely
- [ ] Never force-push
- [ ] Preserve approved/rejected candidate decisions
- [ ] Detect and report conflicts
- [ ] Coordinate discovery and promotion write operations
- [ ] Clean up or supersede stale branches after merge
- [ ] Add tests for branch divergence and conflict handling

## M2.8 Exact-commit automation validation

- [ ] Validate both `automation/skill-discovery` and `automation/candidate-promotion`
- [ ] Bind validation result to exact commit SHA
- [ ] Invalidate stale validation when branch moves
- [ ] Validate against current `main` compatibility
- [ ] Document `GITHUB_TOKEN` trigger limitation and GitHub App requirement honestly
- [ ] Keep validation workflows read-only and free of untrusted write execution
- [ ] Add a check-status or clearly documented fallback

## M2.9 Reliable candidate promotion

- [ ] Reject blocked/superseded/stale-revision candidates
- [ ] Verify source identity, path, revision and content integrity against evidence
- [ ] Verify current license and security status
- [ ] Prevent older candidate revisions from overwriting newer catalog entries
- [ ] Make catalog/candidate/snapshot writes transactional with complete rollback
- [ ] Ensure dry-run performs the same checks without writes
- [ ] Add real-file promotion and rollback tests
- [ ] Ensure category/metadata changes do not break packs

## M2.10 Schema version 2 and migration

- [ ] Compare v1 and v0.2 schemas and confirm `additionalProperties: false` incompatibility
- [ ] Bump catalog/sources/snapshot/candidate/discovery contracts to v2 where breaking
- [ ] Keep categories/packs versions independent
- [ ] Preserve v1 schemas as reference
- [ ] Add migration guide and supported-version detection
- [ ] Update source format identifiers (`rtl-terminal-catalog-v2`)
- [ ] Update validation, docs, release manifest and tests
- [ ] Ensure unsupported schema versions fail safely and keep last-known-good

## M2.11 Snapshot immutable base

- [ ] Define a non-circular immutable base/pointer contract
- [ ] Support raw main with hash validation and retry
- [ ] Support release assets and commit-pinned bases
- [ ] Document atomic cache replacement and last-known-good
- [ ] Validate snapshot version, file set, sizes and hashes
- [ ] Add tests for mixed-version downloads and stale pointers

## M2.12 Windows and WSL integrity

- [ ] Document Windows file-mode limitations versus Git modes
- [ ] Document CRLF/LF and binary hashing rules
- [ ] Detect Windows-incompatible paths and reserved names
- [ ] Handle symlinks, junctions, submodules and external references honestly
- [ ] Separate structural integrity, platform compatibility and installability
- [ ] Avoid ambiguous text-pattern-only external-reference claims
- [ ] Add platform-aware verifier tests

## M2.13 Security invalidation

- [ ] Bind scans to commit, content ID, scanner version and rules version
- [ ] Invalidate scans when content, license, rules or scope changes
- [ ] Report unscanned/binary/out-of-scope content honestly
- [ ] Ensure `completed` never means safe
- [ ] Enforce blockers consistently in discovery, merge, promotion and validation
- [ ] Never execute upstream scripts
- [ ] Add invalidation and incomplete-scan tests

## M2.14 Honest reporting and exit codes

- [ ] Distinguish completed, completed-with-warnings, partial, failed, rate-limited, unavailable, truncated, unchanged and skipped
- [ ] Return a non-success exit code for important discovery failures
- [ ] Keep valid results from other sources
- [ ] Separate execution report, candidate report, catalog data and state
- [ ] Avoid timestamp-only commits
- [ ] Keep sensitive data out of reports
- [ ] Add reporting tests

## M2.15 Source contracts and workflow security

- [ ] Re-verify external source URLs, formats, licenses and usability
- [ ] Keep unsupported sources non-operational
- [ ] Review permissions for all six workflows
- [ ] Restrict automated file writes to allowlisted paths
- [ ] Inspect diffs before automated commits
- [ ] Pin critical Actions where practical
- [ ] Document App/secrets/required checks precisely

## M2.16 End-to-end validation

- [ ] Run offline tests and validation
- [ ] Run discovery dry-run and idempotency checks
- [ ] Run promotion dry-run and rollback tests
- [ ] Validate snapshot/release bundles
- [ ] Run full upstream and source health checks
- [ ] Verify latest GitHub Actions validation run
- [ ] Document which workflows were not executed remotely and why

## M2.17 Documentation and candidates

- [ ] Update all docs for actual versions, counts, releases and commands
- [ ] Remove or qualify release/badge claims not backed by reality
- [ ] Review all 11 existing candidates under the new contract
- [ ] Preserve candidate history and do not auto-promote
- [ ] Finalize RTL Terminal consumer contract
- [ ] Produce final technical report

## M2.18 Final acceptance

- [ ] License changes outside skill folder detected
- [ ] Incomplete discovery retried
- [ ] No skill starvation or forgotten failures
- [ ] Revision ordering reliable
- [ ] Candidate security current
- [ ] Lost PRs recoverable
- [ ] Both automation paths validated at exact SHA
- [ ] Promotion transactional
- [ ] Schema compatibility honest
- [ ] Snapshot contract actionable
- [ ] Windows/WSL contract clear
- [ ] Reports honest
- [ ] Docs consistent
- [ ] Tests pass
- [ ] Remote commit and CI verified
- [ ] TODO reflects final state
- [ ] Integration contract ready

## M2 change log

- 2026-12-09: Created Final Stabilization milestone from the independent audit.

**Authorized by the project owner:** incremental commits and pushes to `RtlTerminal-Skills`.  
**Still prohibited without explicit approval:** public releases, repository settings changes, RTL Terminal source changes.

---

## 0. Audit and baseline

- [x] Inspect current repository structure, scripts, schemas, docs, workflows and remote state
- [x] Confirm current catalog counts and schema version
- [x] Confirm the repository-wide commit constraint exists in `scripts/lib/validation.mjs`
- [x] Confirm current integrity scope is entry-point only
- [x] Confirm current source health behavior and GitHub Actions permissions
- [x] Create this living roadmap before implementation
- [x] Re-verify all current external source URLs, formats and licenses for this milestone
- [x] Record final baseline test results

## 1. Shared foundations

- [x] Add a standards-compliant, safe YAML frontmatter parser
- [x] Enforce frontmatter size, alias, complexity and Agent Skills constraint limits
- [x] Add a bounded HTTP client with HTTPS-only URLs, redirect allowlists, timeouts, byte caps, concurrency limits and limited retries
- [x] Block localhost, private networks, link-local and metadata-service destinations
- [x] Ensure GitHub credentials are never sent to unrelated hosts
- [x] Add deterministic SHA-256 file and tree manifest helpers
- [x] Add canonical `sha256-tree-v1` manifest serialization
- [x] Document `sha256-tree-v1` in the catalog specification
- [x] Add license text detection for common SPDX licenses
- [x] Add stable skill identity/source/revision/content identity helpers
- [x] Add unit tests for the shared primitives

## 2. Schema evolution and backward compatibility

- [x] Keep `schemaVersion: 1` and use additive optional fields where possible
- [x] Add `source.integrity` with entry-point hash, tree hash, file count, total bytes and per-file manifest
- [x] Add `identity` with logical, source, catalog-entry and content identity
- [x] Extend license metadata with verification status, detected SPDX, evidence hash and checked date
- [x] Extend lifecycle statuses for moved, temporarily unavailable and needs-review states
- [x] Extend automated security scan metadata with scope, findings, counts and completion status
- [x] Add dependency registry mapping status while keeping `registryId: null`
- [x] Add `snapshot.json` schema and contract
- [x] Add `discovery-sources.json` schema
- [x] Add `discovery/candidates.json` schema
- [x] Document additive-vs-breaking schema policy and migration rules
- [x] Add schema tests for new fields and invalid combinations

## 3. Full content integrity for existing catalog

- [x] Fetch Git trees at each pinned revision without executing content
- [x] Compute SHA-256 for every file in every skill directory
- [x] Compute deterministic tree hash for every skill
- [x] Record file modes, sizes and binary content hashes
- [x] Detect symlinks, submodules and paths escaping the skill root
- [x] Detect referenced files outside the skill directory
- [x] Populate integrity manifests for all 24 published skills
- [x] Keep the existing entry-point hash for backward compatibility
- [x] Add validation that rejects incomplete or mismatched manifests
- [x] Add an offline verifier for a downloaded skill directory
- [x] Add tests for deterministic manifests, file changes, binary files and path escapes

## 4. Independent skill revisions

- [x] Remove the repository-wide single-commit validation rule
- [x] Allow different skills in one repository to pin different commits
- [x] Keep license, integrity and security evidence scoped per skill revision
- [x] Confirm no shared repository snapshot is required as a constraint
- [x] Add tests proving independent revisions are accepted
- [x] Add tests proving cross-revision security review reuse is rejected
- [x] Document the independent revision model

## 5. Discovery source configuration

- [x] Create `discovery-sources.json`
- [x] Separate **Catalog Sources** from **Discovery Sources**
- [x] Configure Anthropic, OpenAI, Vercel, Microsoft and HeyGen discovery scopes
- [x] Define repository, ref, allowed paths, exclude paths, publisher, license hints, priority and limits
- [x] Add discovery policy: enabled, max skills, max files, timeout, concurrency, candidate cap
- [x] Validate discovery sources offline
- [x] Ensure adding a publisher does not require engine code changes
- [x] Document the configuration contract

## 6. Automated discovery engine

- [x] Discover `SKILL.md` files only inside allowed paths
- [x] Validate Agent Skills structure and frontmatter
- [x] Extract name, description, license, metadata and path
- [x] Resolve source commit and ref to immutable revisions
- [x] Detect repository license versus skill license
- [x] Compute quick tree fingerprints for change detection
- [x] Detect already-cataloged skills by source identity, not name
- [x] Detect duplicate candidates and idempotently update pending records
- [x] Detect candidate updates when skill content changes
- [x] Keep network/rate-limit/transient failures from mutating published entries
- [x] Produce candidates with unknown values preserved
- [x] Add dry-run and write modes with bounded resource usage
- [x] Add fixture-based tests for discovery, dedupe and failure isolation

## 7. Update detection and candidate workflow

- [x] Compare per-skill tree fingerprints, not only repository HEAD
- [x] Ignore repository changes that do not affect cataloged skills
- [x] Generate update candidates with old/new revisions and changed file summary
- [x] Generate new-skill candidates without adding them to `catalog.json`
- [x] Generate lifecycle/license/dependency change candidates
- [x] Create `discovery/candidates.json` with schema validation
- [x] Create human-readable `discovery/report.md`
- [x] Add candidate review states: pending, approved, rejected, blocked
- [x] Add a promote tool that requires explicit candidate approval and runs full validation
- [x] Ensure candidates never become installable automatically
- [x] Add tests for idempotency, no-op runs and candidate promotion
- [x] Add tests for discovery idempotency and no-op runs

## 8. Security review pipeline

- [x] Implement a static scanner that never executes skill code
- [x] Scan `SKILL.md`, scripts and references with size limits
- [x] Detect shell piping, remote execution, destructive commands, credential access, privilege escalation, private-network access and suspicious encoding
- [x] Report findings with file, line, severity and rule ID
- [x] Record scope, commit, scanned files and summary in the catalog
- [x] Mark high-severity findings as blocked/flagged, never as safe
- [x] Keep automated scan completion distinct from manual review
- [x] Run scans for candidates and existing revisions
- [x] Expire scan results when the reviewed content changes
- [x] Add fixture tests for findings and false-positive boundaries
- [x] Document the security status model and limitations

## 9. License verification

- [x] Fetch the actual license text, not only the HTTP status
- [x] Detect SPDX license from text for common licenses
- [x] Compare detected license with declared SPDX
- [x] Record evidence hash, checked date and verification status
- [x] Distinguish repository-level and skill-level licenses
- [x] Treat mismatches and unknown licenses as review blockers
- [x] Report license changes in candidate/update reports
- [x] Never relicense upstream content under the project MIT license
- [x] Add tests for matching, mismatching and unknown license text

## 10. Snapshot consistency and distribution

- [x] Add `snapshot.json` generated from catalog, categories, sources, packs and schemas
- [x] Include file sizes, SHA-256 hashes and a deterministic aggregate hash
- [x] Validate snapshot freshness and exact file hashes offline
- [x] Include snapshot in release bundles and checksums
- [x] Document consumer verification and last-known-good behavior
- [x] Add tests for tampering and snapshot content ids
- [x] Keep integrity and authenticity explicitly separate

## 11. Health monitoring

- [x] Extend source and upstream health statuses
- [x] Distinguish healthy, temporarily unavailable, rate-limited, invalid format, unsupported schema, integrity mismatch, license changed, permanently unavailable and unknown
- [x] Isolate per-source failures and continue other checks
- [x] Keep prior catalog data on failure; never auto-delete
- [x] Add a final health gate that fails the workflow on real failures without hiding reports
- [x] Improve GitHub job summaries and machine-readable artifacts
- [x] Deduplicate and avoid noisy notifications
- [x] Document scheduled workflow limitations and delays

## 12. GitHub Actions automation

- [x] Add scheduled and manual discovery workflow
- [x] Add candidate validation workflow for automation branches
- [x] Open/update a single idempotent candidate PR
- [x] Avoid commits/PRs when nothing changed
- [x] Validate generated candidates before PR creation
- [x] Use least-privilege permissions and no untrusted PR code execution with write tokens
- [x] Document the `GITHUB_TOKEN`-created PR workflow-trigger limitation and the official validation workaround
- [x] Add optional GitHub App token path for required checks, documented as maintainer setup
- [x] Add manual promotion workflow (maintainer-triggered, not auto-merge)
- [x] Keep release workflow restricted to version tags
- [x] Update validation workflow for snapshot, candidates and integrity
- [x] Add tests/dry runs for automation scripts

## 13. Initial discovery expansion

- [x] Run discovery against approved publisher repositories
- [x] Review discovered candidates for relevance to RTL Terminal users
- [x] Prioritize Development, Documents, Data, Browser, Multimedia and Agent Development
- [x] Do not bulk-import low-quality or duplicate entries
- [x] Record valid candidates in `discovery/candidates.json`
- [x] Keep unreviewed candidates out of `catalog.json`
- [x] Report discovery results and candidate counts

## 14. Documentation and final validation

- [x] Update README counts, architecture, badges and status claims
- [x] Add discovery and maintainer guides
- [x] Update catalog specification for integrity, identity, lifecycle, licenses and scans
- [x] Update source-provider guide for discovery-only/unsupported sources
- [x] Update integration guide for snapshots, independent revisions and dedupe
- [x] Update SECURITY.md for scan scope and limitations
- [x] Update CONTRIBUTING.md for candidates, snapshots and integrity
- [x] Update CHANGELOG.md for `0.2.0`
- [x] Update this TODO.md to reflect actual status
- [x] Run offline validation, unit tests, upstream checks and source health checks
- [x] Run a dry-run discovery and verify idempotency
- [x] Verify **Validate catalog** workflow on pushed commits (latest run succeeded)
- [ ] Dispatch the scheduled discovery, promotion and health workflows remotely (requires repository-owner dispatch/settings)
- [x] Produce final technical report
- [x] Commit and push the final documentation/automation phase

---

## Known blockers / decisions pending

- [ ] **Blocked:** configure a GitHub App for fully triggered automated PR checks (requires repository-owner secrets; not available to the agent)
- [ ] **Pending owner approval:** publish a `0.2.0` release
- [ ] **Pending maintainer review:** promote any of the 11 discovered candidates into the published catalog
- [ ] **Pending repository settings:** enable "Allow GitHub Actions to create and approve pull requests" or configure the App token; require Validate catalog on `main`

## Change log for this roadmap

- 2026-12-09: Created baseline roadmap for the self-maintaining catalog milestone.
- 2026-12-09: Completed schema/integrity, license evidence, static scans, discovery engine, candidate queue, snapshot contract, health gating, automation workflows and documentation.
- 2026-12-09: Local validation passed: 37 tests, 24/24 full upstream manifests, 4/4 healthy catalog sources, 0 discovery changes on an idempotency dry run.
- 2026-12-09: **Validate catalog** succeeded on the final pushed commit. Full upstream check, source health and health gate passed locally. Discovery dry-run returned 0 changes with 11 candidates already queued.
- 2026-12-09: Remaining work is remote dispatch of write workflows, optional GitHub App/settings setup, maintainer promotion and release approval.
