# Contributing to RTL Terminal Skills

Thank you for helping make Agent Skills easier to discover, resolve and trust.

This project favors **accurate, evidence-backed metadata** over catalog size. A small entry with honest unknown values is better than a large entry that guesses.

By participating, you agree to follow the [Code of Conduct](CODE_OF_CONDUCT.md).

## Ways to contribute

- **Submit a skill** from a verifiable publisher.
- **Suggest a catalog source** with a stable, public, machine-readable URL.
- **Report a broken skill** whose source path, commit or hash no longer resolves.
- **Report a security issue** privately; see [SECURITY.md](SECURITY.md).
- **Suggest a skill pack** made of existing catalog IDs.
- **Update metadata** when a license, dependency or lifecycle state changes.
- **Improve validation, tests or documentation.**

You do not need to change RTL Terminal source code to add a skill.

## Before you start

```bash
git clone https://github.com/mirbehnam/RtlTerminal-Skills.git
cd RtlTerminal-Skills
npm ci --ignore-scripts
npm run check
```

Requirements:

- Node.js 22 or newer.
- Git.
- Network access only for optional source and upstream checks.

`npm run check` is offline and must pass before you open a pull request.

## Ground rules

1. **Do not vendor skill content.** Add metadata that points to the original source.
2. **Do not invent data.** If a version, license, dependency or compatibility result is unknown, use `null`, `unverified` or `unknown`.
3. **Do not claim a review that did not happen.** `reviewed`, `verified` and completed scans are evidence-bearing statuses.
4. **Preserve upstream licenses and notices.** Never relicense third-party work.
5. **Do not include executable install commands.** Dependencies are descriptive metadata.
6. **Do not execute cataloged scripts.** Validation and review do not run upstream code.
7. **Do not submit secrets or personal data.**
8. **Keep entries deterministic.** Run `npm run normalize`.
9. **Regenerate the snapshot** after any catalog or schema change.
10. **Do not add candidates to `catalog.json`.** Use the candidate review and promotion flow.
11. **One concern per pull request** when practical.
12. **No bulk AI-generated filler entries.** Every entry needs a real upstream skill and human verification.
13. **Schema v2 is the current contract.** Do not add v1 fields or bypass migration.

## Adding a skill

### 1. Verify the publisher and source

Use the publisher's official repository or documentation. A mirror, a repost or an aggregator is not an authoritative source unless the publisher explicitly designates it.

Confirm:

- the repository is owned by the publisher or an official organization;
- the skill directory contains a `SKILL.md`;
- the directory name matches the `name` in frontmatter;
- the source is public and reachable without credentials.

### 2. Resolve a commit

Use a full 40-character commit SHA, not `main`:

```bash
git ls-remote https://github.com/anthropics/skills refs/heads/main
```

Or copy the full SHA from the repository's commit page. Branch names are allowed only in `source.ref` as discovery hints.

### 3. Hash the entry point

Compute the SHA-256 of the raw `SKILL.md` bytes at the pinned commit:

```bash
npm run hash:entrypoint -- https://raw.githubusercontent.com/anthropics/skills/<commit>/skills/frontend-design/SKILL.md
```

The result looks like:

```text
sha256:d91970639e9f5c37682ac7ab60094d35f1c7c1f38d731bd56396563aee10c1d3
bytes: 9363
```

Add both `source.commit` and `source.contentHash`.

Do not hand-write the full tree manifest. It is generated from the pinned revision by:

```bash
npm run enrich -- --only <skill-id>
```

The command performs reads only in dry-run mode. Review the output before using `--write`. The manifest covers every file, mode and binary content hash and must match `source.integrity.contentId`.

### 4. Verify the license

Find the license that applies to the skill:

- a `LICENSE`, `LICENSE.txt` or `COPYING` file in the skill directory;
- otherwise, the repository-level license.

Record the SPDX identifier, repository-relative path and a **commit-pinned** URL:

```text
https://github.com/<owner>/<repo>/blob/<commit>/<license-path>
```

If no license is declared, do not publish the skill as installable. Open an issue or contact the publisher first.

### 5. Inspect the file inventory

List the files at the pinned commit. Record:

