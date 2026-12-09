# RTL Terminal Skills — Living Development Roadmap

This file is the authoritative development state for the **self-maintaining, production-ready catalog** milestone. It is updated with every logical implementation phase. Completed tasks stay visible; blocked or partial work is never marked complete.

**Baseline:** catalog `0.1.0`, schema `1`, 24 skills, 20 categories, 5 sources, 6 packs.  
**Target:** catalog `0.2.0`, schema `1` with backward-compatible additive fields, discovery/candidate pipeline, independent revisions, full content integrity, snapshot consistency, automated PRs and honest health reporting.

**Current status (2026-12-09):** catalog `0.2.0` with full SHA-256 manifests, license-text evidence, static scan results, snapshot contract, discovery configuration, discovery engine, 11 pending candidates and health gating. Automated PR workflows and final documentation are still in progress.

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
- [ ] Record final baseline test results (final validation pending)

## 1. Shared foundations

- [x] Add a standards-compliant, safe YAML frontmatter parser
- [x] Enforce frontmatter size, alias, complexity and Agent Skills constraint limits
- [x] Add a bounded HTTP client with HTTPS-only URLs, redirect allowlists, timeouts, byte caps, concurrency limits and limited retries
- [x] Block localhost, private networks, link-local and metadata-service destinations
- [x] Ensure GitHub credentials are never sent to unrelated hosts
- [x] Add deterministic SHA-256 file and tree manifest helpers
- [x] Add canonical `sha256-tree-v1` manifest serialization
- [ ] Document `sha256-tree-v1` in the catalog specification (final docs phase)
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
- [ ] Document additive-vs-breaking schema policy and migration rules (final docs phase)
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
- [ ] Add an offline verifier for a downloaded skill directory
- [x] Add tests for deterministic manifests, file changes, binary files and path escapes

## 4. Independent skill revisions

- [x] Remove the repository-wide single-commit validation rule
- [x] Allow different skills in one repository to pin different commits
- [x] Keep license, integrity and security evidence scoped per skill revision
- [x] Confirm no shared repository snapshot is required as a constraint
- [x] Add tests proving independent revisions are accepted
- [x] Add tests proving cross-revision security review reuse is rejected
- [ ] Document the independent revision model (final docs phase)

## 5. Discovery source configuration

- [x] Create `discovery-sources.json`
- [x] Separate **Catalog Sources** from **Discovery Sources**
- [x] Configure Anthropic, OpenAI, Vercel, Microsoft and HeyGen discovery scopes
- [x] Define repository, ref, allowed paths, exclude paths, publisher, license hints, priority and limits
- [x] Add discovery policy: enabled, max skills, max files, timeout, concurrency, candidate cap
- [x] Validate discovery sources offline
- [x] Ensure adding a publisher does not require engine code changes
- [ ] Document the configuration contract (final docs phase)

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
- [ ] Add tests for idempotency, no-op runs and candidate promotion (promotion test pending)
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
- [ ] Document the security status model and limitations (final docs phase)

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
- [ ] Document consumer verification and last-known-good behavior (final docs phase)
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
- [ ] Document scheduled workflow limitations and delays (final docs phase)

## 12. GitHub Actions automation

- [ ] Add scheduled and manual discovery workflow
- [ ] Add candidate validation workflow for automation branches
- [ ] Open/update a single idempotent candidate PR
- [x] Avoid commits/PRs when nothing changed (local idempotency implemented)
- [ ] Validate generated candidates before PR creation (script validation done; workflow pending)
- [ ] Use least-privilege permissions and no untrusted PR code execution with write tokens
- [ ] Document the `GITHUB_TOKEN`-created PR workflow-trigger limitation and the official validation workaround
- [ ] Add optional GitHub App token path for required checks, documented as maintainer setup
- [ ] Add manual promotion workflow (maintainer-triggered, not auto-merge)
- [x] Keep release workflow restricted to version tags
- [ ] Update validation workflow for snapshot, candidates and integrity
- [ ] Add tests/dry runs for automation scripts

## 13. Initial discovery expansion

- [x] Run discovery against approved publisher repositories
- [x] Review discovered candidates for relevance to RTL Terminal users
- [x] Prioritize Development, Documents, Data, Browser, Multimedia and Agent Development
- [x] Do not bulk-import low-quality or duplicate entries
- [x] Record valid candidates in `discovery/candidates.json`
- [x] Keep unreviewed candidates out of `catalog.json`
- [x] Report discovery results and candidate counts

## 14. Documentation and final validation

- [ ] Update README counts, architecture, badges and status claims
- [ ] Add discovery and maintainer guides
- [ ] Update catalog specification for integrity, identity, lifecycle, licenses and scans
- [ ] Update source-provider guide for discovery-only/unsupported sources
- [ ] Update integration guide for snapshots, independent revisions and dedupe
- [ ] Update SECURITY.md for scan scope and limitations
- [ ] Update CONTRIBUTING.md for candidates, snapshots and integrity
- [ ] Update CHANGELOG.md for `0.2.0`
- [ ] Update this TODO.md to reflect actual status
- [ ] Run offline validation, unit tests, upstream checks and source health checks
- [ ] Run a dry-run discovery and verify idempotency
- [ ] Verify GitHub Actions on pushed commits
- [ ] Produce final technical report
- [ ] Commit and push each completed phase separately

---

## Known blockers / decisions pending

- [ ] Whether to configure a GitHub App for fully triggered automated PR checks (requires repository-owner secrets; not available to the agent)
- [ ] Whether to publish a `0.2.0` release (explicitly requires owner approval)
- [ ] Whether to promote any discovered candidate into the published catalog (requires maintainer review)

## Change log for this roadmap

- 2026-12-09: Created baseline roadmap for the self-maintaining catalog milestone.
