# Migration Guide — Schema v1 to v2

Catalog `0.3.0` uses **catalog schema version 2**. This is a real breaking change for strict v1 consumers because v1 schemas use `additionalProperties: false` and v2 adds fields and enum values.

The previous v1 schemas are preserved under [`schemas/v1/`](../schemas/v1/) for reference. They are not loaded by current validation and are not included in distribution snapshots.

## 1. Why v2

The `0.2.0` data added:

- `source.integrity` and full content manifests;
- `identity`;
- license verification fields;
- additional lifecycle statuses;
- extended automated-scan metadata;
- dependency registry mapping;
- source capability fields.

A v1 validator rejects those fields even though they are optional, because v1 objects use `additionalProperties: false`. New enum values are also rejected by v1. Therefore `schemaVersion: 1` was no longer an honest compatibility claim.

## 2. Version map

| Contract | Version | Notes |
| --- | --- | --- |
| `catalog.json` | **2** | Breaking additive fields/enums under strict v1 |
| `sources.json` | **2** | Capabilities, `usableAs`, `rtl-terminal-catalog-v2` |
| `snapshot.json` | **2** | Adds immutable `base` |
| `discovery/candidates.json` | **2** | Observation, revision relation, history, invalidation |
| `categories.json` | 1 | Unchanged |
| `packs.json` | 1 | Unchanged |
| `discovery-sources.json` | 1 | Unchanged |
| `catalogVersion` | `0.3.0` | Independent data release |
| Tooling/package version | `0.3.0` | Independent tooling release |
| Skill revisions | source commits | Per skill |
| Snapshot identity | `contentId` | Per snapshot |

## 3. Field additions

Catalog skill additions:

- `identity`
- `source.integrity`
- `license.verificationStatus`, `detectedSpdx`, `evidenceHash`, `verifiedAt`, `verifiedCommit`
- `security.automatedScan.commit`, `scope`, `scannedFiles`, `scannedBytes`, `findings`, `summary`, `rulesVersion`
- `status` values `moved`, `temporarily-unavailable`, `needs-review`
- `replacementUrl`, `previousLocations`
- `dependencies.registryMapping`

Source additions:

- `usableAs`
- `capabilities`
- `catalogFormat: rtl-terminal-catalog-v2`
- source schema version 2

Snapshot additions:

- `base` object:
  - `kind`: `branch`, `commit` or `release`
  - `repository`
  - `ref`
  - `commit`

Candidate additions:

- `observation`
- `revisionRelation`
- `supersedes`
- `supersededBy`
- `reviewHistory`
- `invalidatedAt`
- `invalidatedReason`

## 4. Consumer handling

A consumer MUST:

1. Read `schemaVersion` before validating.
2. Support schema 2 for the native catalog.
3. Reject or quarantine unsupported versions.
4. Keep the last known good snapshot on version or validation failure.
5. Never treat an unsupported schema as an empty catalog.

A v1-only consumer should:

- continue using its cached v1 snapshot;
- not fetch and partially apply v2 files;
- upgrade its validator before switching to `main`.

## 5. Source format

The native source format is now `rtl-terminal-catalog-v2`.

The v1 format identifier remains recognized by health checks for historical data, but the native source publishes v2. External providers must declare the format they actually serve.

## 6. Snapshot base

The root `snapshot.json` uses:

```json
{
  "base": {
    "kind": "branch",
    "repository": "https://github.com/mirbehnam/RtlTerminal-Skills",
    "ref": "main",
    "commit": null
  }
}
```

A consumer resolves the current commit once (for example with `git ls-remote`), then fetches the snapshot and files from that immutable commit. Release bundles use `kind: "commit"` and a concrete commit.

## 7. Rollback

If a consumer cannot support v2:

1. keep its last known good v1 snapshot;
2. disable automatic refresh;
3. continue using v1-pinned data;
4. upgrade the validator before re-enabling refresh.

The catalog repository does not rewrite Git history for migrations. v1 schemas remain available under `schemas/v1/`.
