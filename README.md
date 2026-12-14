# RTL Terminal Skills

**One open catalog. Multiple sources. Multiple agents. No mandatory API keys. No dedicated backend.**

RTL Terminal Skills is an open, decentralized, static catalog of [Agent Skills](https://agentskills.io/specification) for [RTL Terminal](https://github.com/mirbehnam/RtlTerminal) and any other Agent Skills-compatible tool. It records what a skill is, where it comes from, how to resolve the exact upstream revision, what it needs, and what has—and has not—been reviewed.

The catalog is a discovery and metadata layer. It does not redefine the Agent Skills format, vendor third-party skill content, execute skill scripts, install dependencies, or require a private service.

[![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)
[![Agent Skills](https://img.shields.io/badge/standard-Agent%20Skills-6f42c1)](https://agentskills.io/specification)
[![Catalog schema](https://img.shields.io/badge/catalog%20schema-2-0a7ea4)](schemas/catalog.schema.json)
[![Snapshot integrity](https://img.shields.io/badge/snapshot-sha256-informational)](docs/SNAPSHOT.md)
[![Self-maintaining](https://img.shields.io/badge/discovery-automated-success)](docs/DISCOVERY.md)
[![No backend](https://img.shields.io/badge/backend-none-success)](#distribution-and-caching)

---

## Catalog channels

Existing clients keep the unchanged `main` distribution (catalog `0.7.0`). Updated clients use the independently published [catalog-v2 snapshot](https://raw.githubusercontent.com/mirbehnam/RtlTerminal-Skills/catalog-v2/snapshot.json); resolve that branch once and verify every file at the same commit. Discovery and promotion target `catalog-v2`. See [integration](docs/INTEGRATION.md#publication-channels) and the [client agent handoff](docs/CPP-VIDEO-CLIENT-HANDOFF.md). This does not change server addresses or require a backend.

## Repository maintainer skill

[rtl-terminal-skills-maintainer](skills/rtl-terminal-skills-maintainer/SKILL.md) lets an Agent Skills-compatible assistant build and push packs, onboard publisher sources, maintain this catalog, or bootstrap an independent catalog from specified repositories. Give the agent the checkout path and the outcome you want; it handles review, metadata, tests and the requested push/PR/merge steps. This maintenance skill is separate from the installable consumer catalog and packs.

### Install the maintainer skill

Use a checkout containing `skills/rtl-terminal-skills-maintainer`. Copy the **whole directory**, including `references/`, `scripts/`, `agents/` and `LICENSE.txt`, into one supported skill location. Copying only `SKILL.md` omits its playbooks and inspector.

| Agent | Personal installation directory | Project-only installation directory |
| --- | --- | --- |
| [Codex](https://learn.chatgpt.com/docs/build-skills#where-codex-loads-local-skills) | `~/.agents/skills/rtl-terminal-skills-maintainer/` | `.agents/skills/rtl-terminal-skills-maintainer/` |
| [Claude Code](https://code.claude.com/docs/en/skills#choose-where-skills-load) | `~/.claude/skills/rtl-terminal-skills-maintainer/` | `.claude/skills/rtl-terminal-skills-maintainer/` |
| [OpenCode](https://opencode.ai/docs/skills/#discovery) | `~/.config/opencode/skills/rtl-terminal-skills-maintainer/` | `.opencode/skills/rtl-terminal-skills-maintainer/` |

`~` means your home directory. Project paths are relative to the project where the agent runs. Use your agent's configured location if it differs; install one copy for your chosen scope to avoid duplicate same-name skills.

**Windows / PowerShell — personal Codex install**, run from this repository's root:

```powershell
$skillSource = (Resolve-Path -LiteralPath "./skills/rtl-terminal-skills-maintainer").Path
$agentSkillsRoot = Join-Path $HOME ".agents/skills"
$skillDestination = Join-Path $agentSkillsRoot "rtl-terminal-skills-maintainer"
if (Test-Path -LiteralPath $skillDestination) {
    throw "The skill already exists. Review the installed copy before updating it."
}
New-Item -ItemType Directory -Path $agentSkillsRoot -Force | Out-Null
Copy-Item -LiteralPath $skillSource -Destination $skillDestination -Recurse
Test-Path -LiteralPath (Join-Path $skillDestination "SKILL.md")
```

For Claude Code or OpenCode, change `$agentSkillsRoot` to the corresponding personal location in the table before running the copy commands.

**macOS / Linux — personal Codex install**, from the repository root:

```sh
python3 - <<'PY'
from pathlib import Path
import shutil
source = Path("skills/rtl-terminal-skills-maintainer").resolve(strict=True)
destination = Path.home() / ".agents" / "skills" / source.name
if destination.exists():
    raise SystemExit("The skill already exists; review it before updating.")
destination.parent.mkdir(parents=True, exist_ok=True)
shutil.copytree(source, destination)
print(destination / "SKILL.md")
PY
```

If you have the packaged `.skill` archive, use an agent that supports importing that archive format, or extract its top-level `rtl-terminal-skills-maintainer` folder and copy it as above. Folder installation is the portable method; this repository does not assume every client imports `.skill` files.

### Invoke and verify

Refresh/reopen the agent session if the newly installed skill does not appear. In Codex invoke `$rtl-terminal-skills-maintainer`; in Claude Code use `/rtl-terminal-skills-maintainer`; in OpenCode ask it to load the skill by name. Example requests:

```text
Use rtl-terminal-skills-maintainer for C:/path/to/RtlTerminalSkills.
Build a pack from these repositories, put it first, run checks and push the branch: <URLs>
```

```text
با اسکیل rtl-terminal-skills-maintainer یک مخزن کاتالوگ جدید برای owner/name بساز.
منابع: <لینک‌ها>. مخزن خصوصی باشد؛ بررسی و تست کن و بعد پوش کن.
```

To check the installed helper, substitute its actual installation path:

```text
node <installed-skill>/scripts/repo-status.mjs --repo <checkout-path>
```

Skill instructions themselves need no dependency installation. The optional inspector and repository tools require Node.js 22+; Git is needed for Git operations. GitHub push/repository creation also needs an authenticated connector or CLI account with appropriate access. Installation grants neither account access nor permission to merge/release. The inspector reads local metadata/hashes and Git state without executing repository scripts or changing files; full repository checks are a separate operation.

## Why this repository exists

Agent Skills are portable folders with a `SKILL.md` entry point and optional scripts, references and assets. Discovery is still fragmented: skills live in publisher repositories, community catalogs, awesome lists and plugin marketplaces, each with its own shape and level of metadata.

RTL Terminal Skills provides a small, versioned, machine-readable layer that answers:

- What skills exist, and which publisher owns each one?
- Which category, tags and packs make them discoverable?
- Exactly which repository, commit, path and entry point resolve the skill?
- What license applies, and where is the evidence?
- Which runtimes, CLIs, packages or services does the skill need?
- Which compatibility and security claims are supported by evidence?
- Which external catalogs can be enabled, and under what trust boundaries?

The catalog is designed to remain useful without RTL Terminal and without a server.

### What this repository is not

- Not a new skill format and not a fork of the Agent Skills specification.
- Not a copy of third-party skills. Every entry resolves to its original source.
- Not a security certification. All entries are **metadata-checked and statically scanned, not manually reviewed**.
- Not an installer or dependency manager. No bundled shell commands are executed.
- Not a backend, API gateway, database or hosted search service.
- Not a replacement for upstream licenses, notices or attribution.

---

## Catalog at a glance

Run `npm run validate` for current skill, pack, source and queue counts. Read `catalogVersion` in [catalog.json](catalog.json) and use only the matching [snapshot](snapshot.json) and schemas. Consumers pinned to the older strict v2 format can use the [immutable 0.3.1 snapshot](compat/0.3.1/snapshot.json) following the [compatibility instructions](docs/SNAPSHOT.md#legacy-031-readers).

### Free Local Mode

Use the [local admission policy](docs/FREE-LOCAL-MODE.md) before installation. Free and hybrid entries expose only their independently reviewed local subset. The full upstream dependency inventory includes optional cloud features. Only install the packages listed in the scoped local plan.

```sh
npm run --silent local:plan -- heygen-com/hyperframes/media-use
```

The command prints the verified operation, configuration, local dependencies and pinned evidence. Enforce the listed isolation settings before execution. If isolation is unavailable, stop. The catalog itself cannot control an external CLI or prevent charges outside the approved profile.

> **Trust boundary:** `metadata-checked` plus a completed automated scan is **not** a manual security review. See [SECURITY.md](SECURITY.md) and [UPSTREAM-AUDIT.md](docs/UPSTREAM-AUDIT.md).

---

## Quick start

### Fetch the catalog

```bash
curl -fsSL https://raw.githubusercontent.com/mirbehnam/RtlTerminal-Skills/main/snapshot.json -o snapshot.json
curl -fsSL https://raw.githubusercontent.com/mirbehnam/RtlTerminal-Skills/main/catalog.json -o catalog.json
```

Verify the snapshot before replacing a local cache. `snapshot.json` lists every distribution file with its SHA-256 and a deterministic aggregate `contentId`. See [docs/SNAPSHOT.md](docs/SNAPSHOT.md).

The tag workflow can publish the same files as GitHub Release assets. **No public release is currently published**; the raw `main` snapshot is the active distribution path until the owner approves a release.

```text
https://github.com/mirbehnam/RtlTerminal-Skills/releases
```

### Read it

```js
const response = await fetch(
  "https://raw.githubusercontent.com/mirbehnam/RtlTerminal-Skills/main/catalog.json"
);
const catalog = await response.json();

const featured = catalog.skills.filter((skill) => skill.featured);
console.table(featured.map(({ id, displayName, category, status }) => ({
  id,
  displayName,
  category,
  status
})));
```

```python
import json
import urllib.request

url = "https://raw.githubusercontent.com/mirbehnam/RtlTerminal-Skills/main/catalog.json"
with urllib.request.urlopen(url, timeout=10) as response:
    catalog = json.load(response)

for skill in catalog["skills"]:
    print(skill["id"], skill["category"], skill["security"]["reviewStatus"])
```

### Discover locally

Consumers should download the static files once, validate them, cache them, and search locally. Do not call a network service for each search, filter or category view. `catalog.json` contains the fields needed for offline discovery: IDs, names, descriptions, publishers, categories, tags, featured status, source identity and security metadata.

### Validate the repository

```bash
npm ci --ignore-scripts
npm run check
```

`npm run check` runs JSON Schema validation, cross-file reference checks, security and lifecycle invariants, deterministic formatting checks and the test suite. It requires no network access.

Optional network and maintenance checks:

```bash
npm run snapshot:check                         # snapshot is current
npm run check:sources                          # external catalog formats and health
npm run check:upstream -- --strict             # full manifests, hashes, frontmatter and license text
npm run discovery:dry                          # discover candidates without writing
npm run batch:promote -- --source-candidates discovery/candidates.json --dry-run  # review eligible batch
npm run verify:skill -- --skill <id> --dir <dir>  # verify a downloaded skill directory
npm run build:release                           # deterministic release bundle in dist/
```

---

## Architecture

```text
                    Static origin (GitHub Raw / Releases)
                                   │
              ┌────────────────────┼────────────────────┐
              │                    │                    │
        catalog.json        categories.json        sources.json / packs.json
              │                    │                    │
              └────────────► schema validation ◄────────┘
                                   │
                          Local cache + search
                                   │
                 ┌─────────────────┼─────────────────┐
                 │                 │                 │
           RTL Terminal      Third-party app    Offline tools
                 │
         Provider adapters (future)
                 │
      ┌──────────┴──────────┐
      │                     │
 Skill resolution      External catalogs
      │                     │
 Upstream repository   AAS / ASE / VoltAgent / ...
```

### Core decisions

1. **Standard first.** Skill content follows the official Agent Skills specification. This repository adds catalog metadata only.
2. **Static distribution.** Catalog files are normal UTF-8 JSON files served from GitHub Raw and, when needed, attached to GitHub Releases. No API key or backend is required.
3. **Pinned resolution and full integrity.** Every published entry pins a 40-character commit, a SHA-256 entry-point hash and a `sha256-tree-v1` manifest covering every file, mode and binary. Branch names are discovery hints, not trusted installation targets.
4. **Explicit unknown state.** `null`, `unverified`, `not-reviewed`, `unknown` and `[]` have documented meanings. An empty dependency list with `status: unverified` never means "no dependencies".
5. **No silent mutation.** Updating the catalog never changes an installed skill. Consumers resolve the pinned revision and decide whether to update.
6. **Opt-in external sources.** Only the native catalog source is enabled by default. Enabling another source grants discovery access, not trust or execution permission.
7. **No vendoring.** External skills are never copied into this repository merely to list them. Licenses and publisher rights stay with the original source.
8. **Deterministic files.** JSON is UTF-8, LF-terminated, two-space indented and normalized. Release bundles contain checksums and no gratuitous timestamps.
9. **Discovered is not published.** Publisher repositories are scanned by a configuration-driven discovery engine. Results become candidates; they do not enter `catalog.json` without maintainer promotion.
10. **Independent skill revisions.** Skills in one repository may pin different commits. A catalog update never forces all skills from a repository onto one revision.
11. **Snapshot consistency.** `snapshot.json` binds the data files and schemas with per-file hashes and a deterministic content ID. Consumers can reject mixed or incomplete downloads.
12. **Scanned is not reviewed.** Automated static scans are recorded with findings and a revision. They are not a manual security review, sandbox or safety certification.

The full design rationale is in [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md).

---

## Repository layout

```text
.
├── catalog.json                  # Published skill metadata and full source resolution
├── categories.json               # Stable discovery taxonomy
├── sources.json                  # External catalog registry and capabilities
├── packs.json                    # Curated groups of skill IDs
├── snapshot.json                 # Integrity manifest for one catalog snapshot
├── discovery-sources.json        # Publisher repositories the discovery engine may scan
├── discovery/
│   ├── candidates.json           # Review queue; never installable
│   ├── state.json                # Incremental discovery state
│   └── report.md                 # Human-readable discovery report
├── schemas/
│   ├── catalog.schema.json
│   ├── categories.schema.json
│   ├── sources.schema.json
│   ├── packs.schema.json
│   ├── snapshot.schema.json
│   ├── discovery-sources.schema.json
│   └── candidates.schema.json
├── skills/README.md              # Why skills are not vendored here
├── scripts/
│   ├── validate.mjs              # Offline schema + semantic validation
│   ├── normalize.mjs             # Deterministic JSON ordering/formatting
│   ├── enrich-catalog.mjs        # Full manifest, license and scan enrichment
│   ├── discover.mjs              # Configured discovery and update detection
│   ├── promote-candidate.mjs     # Maintainer-only candidate promotion
│   ├── verify-skill-dir.mjs      # Offline verifier for a downloaded skill
│   ├── check-sources.mjs         # Bounded external catalog health checks
│   ├── check-upstream.mjs        # Full pinned manifest/license verification
│   ├── build-snapshot.mjs        # Snapshot generation/check
│   ├── build-release.mjs         # Checksummed static release bundle
│   ├── lib/                      # Shared parsers, HTTP, integrity and validation
│   └── tests/                    # Node test runner suites
├── docs/
│   ├── ARCHITECTURE.md
│   ├── CATALOG-SPECIFICATION.md
│   ├── SOURCE-PROVIDERS.md
│   ├── INTEGRATION.md
│   ├── UPSTREAM-AUDIT.md
│   ├── DISCOVERY.md
│   ├── SNAPSHOT.md
│   └── MAINTAINER-GUIDE.md
├── .github/
│   ├── workflows/
│   ├── ISSUE_TEMPLATE/
│   └── PULL_REQUEST_TEMPLATE.md
├── README.md
├── CONTRIBUTING.md
├── SECURITY.md
├── CHANGELOG.md
└── LICENSE
```

---

## Catalog data model

Every skill has a stable ID in the form `<publisher-id>/<source-id>/<skill-name>`, for example `anthropics/skills/frontend-design`. IDs are not derived from display names and must not be recycled.

| Area | Key fields | Notes |
| --- | --- | --- |
| Identity | `id`, `identity` | Logical, catalog-entry, source and content identity are distinct; revisions do not change the logical ID |
| Discovery | `publisher`, `category`, `tags`, `featured` | Categories and tags are stable, lowercase identifiers |
| Source | `source.repository`, `ref`, `commit`, `path`, `entryPoint`, `contentHash`, `integrity` | Commit + skill-relative tree manifest make resolution and installation reproducible |
| Rights | `license` | SPDX, declaration status, detected text, evidence hash, commit-pinned URL |
| Compatibility | `compatibility` | `agent-skills` standard, per-agent and per-platform status |
| Requirements | `dependencies` | Typed tools with provisional IDs, required/optional split, evidence and `registryMapping` |
| Trust | `security` | Review status, structural validation, static scan scope/findings, scripts, network, privileges, services, concerns |
| Lifecycle | `status`, `statusNotes`, `previousLocations` | `active`, `deprecated`, `archived`, `moved`, `temporarily-unavailable`, `needs-review` |

The full tree hash covers every file, mode and binary under the skill root. It is independent of the download OS, extraction order and local path. See [CATALOG-SPECIFICATION.md](docs/CATALOG-SPECIFICATION.md) and [SNAPSHOT.md](docs/SNAPSHOT.md).

**No claim without evidence.** A `compatible` or `verified` status has a specific meaning. `verified` requires a date, an environment and an evidence URL. No entry in this release claims verified agent compatibility.

Read the complete field contract in [docs/CATALOG-SPECIFICATION.md](docs/CATALOG-SPECIFICATION.md).

---

## Skill packs

Packs are thin references to catalog IDs. They do not duplicate skill metadata and never install anything automatically.

| Pack | Focus | Skills |
| --- | --- | --- |
| Full-Stack Developer | Design, build and test web work | 4 |
| Frontend Designer | Visual direction, themes and art | 5 |
| AI Agent Developer | MCP servers and skill authoring | 2 |
| Document Processing | PDF, Word, PowerPoint, Excel | 4 |
| Video Creator | HyperFrames production workflow | 4 |
| Browser Quality | Alternative browser automation stacks | 3 |

Validation rejects packs that reference missing, deprecated or frontmatter-invalid skills.

The Free Local expansion adds 3D & Animation, Learning & Education, Research & Data, Presentation Studio, Code Optimization, UI Polish, Godot Game Development, Unity Game Development, Image & Graphics Studio, Mobile App Development, Cybersecurity, Desktop Development and Audio & Music Studio. [The pack index](packs.json) lists their active members. [The coverage report](docs/PACK-COVERAGE.md) records the current scope and outstanding candidates.

The [Material artwork](assets/packs/README.md) includes one 24 × 24 SVG per pack. [The consumer contract](docs/INTEGRATION.md#pack-artwork) explains commit-pinned artwork retrieval and fallback. Skill installs can copy verified files before a user installs a runtime such as Blender or Godot. Unity pack skills cover source and configuration review without account activation or Editor execution.

UI/UX Pro Max, Software Engineering Books and Godot Prompter have separate packs. The existing Godot Game Development pack retains its original Godot and Phaser lineup. The [coverage report](docs/PACK-COVERAGE.md) records dependencies and the Cangjie release under review.

[Repository statistics](docs/REPOSITORY-STATISTICS.md) give consumers shared GitHub star and fork counts through a separate daily feed.

---

## External catalog sources

| Source | Format | Usable as | Default | Verified catalog URL |
| --- | --- | --- | --- | --- |
| RTL Terminal Skills | Native JSON | `native` (install-resolvable) | **Enabled** | `catalog.json` |
| Agentic Awesome Skills | Custom JSON (`catalogSchemaVersion 2.0.0`) | `discovery-only` | Disabled | `data/catalog.json` |
| Agent Skill Exchange | Custom JSON (`version 2.0`) | `reference-only` | Disabled | `skills.json` |
| Tech Leads Club | No verified static skill catalog | `unsupported` | Disabled | **None** - documented, no adapter |
| VoltAgent Awesome Agent Skills | Markdown awesome list | `reference-only` | Disabled | `README.md` |

The source schema records capability flags (`hasSkillContent`, `hasPinnedRevisions`, `hasLicenseMetadata`, `hasDependencyMetadata`, `canResolveInstall`) so a consumer does not assume every external record is installable.

Source adapters are consumer responsibilities. A failing or changing external source must not affect other sources, and must never remove native catalog entries automatically. See [docs/SOURCE-PROVIDERS.md](docs/SOURCE-PROVIDERS.md).

### Trust boundary

Enabling a source means: "this catalog may be fetched for discovery." It does **not** mean:

- the source is trusted;
- its skills are safe;
- its content may be executed;
- it may enable other sources;
- it may change security settings;
- dependencies may be installed automatically.

External catalogs are untrusted input. Source health failures are reported, not used as a signal to delete skills.

---

## Security model

Agent Skills can contain instructions, scripts, configuration and references. Treat every upstream skill as untrusted content until it has been reviewed for its exact revision.

This release records:

- `reviewStatus: metadata-checked` for every published skill;
- a completed automated static scan with scope, file count, findings and summary;
- whether scripts are present and how many;
- network requirements and external services;
- elevated-permission requirements;
- publisher verification status (none independently verified);
- structural validation against the pinned entry point and full content manifest;
- license text detection and mismatch status;
- known concerns, including unreviewed scripts.

License and scan evidence applies only to the pinned content. Check each entry before use.

What it does not claim:

- that any skill is safe, trusted or free of vulnerabilities;
- that a static heuristic scan is a sandbox, malware scanner or complete audit;
- that any dependency list is runtime-tested;
- that any agent or platform compatibility is verified;
- that an upstream license grants rights beyond its own terms.

Security reporting and the full threat model are in [SECURITY.md](SECURITY.md). The catalog treats source fetching as bounded, timeout-controlled and non-executing: no upstream script is run by validation or CI.

---

## Distribution and caching

Recommended consumer behavior:

1. Fetch `snapshot.json` first, then the listed files from the same commit or release.
2. Send `If-None-Match` / `If-Modified-Since` when the host provides `ETag` or `Last-Modified`.
3. Enforce per-file and total response-size caps and a timeout.
4. Verify every file's byte size and SHA-256, then the snapshot `contentId`.
5. Validate against the local JSON Schema.
6. Cache by content hash or version, not just by fetch time.
7. Replace the cache only after all checks pass.
8. Keep the last known good catalog when a refresh fails or is invalid.
9. Search, filter and group locally.

Provider expectations:

- ETag and Last-Modified support when available;
- no per-search network calls;
- no shared API key;
- no GitHub REST API dependency for normal searches;
- graceful handling of raw-host rate limits and outages.

See [docs/INTEGRATION.md](docs/INTEGRATION.md) for reference flows.

---

## Relationship to RTL Terminal

This repository prepares the data contracts for a future **Skill Library** in RTL Terminal:

- Discover
- Installed
- Updates
- Sources

The future UI and installer are intentionally **not implemented here**. RTL Terminal integration will consume the static catalog through an independent provider and preserve source identity for deduplication:

```text
source ID + repository + skill path + pinned revision
```

The catalog also exposes:

- `snapshot.json` for atomic cache replacement;
- `identity.sourceId` / `identity.sourcePath` for logical dedupe;
- `source.integrity.contentId` for content identity;
- candidate status only in `discovery/`, never in the published catalog;
- `sources.json.capabilities` to distinguish native, discovery-only, reference-only and unsupported sources.

Two skills with the same name are not automatically the same skill. The catalog does not merge them by name.

Dependency `id` values such as `runtime/python` or `cli/agent-browser` are deliberately provisional. `registryId` remains `null` until the real RTL Terminal Tool Registry contract is verified. AI Setup Doctor integration is a future consumer concern, and this catalog never authorizes automatic installation.

The parent project remains at [mirbehnam/RtlTerminal](https://github.com/mirbehnam/RtlTerminal). No RTL Terminal source files are changed by this repository.

---

## Contributing

Community contributions are welcome for:

- new skills from a verifiable publisher;
- new external catalog sources;
- broken-link and stale-revision reports;
- security concerns;
- skill packs;
- metadata corrections.

Start with [CONTRIBUTING.md](CONTRIBUTING.md). By participating, you agree to the [Code of Conduct](CODE_OF_CONDUCT.md). A contribution does not require changing RTL Terminal source code.

Before opening a pull request:

```bash
npm ci --ignore-scripts
npm run normalize
npm run snapshot:build
npm run check
npm run check:upstream -- --strict
```

### Ground rules

- Pin a real upstream commit, the exact `SKILL.md` hash and the full skill manifest.
- Confirm the upstream license from its text, not only its HTTP status.
- Preserve notices and publisher rights; never relicense upstream content.
- Do not vendor third-party skill content.
- Do not invent versions, dependencies, security results or compatibility claims.
- Do not treat an automated scan as a manual security review.
- Do not include shell commands as auto-executable installation instructions.
- Mark uncertain information as unknown; never guess.
- Keep candidates out of `catalog.json` until a maintainer explicitly promotes them.
- Regenerate `snapshot.json` after any catalog or schema change.
- Do not submit secrets, personal data or private repository content.

---

## Documentation

| Document | Purpose |
| --- | --- |
| [ARCHITECTURE.md](docs/ARCHITECTURE.md) | Principles, components, trust boundaries and design decisions |
| [CATALOG-SPECIFICATION.md](docs/CATALOG-SPECIFICATION.md) | Complete schema and field semantics |
| [SOURCE-PROVIDERS.md](docs/SOURCE-PROVIDERS.md) | External source formats, capabilities, adapters and failure isolation |
| [INTEGRATION.md](docs/INTEGRATION.md) | Consumer guide for RTL Terminal and third parties |
| [DISCOVERY.md](docs/DISCOVERY.md) | Discovery engine, update detection and candidate workflow |
| [SNAPSHOT.md](docs/SNAPSHOT.md) | Snapshot integrity contract, immutable base and verification |
| [PLATFORM-INTEGRITY.md](docs/PLATFORM-INTEGRITY.md) | Windows/WSL file modes, paths, links and verification levels |
| [MIGRATION-v1-to-v2.md](docs/MIGRATION-v1-to-v2.md) | Schema v1 to v2 migration and compatibility |
| [MAINTAINER-GUIDE.md](docs/MAINTAINER-GUIDE.md) | Routine maintenance, automation settings, promotion and rollback |
| [UPSTREAM-AUDIT.md](docs/UPSTREAM-AUDIT.md) | Verified revisions, licenses, hashes and limitations |
| [CHANGELOG.md](CHANGELOG.md) | Release history |

---

## Licensing

- This repository's code and original catalog metadata are licensed under the **MIT License**; see [LICENSE](LICENSE).
- Every cataloged skill retains its **upstream license**. See the individual pinned license evidence.
- External catalogs retain their own licenses. The Agentic Awesome Skills catalog additionally distinguishes MIT code from CC BY 4.0 written content and imported skill licenses.
- The project license does **not** replace any third-party license.

When redistributing catalog data, preserve the upstream license metadata and attribution. When installing a skill, obtain the skill from its original source and comply with that source's terms.

---

## Acknowledgements

This catalog indexes skills published by Anthropic, OpenAI, Vercel Labs, Microsoft and HeyGen. It also references community catalog projects maintained by sickn33, Agent Skill Exchange, Tech Leads Club and VoltAgent. Listing is not endorsement, and all upstream rights remain with their respective owners.

The Agent Skills format is documented at [agentskills.io/specification](https://agentskills.io/specification).