- whether `scripts/` exists and how many script files there are;
- references and assets;
- dependency manifests such as `requirements.txt` or `package.json`;
- any network, API-key or elevated-permission requirement visible in `SKILL.md`.

Do not run the scripts.

### 6. Add the catalog entry

Edit `catalog.json` and add one skill object. Follow the field contract in [docs/CATALOG-SPECIFICATION.md](docs/CATALOG-SPECIFICATION.md).

Minimum quality bar:

| Field | Requirement |
| --- | --- |
| `id` | `<publisher-id>/<source-id>/<skill-name>`, stable and unique |
| `name` | Exact Agent Skills name; must match the source directory |
| `displayName` | Human-readable title |
| `description` | Your own concise summary, not copied marketing text |
| `publisher` | Official publisher ID, name and HTTPS URL |
| `category` | Existing category from `categories.json` |
| `tags` | 1–12 useful lowercase tags |
| `source` | Repository, ref, full commit, path, entry point, hash |
| `license` | SPDX, declared status, path, commit-pinned URL, notes |
| `compatibility` | Honest agent/platform statuses; do not claim `verified` without tests |
| `dependencies` | Typed, evidence-backed; `registryId: null` |
| `security` | `not-reviewed` unless a real review exists; script count and concerns |
| `status` | `active`, `deprecated` or `archived` with notes when not active |
| `documentationUrl` | Commit-pinned source tree URL |
| `addedAt` / `updatedAt` | Today's date in `YYYY-MM-DD` |

Do not add fields outside the schema without discussing a schema change first.

### 7. Choose a category and tags

Use an existing category. If none fits, propose a new category in a separate pull request or issue. Do not create a category just for one skill if an existing one is reasonable.

Tags should describe the capability, not repeat the publisher name:

- good: `pdf`, `ocr`, `forms`, `extraction`;
- poor: `anthropic`, `skill`, `tool`, `ai`.

### 8. Record dependencies honestly

Use namespaced IDs from the documented set:

```text
runtime/python
system-tool/ffmpeg
cli/agent-browser
python-package/openai
node-package/docx
external-service/openai-api
```

Rules:

- `registryId` MUST stay `null`.
- Do not guess version constraints. Use `null` unless upstream states one.
- Required and optional lists must not overlap.
- Every `external-service/*` dependency must also appear in `security.externalServices`.
- Do not include shell commands as installation instructions.
- A dependency does not authorize automatic installation.

### 9. Be precise about security

The default is:

```json
"reviewStatus": "not-reviewed"
```

Do not change it unless you can provide:

- a manual review with reviewer, date and scope; or
- an automated scan with tool, date and report URL;

and the reviewed revision matches `source.commit`.

For scripts, `containsScripts` and `scriptCount` must be accurate, and `knownConcerns` must include an unreviewed-scripts warning.

### 10. Validate

```bash
npm run normalize
npm run snapshot:build
npm run validate
npm test
npm run check:upstream -- --only <your-skill-id> --strict
npm run verify:skill -- --skill <your-skill-id> --dir <downloaded-skill-directory>
# Windows checkout without executable bits:
# npm run verify:skill -- --skill <id> --dir <dir> --ignore-modes
```

`npm run normalize` rewrites JSON into canonical order. `npm run snapshot:build` regenerates the distribution integrity manifest. Commit both results when data or schemas change.

If your change adds a source or changes a source URL:

```bash
npm run check:sources -- --only <source-id> --strict
```

### 11. Open a pull request

Use the pull request template. Include:

- the skill or source being added;
- the pinned revision, entry hash and full tree manifest;
- license text evidence;
- what you inspected, scanned and did not review;
- the candidate ID if the change came from discovery;
- snapshot regeneration;
- any known limitations.

A maintainer will verify the hash, license URL, file inventory and security claims. Contributions that cannot be verified will be marked as pending or declined—not silently guessed.

## Discovery candidates

A discovered skill or update is not a published catalog entry. It is a candidate in `discovery/candidates.json`.

Candidate rules:

