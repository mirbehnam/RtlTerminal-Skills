# Security Policy

RTL Terminal Skills is a static metadata catalog. It does not execute third-party skills, install dependencies or run a server. That reduces the attack surface but does not remove risk: a catalog entry can point to untrusted content, and catalog data can mislead a consumer if it is wrong.

We treat catalog integrity and honesty about review status as security properties.

## Reporting a vulnerability

**Please do not open a public issue for an exploitable problem.**

Use GitHub's private vulnerability reporting:

<https://github.com/mirbehnam/RtlTerminal-Skills/security/advisories/new>

If private reporting is unavailable, contact the maintainer through the GitHub profile <https://github.com/mirbehnam> and ask for a private channel. Do not include exploit details in a public issue, discussion or pull request.

Useful reports include:

- a catalog entry that resolves to a different repository, path or revision than declared;
- a hash, commit or license URL that does not match the pinned source;
- a malicious or unsafe source that the catalog presents as reviewed, safe or verified;
- a schema or validation bypass that lets a pull request publish unsafe metadata;
- a CI workflow that executes untrusted pull-request content or exposes a write token;
- a source-checking path-traversal, SSRF, archive-extraction or resource-exhaustion issue;
- a security-relevant error in the documentation.

Please include the affected catalog entry or file, the observed behavior, the expected behavior and a minimal reproduction. Never include real secrets, personal data or third-party private content.

## Scope

In scope:

- `catalog.json`, `categories.json`, `sources.json`, `packs.json`;
- JSON Schemas;
- validation, normalization, hashing, source-checking and release scripts;
- GitHub Actions workflows;
- repository documentation and trust claims.

Out of scope for this repository:

- vulnerabilities in an upstream skill's code or dependencies;
- vulnerabilities in GitHub Raw, GitHub Releases or a consumer application;
- disagreements about an upstream project's license interpretation;
- social engineering that does not involve catalog data.

If a reported issue is caused by an upstream skill, we can annotate or remove the catalog entry, but the upstream maintainer owns the fix. We will not claim to have audited upstream code unless that review actually happened.

## What we promise—and what we do not

We aim to:

- acknowledge a report within 7 days;
- validate the affected revision and catalog entry;
- publish a corrected catalog or advisory when appropriate;
- credit reporters who want credit.

We do **not** promise:

- that any listed skill is safe, trusted, malware-free or suitable for production;
- that a dependency list is complete or runtime-tested;
- that a compatibility claim has been execution-tested;
- that an upstream license is appropriate for your use case;
- a bug bounty.

No catalog entry is marked `reviewed`, `verified` or `safe` unless the evidence exists. In `0.2.0`, all published entries are `metadata-checked` with a completed automated scan, but none has a manual security review.

## Trust model

### Catalog metadata

Catalog metadata is authored and reviewed by this project's contributors. It is still data from the internet. Consumers should validate it, cache it and apply their own trust policy.

### Discovery candidates

Candidate records are untrusted review artifacts. They are outside the published catalog and cannot be installed, promoted or merged automatically. A candidate may contain incomplete metadata, a license mismatch, a high-severity scan finding or a source-identity collision.

### Automated static scans

The static scanner reads text with size limits and reports heuristics. It does not execute code, sandbox a skill or prove safety. A completed scan is not a manual review and must not be displayed as a trust badge. Binary, oversized and out-of-scope files are not fully analyzed; scan results are invalidated when the commit, content, license evidence, scanner rules or scope changes.

### Snapshots

`snapshot.json` provides file integrity for one snapshot. It does not prove publisher authenticity. A self-declared hash cannot establish who produced the data. Consumers must keep the last known good snapshot when verification fails.

### Upstream skills

Upstream skills are untrusted content. They can contain:

- natural-language instructions that attempt prompt injection;
- executable scripts in any language;
- configuration changes;
- network calls;
- requests for credentials or elevated permissions;
- references to other untrusted content.

Installing or running a skill is a separate security decision. The catalog does not authorize it.

### External catalogs

External catalogs are untrusted input. Enabling a source grants discovery access only. It must not:

- enable other sources;
- execute code;
- modify security settings;
- install dependencies;
- delete or overwrite native catalog entries.

A failure or compromise of one source must not affect other sources.

