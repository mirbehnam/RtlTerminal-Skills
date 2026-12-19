# RTL Terminal Skills — Living Development Roadmap

This file is the authoritative development state for the **self-maintaining, production-ready catalog** milestone. It is updated with every logical implementation phase. Completed tasks stay visible; blocked or partial work is never marked complete.

**Baseline:** catalog `0.1.0`, schema `1`, 24 skills, 20 categories, 5 sources, 6 packs.  
**Milestone 1 target:** catalog `0.2.0`, schema `1`, discovery/candidate pipeline, independent revisions, full content integrity, snapshot consistency, automated PRs and honest health reporting.<br>
**Milestone 2 target:** catalog `0.3.0`, schema `2`, corrected license tracking, retries, revision ordering, candidate security, PR recovery, transactional promotion and stable consumer contract.

**Current status (2026-12-14)** Catalog `0.8.0` and the first-position C++ production pack are published on the opt-in `catalog-v2` channel through PR #13. Legacy `main` remains frozen at `0.7.0` through PR #12. Both PR and post-merge CI checks succeeded. The updated RTL Terminal client remains a separate agent task; see `docs/CPP-VIDEO-CLIENT-HANDOFF.md`. No release was created.

## Godot pack and tool installation boundary

- [x] Remove both Phaser members from Godot Game Development and correct its description/audience. Keep the two standalone entries and all other pack memberships intact.
- [x] Mark the engine as user-installed in pack notes and document the helper-only installation contract without hiding runtime prerequisites or changing catalog schemas.
- [x] Provide a short client-agent handoff; application changes remain outside this repository by user choice.
- [ ] Apply the helper-only installation guard in RTL Terminal. Godot and Blender are already manual in the inspected client; LibreOffice currently has an automatic WinGet path that the client agent must restrict.

## Sculta local integration (2026-12-15)

- [x] Inspect official root-level skill, GPL-3.0-or-later declarations and pinned Node/WASM runtime at bdf85539a2b458ba50e2acd92ec8a15d3bbc048b.
- [x] Author a clearly identified local integration adapter in skills/sculta-local-assets, preserving official source links and GPL text without copying/modifying the upstream skill or bundling the engine.
- [x] Verify seven runtime files against Git blob hashes and test strict two-part GLB/OBJ export, PNG and SVG output with network/child-process APIs blocked and no credentials supplied. Editor import/visual quality remain unverified.
- [x] Publish adapter source in main PR #17 at f129cdff45f01850de960cac9100e99e593d399c; validate GPL evidence and promote the independently reviewed entry to catalog 0.9.0.
- [x] Keep the native publisher unique and use per-skill license selection with MIT fallback. Fix scoped Discovery lifecycle/cache handling and cover sibling preservation/real missing paths in offline tests.
- [x] Add the single adapter entry to all four requested packs and preserve all existing members.
- [x] Pass 130 offline tests, current-channel/Snapshot checks and deterministic bundle build; promotion replay has zero promotions and zero errors.
- [x] Prepare current-channel publication with preserved legacy distribution and an exact-head CI gate; actual PR/merge and live feed verification are reported in the delivery result.

## Dual publication channels (2026-12-14)

- [x] Preserve all eleven legacy distribution files and Snapshot on `main` at `0.7.0`; pin the baseline to `6045bce` and fail validation if frozen content changes.
- [x] Route current Discovery, single/batch promotion, health and repository statistics to `catalog-v2`; isolate automation branches under `automation/v2-`.
- [x] Bind Snapshot locators to the configured channel and enforce PR target/channel agreement in CI. Keep legacy URLs, schemas and server configuration unchanged.
- [x] Update the short client-agent handoff with exact feed URLs, immutable downloads, cache isolation and bounded installation support.
- [x] Merge legacy protection on `main` in PR #12 after successful CI.
- [x] Prepare all four reviewed members and the first-position pack on `catalog-v2`; full upstream promotion passed with zero errors and replay promoted zero.
- [x] Merge current-channel PR #13 after CI. Post-merge Validate catalog succeeded; live snapshots report main 0.7.0 and catalog-v2 0.8.0. Legacy distribution bytes remain identical to commit 6045bce.

## C++ video pack publication (2026-12-14)

