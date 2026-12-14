# Catalog Specification

**Schema version:** `2`<br>
**Catalog version** is recorded in `catalog.json`<br>
**Status:** additive public contract

This document is normative for the catalog, configuration and review files. JSON Schema enforces structure; the validation scripts enforce cross-file and policy invariants that JSON Schema cannot express.

Schema version 2 is the current contract. The v1 reference is preserved in [`schemas/v1/`](../schemas/v1/) and the migration path is documented in [MIGRATION-v1-to-v2.md](MIGRATION-v1-to-v2.md).

Normative keywords: **MUST**, **MUST NOT**, **SHOULD**, **MAY**.

## 1. Files

| File | Purpose | Schema |
| --- | --- | --- |
| `catalog.json` | Skill identity, full integrity, source resolution, dependencies and trust metadata | `schemas/catalog.schema.json` |
| `categories.json` | Stable taxonomy and framework-neutral icons | `schemas/categories.schema.json` |
| `sources.json` | External catalog registry, capabilities and provider policy | `schemas/sources.schema.json` |
| `packs.json` | Curated groups of skill IDs | `schemas/packs.schema.json` |
| `snapshot.json` | Deterministic integrity manifest for one distribution snapshot | `schemas/snapshot.schema.json` |
| `discovery-sources.json` | Publisher repositories the discovery engine may inspect | `schemas/discovery-sources.schema.json` |
| `discovery/candidates.json` | Review queue; never installable catalog data | `schemas/candidates.schema.json` |

`discovery-sources.json`, `discovery/candidates.json` and `discovery/state.json` are maintenance inputs, not part of the published consumer snapshot.

The optional [repository statistics feed](REPOSITORY-STATISTICS.md) joins to `source.repository` and has its own schema, checksum and publication schedule. Counts and repository timestamps never change catalog identities or revision dates.

All files:

- MUST be valid UTF-8 without a byte-order mark.
- MUST be valid JSON.
- MUST use LF line endings and two-space indentation.
- MUST end with a newline.
- MUST validate against their schema.
- MUST be canonicalized by `npm run normalize`.

## 2. Unknown values

The catalog distinguishes "not available" from "checked and absent".

| Representation | Meaning |
| --- | --- |
| `null` | Unknown, not applicable, or not declared. Never infer a value. |
| `[]` plus `status: "unverified"` | Not assessed. It does **not** mean "none". |
| `[]` plus `status: "audited"` | The listed set was derived from the pinned file inventory and `SKILL.md`; no known item was omitted from that scope. |
| `[]` with `reviewStatus: "not-reviewed"` | Not reviewed. It does **not** mean "no known concerns". |
| `"unknown"` | Assessed as indeterminate, or not assessed where the field requires a status. |
| `version: null` | Upstream did not declare a version. |
| `license.status: "not-declared"` | No license declaration was found. |
| `license.status: "unknown"` | The license could not be interpreted. |

Rules:

1. A producer MUST NOT invent a version, license, dependency, compatibility result or security result.
2. An unverified dependency list MUST be empty. Partial claims under an unverified status are rejected.
3. A `verified` compatibility status MUST include a verification date, environment and evidence URL.
4. An empty `knownConcerns` array is not a safety claim while `reviewStatus` is `not-reviewed`.

## 3. Top-level catalog

`catalog.json`:

```json
{
  "$schema": "./schemas/catalog.schema.json",
  "schemaVersion": 2,
  "catalogVersion": "0.3.1",
  "id": "rtl-terminal-skills",
  "name": "RTL Terminal Skills",
  "description": "An open, decentralized catalog of Agent Skills for RTL Terminal and other AI agents.",
  "maintainer": {
    "name": "mirbehnam",
    "url": "https://github.com/mirbehnam"
  },
  "homepage": "https://github.com/mirbehnam/RtlTerminal-Skills",
  "repository": "https://github.com/mirbehnam/RtlTerminal-Skills",
  "license": "MIT",
  "updatedAt": "2026-12-09",
  "skills": []
}
```

| Field | Required | Type | Semantics |
| --- | --- | --- | --- |
| `$schema` | No | string | Editor hint only; not part of the data contract |
| `schemaVersion` | Yes | integer | MUST be `2` for this contract |
| `catalogVersion` | Yes | SemVer string | Data release version; independent of tooling/package version |
| `id` | Yes | slug | MUST be `rtl-terminal-skills` for the native catalog |
| `name` | Yes | string | Human-readable catalog name |
| `description` | Yes | string | Short catalog description, max 500 characters |
| `maintainer` | Yes | object | `{name, url}`; `url` MUST be HTTPS |
| `homepage` | Yes | HTTPS URL | Public catalog home |
| `repository` | Yes | HTTPS URL | Canonical source repository |
| `license` | Yes | SPDX string | Must be `MIT` for original catalog metadata |
| `updatedAt` | Yes | date | Last meaningful catalog change; not a build timestamp |
| `skills` | Yes | array | At least one skill; sorted by `id` |

## 4. Skill entry

### 4.1 Identity and discovery