## Security invariants

The repository enforces these invariants in validation and CI:

1. **No upstream execution.** Validation and CI never run scripts from cataloged skills or external catalogs.
2. **Pinned revisions and full content.** Published entries pin a 40-character commit, a SHA-256 entry-point hash and a deterministic full tree manifest.
3. **Commit-pinned evidence.** License and documentation URLs point at the resolved commit; license text evidence is hashed and revision-bound.
4. **Review tied to revision.** A review or scan claim must reference the exact source commit and content; changing content invalidates the claim.
5. **No verified status without evidence.** Agent and environment `verified` statuses require a date, environment and evidence URL.
6. **Scripts are disclosed.** Script-bearing skills record the count and an unreviewed-scripts concern.
7. **No automatic source enablement.** Only the native catalog is enabled by default; discovery sources are separate and do not publish.
8. **Candidates are not installable.** Candidate data cannot enter `catalog.json` without explicit maintainer promotion and full validation.
9. **Least privilege CI.** Validation and health workflows use `contents: read`; write workflows run only trusted scheduled/manual code and never check out untrusted PR code.
10. **No install commands.** Dependencies are descriptive metadata, not executable shell instructions.
11. **Deterministic review surface.** Normalized JSON, snapshots and manifests make unexpected changes visible in review.
12. **Network failures never mutate lifecycle.** Timeouts, rate limits and 404s do not deprecate, delete or unpublish a skill.

## CI and supply chain

- Validation runs with `npm ci --ignore-scripts`.
- Pull-request workflows use read-only tokens and no secrets.
- `actions/checkout` uses `persist-credentials: false` where appropriate.
- Discovery workflows run only on schedule or explicit manual dispatch and never execute pull-request content.
- Candidate PRs are draft and never auto-merged.
- The optional GitHub App token is scoped to contents and pull requests; no long-lived PAT is stored.
- Network health checks are bounded by timeout, response size, concurrency and redirect allowlists.
- External-source failures are isolated and cannot remove catalog entries.
- Release publishing runs only from a version tag and uses a separate `contents: write` workflow.
- Dependencies are locked in `package-lock.json`.

Dependabot may propose updates to GitHub Actions and development dependencies. A dependency update is reviewed like code; it is not auto-merged.

## Resource-exhaustion and hostile input

Source checks must assume hostile responses:

- cap response bytes before parsing;
- use request timeouts;
- limit redirects;
- limit concurrency;
- reject non-HTTPS URLs;
- never extract archives;
- never write fetched content into the repository;
- never interpolate untrusted values into shell commands.

The catalog itself contains no archive extraction or installation logic.

## Path traversal

Source paths are validated to reject:

- absolute paths;
- `..` traversal;
- backslashes;
- shell metacharacters.

Consumers must still resolve paths against a repository root and enforce that the resulting path stays inside the skill directory. This repository cannot enforce a consumer's filesystem behavior.

## Secrets and personal data

- Do not submit API keys, tokens, passwords or private repository URLs.
- Do not include personal data in catalog entries.
- Security reports should redact secrets.
- If a secret is committed, rotate it first; deleting a Git object is not enough.

## Supported versions

| Version | Security support |
| --- | --- |
| `0.3.x` | Current release; supported |
| `0.2.x` | Historical data; no new security fixes |

Schema version `2` is the supported contract. A security fix may change catalog data or validation scripts without a schema bump; breaking structural changes follow the migration process in [CATALOG-SPECIFICATION.md](docs/CATALOG-SPECIFICATION.md).

## Disclosure

We prefer coordinated disclosure. We will:

1. confirm the issue and affected revision;
2. prepare a catalog correction, validation fix or advisory;
3. credit the reporter if desired;
4. publish after affected consumers have a reasonable opportunity to update, or sooner if the issue is already public.

For upstream vulnerabilities, we may notify the upstream publisher and link to their advisory rather than duplicating it.

## Safe harbor

We will not pursue legal action against researchers who:

- act in good faith;
- avoid privacy violations, data destruction and service disruption;
- test only against their own repositories or data;
- report privately and give us a reasonable time to respond.

This policy does not authorize testing against third-party systems or violating any law.

## License

This security policy is part of the repository and is provided under the repository's MIT license. It is not legal advice.

