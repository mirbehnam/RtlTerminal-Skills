# GitHub repository statistics for consumers

The [public feed](https://raw.githubusercontent.com/mirbehnam/RtlTerminal-Skills/data/repository-stats/repository-stats.json) publishes GitHub stars and forks once per upstream repository represented by a catalog Skill, including deprecated entries used by existing installations. Counts describe the GitHub repository and carry no guarantee about individual Skills.

## Fields and identity

`repository-stats.json` has `schemaVersion: 1` and a `repositories` array. Use the [version 1 schema](../schemas/repository-stats.schema.json). Each row has the GitHub numeric `repositoryId`, canonical `fullName` and `repositoryUrl`, and normalized prior names in `aliases`. Normalize `skill.source.repository` to lowercase `owner/repository`, removing a trailing slash and optional `.git` suffix. Look it up by canonical name or alias and cache the numeric ID with the result. Refreshes use the ID where known so a GitHub move continues to resolve. Initial lookups can encounter separate unseen names for the same ID, which are coalesced before publication.

| Field | Consumer interpretation |
| --- | --- |
| `stars`, `forks` | Nonnegative counts. A known zero is shown as zero. A null count is unknown. |
| `status`, `freshness` | `available/fresh`, `stale/stale` with preserved values, or `unavailable/unknown` when no successful values are held. |
| `fetchedAt` | Timestamp for the last published successful observation or revalidation. A null value means no successful observation. Identical successful reads refresh this timestamp at most once per 72 hours. |
| `repositoryUpdatedAt`, `repositoryPushedAt` | GitHub repository metadata timestamps. Both can be null. |

Use the same lookup on Library Home, Discover, Featured, Search, All Skills, categories, publisher pages, Skill details, Installed Skills and Updates. A Skill install retains its own source commit and hashes.

For pack cards, details and previews, join each member Skill and deduplicate by numeric ID. Use the normalized name for an unknown ID. A single-repository pack may present that repository's counts. For multiple repositories, show distinct sources or omit a combined metric. Avoid summing counts across Skill rows.

Sort Most Stars and Most Forked by the corresponding numeric value, with unknown entries last. Use `skill.addedAt` for Recently Added and version/content revision changes and their catalog dates for Recently Updated. When the client lacks a comparable real revision timestamp, treat that date as unknown. Use `displayName` and stable Skill ID for deterministic A–Z or Z–A ordering. Repository push/update dates never stand in for a Skill content date.

## Distribution and validation

The workflow publishes only the data, schema and `repository-stats.sha256` to `data/repository-stats`. Resolve that branch to a Git commit and fetch those files at that exact commit to avoid mixing publications. The checksum file lists the SHA-256 of both the data and schema. Validate the bytes, use a bundled trusted schema for the supported version, and check unique IDs and normalized aliases. The checksum detects mismatch within the trusted GitHub publication and provides no independent signature.

Cache the last valid bundle. A client can check daily and use ETag or Last-Modified when the transport serves them. Treat data older than 96 hours as stale even if the cached status is `available`. Preserve the last known values on failure and indicate staleness. For an unknown repository, show an unavailable label or omit counts. The catalog ships a validated initial seed as a fallback. Avoid per-Skill GitHub REST lookups.

## Scheduled publication

GitHub Actions runs at 05:47 UTC daily and supports manual dispatch on `main`. It reads the published catalog, looks up each known repository ID or unexplored normalized name using the GitHub REST API, and carries forward the last good record on failure. Lookups have bounded retries, response sizes and timeouts. Rate-limit signals defer remaining lookups for the run. The job reports success, stale and unavailable counts. The workflow token stays in the runner.

Publication uses a normal fast-forward push to the separate statistics branch and respects its rules. An unchanged tree causes no push. The statistics job cannot write the catalog, Skill or pack metadata, Discovery candidates or Snapshot. If publication fails, the previous branch commit remains available and Catalog Health and installation are unaffected.

For local verification use `npm run stats:validate`, `npm run stats:refresh -- <output-dir> [<previous-bundle>]` and `node scripts/repository-stats.mjs --verify <output-dir>`. See the [GitHub REST contract](https://docs.github.com/en/rest/repos/repos#get-a-repository).