| Field | Required | Type | Semantics |
| --- | --- | --- | --- |
| `id` | Yes | string | Globally unique, stable `<publisher-id>/<source-id>/<skill-name>` |
| `name` | Yes | Agent Skills name | 1–64 chars, lowercase alphanumeric and single hyphens |
| `displayName` | Yes | string | Human title, max 100 characters |
| `description` | Yes | string | Concise catalog summary, 1–600 characters |
| `publisher` | Yes | object | `{id, name, url}`; `id` is a stable slug |
| `category` | Yes | slug | MUST exist in `categories.json` |
| `tags` | Yes | array | 1–12 unique lowercase kebab-case tags |
| `featured` | Yes | boolean | Curated presentation flag; max 8 featured skills |
| `addedAt` | Yes | date | Catalog entry creation date |
| `updatedAt` | Yes | date | Entry change date; MUST be between `addedAt` and catalog `updatedAt` |

#### Stable ID convention

```
<publisher-id>/<source-id>/<skill-name>
```

Examples:

```text
anthropics/skills/frontend-design
openai/skills/skill-creator
vercel-labs/agent-browser/agent-browser
microsoft/playwright-cli/playwright-cli
heygen-com/hyperframes/hyperframes
```

Rules:

- `id` MUST start with `publisher.id`.
- `id` MUST end with `name`.
- `name` MUST equal the final segment of `source.path`.
- `id` MUST NOT change when a display name changes.
- If a publisher or source renames a path, keep the ID and update the source path; do not recycle the ID for a different skill.
- Two skills from different sources may share a `name`. They MUST keep different IDs.

### 4.2 Lifecycle

| Field | Required | Type | Semantics |
| --- | --- | --- | --- |
| `status` | Yes | enum | `active`, `deprecated`, `archived`, `moved`, `temporarily-unavailable`, `needs-review` |
| `statusNotes` | Yes | string or null | REQUIRED and non-empty when status is not `active` |
| `replacementUrl` | No | HTTPS URL or null | Suggested replacement for deprecated/moved skills |
| `previousLocations` | No | array | Prior repository/path/commit provenance |
| `identity` | No | object | Logical, source and content identity |

Rules:

- Deprecated entries remain discoverable so existing consumers can resolve them.
- Deprecated entries MUST explain the upstream state and, when applicable, the replacement.
- Non-active skills MUST NOT be featured or included in packs.
- `moved` requires a `replacementUrl` or `previousLocations`.
- `temporarily-unavailable` is a manual state for a known temporary outage. Network failures MUST NOT set it automatically.
- `needs-review` is a manual safety/lifecycle state and cannot be promoted as install-ready.
- `archived` is reserved for a skill whose upstream source is no longer resolvable and should not be installed, but whose metadata is retained for migration.
- Deprecated/archived entries MUST NOT be deleted from consumer installs; presence in the catalog is separate from installed state.

### 4.3 Source resolution

`source` is required. It describes the original location, not a copy.

| Field | Required | Type | Semantics |
| --- | --- | --- | --- |
| `type` | Yes | enum | `git`, `github-release`, `https-archive`, `rtl-terminal-native` |
| `provider` | Yes | enum | `github`, `gitlab`, `generic-https`, `rtl-terminal` |
| `repository` | Yes | HTTPS URL | Canonical repository or archive base URL |
| `ref` | Yes | string or null | Branch/tag used for discovery; not an install trust anchor |
| `commit` | Yes | 40-char SHA or null | MUST be present for published entries |
| `tag` | Yes | string or null | Release tag, when applicable |
| `path` | Yes | relative path | Directory containing the skill, from repository root |
| `entryPoint` | Yes | relative path | Usually `SKILL.md` |
| `contentHash` | Yes | `sha256:<64 hex>` or null | MUST be present for published entries |
| `contentHashScope` | Yes | `entryPoint` or `tree` or null | Initial release supports `entryPoint` only |
| `licensePath` | Yes | relative path or null | Repository-relative license file; MUST equal `license.path` |
| `integrity` | No | object | Full `sha256-tree-v1` manifest; required by publication policy from `0.2.0` |

Source-type support is not implied by the enum. The initial catalog publishes only `git` sources from GitHub. `github-release`, `https-archive` and `rtl-terminal-native` are reserved future contracts and MUST NOT be claimed as supported until their resolution, integrity and consumer behavior are implemented and tested.

Path rules:

- No absolute paths.
- No `..` traversal.
- No backslashes.
- No shell metacharacters in path segments.
- Paths are case-sensitive and interpreted against the repository root.

#### Source integrity

`source.integrity` is required for published entries in catalog `0.2.0` and later.

```json
{
  "algorithm": "sha256-tree-v1",
  "scope": "skill-root",
  "entryPointHash": "sha256:...",
  "contentId": "sha256:...",
  "fileCount": 2,
  "totalBytes": 19564,
  "symlinkCount": 0,
  "submoduleCount": 0,
  "manifest": [
    {
      "path": "SKILL.md",
      "type": "file",
      "mode": "100644",
      "size": 9363,
      "sha256": "sha256:...",
      "target": null
    }
  ],
  "externalPathReferences": []
}
```

| Field | Meaning |
| --- | --- |
| `algorithm` | Must be `sha256-tree-v1` |
| `scope` | Must be `skill-root` |
| `entryPointHash` | SHA-256 of the entry point; must equal `source.contentHash` |
| `contentId` | SHA-256 of the canonical manifest |
| `fileCount` | Number of manifest entries |
| `totalBytes` | Sum of entry sizes |
| `symlinkCount` / `submoduleCount` | Counts of special entries |
| `manifest` | Sorted file, symlink and submodule entries |
| `externalPathReferences` | Relative references that point outside the skill root |

