# Architecture

This document describes how RTL Terminal Skills is structured, why it is static-first, and where the trust boundaries sit. It is a design record for the stabilized `0.3.1` catalog and schema version `2`.

## 1. Goals and non-goals

### Goals

- Provide a small, stable metadata layer over the official [Agent Skills specification](https://agentskills.io/specification).
- Make discovery possible from static files with no API key, backend or database.
- Preserve source identity: publisher, repository, path, revision and entry-point hash.
- Represent uncertainty honestly instead of inventing metadata.
- Support multiple independent catalog sources without letting one source break another.
- Enable future RTL Terminal Skill Library features—Discover, Installed, Updates, Sources—without changing the data model on every release.
- Keep maintenance cost low enough for a community project.

### Non-goals

- Redefining `SKILL.md` or introducing a proprietary skill format.
- Hosting or mirroring third-party skill content.
- Installing skills or dependencies.
- Executing upstream scripts for validation.
- Building a RTL Terminal UI, installer or skill manager in this repository.
- Certifying that any skill is safe.
- Replacing upstream licenses with this repository's MIT license.

## 2. Design principles

| Principle | Architectural consequence |
| --- | --- |
| Open standard | The catalog references the Agent Skills spec; `name`, `description` and path conventions are validated against it |
| Decentralized | Skills stay in publisher repositories; catalogs stay in their own repositories |
| Local-first | All searchable fields ship in `catalog.json`; consumers cache and search locally |
| Static distribution | JSON files are served from GitHub Raw or attached to GitHub Releases |
| No mandatory API key | No catalog feature requires a token or paid service |
| No dedicated backend | GitHub hosts the files; consumers own their cache |
| Vendor independence | Provider types and formats are declared, not hard-coded into skill entries |
| Multi-agent | Compatibility is per-agent metadata, not an assumption from the standard |
| Multi-source | `sources.json` lists independent catalogs with isolated adapters |
| Schema versioning | `schemaVersion` changes only for breaking contracts; `catalogVersion` tracks data releases |
| Security by design | Untrusted upstream content, pinned revisions, no execution, explicit review states |
| Backward compatibility | Additive fields in minor releases; migrations for breaking changes |
| Extensibility | New categories, sources and packs do not require a RTL Terminal release |
| Minimal maintenance | A handful of Node.js scripts and one dev dependency tree |

## 3. Components

```text
┌──────────────────────────────────────────────────────────────────┐
│                       Static catalog repository                  │
│                                                                  │
│  catalog.json      categories.json      sources.json   packs.json│
│       │                  │                   │              │    │
│       └──────────────┬───┴───────────────────┴──────────────┘    │
│                      ▼                                           │
│              JSON Schemas (draft 2020-12)                        │
│                      │                                           │
│           ┌──────────┴──────────┐                                │
│           ▼                     ▼                                │
│   Offline validation     Deterministic release bundle            │
│   (schema + semantics)   (manifest + SHA256SUMS)                 │
└──────────────────────────────────────────────────────────────────┘
                       │
                       ▼
        GitHub Raw / GitHub Releases / mirror
                       │
                       ▼
┌──────────────────────────────────────────────────────────────────┐
│                           Consumer                               │
│                                                                  │
│  fetch → size/time limit → schema validate → cache → search      │
│     │                                      │                     │
│     │                                      └── last known good   │
│     ▼                                                            │
│  source adapters (optional, isolated)                            │
│     │                                                            │
│     ▼                                                            │
│  skill resolution: repository + commit + path + entry hash       │
└──────────────────────────────────────────────────────────────────┘
```

### 3.1 `catalog.json`

The source of truth for skill discovery metadata. Each skill entry contains identity, publisher, category, tags, pinned source resolution, license evidence, compatibility, dependencies, security metadata and lifecycle state.

It does **not** contain the skill instructions. `source.path` and `source.entryPoint` tell a consumer where to fetch them.

### 3.2 `categories.json`

A stable taxonomy with framework-neutral icon identifiers. Categories are data, not compiled UI constants. Adding a category requires no RTL Terminal release.

### 3.3 `sources.json`

A registry of independent catalog providers. It separates:

- **native** sources that already use this schema;
- **JSON adapters** for custom catalog shapes;
- **Markdown adapters** for awesome lists;
- **plugin/marketplace adapters** for formats that are not skill catalogs;
- **unknown** sources that must not receive an adapter yet.

A source entry describes discovery access. It never authorizes code execution, dependency installation, source auto-enablement or trust in listed skills.

### 3.4 `packs.json`

Thin curated groups of stable skill IDs. Packs contain no duplicated skill metadata and no installation steps. Validation enforces that every reference resolves and that deprecated or frontmatter-invalid skills are not included.

### 3.5 `schemas/`

Four JSON Schema draft 2020-12 documents. They define types, required fields, enums, patterns and unknown-state representation. Cross-document invariants live in `scripts/lib/validation.mjs` because JSON Schema alone cannot express them.

### 3.6 `scripts/`

Zero-runtime-framework maintenance tools:

| Script | Network | Purpose |
| --- | --- | --- |
| `validate.mjs` | No | Schema, cross-reference, security and determinism checks |
| `normalize.mjs` | No | Stable sorting and canonical JSON serialization |
| `hash-entrypoint.mjs` | Optional | Hash a local or remote `SKILL.md` |
| `check-sources.mjs` | Yes, bounded | External catalog health report |
| `check-upstream.mjs` | Yes, bounded | Pinned entry/hash/frontmatter/license verification |
| `build-release.mjs` | No | Deterministic release assets with checksums |

### 3.7 `discovery-sources.json` and `discovery/`

The discovery configuration defines approved publisher repositories, allowed paths, limits and catalog mapping. `discovery/candidates.json` is the review queue; `discovery/state.json` is incremental optimization state; `discovery/report.md` is the human summary.

No candidate is part of the published catalog.

### 3.8 `snapshot.json`

A deterministic manifest of the distribution files and schemas. It provides integrity for cache replacement; it does not provide authenticity.

### 3.9 Static scan and license evidence

`security.automatedScan` records non-executing static findings scoped to a commit. `license` records detected license text, evidence hash and the exact revision. Neither is a manual approval.

CI uses Node.js 22, Ajv for development-time schema validation, and no runtime framework.

## 4. Data flow

### 4.1 Adding a skill

1. Locate the official upstream repository and verify the publisher.
2. Confirm the skill's directory contains `SKILL.md` and follows Agent Skills naming.
3. Resolve the branch to a concrete commit.
4. Hash the exact `SKILL.md` at that commit.
5. Identify the license file and commit-pinned URL.
6. Inspect the file inventory: scripts, references, assets, manifests.
7. Record dependencies from evidence, not guesses.
8. Record compatibility and security status honestly.
9. Run offline validation and the upstream check.
10. Open a pull request.

### 4.2 Consuming a skill

1. Read the catalog entry.
2. Validate the catalog against the published schema.
3. Check `status`, `license`, `security.reviewStatus` and dependencies.
4. Resolve `source.repository`, `source.commit`, `source.path` and `source.entryPoint`.
5. Fetch the skill from its original source.
6. Verify the entry-point hash when downloading only `SKILL.md`; use the commit as the tree-level trust anchor.
7. Treat content as untrusted; review scripts and permissions before execution.
8. Install explicitly, without changing the installed revision silently.

### 4.3 Refreshing external sources

1. Read the source's `refreshPolicy`.
2. Fetch with a timeout and byte cap.
3. Validate the expected format.
4. Normalize into a consumer-local model.
5. Isolate failures by source.
6. Keep the prior cached data when a refresh fails.
7. Never auto-enable a source discovered inside another source.

## 5. Trust boundaries

There are five distinct trust questions. They must not be collapsed into one "trusted" badge.

### 5.1 Publisher identity

Who published the upstream skill? The catalog records the official GitHub organization and a publisher URL. It does **not** independently verify organizational identity in this release. `publisherVerification.status` is `not-verified` for every entry.

### 5.2 Structural validity

Does the entry point exist at the pinned commit, parse as Markdown with frontmatter, follow the name/path rule and match the recorded hash? This is a mechanical check, not a security review. Every entry has `structuralValidation.status: passed` tied to its commit and check date.

### 5.3 Security review

Has a human or tool reviewed the scripts, network behavior, permissions and dependencies at a specific revision? In this release, **none** have. `reviewStatus` is `not-reviewed`, `manualReview` is empty and `automatedScan` is `not-run`.

### 5.4 License clarity

Does the upstream source declare a license, and where is the evidence? Every published entry has an Apache-2.0 license at the skill or repository level, pinned to the commit. This is not a legal opinion and does not relicense the skill.

### 5.5 External catalog trust

Can a consumer fetch an external catalog? This is a configuration choice, not a trust decision. External catalogs are untrusted input. They cannot enable sources, execute code, alter security settings or delete native skills.

## 6. Security invariants

The repository and its CI enforce the following:

- No upstream script is executed during validation, catalog health checks or release builds.
- Network checks are bounded by timeout and response size.
- CI workflows use `permissions: contents: read` for validation and health checks.
- Release publishing uses a separate, explicit workflow with `contents: write`.
- `npm ci --ignore-scripts` prevents lifecycle scripts in dependencies from running during validation.
- Published entries pin a commit and an entry-point SHA-256.
- Security review claims must reference the exact pinned commit.
- `verified` agent compatibility requires a date, environment and evidence URL.
- Script-bearing skills must record that scripts are unreviewed.
- External sources cannot be enabled by default.
- Packs cannot include deprecated or frontmatter-invalid skills.
- The catalog never stores arbitrary shell commands as executable install actions.

See [SECURITY.md](../SECURITY.md) for reporting and the threat model.

## 7. Failure isolation

| Failure | Behavior |
| --- | --- |
| One external source times out | That source is marked unhealthy; other sources and the native catalog remain usable |
| External source changes shape | Adapter validation fails for that source only; cached last-known-good data may remain |
| Upstream repository moves or deletes a path | The pinned commit still resolves if the object exists; otherwise the entry is reported broken, not silently removed |
| Pinned commit disappears | Manual review is required; no automatic deletion |
| Invalid catalog JSON | Consumer rejects the refresh and keeps its last known good catalog |
| Schema adds fields | Consumers ignore unknown fields only if they opt into forward-compatible parsing; validators should pin a schema version |
| CI network outage | Offline validation still runs; network health jobs are non-blocking |

## 8. Determinism and versioning

### 8.1 Determinism

- JSON files are UTF-8 without BOM.
- Line endings are LF.
- Indentation is two spaces.
- Files end with a newline.
- Catalog skills are sorted by ID.
- Categories and packs are sorted by display order.
- Sources are sorted by priority.
- Tags, aliases, dependencies, agent entries, environment entries and external services have stable sort order.
- Release manifests contain file hashes and sizes, not build timestamps.

`npm run normalize` applies the canonical order. `npm run validate` fails when files are not canonical.

### 8.2 Schema version vs catalog version

| Field | Meaning | Change rule |
| --- | --- | --- |
| `schemaVersion` | Breaking structural contract | Increment only for incompatible changes; provide a migration guide |
| `catalogVersion` | Data release | SemVer `MAJOR.MINOR.PATCH` for catalog content and additive fields |
| `packsVersion` | Pack collection release | Independent SemVer for pack changes |
| `updatedAt` | Last meaningful catalog change | Date only; do not touch for cosmetic churn |

Additive optional fields may appear in a minor catalog release while `schemaVersion` stays the same **only if existing strict validators still accept them**. Because v1 objects use `additionalProperties: false`, new optional fields and enum values can be breaking for v1 consumers. That is why the stabilized contract is schema v2. Removing fields, changing semantics, renaming enums or making optional fields required always requires a new schema version. v1 reference schemas remain under `schemas/v1/`; see [MIGRATION-v1-to-v2.md](MIGRATION-v1-to-v2.md).

## 9. Key design decisions

### ADR-001 — Use Agent Skills as the only skill format

**Decision:** Do not define a RTL Terminal-specific `SKILL.md` dialect.

**Rationale:** Portability and vendor independence. The catalog's job is discovery and source resolution, not skill packaging.

### ADR-002 — Static JSON, not an API

**Decision:** Distribute files over GitHub Raw and Releases.

**Rationale:** No API keys, backend, uptime commitment or per-search cost. Consumers can cache and search locally.

### ADR-003 — Pin commits and hash the entry point

**Decision:** Every published entry has a full commit SHA and a SHA-256 of `SKILL.md`.

**Rationale:** Reproducible resolution and drift detection. A branch name alone is mutable and unsuitable for a trusted install target. The commit is the tree-level integrity anchor; the hash is a fast entry-point check.

### ADR-004 — Model unknown explicitly

**Decision:** Use `null`, empty arrays plus status fields, and enums such as `unverified`, `unknown` and `not-reviewed`.

**Rationale:** Missing data is not evidence of absence. An empty dependency list with `status: unverified` must never be read as "no dependencies".

### ADR-005 — Identity is source-based, not name-based

**Decision:** Skill IDs include publisher and source; deduplication uses repository + path + revision.

**Rationale:** Two publishers can ship a skill named `pdf`. Merging them by name would destroy provenance and license information.

### ADR-006 — External sources are opt-in and isolated

**Decision:** Only the native catalog is enabled by default. Every external source has its own provider type, format, refresh policy and priority.

**Rationale:** A broken or malicious source must not be able to affect the native catalog or other sources. Enabling a source is not a trust signal.

### ADR-007 — Never vendor third-party skills

**Decision:** Catalog entries point to originals; the repository contains no copied skill content.

**Rationale:** License compliance, attribution, size, update freshness and security accountability.

### ADR-008 — Minimal Node.js tooling

**Decision:** Use Node.js 22, JSON Schema via Ajv, and plain JSON files. No runtime framework, database or service.

**Rationale:** Low maintenance and easy contribution. Ajv is a development dependency used only for validation.

### ADR-009 — Framework-neutral icons and categories

**Decision:** Categories store semantic icon identifiers such as `shield-check`, not component names or URLs.

**Rationale:** The catalog must serve RTL Terminal, other GUIs and terminal clients without coupling to one UI framework.

### ADR-010 — No unsolicited timestamps

**Decision:** Use date-only `updatedAt` fields and no build timestamp in release manifests.

**Rationale:** Avoid perpetual Git churn and make release artifacts reproducible.

### ADR-011 — Provider adapters are consumer-side

**Decision:** This repository declares external formats but does not ship runtime adapters or fetch external catalogs during native validation.

**Rationale:** Keeps the catalog lightweight and prevents third-party failures from becoming native CI failures. RTL Terminal will own its provider implementations.

### ADR-012 — Dependency IDs are provisional

**Decision:** Use namespaced IDs such as `runtime/python` and leave `registryId: null`.

**Rationale:** The real Tool Registry contract has not been verified. Finalizing IDs now would create false integration confidence. AI Setup Doctor must map or reject these IDs explicitly.

### ADR-013 — Full skill tree integrity, not only `SKILL.md`

**Decision:** Add a `sha256-tree-v1` manifest covering every file, mode, size and SHA-256 value under the skill root, while retaining the entry-point hash.

**Rationale:** Skills with scripts, references, binaries and assets need install-time integrity. A commit alone is not a consumer-friendly verification contract. The algorithm is deterministic, OS-independent and documented.

### ADR-014 — Discovery and publication are separate systems

**Decision:** Configure discovery sources separately from catalog sources. Discovery writes candidates; only maintainer promotion can update `catalog.json`.

**Rationale:** Automated discovery is valuable but cannot replace review. A candidate queue prevents unreviewed content from becoming installable and keeps automation idempotent.

### ADR-015 — Snapshot integrity, not authenticity

**Decision:** Publish `snapshot.json` with per-file hashes and a deterministic aggregate ID.

**Rationale:** Consumers need to reject mixed or incomplete downloads. A self-declared hash cannot prove publisher identity, so integrity and authenticity remain distinct.

### ADR-016 — Independent revisions per skill

**Decision:** Remove the repository-wide single-commit constraint. Each skill carries its own commit, integrity, license and review evidence.

**Rationale:** Publishers update skills at different times. Forcing a whole repository onto one commit creates unnecessary churn and invalidates unrelated reviews. A repository snapshot may be auxiliary but is not a constraint.

### ADR-017 — Static security scans are evidence, not approval

**Decision:** Run a non-executing heuristic scanner and record scope, findings and revision. Never mark a skill safe solely because a scan completed.

**Rationale:** Automation improves review throughput but cannot replace manual review. High-severity findings block candidates; all results expire with content changes.

## 10. Future RTL Terminal integration

The catalog is ready for a future provider layer that:

- fetches and validates the native catalog;
- shows Discover, Installed, Updates and Sources;
- enables/disables sources;
- reports source health;
- searches locally;
- deduplicates by source identity;
- resolves a skill and its dependencies;
- delegates installation and repair to trusted providers;
- displays packs without auto-installing them.

The current repository deliberately stops before those features. No RTL Terminal source file, installer, UI or skill manager is modified by this project.

## 11. Known limitations

- No agent or runtime execution was performed; compatibility is publisher intent plus structural checks.
- No manual security review, malware scan or dependency audit was performed on upstream skills.
- Automated scans are heuristics and may produce false positives or miss issues.
- Dependency metadata is derived from upstream documentation and file inventory, not runtime testing.
- The OpenAI skills repository is deprecated upstream; its five entries are marked accordingly.
- `Tech Leads Club` has no verified static skill catalog URL and is therefore disabled and unsupported.
- The catalog contains 24 curated entries and 30 candidate records (14 pending, 16 superseded historical records), not a complete ecosystem index.
- Upstream sources can move or remove commits; pinned checks are point-in-time evidence.
- License metadata is text evidence, not legal advice.
- Discovery candidate review, category assignment and promotion remain manual.
- Automated PR checks may require the optional GitHub App configuration.
- GitHub scheduled workflows can be delayed or disabled after inactivity.

## 12. References

- [Agent Skills specification](https://agentskills.io/specification)
- [JSON Schema draft 2020-12](https://json-schema.org/draft/2020-12)
- [Catalog specification](CATALOG-SPECIFICATION.md)
- [Source providers](SOURCE-PROVIDERS.md)
- [Integration guide](INTEGRATION.md)
- [Upstream audit](UPSTREAM-AUDIT.md)
