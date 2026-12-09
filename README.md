# RTL Terminal Skills

**One open catalog. Multiple sources. Multiple agents. No mandatory API keys. No dedicated backend.**

RTL Terminal Skills is an open, decentralized, static catalog of [Agent Skills](https://agentskills.io/specification) for [RTL Terminal](https://github.com/mirbehnam/RtlTerminal) and any other Agent Skills-compatible tool. It records what a skill is, where it comes from, how to resolve the exact upstream revision, what it needs, and what has—and has not—been reviewed.

The catalog is a discovery and metadata layer. It does not redefine the Agent Skills format, vendor third-party skill content, execute skill scripts, install dependencies, or require a private service.

[![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)
[![Agent Skills](https://img.shields.io/badge/standard-Agent%20Skills-6f42c1)](https://agentskills.io/specification)
[![Catalog schema](https://img.shields.io/badge/catalog%20schema-1-0a7ea4)](schemas/catalog.schema.json)
[![No backend](https://img.shields.io/badge/backend-none-success)](#distribution-and-caching)

---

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
- Not a security certification. Most entries are explicitly **not reviewed**.
- Not an installer or dependency manager. No bundled shell commands are executed.
- Not a backend, API gateway, database or hosted search service.
- Not a replacement for upstream licenses, notices or attribution.

---

## Catalog at a glance

| Item | Initial release |
| --- | --- |
| Catalog version | `0.1.0` |
| Schema version | `1` |
| Skills | **24** (19 active, 5 deprecated upstream) |
| Publishers | Anthropic, OpenAI, Vercel Labs, Microsoft, HeyGen |
| Categories | **20** |
| Skill packs | **6** |
| External catalog sources | **5** (1 native, 4 external; only the native source is enabled by default) |
| Featured skills | **6** |
| Skills with bundled scripts | **13** (marked unreviewed) |
| Agent compatibility marked `verified` | **0** — no execution tests were claimed |

> **Status:** initial curated release. All 24 pinned entry points and license URLs were verified on **2026-12-09**. No skill script was executed, no dependency was installed, and no agent runtime compatibility was certified. See [UPSTREAM-AUDIT.md](docs/UPSTREAM-AUDIT.md) for the evidence and limitations.

---

## Quick start

### Fetch the catalog

```bash
curl -fsSL https://raw.githubusercontent.com/mirbehnam/RtlTerminal-Skills/main/catalog.json -o catalog.json
```

The same files are designed to be published as GitHub Release assets:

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

Optional network checks:

```bash
npm run check:sources                         # external catalog availability
npm run check:upstream -- --strict            # pinned entry points, hashes and licenses
npm run build:release -- --expect-tag v0.1.0  # deterministic release bundle in dist/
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
3. **Pinned resolution.** Every published entry pins a 40-character commit and a SHA-256 hash of `SKILL.md`. Branch names are discovery hints, not trusted installation targets.
4. **Explicit unknown state.** `null`, `unverified`, `not-reviewed`, `unknown` and `[]` have documented meanings. An empty dependency list with `status: unverified` never means "no dependencies".
5. **No silent mutation.** Updating the catalog never changes an installed skill. Consumers resolve the pinned revision and decide whether to update.
6. **Opt-in external sources.** Only the native catalog source is enabled by default. Enabling another source grants discovery access, not trust or execution permission.
7. **No vendoring.** External skills are never copied into this repository merely to list them. Licenses and publisher rights stay with the original source.
8. **Deterministic files.** JSON is UTF-8, LF-terminated, two-space indented and normalized. Release bundles contain checksums and no gratuitous timestamps.

The full design rationale is in [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md).

---

## Repository layout

```text
.
├── catalog.json                  # Skill metadata and pinned source resolution
├── categories.json               # Stable discovery taxonomy
├── sources.json                  # External catalog registry and trust boundaries
├── packs.json                    # Curated groups of skill IDs
├── schemas/
│   ├── catalog.schema.json
│   ├── categories.schema.json
│   ├── sources.schema.json
│   └── packs.schema.json
├── skills/README.md              # Why skills are not vendored here
├── scripts/
│   ├── validate.mjs              # Offline schema + semantic validation
│   ├── normalize.mjs             # Deterministic JSON ordering/formatting
│   ├── check-sources.mjs         # Bounded external catalog health checks
│   ├── check-upstream.mjs        # Pinned entry/hash/license verification
│   ├── hash-entrypoint.mjs       # Contributor helper for sha256 hashes
│   ├── build-release.mjs         # Checksummed static release bundle
│   ├── lib/                      # Repository loading and validation rules
│   └── tests/                    # Node test runner suites
├── docs/
│   ├── ARCHITECTURE.md
│   ├── CATALOG-SPECIFICATION.md
│   ├── SOURCE-PROVIDERS.md
│   ├── INTEGRATION.md
│   └── UPSTREAM-AUDIT.md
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
| Identity | `id`, `name`, `displayName`, `description` | `name` follows Agent Skills rules and matches the source directory |
| Discovery | `publisher`, `category`, `tags`, `featured` | Categories and tags are stable, lowercase identifiers |
| Source | `source.type`, `provider`, `repository`, `ref`, `commit`, `path`, `entryPoint`, `contentHash` | Commit + path + entry hash make resolution reproducible |
| Rights | `license` | SPDX identifier, status, evidence path and commit-pinned URL |
| Compatibility | `compatibility` | `agent-skills` standard, per-agent status, platform status |
| Requirements | `dependencies` | Typed tools with provisional IDs, required/optional split and evidence |
| Trust | `security` | Review status, structural validation, scripts, network, privileges, services, concerns |
| Lifecycle | `status`, `statusNotes`, dates | `active`, `deprecated` or `archived`; deprecated entries stay discoverable with a reason |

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

---

## External catalog sources

| Source | Format | Default | Verified catalog URL |
| --- | --- | --- | --- |
| RTL Terminal Skills | Native JSON | **Enabled** | `catalog.json` |
| Agentic Awesome Skills | Custom JSON (`catalogSchemaVersion 2.0.0`) | Disabled | `data/catalog.json` |
| Agent Skill Exchange | Custom JSON (`version 2.0`) | Disabled | `skills.json` |
| Tech Leads Club | No verified static skill catalog | Disabled | **None** — documented, no adapter |
| VoltAgent Awesome Agent Skills | Markdown awesome list | Disabled | `README.md` |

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

- `reviewStatus: not-reviewed` for every skill;
- whether scripts are present and how many;
- network requirements and external services;
- elevated-permission requirements;
- publisher verification status (none verified);
- structural validation against the pinned entry point;
- known concerns, including unreviewed scripts.

What it does not claim:

- that any skill is safe, trusted or free of vulnerabilities;
- that any dependency list is runtime-tested;
- that any agent or platform compatibility is verified;
- that an upstream license grants rights beyond its own terms.

Security reporting and the full threat model are in [SECURITY.md](SECURITY.md). The catalog treats source fetching as bounded, timeout-controlled and non-executing: no upstream script is run by validation or CI.

---

## Distribution and caching

Recommended consumer behavior:

1. Fetch static files from GitHub Raw or a release asset.
2. Send `If-None-Match` / `If-Modified-Since` when the host provides `ETag` or `Last-Modified`.
3. Enforce a response-size cap and a timeout.
4. Validate against the local JSON Schema.
5. Cache by content hash or version, not just by fetch time.
6. Keep the last known good catalog when a refresh fails or is invalid.
7. Search, filter and group locally.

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
npm run check
npm run check:upstream -- --strict
```

### Ground rules

- Pin a real upstream commit and compute the exact `SKILL.md` hash.
- Confirm the upstream license and preserve notices.
- Do not vendor third-party skill content.
- Do not invent versions, dependencies, security results or compatibility claims.
- Do not include shell commands as auto-executable installation instructions.
- Mark uncertain information as unknown; never guess.
- Do not submit secrets, personal data or private repository content.

---

## Documentation

| Document | Purpose |
| --- | --- |
| [ARCHITECTURE.md](docs/ARCHITECTURE.md) | Principles, components, trust boundaries and design decisions |
| [CATALOG-SPECIFICATION.md](docs/CATALOG-SPECIFICATION.md) | Complete schema and field semantics |
| [SOURCE-PROVIDERS.md](docs/SOURCE-PROVIDERS.md) | External source formats, adapters and failure isolation |
| [INTEGRATION.md](docs/INTEGRATION.md) | Consumer guide for RTL Terminal and third parties |
| [UPSTREAM-AUDIT.md](docs/UPSTREAM-AUDIT.md) | Verified revisions, licenses, hashes and limitations |
| [CHANGELOG.md](CHANGELOG.md) | Release history |

---

## Licensing

- This repository's code and original catalog metadata are licensed under the **MIT License**; see [LICENSE](LICENSE).
- Every cataloged skill retains its **upstream license**. In this release, all 24 entries are Apache-2.0 at the skill or repository level, with commit-pinned license evidence.
- External catalogs retain their own licenses. The Agentic Awesome Skills catalog additionally distinguishes MIT code from CC BY 4.0 written content and imported skill licenses.
- The project license does **not** replace any third-party license.

When redistributing catalog data, preserve the upstream license metadata and attribution. When installing a skill, obtain the skill from its original source and comply with that source's terms.

---

## Acknowledgements

This catalog indexes skills published by Anthropic, OpenAI, Vercel Labs, Microsoft and HeyGen. It also references community catalog projects maintained by sickn33, Agent Skill Exchange, Tech Leads Club and VoltAgent. Listing is not endorsement, and all upstream rights remain with their respective owners.

The Agent Skills format is documented at [agentskills.io/specification](https://agentskills.io/specification).