Manifest canonicalization:

```text
sha256-tree-v1
<type>\t<mode>\t<size>\t<sha256>\t<path>\t<target>
```

- Entries are sorted by UTF-8 path bytes.
- File modes are `100644` or `100755`; symlink `120000`; submodule `160000`.
- Paths are relative to the skill root and MUST reject `..`, absolute paths, backslashes and duplicate entries.
- Symlink targets escaping the skill root are rejected.
- Submodules are recorded but never fetched or executed.
- The commit remains the tree-level trust anchor; the manifest makes verification installable and OS-independent.

Resolution algorithm:

1. Select `source.repository`.
2. Select `source.commit`; if null, the entry is not reproducibly resolvable.
3. Join `source.path` and `source.entryPoint`.
4. Fetch from the original provider, not from this catalog.
5. Verify the entry-point hash when only `SKILL.md` is fetched.
6. Treat the commit as the tree-level integrity anchor.

Branch names such as `main` are allowed in `ref` for discovery, but MUST NOT be used alone as an installation target. A catalog update MUST NOT mutate an installed skill silently.

### 4.4 License

```json
{
  "spdx": "Apache-2.0",
  "status": "declared",
  "path": "skills/frontend-design/LICENSE.txt",
  "url": "https://github.com/anthropics/skills/blob/<commit>/skills/frontend-design/LICENSE.txt",
  "notes": "Apache-2.0 license bundled with the skill directory. Upstream notices must be retained.",
  "verificationStatus": "matched",
  "detectedSpdx": "Apache-2.0",
  "evidenceHash": "sha256:...",
  "verifiedAt": "2026-12-09",
  "verifiedCommit": "<40-char commit>"
}
```

| Field | Required | Type | Semantics |
| --- | --- | --- | --- |
| `spdx` | Yes | SPDX string or null | Identifier such as `Apache-2.0` or `MIT` |
| `status` | Yes | enum | `declared`, `not-declared`, `unknown` |
| `path` | Yes | path or null | Repository-relative license file |
| `url` | Yes | HTTPS URL or null | MUST be commit-pinned for declared licenses |
| `notes` | Yes | string or null | Attribution or scope notes |
| `verificationStatus` | No | enum | `not-checked`, `matched`, `mismatch`, `unknown` |
| `detectedSpdx` | No | SPDX string or null | Result of text matching |
| `evidenceHash` | No | SHA-256 or null | Hash of the exact license text |
| `verifiedAt` | No | date or null | Text-verification date |
| `verifiedCommit` | No | commit or null | Revision the evidence applies to |

Rules:

- Published skills MUST declare a license.
- If `status` is `declared`, `spdx`, `path`, `url` and `notes` MUST be present.
- If `status` is not `declared`, `spdx` MUST be null.
- A per-skill license file takes precedence over a repository-level license.
- Active published skills MUST have `verificationStatus: "matched"` and evidence tied to the pinned commit.
- A mismatch or unknown result MUST be flagged and explained; it cannot be treated as install-ready.
- Text matching is evidence, not legal advice.
- The catalog's MIT license does not relicense any skill.

### 4.5 Version

`version` is a string or null. Use the upstream-declared version when one exists. Do not derive a version from a commit, date, package manifest or branch. `null` is the correct value when the upstream skill does not declare a version.

### 4.6 Identity

Identity fields separate the stable logical skill from one source revision.

```json
{
  "logicalId": "anthropics/skills/frontend-design",
  "catalogEntryId": "anthropics/skills/frontend-design",
  "sourceId": "github:anthropics/skills",
  "sourcePath": "skills/frontend-design",
  "revisionId": "<40-char commit>",
  "contentId": "sha256:<tree hash>",
  "aliases": []
}
```

| Field | Meaning |
| --- | --- |
| `logicalId` | Stable identity across revisions and catalog entries; must equal the skill ID |
| `catalogEntryId` | Identity of this catalog record; may differ in future multi-catalog models |
| `sourceId` | Stable source identity, e.g. `github:anthropics/skills` |
| `sourcePath` | Path to the skill within the source |
| `revisionId` | Revision identity; normally the pinned commit |
| `contentId` | Content identity; the full skill tree hash |
| `aliases` | Prior logical IDs or accepted aliases |

A new commit is a new revision of the same logical skill, not a new skill. A skill moved to another path or repository must preserve its logical ID and record provenance/aliases for review. Content equality alone does not prove publisher, license or logical identity equality.

An installer identity is consumer-generated:

```text
sourceId + logicalId + revisionId
```

### 4.7 Compatibility

```json
{
  "standard": "agent-skills",
  "specificationUrl": "https://agentskills.io/specification",
  "frontmatterValid": true,
  "agents": [],
  "environments": [],
  "notes": "Compatibility metadata only. No agent or runtime execution was performed by this catalog."
}
```

