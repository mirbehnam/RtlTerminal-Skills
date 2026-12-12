# Snapshot Distribution and Verification

`snapshot.json` binds one complete catalog snapshot together. It lets a consumer verify that `catalog.json`, `categories.json`, `sources.json`, `packs.json` and their schemas were downloaded together and have not been altered or mixed with another version.

Snapshot verification provides **integrity**, not publisher authenticity.

## 1. Files in a snapshot

```text
catalog.json
categories.json
sources.json
packs.json
schemas/catalog.schema.json
schemas/categories.schema.json
schemas/sources.schema.json
schemas/packs.schema.json
schemas/snapshot.schema.json
schemas/discovery-sources.schema.json
schemas/candidates.schema.json
```

Discovery configuration, candidate state and maintenance reports are not part of the published catalog snapshot.

## 2. Snapshot contract

```json
{
  "$schema": "./schemas/snapshot.schema.json",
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

| Field | Meaning |
| --- | --- |
| `snapshotVersion` | Version of this snapshot; currently equal to `catalogVersion` |
| `catalogId` | Must be `rtl-terminal-skills` |
| `catalogVersion` | Catalog release version |
| `catalogUpdatedAt` | Catalog date, not a build timestamp |
| `base` | Immutable distribution locator (`branch`, `commit` or `release`) |
| `algorithm` | `sha256-files-v1` |
| `files` | Exactly the distribution files, sorted by path |
| `contentId` | Deterministic aggregate over the file list |

## 3. Algorithms

### Per-file SHA-256

For each file:

```text
sha256:<hex of raw file bytes>
```

No normalization, encoding conversion or line-ending conversion is applied. The file bytes are hashed exactly as published.

### `contentId` (`sha256-files-v1`)

For each file in sorted path order, form one UTF-8 line:

```text
<path>\t<sha256>\n
```

Then:

```text
contentId = "sha256:" + SHA-256(concatenated lines)
```

No timestamp, host, checkout path or download order is included. The result is deterministic across operating systems.

### Skill content (`sha256-tree-v1`)

Separate from the snapshot, each skill has a full content manifest in `catalog.json`:

```text
sha256-tree-v1
<type>\t<mode>\t<size>\t<sha256>\t<path>\t<target>
```

- Entries are sorted by UTF-8 path bytes.
- `type` is `file`, `symlink` or `submodule`.
- Modes are `100644`, `100755`, `120000`, `160000`.
- `sha256` is the SHA-256 of raw file bytes, symlink target bytes or submodule commit string.
- `target` is empty for files, the symlink target, or the submodule commit.
- `contentId` is the SHA-256 of the complete canonical text.
- Paths are relative to the skill root.
- Absolute paths, traversal, backslashes and duplicate paths are rejected.
- Symlinks escaping the skill root are rejected.
- Submodules are recorded, never fetched or executed.

The entry-point hash in `source.contentHash` remains available for fast checks and backward compatibility. It is also duplicated as `source.integrity.entryPointHash`.

## 4. Consumer fetch sequence

Recommended:

1. Fetch `snapshot.json` first.
2. Check `schemaVersion`, `catalogId`, `catalogVersion` and `snapshotVersion`.
3. Fetch every listed file from the same immutable snapshot base.
4. Enforce a per-file size cap and a total cap.
5. Verify each file's byte length and SHA-256.
6. Verify `contentId` over the downloaded file list.
7. Validate each file against its schema.
8. Replace the local cache only after all checks pass.
9. On any mismatch, keep the last known good snapshot.

### Resolving the immutable base

A branch snapshot cannot contain its own commit hash without a circular dependency. The root `main` snapshot therefore uses `base.kind: "branch"` and `commit: null`.

Consumers resolve the commit once at bootstrap, without an API key:

```bash
git ls-remote https://github.com/mirbehnam/RtlTerminal-Skills refs/heads/main
```

or a single GitHub API/commit lookup. Then fetch the snapshot and files from that exact commit:

```text
https://raw.githubusercontent.com/mirbehnam/RtlTerminal-Skills/<commit>/snapshot.json
https://raw.githubusercontent.com/mirbehnam/RtlTerminal-Skills/<commit>/catalog.json
...
```

If `main` moves during the download, hashes will not match the snapshot and the consumer must retry from a newly resolved commit. Never accept a mixed snapshot.

Release bundles use `base.kind: "commit"` with the release commit. Release assets are immutable and include `SHA256SUMS`; no commit resolution is required.

This is a distribution locator, not a claim of publisher authenticity. Integrity still comes from the file hashes.

## 5. Release bundle

`npm run build:release` creates `dist/` containing:

- the four catalog data files;
- `snapshot.json`;
- all schemas;
- `manifest.json` with file sizes, hashes, catalog version, skill count, pack count and snapshot content ID;
- `SHA256SUMS`;
- `README.md` and `LICENSE`.

The release workflow publishes only from a `v*` tag after validation. A release is not created for routine discovery runs.

## 6. Last known good

A consumer should keep:

- the previous valid snapshot;
- its `catalogVersion` and `contentId`;
- the download time;
- the source URL.

If a refresh is incomplete, invalid or inconsistent, retain the previous snapshot and surface a source-health warning. Do not delete installed-skill metadata because a refresh failed.

## 7. Integrity vs authenticity

| Property | Meaning | Provided by snapshot |
| --- | --- | --- |
| Integrity | Files match a declared manifest and were not mixed | Yes |
| Authenticity | The publisher really produced this data | **No** |

A self-declared hash cannot prove who produced a file. Authenticity requires a trusted distribution channel, a signed release, or independent verification. This catalog does not claim signed releases or publisher identity verification.

## 8. Freshness validation

`npm run snapshot:check` recomputes the snapshot from the current files and fails if it differs. CI runs it on every pull request. Any change to catalog data or schemas must include a regenerated `snapshot.json`.

## 9. Manual commands

```bash
npm run snapshot:build
npm run snapshot:check
npm run build:release -- --expect-tag v<catalogVersion> --base-commit <sha>
```

## Legacy 0.3.1 readers

Use [the preserved snapshot](../compat/0.3.1/snapshot.json) with immutable base commit `bb1fd6405ae252d253fd47ab0ab94689c54d7524`. The original content ID is `sha256:df3f992a38bd39455de19d1152349e51d3ba5f84978d3f8eadb7aad031edfe05`. Only the base reference changes. Resolve **every** listed path relative to that commit, verify size and SHA-256, then validate against its bundled schemas. A client limited to branch-shaped snapshots can pin the [original file](https://raw.githubusercontent.com/mirbehnam/RtlTerminal-Skills/bb1fd6405ae252d253fd47ab0ab94689c54d7524/snapshot.json) and override all relative downloads to that same commit.

Strict older v2 clients should stay on that set until they understand the additive fields. It contains no local-mode assurances. Keep it read-only for browsing and disable unattended installation and execution. Never combine a legacy schema with moving main data.
