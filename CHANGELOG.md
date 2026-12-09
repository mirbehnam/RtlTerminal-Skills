# Changelog

All notable changes to this catalog are documented here. The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and catalog releases use [Semantic Versioning](https://semver.org/).

Schema changes and catalog changes are versioned independently. See [docs/CATALOG-SPECIFICATION.md](docs/CATALOG-SPECIFICATION.md).

## [0.1.0] — 2026-12-09

Initial public catalog and schema version `1`.

### Added

- Native static catalog with **24 curated skills** from Anthropic, OpenAI, Vercel Labs, Microsoft and HeyGen.
- **20 stable categories** with framework-neutral icon identifiers.
- **6 skill packs**: Full-Stack Developer, Frontend Designer, AI Agent Developer, Document Processing, Video Creator and Browser Quality.
- **5 external source definitions**: RTL Terminal Skills (native, enabled), Agentic Awesome Skills, Agent Skill Exchange, Tech Leads Club and VoltAgent Awesome Agent Skills.
- JSON Schemas (draft 2020-12) for catalog, categories, sources and packs.
- Offline validation for schema, IDs, cross-references, stable sorting, licenses, revisions, hashes, security claims, compatibility evidence and pack integrity.
- Deterministic normalizer and canonical JSON formatting.
- Bounded source-health checks with timeout and size limits.
- Pinned upstream verification for entry-point hash, frontmatter and license URL.
- Deterministic release bundle with a manifest and SHA-256 checksums.
- GitHub Actions for validation, scheduled catalog health and tagged releases.
- Issue and pull request templates for skills, sources, packs, broken links, metadata updates and security reports.
- Documentation for architecture, catalog semantics, source providers, integration and upstream audit.

### Cataloged skills

| Publisher | Skills |
| --- | --- |
| Anthropic | Frontend Design, Web Application Testing, MCP Builder, Skill Creator, PDF, DOCX, PPTX, XLSX, Canvas Design, Web Artifacts Builder, Theme Factory, Algorithmic Art |
| OpenAI | Skill Creator, PDF, Speech, Transcribe, Security Best Practices *(deprecated upstream)* |
| Vercel Labs | Agent Browser, Agent Desktop |
| Microsoft | Playwright CLI |
| HeyGen | HyperFrames, HyperFrames CLI, HyperFrames Registry, Media Use |

### Security

- Every entry is marked `reviewStatus: not-reviewed`; no security review was performed.
- **13 skills** contain bundled scripts; each records a script count and an unreviewed-scripts concern.
- Every published entry pins a full commit and a SHA-256 `SKILL.md` hash.
- Every published entry declares an Apache-2.0 upstream license with commit-pinned evidence.
- No upstream script was executed during validation, source checks or catalog construction.
- Only the native source is enabled by default.
- No skill claims verified agent compatibility.

### Verified

All 24 pinned entry points and license URLs returned HTTP 200 and matched their recorded hashes on 2026-12-09. Three external catalog URLs were verified; Tech Leads Club has no verified static skill catalog URL and is documented as unsupported; the native raw URL is verified after publication.

### Excluded

- `anthropics/skills/claude-api` was reviewed but excluded because its upstream frontmatter description exceeds the Agent Skills 1024-character limit.
- No skill from a source without a clear upstream license was published.
- The OpenAI `openai/skills` repository is deprecated upstream; its entries are retained for discovery with `status: deprecated` and pinned revisions, and they are excluded from packs.

### Known limitations

- No agent or runtime execution tests were performed.
- No dependency installation or runtime dependency test was performed.
- Dependency metadata is derived from pinned documentation and file inventory.
- OpenAI entries point to a deprecated repository.
- Tech Leads Club cannot be adapted until a stable static catalog contract is published.
- The catalog is curated, not exhaustive.

[0.1.0]: https://github.com/mirbehnam/RtlTerminal-Skills/releases/tag/v0.1.0