| Field | Required | Type | Semantics |
| --- | --- | --- | --- |
| `standard` | Yes | const | MUST be `agent-skills` |
| `specificationUrl` | Yes | const | MUST be `https://agentskills.io/specification` |
| `frontmatterValid` | Yes | boolean | Structural spec check at the pinned revision |
| `agents` | Yes | array | Per-agent status, may be empty |
| `environments` | Yes | array | Windows, WSL, Linux, macOS |
| `notes` | Yes | string or null | Scope and caveats |

Agent object:

| Field | Required | Type | Semantics |
| --- | --- | --- | --- |
| `id` | Yes | slug | `claude-code`, `openai-codex`, `opencode`, `gemini-cli`, `github-copilot`, `cursor`, etc. |
| `status` | Yes | enum | `compatible`, `verified`, `incompatible`, `unknown` |
| `agentVersion` | Yes | string or null | Version tested or declared |
| `environment` | Yes | enum or null | `windows`, `wsl`, `linux`, `macos` |
| `verifiedAt` | Yes | date or null | REQUIRED only for `verified` |
| `evidenceUrl` | Yes | HTTPS URL or null | REQUIRED only for `verified` |
| `notes` | Yes | string or null | Publisher intent vs execution evidence |

Status semantics:

| Status | Meaning |
| --- | --- |
| `compatible` | Publisher intent or structural compatibility; not execution-tested |
| `verified` | Actually exercised in the named agent and environment, with evidence |
| `incompatible` | Known not to work; notes required |
| `unknown` | Not assessed or indeterminate |

Environment object:

| Field | Required | Type | Semantics |
| --- | --- | --- | --- |
| `id` | Yes | enum | `windows`, `wsl`, `linux`, `macos` |
| `status` | Yes | enum | Same status values as agents |
| `verifiedAt` | Yes | date or null | REQUIRED for `verified` |
| `evidenceUrl` | Yes | HTTPS URL or null | REQUIRED for `verified` |
| `notes` | Yes | string or null | Constraints and caveats |

Important: compatibility with the Agent Skills standard is not proof of compatibility with every agent. `frontmatterValid: true` is a format check, not an execution test.

### 4.8 Dependencies

```json
{
  "status": "audited",
  "evidence": [
    "Pinned SKILL.md inspected",
    "File inventory inspected at the pinned commit"
  ],
  "required": [],
  "optional": [],
  "registryMapping": "unmapped"
}
```

| Field | Required | Type | Semantics |
| --- | --- | --- | --- |
| `status` | Yes | enum | `unverified`, `documented`, `audited` |
| `evidence` | Yes | array | Sources used to derive the list |
| `required` | Yes | array | Required tools |
| `optional` | Yes | array | Optional tools |
| `registryMapping` | No | enum | `unmapped`, `partial`, `mapped`; must remain `unmapped` while all `registryId` values are null |
| `version` constraints | Per dependency | string or null | Only when upstream declares one |

Dependency status:

| Status | Meaning |
| --- | --- |
| `unverified` | Not assessed; both arrays MUST be empty |
| `documented` | Derived from upstream prose only |
| `audited` | Derived from pinned `SKILL.md` plus file inventory; not runtime-tested |

Dependency object:

| Field | Required | Type | Semantics |
| --- | --- | --- | --- |
| `id` | Yes | namespaced tool ID | Provisional ID such as `runtime/python` |
| `registryId` | Yes | string or null | MUST be null until the Tool Registry contract is verified |
| `name` | Yes | string | Human-readable tool name |
| `versionConstraint` | Yes | string or null | Upstream-declared constraint, not invented |
| `environments` | Yes | array | Where the dependency applies |
| `notes` | Yes | string or null | Non-executable explanation |

Supported dependency namespaces:

```text
runtime/            Python, Node.js, npm, pnpm, uv, Git
system-tool/        FFmpeg, FFprobe, LibreOffice, Poppler, Pandoc
cli/                agent-browser, agent-desktop, playwright-cli, hyperframes
python-package/     pypdf, pdfplumber, reportlab, openpyxl, openai
node-package/       docx, pptxgenjs
external-service/   OpenAI API, HeyGen API
local-model/        reserved
skill/              another catalog skill, when declared
```

Rules:

- `registryId` MUST remain null in schema version 2. These IDs are not final Tool Registry identifiers.
- Required and optional IDs MUST NOT overlap.
- Every `external-service/*` dependency MUST also appear in `security.externalServices`.
- A dependency entry MUST NOT contain an executable shell command.
- Existence of a dependency does not authorize installation. AI Setup Doctor or another trusted provider owns installation.

### 4.9 Security

```json
{
  "reviewStatus": "metadata-checked",
  "publisherVerification": {
    "status": "not-verified",
    "evidenceUrl": null,
    "notes": "Official GitHub organization used as the source; identity not independently verified."
  },
  "structuralValidation": {
    "status": "passed",
    "commit": "<40-char sha>",
    "checkedAt": "2026-12-09"
  },
  "manualReview": {
    "status": "not-reviewed",
    "reviewer": null,
    "reviewedAt": null,
    "scope": null
  },
  "automatedScan": {
    "status": "completed",
    "tool": "rtl-skills-static-scan/2",
    "checkedAt": "2026-12-09",
    "reportUrl": null,
    "commit": "<40-char sha>",
    "scope": ["SKILL.md"],
    "scannedFiles": 1,
    "scannedBytes": 9363,
    "findings": [],
    "summary": {
      "info": 0,
      "low": 0,
      "medium": 0,
      "high": 0,
      "critical": 0
    },
    "rulesVersion": "1",
    "rulesHash": "sha256:<64-char hash>",
    "coverage": {
      "totalFiles": 1,
      "eligibleFiles": 1,
      "scannedFiles": 1,
      "skippedFiles": 0,
      "binaryFiles": 0,
      "unsupportedFiles": 0,
      "oversizedFiles": 0,
      "findingsTruncated": false,
      "incomplete": false,
      "complete": true
    }
  },
  "reviewedCommit": null,
  "reviewedAt": null,
  "containsScripts": false,
  "scriptCount": 0,
  "networkRequirements": "none",
  "elevatedPrivileges": "none",
  "externalServices": [],
  "knownConcerns": []
}
```