- Candidates must remain outside `catalog.json` until promoted.
- A candidate needs a valid category before promotion.
- Blocked candidates (missing license, invalid frontmatter, high-severity scan) cannot be promoted.
- Superseding uses explicit Git ancestry/revision relationships, never SHA string ordering.
- Divergent or unknown revisions remain separate for review.
- Automated blockers are current; approved/rejected history is preserved.
- Discovery never changes an installed skill or a published revision.

See [docs/DISCOVERY.md](docs/DISCOVERY.md). Maintainers promote with `npm run candidate:promote`; contributors should not promote their own candidate without review.

## Adding or updating metadata

For a version, license or dependency correction:

1. Quote the upstream evidence (URL and revision).
2. Update the entry.
3. Recompute the hash if the entry point changed.
4. Clear any review claims tied to the old revision.
5. Run validation.

Do not bump `updatedAt` for a cosmetic change. Do not modify unrelated entries to create churn.

## Deprecating a skill

Set `status` to `deprecated` or `archived` and add a non-empty `statusNotes` explaining:

- what changed upstream;
- whether a replacement exists;
- whether existing pinned revisions remain resolvable.

Deprecated skills must be removed from packs and must not be featured.

## Suggesting a skill pack

A pack:

- references at least two existing, active skill IDs;
- has a stable lowercase ID and a clear audience;
- does not duplicate skill metadata;
- does not install anything;
- does not include deprecated or frontmatter-invalid skills;
- explains why the combination is useful.

Add the pack to `packs.json` and run validation.

## Suggesting an external source

A catalog source needs:

- a stable public HTTPS URL;
- a documented, stable format;
- a declared license;
- a verified response with a status code and revision;
- an adapter plan that isolates failures;
- an explicit statement that enabling the source is not a trust decision.

Do not add an unverified URL. If the source only provides a website, a plugin store or a chat API, document it as unsupported instead of inventing a catalog URL.

Prefer opening an issue first for new sources, because adapters are consumer-side work.

## Source adapter expectations

If you contribute an adapter outside this repository:

- bound timeouts, response sizes and concurrency;
- validate before normalizing;
- never execute fetched content;
- never auto-enable a source discovered in another source;
- preserve source identity for deduplication;
- keep per-source failures isolated;
- support last-known-good caching.

## Pull request checklist

- [ ] I added or updated only the entries needed for this change.
- [ ] I used a full commit SHA and a SHA-256 entry hash.
- [ ] I verified the license and used a commit-pinned license URL.
- [ ] I inspected the file inventory and did not execute scripts.
- [ ] I recorded unknown values honestly.
- [ ] I did not claim a security review or verified compatibility without evidence.
- [ ] I did not vendor third-party skill content.
- [ ] I did not include executable install commands or secrets.
- [ ] `npm run normalize` produced no unexpected changes.
- [ ] `npm run check` passes.
- [ ] Network checks for changed entries pass, when applicable.
- [ ] I updated `CHANGELOG.md` for a notable change.

## Review process

Maintainers review:

1. publisher and source identity;
2. commit and hash accuracy;
3. license evidence;
4. schema and cross-reference correctness;
5. dependency and security claims;
6. whether the entry adds genuine discovery value.

Review is not a security audit of the upstream skill. A merged entry remains untrusted content.

## Style

- English for code, schemas, comments, commit messages and documentation.
- Lowercase kebab-case for IDs, tags, categories, icons and files.
- Dates as `YYYY-MM-DD`.
- HTTPS for all URLs.
- No trailing whitespace in JSON or code.
- Two-space indentation.
- Keep descriptions concise and specific.
- Prefer clear names over abbreviations.

## Commit messages

Use short imperative summaries:

```text
Add Anthropic frontend-design skill
Fix PDF license URL for pinned revision
Deprecate openai/skills entries
Add document-processing pack
```

Avoid vague messages such as `update`, `fixes` or `changes`.

## License of contributions

By contributing, you agree that your original code and catalog metadata are licensed under the repository's MIT license. You retain responsibility for ensuring that contributed metadata and links comply with upstream licenses. You must not contribute third-party skill content unless its license permits it and the contribution follows the upstream terms.

## Questions

Open a GitHub Discussion or an issue using the appropriate template. For security matters, use private reporting as described in [SECURITY.md](SECURITY.md).
