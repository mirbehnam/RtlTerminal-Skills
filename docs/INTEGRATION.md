# Integration Guide

This guide is for applications that consume RTL Terminal Skills: RTL Terminal itself, other terminals, IDEs, agents and third-party tools.

The catalog is static data. Integration means **fetch, validate, cache, search and resolve**—not calling a service for every interaction.

## Publication channels

The root distribution on `main` is frozen at catalog `0.7.0` for existing clients (immutable baseline commit `6045bcee0989a9da20d2dfe2fc51d5f094d87ea8`). New clients must resolve branch **`catalog-v2`** and fetch its snapshot and files from the same resolved commit. Its live snapshot is [catalog-v2/snapshot.json](https://raw.githubusercontent.com/mirbehnam/RtlTerminal-Skills/catalog-v2/snapshot.json). Old clients keep their existing URLs and last compatible catalog; new content is published only on `catalog-v2`. This channel name is independent of JSON schema versions. See the [short client handoff](CPP-VIDEO-CLIENT-HANDOFF.md).

The examples below using `main` describe the legacy feed. For new integrations substitute `catalog-v2` when resolving the branch, allow that exact snapshot locator, and key caches/ETags by channel. Never combine distribution files from different commits.

## 1. Integration boundaries

This repository provides:

- static catalog files;
- JSON Schemas;
- source and pack definitions;
- validation and release tooling.

It does not provide:

- a running API;
- a UI;
- an installer;
- a dependency resolver;
- a skill manager;
- a security scanner;
- RTL Terminal source changes.

A consumer can build all of those on top of the data contracts.

## 2. Recommended architecture

```text
Remote static files
      │
      ▼
Bounded fetcher ──► schema validator ──► cache
      │                                   │
      │                                   ├── content-hash index
      │                                   ├── last-known-good
      │                                   └── offline search index
      ▼
Source manager
      │
      ├── native provider
      ├── JSON adapters
      ├── Markdown adapters
      └── disabled/unknown sources
      │
      ▼
Skill Library UI
      ├── Discover
      ├── Installed
      ├── Updates
      └── Sources
```

Keep network access behind a single bounded fetcher. Do not spread ad hoc `fetch` calls through the UI.

## 3. Bootstrap sequence

1. Load the last cached catalog, if any.
2. Show cached results immediately.
3. Check the source age against `refreshPolicy.maxAgeHours`.
4. Refresh in the background if stale or explicitly requested.
5. Validate the response before replacing the cache.
6. On failure, keep the last known good catalog and report source health.
7. Do not block application startup on a catalog refresh.

This mirrors a local-first desktop application: cached data is the working set; the network is an update mechanism.

## 4. Fetching the native catalog

**URLs:**

```text
https://raw.githubusercontent.com/mirbehnam/RtlTerminal-Skills/main/snapshot.json
https://raw.githubusercontent.com/mirbehnam/RtlTerminal-Skills/main/catalog.json
```

Fetch `snapshot.json` first. It lists every distribution file with its byte size and SHA-256 plus a deterministic `contentId`. The snapshot also has a `base` locator:

- `base.kind: "branch"` on `main`: resolve the current commit once with `git ls-remote` or a single API call, then fetch `snapshot.json` and every file from that exact commit.
- `base.kind: "commit"` in a release: use the immutable release assets.

Download the listed files from the same base, verify them, and only then replace the local cache. If `main` moves mid-download, hash validation fails and the consumer retries from a newly resolved commit. See [SNAPSHOT.md](SNAPSHOT.md).

**Release assets:**

```text
https://github.com/mirbehnam/RtlTerminal-Skills/releases
```

### TypeScript example

```ts
type FetchOptions = {
  etag?: string;
  lastModified?: string;
  maxBytes?: number;
  timeoutMs?: number;
};

export async function fetchCatalog(options: FetchOptions = {}) {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), options.timeoutMs ?? 10_000);

  try {
    const response = await fetch(
      "https://raw.githubusercontent.com/mirbehnam/RtlTerminal-Skills/main/catalog.json",
      {
        signal: controller.signal,
        headers: {
          Accept: "application/json",
          ...(options.etag ? { "If-None-Match": options.etag } : {}),
          ...(options.lastModified ? { "If-Modified-Since": options.lastModified } : {})
        }
      }
    );

    if (response.status === 304) {
      return { status: "not-modified" as const };
    }
    if (!response.ok) {
      throw new Error(`Catalog HTTP ${response.status}`);
    }

    const declaredLength = Number(response.headers.get("content-length") ?? "0");
    const maxBytes = options.maxBytes ?? 5 * 1024 * 1024;
    if (declaredLength > maxBytes) {
      throw new Error("Catalog exceeds the configured size limit.");
    }

    const text = await response.text();
    if (new TextEncoder().encode(text).byteLength > maxBytes) {
      throw new Error("Catalog exceeds the configured size limit.");
    }

    return {
      status: "ok" as const,
      catalog: JSON.parse(text),
      etag: response.headers.get("etag") ?? undefined,
      lastModified: response.headers.get("last-modified") ?? undefined
    };
  } finally {
    clearTimeout(timeout);
  }
}
```

Always validate the parsed object against `schemas/catalog.schema.json` before use. A JSON parse is not a schema check.

### Python example

```python
import json
import urllib.request

URL = "https://raw.githubusercontent.com/mirbehnam/RtlTerminal-Skills/main/catalog.json"

def fetch_catalog(timeout=10, max_bytes=5 * 1024 * 1024):
    request = urllib.request.Request(URL, headers={"Accept": "application/json"})
    with urllib.request.urlopen(request, timeout=timeout) as response:
        data = response.read(max_bytes + 1)
        if len(data) > max_bytes:
            raise ValueError("Catalog exceeds the configured size limit.")
        return json.loads(data)
```

Python's standard library does not validate JSON Schema. Add a local validator only if your application already ships one; do not install a dependency solely for a search feature.

## 5. Validation

Validate against the schema shipped in `schemas/` and pinned to the catalog's `schemaVersion`. The current native contract is schema version 2; v1 is reference-only. See [MIGRATION-v1-to-v2.md](MIGRATION-v1-to-v2.md).

Checks to perform:

- JSON parses.
- `schemaVersion` is supported.
- Required fields exist.
- Skill IDs are unique.
- Categories referenced by skills exist.
- Pack references resolve.
- Source IDs are unique.
- Revisions and hashes have the expected shape.
- Unknown enum values are rejected or handled explicitly.

Do not silently accept an unknown `schemaVersion`. A future major schema may change field meaning.

A consumer may also run the repository's validator against a cached snapshot:

```bash
npm ci --ignore-scripts
npm run validate -- --json
```

The validator expects the full repository layout, not only `catalog.json`. It is primarily a maintainer tool.

## 6. Local cache design

Cache at least:

```text
snapshotVersion
catalogVersion
schemaVersion
snapshotContentId
base (kind, repository, ref, commit)
files[] (path, bytes, sha256)
fetchedAt
etag
lastModified
sourceUrl
payload
```

Rules:

- Keep one last-known-good snapshot per source.
- Keep a separate index for offline search.
- Never overwrite a good cache with an unvalidated or incomplete snapshot.
- Verify every listed file before replacing the cache.
- Do not use a fetch timestamp as the only identity; use version and content hash.
- Provide a manual "clear cache" action.
- Report the cache age without implying it is invalid.

## 7. Offline search

All fields needed for discovery are in `catalog.json`:

| Need | Fields |
| --- | --- |
| Text search | `name`, `displayName`, `description`, `tags`, `publisher.name` |
| Category browse | `category` plus `categories.json` |
| Publisher filter | `publisher.id` |
| Featured rail | `featured` |
| Pack view | `packs.json` plus `skills` |
| Status filter | `status` |
| Security filter | `security.reviewStatus`, `security.containsScripts` |
| Dependency filter | `dependencies.required[].id` |

Recommended search behavior:

1. Normalize case and diacritics locally.
2. Rank exact name matches first, then tags, then description.
3. Keep filtering synchronous and local.
4. Do not fetch the network for keystrokes.
5. Show deprecated entries only when the user opts in or when resolving an installed skill.

## 8. Skill identity and deduplication

Five identity layers are distinct:

| Layer | Example | Stability |
| --- | --- | --- |
| Logical skill | `anthropics/skills/pdf` | Stable across revisions |
| Catalog entry | `anthropics/skills/pdf` | Stable for this catalog |
| Source | `github:anthropics/skills` + `skills/pdf` | Stable while the source path is stable |
| Revision | 40-character commit | Changes per update |
| Content | `source.integrity.contentId` | Changes when any skill file changes |

The canonical dedupe key is:

```text
sourceId + sourcePath
```

The installed identity is consumer-generated:

```text
sourceId + logicalId + revisionId
```

Use all components. A name-only merge is incorrect.

Examples of distinct entries:

```text
anthropics/skills/pdf
openai/skills/pdf
```

Both are PDF skills with the same `name`. They have different publishers, paths, licenses, revisions and content IDs. Keep them separate.

Deduplication algorithm:

1. Match exact `id` / `logicalId` first.
2. Otherwise match `identity.sourceId + identity.sourcePath`.
3. If only `name` matches, present both and show publisher/source.
4. If only content hashes match, report a content alias but do NOT merge publishers, licenses or logical IDs.
5. Never delete one entry because another has the same display name.
6. For installed skills, store the source identity, logical identity, revision and content ID.

## 9. Source management

The future Sources view can use `sources.json` directly:

- list source name, publisher, format, license and priority;
- show whether it is enabled;
- show verification and last check time;
- show health separately from trust;
- prevent enabling a source with `catalogUrl: null`;
- keep external sources disabled by default;
- show a plain-language warning that enabling a source is not trusting it.

Required operations:

| Operation | Behavior |
| --- | --- |
| Enable/disable | Local preference only; never changes the remote catalog |
| Add custom source | Requires a URL and format; starts disabled; validation before use |
| Refresh | Bounded fetch; keep last known good on failure |
| Health | Per-source status, HTTP code, bytes, time, content hash |
| Remove | Remove local cache and preference; never touch upstream |
| Reorder | Use `priority` as a hint, not a trust rank |

An external source must not be able to enable another source or inject a provider.

## 10. Resolving a skill

Given a catalog entry:

1. Reject `source.commit === null` for installation.
2. Verify `source.repository` and `source.provider`.
3. Join `source.path` and `source.entryPoint`; reject traversal.
4. Fetch from the original origin.
5. Verify `contentHash` if you fetch only the entry point.
6. Use the commit as the tree-level trust anchor.
7. Check the license and security metadata.
8. Ask the user to confirm installation and permissions.
9. Record the installed revision.

Do not proxy skill content through this catalog. Do not substitute a newer branch revision for a pinned commit.

## 11. Installed skills and updates

Store enough information to answer:

- Which source did this skill come from?
- Which publisher owns it?
- Which commit is installed?
- Which entry-point hash was verified?
- Which catalog entry and catalog version described it?
- Which license applied?
- Which dependencies were present or installed?

Update flow:

1. Compare installed revision with the catalog's pinned revision.
2. If different, show the change and ask for confirmation.
3. Never update silently.
4. Re-run security and license review expectations.
5. Keep the old revision available for rollback when practical.
6. If the source disappeared, keep the installed copy and mark it unresolved.

## 12. Packs

Render packs from `packs.json` and resolve skill IDs against the current catalog.

Rules:

- A missing skill reference is a data error, not an invitation to guess.
- Deprecated skills should not appear in new pack installs.
- Pack installation is a sequence of explicit skill decisions, not one automatic transaction.
- A pack never installs agents or dependencies.

### Pack artwork

Consumers can also resolve repository popularity for pack and Skill views using the [statistics data contract](REPOSITORY-STATISTICS.md). Load one shared feed and cache it independently of the catalog snapshot.

The existing `icon` token in `packs.json` remains the fallback for pack cards. To use Material artwork, resolve `assets/packs/<pack-id>.svg` from the exact Git commit of the validated catalog. Accept a canonical pack ID and fetch the asset only from the catalog repository. If the file is unavailable, use the built-in icon or the default pack icon.

For offline distribution, the release bundle includes the artwork and Apache-2.0 notices under `assets/packs/`. Verify these files with the bundle manifest and `SHA256SUMS`. The catalog Snapshot file set is unchanged for existing consumers. Render SVG as static artwork and reject scripts, event handlers, external references and embedded content.

### Skill files and runtime readiness

Offer a skill-files-only action even when a runtime prerequisite is missing. For example, copy the verified Blender Skill files and display that running the workflow requires a user-installed Blender. Use the same behavior for Godot and platform SDKs. Keep dependency installation outside the Skill action. A missing runtime affects readiness to run the workflow and does not invalidate the verified files.

Never open, activate or sign into Unity on behalf of a Skill in the Unity pack. Its Free Local profiles cover reading and drafting local project files. Use the declared capability and restrictions to decide what operation can be offered.
- Show the pack's audience and notes.

## 13. Dependencies and AI Setup Doctor

Dependency IDs are provisional:

```text
runtime/python
system-tool/ffmpeg
cli/agent-browser
python-package/openai
external-service/openai-api
```

`registryId` remains `null` in schema version 2. The RTL Terminal Tool Registry contract has not been verified.

Integration rules:

- Map IDs through the real Tool Registry before showing an "Install" action.
- If a tool is unknown, show it as an informational dependency or block installation with a clear message.
- Never execute a dependency entry as a shell command.
- Never auto-install because a catalog entry lists a dependency.
- Route installation through a trusted provider with a preview and explicit consent.
- Distinguish required from optional dependencies.
- Treat version constraints as evidence-based hints, not guarantees.

A future Suggested Tools flow can use:

```text
dependency.id
dependency.name
dependency.versionConstraint
dependency.environments
dependency.notes
```

The catalog's dependency list is not a runtime verification.

## 14. Security UX

The UI must not collapse all trust signals into a green checkmark.

Recommended display:

| Signal | Display |
| --- | --- |
| `reviewStatus: not-reviewed` | "Not security-reviewed" |
| `containsScripts: true` | "Contains scripts; review before running" |
| `publisherVerification: not-verified` | "Publisher identity not independently verified" |
| `networkRequirements: required` | "Requires network access" |
| `elevatedPrivileges: required` | "Requires elevated permissions" |
| `externalServices` | List services |
| `status: deprecated` | "Deprecated upstream" with notes |
| `license` | Show SPDX and evidence link |
| `verified` compatibility | Only with date, environment and evidence |

Do not label a skill "safe", "trusted" or "verified" because it is listed, popular or published by a large organization.

## 15. Raw-host realities

GitHub Raw is convenient but not a guaranteed CDN with unlimited quotas. Consumers should:

- cache aggressively;
- use conditional requests;
- avoid per-search calls;
- handle 403, 429 and 5xx with backoff;
- set a descriptive User-Agent;
- prefer release assets for immutable snapshots;
- verify content hashes when using mirrors.

Release assets are appropriate for pinned catalog snapshots. Raw `main` is appropriate for discovery and update checks.

## 16. Suggested integration sequence for RTL Terminal

1. **Read-only catalog loader.** Fetch, validate, cache and search.
2. **Discover view.** Categories, tags, featured and packs from local data.
3. **Source manager.** Enable/disable, health, custom sources, last-known-good.
4. **Installed view.** Track source identity and revision.
5. **Updates view.** Compare pinned revisions; require confirmation.
6. **Dependency mapping.** Integrate the real Tool Registry and AI Setup Doctor.
7. **Installation.** Use trusted providers, explicit consent and no catalog-supplied shell commands.
8. **Pack UX.** Present packs as curated discovery, not one-click automatic installation.

No step should require changing the static catalog schema. If a new field is needed, follow the versioning process.

## 17. Third-party consumers

You do not need RTL Terminal to use this catalog. A read-only tool can:

- fetch `catalog.json` and `categories.json`;
- validate against the schemas;
- build a local search index;
- show source and license evidence;
- link to upstream documentation;
- refuse installation and leave execution to the user.

Please preserve attribution and upstream licenses when displaying catalog data.

## 18. Discovery and candidates are not consumer data

The published catalog does not include the discovery queue. A consumer should not read `discovery/candidates.json` as an installable extension of the catalog.

If a future RTL Terminal build exposes candidate review:

- label candidates clearly as unpublished;
- never auto-install or auto-update from a candidate;
- require the same source, license, integrity and security checks as a published entry;
- show blockers and scan findings;
- keep candidate source identity separate from installed state;
- never treat a candidate approval as a release.

The normal consumer source is `catalog.json` plus `snapshot.json`.

## 19. Independent revisions

A repository may contain skills pinned to different commits. The consumer must resolve each entry independently:

- do not cache by repository alone;
- do not assume all entries from a publisher share a revision;
- compare installed revision per skill;
- validate the full content manifest per skill;
- treat a repository snapshot as auxiliary, never as the install identity.

## 20. Integration anti-patterns

- Fetching the catalog for every search.
- Treating a branch name as an immutable revision.
- Merging skills by display name.
- Treating an external `risk: "safe"` field as a security review.
- Auto-enabling sources found in another source.
- Installing dependencies from metadata.
- Storing a fetched README or external catalog as native content.
- Claiming verified compatibility from `frontmatterValid`.
- Showing a green "trusted" badge for `reviewStatus: metadata-checked` or a completed automated scan.
- Deleting catalog entries because a network check failed.
- Calling GitHub's REST API for each search.
- Replacing a cache without verifying `snapshot.json`.
- Treating a snapshot checksum as publisher authenticity.
- Requiring all skills from one repository to share a commit.
- Treating discovery candidates as installable catalog entries.

## 21. Reference data flow

```text
Start
  │
  ├─ load cache ──► render cached Discover
  │
  ├─ cache fresh? ── yes ──► stop
  │
  └─ refresh
       ├─ fetch (timeout, max bytes, conditional headers)
       ├─ validate schema
       ├─ validate cross-references
       ├─ update cache + search index
       └─ on error: record health, keep last-known-good
```

The catalog is a discovery layer. Installation, execution and dependency trust remain the consumer's responsibility.

See [Skill update contract and client handoff](SKILL-UPDATES-CLIENT-HANDOFF.md) for automatic checks, confirmed updates and transaction/recovery requirements.