| Field | Required | Type | Semantics |
| --- | --- | --- | --- |
| `reviewStatus` | Yes | enum | `not-reviewed`, `metadata-checked`, `reviewed`, `flagged` |
| `publisherVerification` | Yes | object | Publisher identity evidence |
| `structuralValidation` | Yes | object | Mechanical entry-point check |
| `manualReview` | Yes | object | Human review record |
| `automatedScan` | Yes | object | Tool, revision, scope, coverage, findings and summary |
| `automatedScan.status` | Yes | enum | `not-run`, `completed`, `partial`, `passed`, `failed` |
| `automatedScan.commit` | No | SHA or null | Revision scanned |
| `automatedScan.findings` | No | array | Rule, severity, file, line, message |
| `automatedScan.summary` | No | object | Counts by severity |
| `automatedScan.rulesVersion` | No | string or null | Rule-set version label |
| `automatedScan.rulesHash` | No | string or null | Stable hash of the rule set |
| `automatedScan.coverage` | No | object | Total, eligible, scanned, skipped, binary, unsupported, oversized, truncated and incomplete flags |
| `reviewedCommit` | Yes | SHA or null | Exact reviewed revision |
| `reviewedAt` | Yes | date or null | Review date |
| `containsScripts` | Yes | boolean or null | Script presence |
| `scriptCount` | Yes | integer or null | Inventory count |
| `networkRequirements` | Yes | enum | `none`, `optional`, `required`, `unknown` |
| `elevatedPrivileges` | Yes | enum | `none`, `optional`, `required`, `unknown` |
| `externalServices` | Yes | array | Stable service slugs |
| `knownConcerns` | Yes | array | Non-empty warnings, including unreviewed scripts |

Rules:

- `reviewStatus: not-reviewed` requires `reviewedCommit` and `reviewedAt` to remain null; `manualReview` must not claim a review.
- `reviewStatus: metadata-checked` requires passed structural validation.
- `reviewStatus: reviewed` requires `reviewedCommit` equal to `source.commit`, a review date, and a completed manual review.
- `reviewStatus: flagged` requires at least one known concern.
- `structuralValidation.status: passed` requires `structuralValidation.commit === source.commit` and a check date.
- `automatedScan.status: completed` requires `tool`, `checkedAt`, `commit`, `scope` and `summary`.
- `automatedScan.status: partial` requires the same fields plus `coverage.incomplete: true`, `reviewStatus: flagged` and a known concern.
- `automatedScan.coverage.complete` MUST equal `!coverage.incomplete`; `coverage.scannedFiles` MUST equal `scannedFiles`; `eligibleFiles` cannot be smaller than `scannedFiles`.
- `coverage.complete` means every eligible text file was scanned. Binary, unsupported and oversized files are reported separately and are never treated as reviewed or safe.
- A `completed` scan with `coverage.incomplete: true`, or a `partial` scan with `coverage.incomplete: false`, is invalid.
- The scanner is bounded static analysis. It does not execute content, prove safety or detect every prompt-injection pattern.
- High or critical scan findings require `reviewStatus: flagged` and a known concern.
- Scan summaries MUST match the recorded findings.
- `containsScripts` MUST equal `scriptCount > 0`.
- Skills with scripts MUST include a known concern stating that scripts are unreviewed.
- `verified` publisher status requires an evidence URL.
- `networkRequirements: required` requires at least one external service/target.
- `elevatedPrivileges: required` requires at least one known concern.
- A review or scan of a different revision MUST NOT be reused after the source content changes.

Recommended status mapping:

| State | Representation |
| --- | --- |
| Not reviewed | `reviewStatus: not-reviewed` |
| Structurally validated | `structuralValidation.status: passed` |
| Metadata checked | `reviewStatus: metadata-checked` |
| Automated scan completed | `automatedScan.status: completed` plus findings |
| Manually reviewed | `reviewStatus: reviewed` plus `manualReview` |
| Flagged | `reviewStatus: flagged` plus concerns |
| Unknown | Missing/unknown fields, never inferred as safe |

#### Structural validation is not a security review

`structuralValidation` only checks that the entry point exists at the pinned commit, has parseable frontmatter, follows the name/path rule and matches the recorded hash. It does not inspect script behavior, dependencies, network calls or exploitability.

## 5. Categories

`categories.json`:

| Field | Required | Type | Semantics |
| --- | --- | --- | --- |
| `id` | Yes | slug | Stable category ID |
| `name` | Yes | string | Display name |
| `description` | Yes | string | 1–300 character description |
| `icon` | Yes | slug | Framework-neutral semantic icon identifier |
| `order` | Yes | integer | Display order, unique |
| `aliases` | Yes | array | Optional stable alternate search keys |

Rules:

- Category IDs MUST NOT change.
- Icon identifiers MUST NOT be component names, URLs or framework imports.
- Adding a category MUST NOT require an application release.
- Aliases MUST NOT collide with category IDs.
- Categories MAY be reserved before a skill uses them.

## 6. Packs

`packs.json`:

| Field | Required | Type | Semantics |
| --- | --- | --- | --- |
| `id` | Yes | slug | Stable pack ID |
| `name` | Yes | string | Display name |
| `description` | Yes | string | 1–500 characters |
| `category` | Yes | slug | MUST exist |
| `icon` | Yes | slug | Semantic icon identifier |
| `order` | Yes | integer | Display order, unique |
| `featured` | Yes | boolean | Presentation flag |
| `audience` | Yes | string | Intended user |
| `skills` | Yes | array | At least 2 unique catalog skill IDs |
| `notes` | Yes | string or null | Caveats |

Rules:

- Packs MUST NOT duplicate full skill metadata.
- Every skill reference MUST resolve.
- Deprecated, archived and frontmatter-invalid skills MUST NOT appear in packs.
- A pack MUST NOT install skills, agents or dependencies automatically.
- A pack is a discovery grouping, not a compatibility guarantee.

## 7. External sources

See [SOURCE-PROVIDERS.md](SOURCE-PROVIDERS.md) for formats and adapter behavior. The schema fields are:

| Field | Required | Type | Semantics |
| --- | --- | --- | --- |
| `id` | Yes | slug | Stable source ID |
| `name` | Yes | string | Display name |
| `description` | Yes | string | 1–500 characters |
| `publisher` | Yes | object | `{name, url}` |
| `repository` | Yes | HTTPS URL | Canonical repository |
| `catalogUrl` | Yes | HTTPS URL or null | Verified static catalog URL |
| `catalogFormat` | Yes | enum | `rtl-terminal-catalog-v2`, `rtl-terminal-catalog-v1`, `custom-json`, `markdown-awesome-list`, `claude-plugin-marketplace`, `unknown` |
| `providerType` | Yes | enum | `native`, `json-adapter`, `markdown-adapter`, `plugin-marketplace-adapter`, `unknown` |
| `documentationUrl` | Yes | HTTPS URL | Source documentation |
| `license` | Yes | object | `{spdx, status, url, notes}` |
| `defaultEnabled` | Yes | boolean | Only the native source may be true |
| `schemaCompatibility` | Yes | object | `{status, schemaVersion, notes}` |
| `refreshPolicy` | Yes | object | `{mode, maxAgeHours, timeoutMs, maxBytes}` |
| `priority` | Yes | integer | Lower value is higher priority; unique |
| `status` | Yes | enum | `active`, `deprecated`, `unknown` |
| `reportedCatalogVersion` | Yes | string or null | Version declared by the source |
| `verification` | Yes | object | `{status, checkedAt, httpStatus, commit, notes}` |
| `securityConstraints` | Yes | object | Fixed non-execution/non-enablement constants |
| `notes` | Yes | string or null | Scope and adapter caveats |

Source rules:

- `defaultEnabled` MUST be false for every external source.
- Exactly one source MUST be enabled by default, and it MUST be `rtl-terminal-skills`.
- A verified source requires a catalog URL, HTTP 200, check date and commit.
- A source without a verified machine-readable catalog MUST use `catalogFormat: "unknown"`, `catalogUrl: null` and `providerType: "unknown"`.
- Source priority MUST be unique.
- Enabling a source is not a trust decision and MUST NOT be exposed to users as one.

## 8. Deterministic ordering

The normalizer applies:

| Collection | Order |
| --- | --- |
| Skills | `id` ascending |
| Tags | Alphabetical |
| Dependencies | `id` ascending within required/optional |
| Agent compatibility | `id` ascending |
| Environments | windows, wsl, linux, macos |
| External services | Alphabetical |
| Categories | `order` ascending |
| Category aliases | Alphabetical |
| Sources | `priority` ascending |
| Packs | `order` ascending |
| Pack skills | Curated order; MUST remain stable |
| Release files | Path ascending |

## 9. Validation invariants

Offline validation (`npm run validate`) enforces, among others:

1. All seven data/config documents parse and match their schemas.
2. Catalog and tooling versions are independent; neither silently overwrites the other.
3. Skill, category, source, discovery-source and pack IDs are unique.
4. Skill categories resolve.
5. Pack skill references resolve.
6. Published skills declare a license, verify its text and use a commit-pinned license URL.
7. Published skills pin a 40-character commit, a SHA-256 entry hash and a complete `sha256-tree-v1` manifest.
8. `documentationUrl` resolves to the pinned commit.
9. Skill names match the source directory and Agent Skills name rules.
10. Skills in one repository MAY pin different commits; review/integrity evidence is scoped per skill.
11. Source identities are unique and contain no duplicate repository/path/revision tuples.
12. Only the native source is enabled by default.
13. External sources cannot enable other sources or execute code.
14. Security review claims reference the pinned revision.
15. `verified` agent or environment compatibility has evidence.
16. Dependency IDs are unique and registry IDs remain null.
17. Script presence matches the script count.
18. Packs exclude non-active and frontmatter-invalid skills.
19. `snapshot.json` hashes exactly match the current distribution files.
20. JSON is canonical and deterministic.
21. Dates are ordered and do not exceed the catalog update date.
22. Candidates remain outside the published catalog until explicitly promoted.

