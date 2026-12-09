# Source Providers

A **publisher** owns a skill. A **source** is a catalog or index that lists skills. One publisher can appear in several sources, and one source can list many publishers.

This repository ships the native catalog and declares external catalogs. Consumer applications own the adapters that turn external formats into a shared local model.

## 1. Source inventory

Verified on **2026-12-09**:

| ID | Catalog format | Provider | Usable as | Default | Verified URL | License |
| --- | --- | --- | --- | --- | --- | --- |
| `rtl-terminal-skills` | Native JSON schema v2 | `native` | `native` | **Yes** | `catalog.json` on `main` | MIT |
| `agentic-awesome-skills` | Custom JSON (`catalogSchemaVersion 2.0.0`) | `json-adapter` | `discovery-only` | No | `data/catalog.json` | MIT code, CC BY 4.0 written content, upstream skill licenses |
| `agent-skill-exchange` | Custom JSON (`version 2.0`) | `json-adapter` | `reference-only` | No | `skills.json` | MIT; listed skills retain upstream licenses |
| `tech-leads-club` | No verified static skill catalog | `unknown` | `unsupported` | No | **None** | MIT with a dual-licensing note |
| `voltagent-awesome-agent-skills` | Markdown awesome list | `markdown-adapter` | `reference-only` | No | `README.md` | MIT; linked skills retain upstream licenses |

Only the native source is enabled by default. This is a security boundary, not a popularity ranking. `sources.json` also records `capabilities.hasSkillContent`, `hasPinnedRevisions`, `hasLicenseMetadata`, `hasDependencyMetadata` and `canResolveInstall` so consumers do not assume every external record is installable.

### Data observed during verification

| Source | HTTP | Size | Reported entries | Notes |
| --- | --- | --- | --- | --- |
| Agentic Awesome Skills | 200 | ~3.00 MB | 3,412 | Custom JSON plus a versioned manifest |
| Agent Skill Exchange | 200 | ~2.33 MB | 3,355 | Custom JSON with `source_url` and verification fields |
| VoltAgent Awesome Agent Skills | 200 | ~253 KB | 1,497+ in the README | Markdown headings and links only |
| Tech Leads Club | Repository reachable | - | - | No static skill catalog URL accepted |
| RTL Terminal Skills | 200 | 24 | 24 | Native canonical catalog with snapshot integrity |

The external catalogs may share entries or provenance. **Do not merge them by name.** Preserve source identity and let the consumer deduplicate with evidence.

### Discovery sources are separate

`discovery-sources.json` configures publisher repositories that the maintenance automation may scan. It is not a consumer catalog source. See [DISCOVERY.md](DISCOVERY.md).

## 2. Provider types

| Provider type | Input | Adapter responsibility |
| --- | --- | --- |
| `native` | This repository's schema | Validate and use directly |
| `json-adapter` | Custom JSON | Validate shape, map fields, preserve source URL and revision |
| `markdown-adapter` | README/Markdown list | Parse entries and links; mark missing metadata unknown |
| `plugin-marketplace-adapter` | Plugin marketplace JSON | Treat as plugin metadata, not automatically as skills |
| `unknown` | Unverified or unsupported | Do not fetch or adapt; display documentation only |

A provider type is not a trust level. `native` means the data shape is known, not that every entry is safe.

### Capability flags

Each catalog source records:

- `usableAs`: `native`, `adapter-ready`, `discovery-only`, `reference-only` or `unsupported`;
- `capabilities.hasSkillContent`;
- `capabilities.hasPinnedRevisions`;
- `capabilities.hasLicenseMetadata`;
- `capabilities.hasDependencyMetadata`;
- `capabilities.canResolveInstall`.

A consumer MUST NOT show an install action unless `canResolveInstall` is true and the source adapter is implemented and tested. Discovery-only and reference-only entries may be displayed as links, but not as install-ready skills.

## 3. Shared normalized model

Adapters should map external entries into a consumer-local model with at least:

```text
sourceId
sourceEntryId
publisherName
name
description
category
tags
homepage
repository
path
revision
entryPoint
license
verificationStatus
rawSourceUrl
fetchedAt
```

The native catalog provides most fields directly. Custom JSON sources provide a subset. Markdown sources provide very little; missing values must remain unknown.

### Required isolation

An adapter MUST:

- use only the configured source URL;
- enforce HTTPS, timeout and a maximum response size;
- validate before parsing deeply;
- never execute fetched content;
- never let one source's failure block another;
- never auto-enable a source discovered inside another source;
- never write fetched content into this repository;
- keep source-specific errors attached to that source;
- support a last-known-good cache.

An adapter MUST NOT:

- install a skill or dependency automatically;
- treat `verification: "reviewed"` from an external catalog as this project's review;
- import a license claim without preserving its evidence;
- merge entries solely because display names match.

## 4. Adapter contract

Recommended interface:

```ts
interface CatalogProvider {
  id: string;
  fetch(options: {
    signal: AbortSignal;
    maxBytes: number;
    etag?: string;
    lastModified?: string;
  }): Promise<FetchResult>;

  validate(payload: unknown): ValidationResult;
  normalize(payload: unknown): NormalizedSkill[];
  health(): Promise<SourceHealth>;
}
```

`FetchResult` should include HTTP status, ETag, Last-Modified, content type, bytes and a content hash.

`ValidationResult` should distinguish:

- **valid** — expected shape and required fields present;
- **partial** — some entries usable, some invalid;
- **invalid** — cannot be used safely;
- **unsupported** — format is not a skill catalog.

`SourceHealth` should include:

```json
{
  "sourceId": "agent-skill-exchange",
  "status": "healthy",
  "checkedAt": "2026-12-09T08:00:00Z",
  "httpStatus": 200,
  "bytes": 2327291,
  "sha256": "sha256:...",
  "entryCount": 3355,
  "warnings": []
}
```

Health is a snapshot. Do not store a mutable network result as if it were static catalog truth.

## 5. Native provider

**URL:** `https://raw.githubusercontent.com/mirbehnam/RtlTerminal-Skills/main/catalog.json`

Steps:

1. Fetch with conditional headers when cached.
2. Enforce the source's `refreshPolicy` limits.
3. Parse JSON.
4. Validate against `schemas/catalog.schema.json`.
5. Verify `schemaVersion` is supported (current native contract: 2).
6. Cache by `catalogVersion` and content hash.
7. Search locally.

The native source format is `rtl-terminal-catalog-v2`. Health checks still recognize the historical `rtl-terminal-catalog-v1` identifier, but v1 data is reference-only and is not served as the native contract.

A native source failure should keep the prior last-known-good catalog. Never delete installed-skill metadata because a refresh failed.

## 6. Agentic Awesome Skills

**Repository:** <https://github.com/sickn33/agentic-awesome-skills><br>
**Catalog URL:** `https://raw.githubusercontent.com/sickn33/agentic-awesome-skills/main/data/catalog.json`<br>
**Manifest:** `data/aas-v1/catalog-manifest.v1.json`<br>
**License:** MIT for code and tooling; CC BY 4.0 for original written content; imported skills retain their own terms.

Observed shape:

```json
{
  "generatedAt": "2026-12-07T11:23:29.000Z",
  "total": 3355,
  "skills": [
    {
      "id": "00-andruia-consultant",
      "canonical_id": "00-andruia-consultant",
      "name": "00-andruia-consultant",
      "description": "...",
      "category": "andruia",
      "risk": "safe",
      "source": "personal",
      "tags": ["..."],
      "triggers": ["..."],
      "path": "skills/00-andruia-consultant/SKILL.md"
    }
  ]
}
```

Adapter notes:

- `risk` is the source's own field. Never map it to a native security review.
- `source: "personal"` / `"community"` does not identify a verifiable publisher.
- `path` may point inside the source repository; resolve it against the source's pinned commit when available.
- The catalog is large; use the manifest for versioning and integrity where possible.
- Preserve the source entry ID and URL.

Schema compatibility: **adapter required**.

## 7. Agent Skill Exchange

**Repository:** <https://github.com/agentskillexchange/skills><br>
**Catalog URL:** `https://raw.githubusercontent.com/agentskillexchange/skills/main/skills.json`<br>
**License:** MIT repository license; listed skills retain upstream licenses.

Observed shape:

```json
{
  "version": "2.0",
  "total": 3355,
  "generated": "2026-12-09",
  "skills": [
    {
      "slug": "adspy-ad-research-mcp",
      "name": "Adspy Ad Research MCP",
      "title": "Adspy Ad Research MCP",
      "description": "...",
      "category": "Research & Scraping",
      "framework": "Claude Code",
      "verification": "listed",
      "source_url": "https://www.adspy.sh/llms.txt"
    }
  ]
}
```

Adapter notes:

- `source_url` often points to an external project, not a skill directory in this repository.
- A `verification: "security_reviewed"` value is the source's claim, not this project's review.
- Resolve an installable revision only when the entry identifies one. Otherwise present it as reference-only.
- Category names are display strings; do not assume they match this catalog's IDs.

Schema compatibility: **adapter required**.

## 8. Tech Leads Club

**Repository:** <https://github.com/tech-leads-club/agent-skills><br>
**Status:** known ecosystem source, no verified static skill catalog URL.

What was verified:

- the repository and MIT-style license file are public;
- a Claude plugin marketplace file advertises an MCP package;
- the project publishes a website and MCP integration;
- no stable, public, machine-readable skill catalog URL was accepted as verified at audit time.

What this means:

- `catalogUrl` is `null`;
- `catalogFormat` and `providerType` are `unknown`;
- `defaultEnabled` is `false`;
- **do not add an adapter** until a stable contract is published and tested;
- the plugin marketplace file is not the full skill catalog and must not be treated as one.

Enabling the source is not possible in the current data model. It remains documented so future work starts from evidence.

## 9. VoltAgent Awesome Agent Skills

**Repository:** <https://github.com/VoltAgent/awesome-agent-skills><br>
**Catalog URL:** `https://raw.githubusercontent.com/VoltAgent/awesome-agent-skills/main/README.md`<br>
**License:** MIT.

Observed shape: a large Markdown awesome list with headings, links and descriptions. It does not provide a per-skill machine-readable schema, revision, license or hash.

Adapter notes:

- Parse Markdown structure defensively.
- Treat the list as a discovery hint, not a source of installation metadata.
- Follow each link to the original repository and resolve its own license and revision.
- Do not infer dependency, security or compatibility data.
- Do not persist a fetched README as catalog content.

Schema compatibility: **unknown**; a Markdown adapter can extract only names, links and short descriptions.

## 10. Adding a source

Before adding a source:

1. Confirm a public HTTPS URL that returns a stable machine-readable document.
2. Capture the HTTP status, content type, size and a content hash.
3. Identify the license and its evidence URL.
4. Document the exact format with a small real example.
5. Define the adapter mapping and unknown fields.
6. Explain how failures are isolated.
7. Confirm the source cannot enable other sources or execute code.
8. Add it disabled by default.
9. Validate its format with a bounded check.
10. Open an issue before a pull request if the adapter work is substantial.

Do not add:

- a URL that was guessed from a website;
- a login-only or API-key-only catalog;
- a source whose format changes per request without a version;
- a plugin marketplace as if it were a skill catalog;
- a source that requires executing fetched scripts.

## 11. Priority and refresh

`priority` is an integer; lower is higher. It is a deterministic ordering for display and conflict resolution hints, not a trust rank.

`refreshPolicy`:

| Field | Purpose |
| --- | --- |
| `mode` | `manual`, `daily` or `weekly` |
| `maxAgeHours` | Consumer cache freshness target |
| `timeoutMs` | Fetch timeout |
| `maxBytes` | Hard response-size cap |

Consumers should also apply exponential backoff after failures and honor ETag/Last-Modified when available.

## 12. Caching and conditional requests

Recommended:

1. Store ETag and Last-Modified with the cached payload.
2. Send conditional headers on refresh.
3. On `304`, update the local check time without changing data.
4. On `200`, validate before replacing the cache.
5. On error or invalid data, keep the previous last-known-good copy.
6. Cache by content hash for deduplication and offline search.
7. Never make a network request for each search or filter.

Raw hosts may rate-limit or serve stale content. Treat availability and integrity separately.

## 13. Deduplication

Identity is:

```text
source ID + repository + skill path + revision
```

Rules:

- Do not merge two skills only because `name` or `displayName` matches.
- Prefer the native catalog entry when the same identity appears twice.
- Preserve both entries when provenance differs.
- Show the source and publisher in the UI.
- Do not silently replace a pinned revision with a newer one.
- Do not deduplicate a catalog entry against an installed skill without checking the revision.

## 14. Failure isolation checklist

- [ ] One source's timeout does not fail the whole refresh.
- [ ] One invalid entry does not discard valid entries from the same source, unless the format is unsafe.
- [ ] A failed source leaves its previous cache intact.
- [ ] External sources cannot delete native entries.
- [ ] External sources cannot enable other sources.
- [ ] External sources cannot run code.
- [ ] Source health is visible but not treated as skill trust.
- [ ] Errors are logged with source ID and URL, without secrets.
