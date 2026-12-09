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

No catalog entry is marked `reviewed`, `verified` or `safe` unless the evidence exists. In the initial release, no skill has a security review.

## Trust model

### Catalog metadata

Catalog metadata is authored and reviewed by this project's contributors. It is still data from the internet. Consumers should validate it, cache it and apply their own trust policy.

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
2. **Pinned revisions.** Published entries pin a 40-character commit and a SHA-256 entry-point hash.
3. **Commit-pinned evidence.** License and documentation URLs point at the resolved commit.
4. **Review tied to revision.** A review claim must reference the exact source commit; changing the commit invalidates the claim.
5. **No verified status without evidence.** Agent and environment `verified` statuses require a date, environment and evidence URL.
6. **Scripts are disclosed.** Script-bearing skills record the count and an unreviewed-scripts concern.
7. **No automatic source enablement.** Only the native catalog is enabled by default.
8. **Least privilege CI.** Validation and health workflows use `contents: read`; release publishing is isolated.
9. **No install commands.** Dependencies are descriptive metadata, not executable shell instructions.
10. **Deterministic review surface.** Normalized JSON makes unexpected changes visible in review.

## CI and supply chain

- Validation runs with `npm ci --ignore-scripts`.
- Pull-request workflows use read-only tokens and no secrets.
- `actions/checkout` uses `persist-credentials: false` where appropriate.
- Network health checks are bounded by timeout and response size.
- External-source failures are non-blocking and cannot remove catalog entries.
- Release publishing runs only from a version tag or explicit manual dispatch and has a separate `contents: write` permission.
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
| `0.1.x` | Current initial release; supported |
| Older pre-release data | Not published; unsupported |

Schema version `1` is the supported contract. A security fix may change catalog data or validation scripts without a schema bump; breaking structural changes follow the migration process in [CATALOG-SPECIFICATION.md](docs/CATALOG-SPECIFICATION.md).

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