The test suite adds negative cases for these rules.

## 10. Versioning and migration

### 10.1 Schema version

`schemaVersion` is an integer. A breaking change increments it and requires:

1. new schema files;
2. a migration guide in `docs/`;
3. a validator that understands the old and new versions during a transition;
4. a changelog entry.

Examples of breaking changes:

- removing or renaming a field;
- changing a field's type or meaning;
- making an optional field required;
- changing ID or status semantics.

### 10.2 Catalog version

`catalogVersion` follows SemVer:

- `MAJOR`: incompatible data changes under the same schema (avoid; prefer a schema bump);
- `MINOR`: new skills, sources, packs or additive optional fields;
- `PATCH`: corrections that do not change resolution or meaning.

### 10.3 Revisions and hashes

- A source revision is a full commit SHA.
- `contentHash` is the SHA-256 of the raw UTF-8 bytes of `source.entryPoint` at that commit, prefixed with `sha256:`.
- The hash detects entry-point drift quickly. The commit remains the tree-level integrity anchor.
- `contentHashScope: "tree"` is reserved and MUST NOT be used until a tree-hashing algorithm is specified.

### 10.4 Review freshness

A review applies only to the revision in `reviewedCommit`. If the source commit changes, the review fields MUST be cleared or revalidated. Validation rejects a `reviewedCommit` that does not match `source.commit`.

## 11. Example entry

Abbreviated `anthropics/skills/frontend-design` (the published entry also contains `identity`, `source.integrity`, license verification and automated scan metadata; see `catalog.json` for the complete record):

```json
{
  "id": "anthropics/skills/frontend-design",
  "name": "frontend-design",
  "displayName": "Frontend Design",
  "description": "Design distinctive, intentional interfaces with coherent aesthetic direction, typography and non-templated visual choices.",
  "publisher": {
    "id": "anthropics",
    "name": "Anthropic",
    "url": "https://github.com/anthropics"
  },
  "category": "ui-ux-design",
  "tags": ["design", "frontend", "typography", "ui", "ux", "visual-design"],
  "source": {
    "type": "git",
    "provider": "github",
    "repository": "https://github.com/anthropics/skills",
    "ref": "main",
    "commit": "c82f95bc9d46711013adb11f692bcd915f559ce0",
    "tag": null,
    "path": "skills/frontend-design",
    "entryPoint": "SKILL.md",
    "contentHash": "sha256:d91970639e9f5c37682ac7ab60094d35f1c7c1f38d731bd56396563aee10c1d3",
    "contentHashScope": "entryPoint",
    "licensePath": "skills/frontend-design/LICENSE.txt"
  },
  "version": null,
  "license": {
    "spdx": "Apache-2.0",
    "status": "declared",
    "path": "skills/frontend-design/LICENSE.txt",
    "url": "https://github.com/anthropics/skills/blob/c82f95bc9d46711013adb11f692bcd915f559ce0/skills/frontend-design/LICENSE.txt",
    "notes": "Apache-2.0 license bundled with the skill directory. Upstream notices must be retained."
  },
  "compatibility": {
    "standard": "agent-skills",
    "specificationUrl": "https://agentskills.io/specification",
    "frontmatterValid": true,
    "agents": [
      {
        "id": "claude-code",
        "status": "compatible",
        "agentVersion": null,
        "environment": null,
        "verifiedAt": null,
        "evidenceUrl": null,
        "notes": "Publisher intent only. Not execution-tested by this catalog."
      }
    ],
    "environments": [],
    "notes": "Compatibility metadata only. No agent or runtime execution was performed by this catalog."
  },
  "dependencies": {
    "status": "audited",
    "evidence": ["Pinned SKILL.md inspected", "File inventory inspected at the pinned commit"],
    "required": [],
    "optional": []
  },
  "security": {
    "reviewStatus": "not-reviewed",
    "publisherVerification": {
      "status": "not-verified",
      "evidenceUrl": null,
      "notes": "Official GitHub organization used as the source; identity not independently verified."
    },
    "structuralValidation": {
      "status": "passed",
      "commit": "c82f95bc9d46711013adb11f692bcd915f559ce0",
      "checkedAt": "2026-12-09"
    },
    "manualReview": {
      "status": "not-reviewed",
      "reviewer": null,
      "reviewedAt": null,
      "scope": null
    },
    "automatedScan": {
      "status": "not-run",
      "tool": null,
      "checkedAt": null,
      "reportUrl": null
    },
    "reviewedCommit": null,
    "reviewedAt": null,
    "containsScripts": false,
    "scriptCount": 0,
    "networkRequirements": "none",
    "elevatedPrivileges": "none",
    "externalServices": [],
    "knownConcerns": []
  },
  "status": "active",
  "statusNotes": null,
  "featured": true,
  "documentationUrl": "https://github.com/anthropics/skills/tree/c82f95bc9d46711013adb11f692bcd915f559ce0/skills/frontend-design",
  "addedAt": "2026-12-09",
  "updatedAt": "2026-12-09"
}
```