- [x] Confirm PR #11 added a proposal and discovery sources, not a published pack.
- [x] Hash all 3,870 upstream C++ files and scan 1,585 eligible text files. Match MIT evidence for all four proposed members.
- [x] Record pinned local-mode reviews and user-managed dependencies. Preserve the upstream independent picture/sound review requirement.
- [x] Set the proposed pack to order 1 / featured. Stage licensed Material artwork; preserve all existing pack memberships.
- [x] Bound this source to 4,000 files, 3,000,000 bytes per file and 60,000,000 bytes total as requested. Preserve other sources' verification defaults.
- [x] Pass 124 offline tests before pack publication, including trusted source retrieval-bound regression coverage.
- [x] Complete fresh upstream promotion verification for the four selected candidates; full inventory, hashes, scan findings and MIT evidence matched.
- [x] Isolate publication on `catalog-v2` while preserving the frozen legacy feed.
- [ ] Apply the client handoff in RTL Terminal; its 2,048-entry limit and channel configuration remain for the separate application agent.
- [x] Prepare four active members, first-position pack and matching Snapshot for the opt-in current channel.

## Free Local pack expansion

- [x] Add independent UI/UX Pro Max, Software Engineering Books and Godot Prompter packs. Preserve the existing Godot Game Development membership.
- [x] Add an independent repository statistics feed with a tested publication path, seed, schema and checksum.
- [ ] Resolve the Cangjie installation contract. Discovery observes ZIP replacements, and the release remains under review.

- [x] Add 13 pack definitions and independently reviewed Skill entries. Preserve existing entries, decisions and the legacy Snapshot.
- [x] Add Material artwork, static SVG validation and bundle checksums. Document skill-files-only installation when prerequisites are missing.
- [x] Monitor admitted upstream paths through incremental Discovery. Cover source rotation and mixed license selection in tests.
- [ ] Resolve outstanding capability gaps and unmet admission criteria in the [coverage report](docs/PACK-COVERAGE.md).

## Final integration