## 12. Change process

1. Edit data files.
2. Add or update tests for any new invariant.
3. Run `npm run normalize`.
4. Run `npm run check`.
5. Run network checks when resolution or licenses changed.
6. Update `CHANGELOG.md`.
7. Open a pull request.

No catalog change may silently alter an installed skill, claim a review that did not happen or publish an unverified source URL.

## 13. Snapshot, discovery and candidate files

### 13.1 `snapshot.json`

`snapshot.json` binds the distribution files and schemas of one catalog version.

```json
{
  "schemaVersion": 2,
  "snapshotVersion": "0.3.1",
  "catalogId": "rtl-terminal-skills",
  "catalogVersion": "0.3.1",
  "catalogUpdatedAt": "2026-12-09",
  "base": {
    "kind": "branch",
    "repository": "https://github.com/mirbehnam/RtlTerminal-Skills",
    "ref": "main",
    "commit": null
  },
  "algorithm": "sha256-files-v1",
  "files": [
    {
      "path": "catalog.json",
      "bytes": 373000,
      "sha256": "sha256:..."
    }
  ],
  "contentId": "sha256:..."
}
```

- `files` MUST contain exactly the four catalog data files and all schema files, sorted by path.
- `contentId` is the SHA-256 of sorted `<path>\t<sha256>\n` lines.
- `snapshotVersion` MUST match `catalogVersion` in schema version 2.
- `base.kind` is `branch`, `commit` or `release`.
- A branch base has a ref and a null commit; a commit/release base has an immutable commit SHA.
- The base is a distribution locator, not a hash of its own commit content. Consumers resolve the branch once, then fetch from the immutable commit.
- The snapshot is integrity evidence, not publisher authenticity.
- A consumer MUST verify all files before replacing its local cache and keep the last known good snapshot on failure.

Full consumer behavior is documented in [SNAPSHOT.md](SNAPSHOT.md).

### 13.2 `discovery-sources.json`

Separate from `sources.json`, this file configures publisher repositories that the discovery engine may scan. It contains a resource `policy` and an ordered `sources` array with repository, ref, allowed/excluded paths, catalog mapping, license hints, limits and priority.

- Discovery sources do not become catalog sources automatically.
- Only configured GitHub repositories and allowed paths are scanned.
- Adding a publisher is a configuration change.
- Full contract: [DISCOVERY.md](DISCOVERY.md).

### 13.3 `discovery/candidates.json`

The candidate queue is a review artifact:

- candidates are NEVER part of the published catalog;
- candidate IDs are deterministic;
- statuses are `pending`, `approved`, `rejected`, `blocked`, `superseded`;
- blocked candidates cannot be promoted;
- approval is a maintainer action and runs full validation;
- `discovery/state.json` is incremental optimization state, not catalog data.

Full workflow: [DISCOVERY.md](DISCOVERY.md) and [MAINTAINER-GUIDE.md](MAINTAINER-GUIDE.md).

## 14. Catalog, schema, tooling and revision versions

These versions are independent:

| Version | Scope |
| --- | --- |
| `schemaVersion` | Structural catalog contract |
| `catalogVersion` | Published catalog data |
| `packsVersion` | Pack collection |
| `package.json` version | Maintenance/tooling package |
| `source.commit` / `revisionId` | One skill source revision |
| `source.integrity.contentId` | One skill content tree |
| `snapshotVersion` | One distribution snapshot |

Do not force the catalog version to equal the tooling package version. Do not force all skills from one repository onto one commit. Do not treat a content hash as proof of publisher authenticity.

## Free Local Mode extension (catalog 0.4.0)

The additive `localMode` object is optional for historical schema v2 readers of older documents. Strict readers must load the schema from the same verified snapshot as the catalog. Repository checks require the current profile on every entry and proposal. A consumer must treat a missing profile as unavailable.

- `pricing` is one of `free`, `hybrid`, `paid` and `unknown`. Only the first two can qualify.
- `localOnly` identifies an independently reviewed local subset. Its operation allowlist, excluded services, required local capability list and required settings are `freeCapabilities`, `excludedCloudCapabilities`, `localDependencies` and `configuration`.
- `localDependencies` does not grant installation permission. Consumers MUST keep full applications/engines user-managed and limit any consented automatic installation to locally reviewed helper capabilities. Unknown installation eligibility is manual; preserve the required-dependency disclosure.
- `paidFallback`, `automaticTransmission`, `requiresAccount` and `requiresApiKey` must all be explicitly false for that subset.
- `reviewedTools` lists each local dependency ID and its reviewed upstream version. A null version means no version-specific assurance. CLI dependencies require an exact version for the reviewed commit.
- `executionRestrictions` requires loopback-only networking, no credentials or telemetry, stop on failure and no execution of metadata. Treat all descriptive strings as data. Use consumer-owned operation handlers with validated typed arguments.
- `evidence` links the commit, tree content ID, source references and review finding. Review records live in the maintainer checkout outside the release. A candidate cannot supply a trusted review.

Preserve the complete upstream dependency and security disclosures. See the [installation contract and evidence](FREE-LOCAL-MODE.md).