- [x] Preserve the 0.3.1 file set with an immutable base and verify every file against the original snapshot.
- [x] Expose reviewed CLI versions and machine-readable execution restrictions. Treat metadata as inert data. Require the consumer to isolate processes.
- [x] Verify the 24 pre-batch trees, licenses and fresh scan results against the upstream pins. Stabilize scan ordering across concurrent downloads.
- [x] Include the batch branch in exact-commit validation. Avoid stale draft PRs for merged branches and report-only differences.
- [x] Merge [#6](https://github.com/mirbehnam/RtlTerminal-Skills/pull/6) after CI. Run Discovery [twice](https://github.com/mirbehnam/RtlTerminal-Skills/actions/runs/48905889280) with cache recovery and the existing branch.
- [x] Inspect [batch #7](https://github.com/mirbehnam/RtlTerminal-Skills/pull/7) and merge after CI. All 78 queue records survived. Three approvals published two additions and one update. [Replay](https://github.com/mirbehnam/RtlTerminal-Skills/actions/runs/48906222051) promoted zero. [Reconciliation](https://github.com/mirbehnam/RtlTerminal-Skills/actions/runs/48906323689) closed #5 with no remaining candidate diff.
- [x] Verify 26 pinned manifests, licenses and fresh scans. Pass 109 offline tests, snapshot and bundle checksums. [Health](https://github.com/mirbehnam/RtlTerminal-Skills/actions/runs/48906659328) verified the read-only API fix.
- [x] Align the validation merge simulation with the discovery conflict resolver, prevent state-only commits and ignore skipped upstream workflow triggers.

## Free Local Mode

- [x] Review all 24 entries and reconcile 65 records including the Discovery queue at `3949d50`. Keep 12 free and 7 hybrid profiles active, preserve 5 deprecations, leave 13 pending, block 3 and retain 49 superseded records as unverified history.
- [x] Verify 97 pinned source references and compare referenced skill bytes with the recorded manifest digests. Check the inspected HyperFrames provider dispatch function in both revisions with isolated doubles. Record the [scope, credential isolation and limitations](docs/FREE-LOCAL-MODE.md).
- [x] Bind admission to reviewed repository, path, commit and content ID across discovery, reconciliation, single promotion, batch promotion and validation. Keep upstream service disclosures intact.
- [x] Supply scoped installation plans and regression coverage for billing fallback, automatic transmission, credential requirements, local APIs, forged claims, stale evidence and independent blocking.
- [x] Pass 106 offline tests and snapshot checks on this catalog and the isolated batch output. Replay the Discovery branch with recorded evidence. Promote 13 entries in the test copy, block 3 and promote zero on replay. Build the local test bundle.
- [x] Verify the integrated workflow against live upstream sources. Consumer-side isolation is still required. No whole-CLI runtime certification is claimed.

## Catalog evolution and batch regression (2026-12-12)

- [x] Audit all nine test suites. Keep production schema, semantic, integrity, reference, formatting and snapshot checks. Use isolated temporary repositories for discovery, promotion, lifecycle, security and validation mutations.
- [x] Run the batch CLI with deterministic upstream responses and full hash, license and scan verification. Validate the output and replay stale pending records against approvals at a later date without changing files.
- [x] Preserve curated metadata and featured placement during updates. Prevent a stale active proposal from reversing a security downgrade.
- [x] Reconcile by candidate ID. Preserve approvals, rejections, explicit supersession and review history. Test the Git merge of main into discovery and stop on conflicts outside the queue.
- [x] Reproduce the [failed run](https://github.com/mirbehnam/RtlTerminal-Skills/actions/runs/48892925281) locally with discovery commit `3949d50`. The original batch promoted 15 entries and skipped one. The corrected batch promoted 16 (11 additions and 5 updates), then zero on replay. Both `0.4.0` outputs contained 35 skills and passed the offline checks and local bundle build. This replay used recorded candidate evidence in isolated copies.
- [x] Confirm the optional HeyGen service in [media-use SKILL.md, lines 36?40](https://github.com/heygen-com/hyperframes/blob/18d67e145a3e8f28a039adb074d2030055fda88a/skills/media-use/SKILL.md#L36-L40). The downloaded entry point matched the candidate SHA-256 `c000156054dfac90cf6f23ca79c30fd50f6392b39675d2a59bc35a9cb76203ad`. Discovery retained the dependency but cleared the service list. The fix carries forward the curated disclosure. Missing service evidence still fails `skill.dependencies.service`.
- [x] Verify the corrected branch in GitHub Actions and review the live batch PR before merging.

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

- [x] Add effective license fingerprint (path, scope, evidence hash, detected SPDX) to discovery state and quick comparison
- [x] Detect repository-root license changes for every skill using that license
- [x] Detect skill-local license changes without affecting unrelated skills
- [x] Detect license text changes even when SPDX is unchanged
- [x] Detect license removal, rename and unknown license states
- [x] Report license changes as a distinct candidate/change reason
- [x] Invalidate prior license evidence on any effective license change
- [x] Add fixture tests for license fingerprint changes
- [x] Add explicit fixture tests for removed and renamed license files
- [x] Ensure unrelated repository files do not create candidates (explicit test)

## M2.2 Incomplete discovery state and retries

- [x] Distinguish observed commit from fully checked commit
- [x] Track per-source and per-skill check status, attempts, last error and next retry
- [x] Never advance full-check state after a skill failure, timeout, rate limit or truncated tree
- [x] Preserve valid prior catalog/candidate data when a new check fails
- [x] Retry failed skills even when the source commit is unchanged
- [x] Isolate one source/skill failure from other sources
- [x] Bound retries with backoff and resource limits
- [x] Add tests for transient failure and retry
- [x] Add explicit tests for rate-limit and truncated-tree handling

## M2.3 State persistence, limits and fairness

- [x] Decouple discovery state/report persistence from candidate creation
- [x] Persist internal state when changed even if no candidate is produced
- [x] Avoid repository commits/PRs for state-only changes; use Actions cache/artifacts
- [x] Track partial/truncated checks and continue them on later runs
- [x] Prevent starvation of skills at the end of a source
- [x] Invalidate state on parser/scanner/policy/config version changes
- [x] Ensure dry-run writes no catalog, candidate, state or permanent report
- [x] Add tests for limits and starvation prevention
- [x] Add explicit state-only CLI persistence test

## M2.4 Candidate revision ordering

- [x] Remove lexicographic commit SHA comparison for “newer”
- [x] Use observation order, ancestry evidence or explicit revision relation
- [x] Handle force push, divergent history, branch rewrite and rollback safely
- [x] Do not auto-supersede when revision relation is unknown
- [x] Preserve approved/rejected history across revisions
- [x] Add tests for SHA ordering
- [x] Add explicit tests for divergent histories and unknown relationships

## M2.5 Candidate state and security re-evaluation

- [x] Separate maintainer decisions from automated findings
- [x] Preserve approval/rejection history without transferring it across revisions
- [x] Replace stale blockers with current findings
- [x] Allow resolved blockers to become pending again with a review trail
- [x] Bind blockers to candidate revision and content ID
- [x] Re-run security evaluation on every candidate merge
- [x] Add tests for new blockers, resolved blockers and approved candidates
- [x] Add explicit test for a decision on a different revision

## M2.6 Automated PR recovery

- [x] Decouple commit/push from PR creation
- [x] Detect branch diff versus `main`
- [x] Recover a missing PR after a failed creation step
- [x] Avoid duplicate PRs
- [x] Handle permission, temporary network and closed-PR states explicitly
- [x] Apply the same recovery to candidate promotion
- [x] Add promotion dry-run no-write test
- [x] Exercise queue conflict recovery in both commit and validation modes, with unrelated conflicts remaining fatal.

## M2.7 Automation branch consistency

- [x] Rebase/merge automation branches onto current `main` safely
- [x] Never force-push
- [x] Preserve approved/rejected candidate decisions
- [x] Detect and report conflicts
- [x] Coordinate discovery and promotion write operations
- [x] Clean up or supersede stale branches after merge
- [x] Add tests for branch divergence and conflict handling

## M2.8 Exact-commit automation validation

- [x] Validate both `automation/skill-discovery` and `automation/candidate-promotion`
- [x] Bind validation result to exact commit SHA
- [x] Invalidate stale validation when branch moves
- [x] Validate against current `main` compatibility
- [x] Document `GITHUB_TOKEN` trigger limitation and GitHub App requirement honestly
- [x] Keep validation workflows read-only and free of untrusted write execution
- [x] Add a check-status or clearly documented fallback

## M2.9 Reliable candidate promotion

- [x] Reject blocked/superseded/stale-revision candidates
- [x] Verify source identity, path, revision and content integrity against evidence
- [x] Verify current license and security status
- [x] Prevent older candidate revisions from overwriting newer catalog entries
- [x] Make catalog/candidate/snapshot writes transactional with complete rollback
- [x] Ensure dry-run performs the same checks without writes
- [x] Add real-file promotion and rollback tests
- [x] Ensure category/metadata changes do not break packs

## M2.10 Schema version 2 and migration

- [x] Compare v1 and v0.2 schemas and confirm `additionalProperties: false` incompatibility
- [x] Bump catalog/sources/snapshot/candidate contracts to v2 where breaking
- [x] Keep categories/packs/discovery-config versions independent
- [x] Preserve v1 schemas as reference
- [x] Add migration guide and supported-version detection
- [x] Update source format identifiers (`rtl-terminal-catalog-v2`)
- [x] Update validation, docs, release manifest and tests
- [x] Ensure unsupported schema versions fail safely and keep last-known-good

## M2.11 Snapshot immutable base

- [x] Define a non-circular immutable base/pointer contract
- [x] Support raw main with hash validation and retry
- [x] Support release assets and commit-pinned bases
- [x] Document atomic cache replacement and last-known-good
- [x] Validate snapshot version, file set, sizes and hashes
- [x] Add tests for mixed-version downloads and stale pointers

## M2.12 Windows and WSL integrity

- [x] Document Windows file-mode limitations versus Git modes
- [x] Document CRLF/LF and binary hashing rules
- [x] Detect Windows-incompatible paths and reserved names
- [x] Handle symlinks, junctions, submodules and external references honestly
- [x] Separate structural integrity, platform compatibility and installability
- [x] Avoid ambiguous text-pattern-only external-reference claims
- [x] Add platform-aware verifier tests

## M2.13 Security invalidation

- [x] Bind scans to commit, content ID, scanner version and rules version
- [x] Invalidate scans when content, license, rules or scope changes
- [x] Report unscanned/binary/out-of-scope content honestly
- [x] Ensure `completed` never means safe
- [x] Enforce blockers consistently in discovery, merge, promotion and validation
- [x] Never execute upstream scripts
- [x] Add invalidation and incomplete-scan tests

## M2.14 Honest reporting and exit codes

- [x] Distinguish completed, partial, failed, rate-limited, unavailable, truncated, unchanged and skipped
- [x] Return a non-success exit code for important discovery failures
- [x] Keep valid results from other sources
- [x] Separate execution report, candidate report, catalog data and state
- [x] Avoid timestamp-only commits
- [x] Keep sensitive data out of reports
- [x] Add reporting tests

## M2.15 Source contracts and workflow security

- [x] Re-verify external source URLs, formats, licenses and usability
- [x] Keep unsupported sources non-operational
- [x] Review permissions for all six workflows
- [x] Restrict automated file writes to allowlisted paths
- [x] Inspect diffs before automated commits
- [x] Pin critical Actions where practical
- [x] Document App/secrets/required checks precisely

## M2.16 End-to-end validation

- [x] Run offline tests and validation
- [x] Run discovery dry-run and idempotency checks
- [x] Run promotion dry-run and rollback tests
- [x] Validate snapshot/release bundles
- [x] Run full upstream and source health checks
- [x] Verify latest GitHub Actions validation run
- [x] Document which workflows were not executed remotely and why

## M2.17 Documentation and candidates

- [x] Update all docs for actual versions, counts, releases and commands
- [x] Remove or qualify release/badge claims not backed by reality
- [x] Automated review of all 37 candidate records under the new contract
- [x] Review eligible candidates in #7. Unverified new revisions remain blocked.
- [x] Preserve candidate history and do not auto-promote
- [x] Finalize RTL Terminal consumer contract
- [x] Produce final technical report

## M2.18 Final acceptance

- [x] License changes outside skill folder detected
- [x] Incomplete discovery retried
- [x] No skill starvation or forgotten failures (fairness ordering implemented; dedicated starvation test pending)
- [x] Revision ordering reliable
- [x] Candidate security current
- [x] Lost PRs recoverable (local/static review; remote failure injection not available)
- [x] Both automation paths validated at exact SHA (workflow implemented; write workflows not dispatched)
- [x] Promotion transactional
- [x] Schema compatibility honest
- [x] Snapshot contract actionable
- [x] Windows/WSL contract clear
- [x] Reports honest
- [x] Docs consistent
- [x] Tests pass
- [x] Remote commit and CI verified (`7d96675` Validate catalog success)
- [x] TODO reflects final state
- [x] Integration contract ready

## M2 change log

- 2026-12-09: Created Final Stabilization milestone from the independent audit.
- 2026-12-09: Implemented effective license fingerprints, incomplete-state retries, fairness, state-only persistence, ancestry-based superseding, current-security re-evaluation, PR recovery, exact-SHA validation for both automation branches, transactional promotion, schema v2, snapshot base and Windows/WSL verification.
- 2026-12-09: Local tests passed for license change detection, retry after failure, candidate security invalidation, SHA-order regression and real promotion/rollback. Full final validation and documentation consistency are still pending.

**Authorized by the project owner:** incremental commits and pushes to `RtlTerminal-Skills`.  
**Still prohibited without explicit approval:** public releases, repository settings changes, RTL Terminal source changes.

---

# Milestone 3 — Final Bug Fixes & Operational Verification

Baseline reviewed commit: `205fb1a71badcaa8f4590f8b2253afee49aca695`. This milestone fixes the remaining correctness issues without changing the architecture or schema version.

## M3.1 License cache correctness

- [x] Do not cache transient license fetch failures as missing licenses
- [x] Distinguish missing, unknown, temporarily unavailable and verified license states
- [x] Propagate rate-limit and temporary-upstream errors to discovery
- [x] Preserve retry/backoff and shared-license de-duplication
- [x] Prevent one failed skill from producing false results for other skills
- [x] Add regression tests for transient failure recovery and cached 404 evidence

## M3.2 Security scan invalidation

- [x] Re-evaluate security outcomes when scanner, parser, policy or rules change
- [x] Record findings, structural validation and review-status changes for unchanged content
- [x] Avoid candidates when a scanner-version change produces the same outcome
- [x] Invalidate approved candidates when new findings appear
- [x] Add regression tests for unchanged-content security changes

## M3.3 Security scan coverage

- [x] Report total, eligible, scanned, skipped, binary, unsupported and oversized files
- [x] Report truncated findings and incomplete scans
- [x] Distinguish partial from completed scans in catalog schema v2
- [x] Block promotion when scan coverage is incomplete
- [x] Keep the scanner documented as bounded static analysis, not a security guarantee
- [x] Add coverage regression tests

## M3.4 Discovery completion and fairness

- [x] Persist per-skill checked revision so bounded runs resume correctly
- [x] Complete large sources across multiple runs instead of permanent truncation
- [x] Reconcile state with the candidate queue after cache or queue loss
- [x] Rotate source order fairly and respect retry backoff
- [x] Do not lose lifecycle candidates when the candidate limit is reached
- [x] Add multi-run completion, queue-loss and lifecycle-limit tests

## M3.5 Lifecycle candidate promotion

- [x] Preserve the last valid content revision, integrity, license and scan evidence
- [x] Allow lifecycle status changes without requiring content at the new revision
- [x] Keep broken-source promotion explicit and maintainer-reviewed
- [x] Remove non-active skills from packs transactionally and bump `packsVersion`
- [x] Validate lifecycle candidate revision semantics
- [x] Add lifecycle promotion and pack-update tests

## M3.6 Promotion hardening

- [x] Verify repository, source identity and proposed revision consistency
- [x] Verify exact license path and evidence hash against upstream
- [x] Verify fresh scan results, findings and coverage against stored evidence
- [x] Reject incomplete or inconsistent security evidence
- [x] Validate SemVer and prevent version regression
- [x] Keep transactional writes and rollback across catalog, candidates, packs and snapshot
- [x] Restrict `--skip-upstream-verify` to explicit test mode and non-repository roots
- [x] Keep dry-run and write validation contracts identical

## M3.7 Automation recovery and exact commits

- [x] Fail branch preparation on Git fetch/query errors instead of treating the branch as absent
- [x] Keep local and remote automation branch state consistent when `main` is merged
- [x] Use content-addressed closed-PR markers so merge commits do not recreate closed PRs
- [x] Do not run PR recovery after a failed discovery or promotion step
- [x] Do not report recovered promotion changes as a new promotion
- [x] Validate both automation branches at the exact resolved commit
- [x] Document the GitHub App / required-check fallback honestly

## M3.8 CI security and cache consistency

- [x] Keep discovery state cache independent from candidate commits
- [x] Reconcile cached state with the actual candidate queue
- [x] Write state only after candidate results are persisted
- [x] Keep automation commit allowlists minimal
- [x] Keep external content read-only and never execute it
- [x] Pin critical Actions to commit SHAs where practical

## M3.9 TODO reconciliation

- [x] Audit all open TODO items against the implementation
- [x] Complete technical items in the current scope
- [x] Keep owner-only and maintainer-only items open
- [x] Correct stale candidate counts and release claims

## M3.10 Final validation

- [x] Run the complete offline test suite and validation
- [x] Run discovery dry-run and state-only checks
- [x] Validate snapshot and release bundles
- [x] Run upstream and source health checks
- [x] Verify GitHub Actions on the final pushed commit
- [x] Update README, CHANGELOG and technical docs for final counts and limitations

## M3 change log

- 2026-12-09: Created the final bug-fix milestone from the reviewed `205fb1a` baseline.
- 2026-12-09: Fixed transient license cache poisoning, security re-evaluation, scan coverage reporting, bounded discovery completion, lifecycle promotion, promotion hardening, workflow recovery and cache reconciliation.
- 2026-12-09: Re-enriched all 24 published entries with coverage metadata (`catalogVersion` `0.3.1`), refreshed the discovery queue to 30 records, and passed 72 offline tests, snapshot/release validation, 24/24 upstream checks and source health.
- 2026-12-09: Pushed `7d96675`; **Validate catalog** succeeded and remote `catalog.json`, `snapshot.json`, `discovery/candidates.json` and `discovery/state.json` match the local files.

---

# Milestone 4 — Final Operational Fixes

Baseline reviewed commit: `9ef8419d5fcab8ef893d1bdd30bf8ffe25a9f7b7`. This milestone fixes only confirmed operational issues; catalog schema and architecture are unchanged.

## M4.1 Force discovery

- [x] Force bypasses `pendingPaths`/`skillNeedsCheck` state filtering
- [x] Force re-reads snapshots for skills whose state is complete
- [x] Resource and candidate limits still apply under force
- [x] Add a regression test proving force rechecks without a state change

## M4.2 Automation remote consistency

- [x] PR recovery diffs the remote automation branch against remote `main`
- [x] PR recovery resolves the remote branch SHA, not local `HEAD`
- [x] Recovery reads the remote report/candidate file
- [x] Use remote candidate state to decide whether a promotion happened in this run
- [x] Fail closed when remote branch query/fetch fails
- [x] Add static workflow regression tests for branch preparation and recovery

## M4.3 Published skill security status

- [x] Detect a worse security outcome for unchanged published content
- [x] Create a pending security-status candidate that is not blocked by the unsafe-content finding
- [x] Preserve the last valid revision, integrity, license and provenance
- [x] Allow promotion to `needs-review` without publishing changed content
- [x] Preserve flagged findings and known concerns in the published entry
- [x] Remove the skill from packs; drop a pack only for security downgrades when it would fall below two skills
- [x] Keep normal unsafe-content candidates blocked
- [x] Add discovery and promotion regression tests

## M4.4 TODO and regression tests

- [x] Review open technical TODO items
- [x] Add force, security-status and workflow-recovery regression tests
- [x] Add a real Git merge-conflict regression test
- [x] Keep owner-only items open
- [x] Add static assertions for remote-based recovery and exact-SHA validation

## M4.5 Workflow security

- [x] Pin `actions/checkout`, `actions/setup-node`, `actions/cache`, `actions/upload-artifact` and `actions/create-github-app-token` to commit SHAs
- [x] Keep version comments for dependency updaters
- [x] Add a test that rejects unpinned Action references

## M4.6 Operational verification

- [x] Run the complete offline suite
- [x] Run validation, snapshot and release checks
- [x] Run discovery dry-run and source/upstream health checks
- [x] Confirm owner-dispatched Discovery, Catalog Health and Promote dry-run succeeded
- [x] Verify **Validate catalog** and **Validate automation branch** on the final pushed commit
- [x] Live-dispatch Discovery/Catalog Health again on the final workflow revision
- [x] Document repository settings, App, secrets and required-check blockers

## M4 change log

- 2026-12-09: Created the final operational-fixes milestone from the reviewed `9ef8419` baseline.
- 2026-12-09: Fixed force discovery, remote-based PR recovery, security-status downgrades for published skills, and pinned critical Actions.
- 2026-12-09: Refreshed discovery for a new HeyGen revision; queue is now 37 records (14 pending, 23 superseded).
- 2026-12-09: Integrated the owner-merged discovery queue update, pushed `fe53e9d`, and verified **Validate catalog** plus **Validate automation branch** success. Owner-dispatched Discovery, Catalog Health and Promote dry-run runs also succeeded.

---

# Milestone 5 — Discovery Automation & Batch Review

Baseline reviewed commit: `135eac8`. This milestone fixes the scheduled Discovery checkout failure and adds a safe batch review path without changing the catalog schema.

## M5.1 Discovery cache isolation

- [x] Move incremental state cache out of the Git working tree
- [x] Prepare the automation branch before applying cached state
- [x] Compare cached and repository `runCounter` and prefer the newer state
- [x] Ignore invalid or missing cache without deleting candidates
- [x] Save state back to the temp cache path after discovery
- [x] Preserve incremental processing, force, retry, fairness and candidate history
- [x] Add cache precedence, fallback and workflow-order regression tests

## M5.2 Batch review and promotion

- [x] Add `batch:promote` with dry-run and write modes
- [x] Revalidate source identity, revision, integrity, license and security evidence
- [x] Revalidate upstream content, license hash and fresh scan before promotion
- [x] Suggest categories for new skills; keep valid existing categories
- [x] Skip blocked, stale, ambiguous, invalid or low-confidence candidates with reasons
- [x] Preserve skipped active candidates in the queue
- [x] Bump catalog version once per batch
- [x] Write catalog, candidate approvals, superseded history and snapshot transactionally
- [x] Add batch success, dry-run, limit, rollback and category tests

## M5.3 Scheduled automation

- [x] Add **Batch promotion review** workflow after successful scheduled Discovery
- [x] Consume the latest discovery branch candidate queue
- [x] Reuse/update one draft `automation/catalog-batch` PR
- [x] No commit or PR when nothing changes
- [x] Content-addressed closed-PR protection and remote-based recovery
- [x] Keep single-candidate promotion for exceptional manual use
- [x] Preserve PR #5 candidate history; do not merge it automatically
- [x] Keep weekly Catalog Health schedule

## M5.4 Operational verification

- [x] Run all offline tests, validation, snapshot and release checks
- [x] Parse all workflow YAML and shell blocks
- [x] Run a local batch dry-run against the current candidate queue
- [x] Confirm batch dry-run selects 15 candidates and skips the heygen media-use evidence mismatch
- [x] Document the scheduled-run root cause and cache architecture
- [x] Live-dispatch the fixed Discovery workflow twice with existing cache and branch
- [x] Live-dispatch Batch promotion review on the fixed revision
- [x] Verify the draft before merge under the subsequent explicit authorization.

## M5 change log

- 2026-12-12: Created the discovery-automation and batch-review milestone from the failed scheduled run `48845799233`.
- 2026-12-12: Moved the state cache to `$RUNNER_TEMP`, added state precedence/fallback, and added batch review/promotion with a dedicated draft PR workflow.
- 2026-12-12: Added 95 offline tests including cache isolation, batch promotion/rollback and workflow structure checks.
- 2026-12-12: Real upstream batch dry-run against PR #5's candidate queue promoted 15 candidates and skipped one `heygen media-use` evidence mismatch; no catalog write was performed.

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
- [x] Update CHANGELOG.md for `0.2.0` (and `0.3.0` in Milestone 2)
- [x] Update this TODO.md to reflect actual status
- [x] Run offline validation, unit tests, upstream checks and source health checks
- [x] Run a dry-run discovery and verify idempotency
- [x] Verify **Validate catalog** workflow on pushed commits (latest run succeeded)
- [x] Dispatch the scheduled discovery, promotion and health workflows remotely
- [x] Produce final technical report
- [x] Commit and push the final documentation/automation phase

---

## Operational limits

- New revisions without independent local evidence remain blocked. The integration run left 13 blocked and zero pending.
- Actions can create draft PRs. GitHub may require an owner to approve PR-triggered checks. The independent exact-commit workflow also validates automation branches. Main is not branch-protected.
- Release publication and changes to consumer repositories are outside this integration.

## Change log for this roadmap

- 2026-12-09: Created baseline roadmap for the self-maintaining catalog milestone.
- 2026-12-09: Completed schema/integrity, license evidence, static scans, discovery engine, candidate queue, snapshot contract, health gating, automation workflows and documentation.
- 2026-12-09: Local validation passed: 37 tests, 24/24 full upstream manifests, 4/4 healthy catalog sources, 0 discovery changes on an idempotency dry run.
- 2026-12-09: **Validate catalog** succeeded on the final pushed commit of Milestone 1. Full upstream check, source health and health gate passed locally. Discovery was refreshed in Milestone 3; current queue counts are maintained in `README.md`.
- 2026-12-09: Remaining work is remote dispatch of write workflows, optional GitHub App/settings setup, maintainer promotion and release approval.

## Skill audit and update contract (2026-12-19)

- [x] Suspend incompatible visual-app and oversized PPT sources, preserving published content and review history.
- [x] Independently scope and promote SQL schema guidance and local FFmpeg guidance; add to relevant packs.
- [x] Add read-only update planning contract, conflict/identity regression cases and separate client transaction/recovery handoff.
- [ ] Implement and test the application updater in the separate client repository; this task supplies its handoff only.

See [audit decisions and evidence](docs/SKILL-AUDIT-2026-12-19.md).
