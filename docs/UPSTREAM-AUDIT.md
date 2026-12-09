# Upstream Audit — 2026-12-09

This report records what was verified for catalog release `0.3.1`, followed by the original `0.1.0` evidence. It is point-in-time evidence, not a continuing guarantee.

## 0.3.1 stabilization audit

| Check | Result |
| --- | --- |
| Published skills | 24 |
| Full tree manifests | 24 / 24 |
| Entry-point hashes | 24 / 24 matched |
| License text detection | 24 / 24 Apache-2.0 matched |
| Skill frontmatter | 24 / 24 valid |
| Automated static scans | 24 completed with coverage metadata |
| Scan findings | 0 high, 0 critical, 13 medium, 2 low |
| Manual security reviews | 0 |
| Verified agent compatibility | 0 |
| Candidate records | 37 (14 pending, 23 superseded; not installable) |
| Catalog sources healthy | 4 healthy / 1 unsupported |
| Upstream entries healthy | 24 / 24 |

All full files, modes, sizes and SHA-256 values are recorded in `catalog.json` under `source.integrity`. The entry-point hash remains under `source.contentHash`. License text evidence is recorded under `license`. Automated scan coverage records total, eligible, scanned, skipped, binary, unsupported and oversized files.

### 0.3.1 external catalog observations

| Source | HTTP | Size | Entries | Status |
| --- | --- | ---: | ---: | --- |
| RTL Terminal Skills | 200 | native | 24 | healthy |
| Agentic Awesome Skills | 200 | ~3.00 MB | 3,412 | healthy (adapter required) |
| Agent Skill Exchange | 200 | ~2.33 MB | 3,355 | healthy (adapter required) |
| VoltAgent Awesome Agent Skills | 200 | ~253 KB | 1,497+ | healthy (Markdown) |
| Tech Leads Club | repository reachable | — | — | unsupported; no static skill catalog |

### 0.3.1 discovery candidates

The review queue contains 37 records: 14 pending and 23 superseded historical records. Pending candidates come from Anthropic, Vercel Labs and HeyGen; none are published. Anthropic `claude-api`, `doc-coauthoring` and low-relevance demos are excluded by configuration or blockers.

### 0.3.1 limitations

- Static scans are heuristics, not a security audit.
- No dependency was installed or runtime-tested.
- No agent or platform compatibility was executed.
- License detection is text matching, not legal advice.
- Full manifest verification downloads skill files; it does not execute them.
- Discovery candidate review and promotion remain manual.

The sections below preserve the original `0.1.0` audit.

---

## 0.1.0 audit

This report records what was verified for catalog release `0.1.0`. It is point-in-time evidence, not a continuing guarantee.

## 1. Scope and method

Verified:

- official publisher repositories and catalog URLs;
- full commit SHAs for every skill;
- existence of `SKILL.md` at the pinned commit;
- SHA-256 of the raw `SKILL.md` bytes;
- Agent Skills frontmatter name/description rules;
- skill name versus directory name;
- license file and commit-pinned license URL;
- file inventory: scripts, references, assets, manifests;
- external catalog HTTP status, format and approximate size.

Not performed:

- execution of any skill or bundled script;
- agent or runtime compatibility testing;
- malware, dependency or vulnerability scanning;
- dependency installation;
- legal review;
- upstream maintainer contact;
- testing of every external catalog entry.

No catalog claim of `reviewed`, `safe`, `trusted` or verified agent compatibility is made.

## 2. Publisher revisions

| Publisher | Repository | Pinned commit | License evidence | Cataloged skills |
| --- | --- | --- | --- | --- |
| Anthropic | `anthropics/skills` | `c82f95bc9d46711013adb11f692bcd915f559ce0` | Apache-2.0 `LICENSE.txt` per skill | 12 |
| OpenAI | `openai/skills` | `49f948faa9258a0c61caceaf225e179651397431` | Apache-2.0 `LICENSE.txt` per skill | 5 |
| Vercel Labs | `vercel-labs/agent-browser` | `95bad4a1944efb5f38824f9a81ab0b4c27825be6` | Apache-2.0 repository `LICENSE` | 1 |
| Vercel Labs | `vercel-labs/agent-desktop` | `76cee7d3800d2031c2b67da1f5f04b463ed88e2a` | Apache-2.0 repository `LICENSE` | 1 |
| Microsoft | `microsoft/playwright-cli` | `57a222af808cdabefb76413a8f4f10f8562e4ca2` | Apache-2.0 repository `LICENSE` | 1 |
| HeyGen | `heygen-com/hyperframes` | `f2aa3c60e2860f37228a0c7b0405189e52304f60` | Apache-2.0 repository `LICENSE` | 4 |

OpenAI note: the `openai/skills` README declares the repository deprecated in favor of <https://github.com/openai/plugins>. The five OpenAI entries are retained for discovery with `status: deprecated`, pinned revisions and explicit notes. They are excluded from packs.

## 3. Skill audit

`Files` is the number of files in the skill directory at the pinned commit. `Scripts` is the number of files under `scripts/`. All entries are Apache-2.0 and have a commit-pinned license URL.

| Skill ID | Source path | Files | Scripts | `SKILL.md` SHA-256 (prefix) | Frontmatter | Status |
| --- | --- | ---: | ---: | --- | --- | --- |
| `anthropics/skills/algorithmic-art` | `skills/algorithmic-art` | 4 | 0 | `3bc4092c0980` | Valid | active |
| `anthropics/skills/canvas-design` | `skills/canvas-design` | 83 | 0 | `a1f288079624` | Valid | active |
| `anthropics/skills/docx` | `skills/docx` | 61 | 59 | `895d5aa6c4cd` | Valid | active |
| `anthropics/skills/frontend-design` | `skills/frontend-design` | 2 | 0 | `d91970639e9f` | Valid | active |
| `anthropics/skills/mcp-builder` | `skills/mcp-builder` | 11 | 4 | `b483b56d6673` | Valid | active |
| `anthropics/skills/pdf` | `skills/pdf` | 12 | 8 | `d1c7caf5f35e` | Valid | active |
| `anthropics/skills/pptx` | `skills/pptx` | 58 | 56 | `598c981d93f2` | Valid | active |
| `anthropics/skills/skill-creator` | `skills/skill-creator` | 18 | 9 | `dcd4803e61e9` | Valid | active |
| `anthropics/skills/theme-factory` | `skills/theme-factory` | 13 | 0 | `c35893e221e2` | Valid | active |
| `anthropics/skills/web-artifacts-builder` | `skills/web-artifacts-builder` | 5 | 3 | `81c5002c6643` | Valid | active |
| `anthropics/skills/webapp-testing` | `skills/webapp-testing` | 6 | 1 | `51b7349e77ec` | Valid | active |
| `anthropics/skills/xlsx` | `skills/xlsx` | 53 | 51 | `f32b1c2b5d5d` | Valid | active |
| `openai/skills/pdf` | `skills/.curated/pdf` | 4 | 0 | `d108cf2b3635` | Valid | deprecated |
| `openai/skills/security-best-practices` | `skills/.curated/security-best-practices` | 13 | 0 | `7b3dae1ffc54` | Valid | deprecated |
| `openai/skills/skill-creator` | `skills/.system/skill-creator` | 7 | 3 | `a17383bfb144` | Valid | deprecated |
| `openai/skills/speech` | `skills/.curated/speech` | 16 | 1 | `d6120efc03ea` | Valid | deprecated |
| `openai/skills/transcribe` | `skills/.curated/transcribe` | 7 | 1 | `f530021da9f3` | Valid | deprecated |
| `vercel-labs/agent-browser/agent-browser` | `skills/agent-browser` | 1 | 0 | `7d46deeb0101` | Valid | active |
| `vercel-labs/agent-desktop/agent-desktop` | `skills/agent-desktop` | 1 | 0 | `10663c4f50ae` | Valid | active |
| `microsoft/playwright-cli/playwright-cli` | `skills/playwright-cli` | 11 | 0 | `1c4c34000f61` | Valid | active |
| `heygen-com/hyperframes/hyperframes` | `skills/hyperframes` | 87 | 15 | `e59b7951d881` | Valid | active |
| `heygen-com/hyperframes/hyperframes-cli` | `skills/hyperframes-cli` | 14 | 0 | `a1c6605f1eac` | Valid | active |
| `heygen-com/hyperframes/hyperframes-registry` | `skills/hyperframes-registry` | 13 | 0 | `dc17b1d44ad2` | Valid | active |
| `heygen-com/hyperframes/media-use` | `skills/media-use` | 140 | 38 | `0b3cdce13520` | Valid | active |

Full hashes, license URLs and dependency metadata are in `catalog.json`.

### Script-bearing entries

Thirteen entries contain scripts:

```text
anthropics/skills/webapp-testing          1
anthropics/skills/mcp-builder             4
anthropics/skills/skill-creator           9
anthropics/skills/pdf                     8
anthropics/skills/docx                   59
anthropics/skills/pptx                   56
anthropics/skills/xlsx                   51
anthropics/skills/web-artifacts-builder   3
openai/skills/skill-creator               3
openai/skills/speech                      1
openai/skills/transcribe                  1
heygen-com/hyperframes/hyperframes       15
heygen-com/hyperframes/media-use          38
```

Each is recorded with `containsScripts: true`, the count, and a known concern. None were executed or security-reviewed.

### Entries that execute or install external CLIs

Even where a skill contains no bundled scripts, its instructions may require an external CLI:

- `agent-browser`: installs and runs `agent-browser`.
- `agent-desktop`: runs `agent-desktop` and requires OS accessibility permissions.
- `playwright-cli`: installs/invokes Playwright CLI and browser binaries.
- HyperFrames skills: run `npx hyperframes` and may send an optional usage note.
- `media-use`: may contact HeyGen and download third-party media.

These are recorded as dependencies and known concerns. They are not security-reviewed.

## 4. Excluded candidate

| Candidate | Reason |
| --- | --- |
| `anthropics/skills/claude-api` | Upstream frontmatter description measured **1,068 characters**, exceeding the Agent Skills 1024-character limit. Excluded from the published catalog rather than silently normalized. |

The schema supports `compatibility.frontmatterValid: false`, but the initial curated catalog chooses not to publish a non-compliant entry.

## 5. External catalog verification

| Source | URL | HTTP | Size | Format check | Default |
| --- | --- | ---: | ---: | --- | --- |
| RTL Terminal Skills | `raw.githubusercontent.com/mirbehnam/RtlTerminal-Skills/main/catalog.json` | 200 | Catalog | Native schema | Enabled |
| Agentic Awesome Skills | `raw.githubusercontent.com/sickn33/agentic-awesome-skills/main/data/catalog.json` | 200 | 2,949,225 bytes | `skills[]`, 3,355 entries, manifest schema 2.0.0 | Disabled |
| Agent Skill Exchange | `raw.githubusercontent.com/agentskillexchange/skills/main/skills.json` | 200 | 2,327,291 bytes | `skills[]`, version 2.0, 3,355 entries | Disabled |
| Tech Leads Club | No accepted static catalog URL | — | — | Plugin marketplace is not a skill catalog | Disabled |
| VoltAgent Awesome Agent Skills | `raw.githubusercontent.com/VoltAgent/awesome-agent-skills/main/README.md` | 200 | 252,856 bytes | Markdown list | Disabled |

The two large catalogs report 3,355 entries each. They were **not merged** or assumed identical. Source identity and upstream resolution remain separate.

Tech Leads Club is intentionally adapter-less. Its repository, license and plugin marketplace were reachable, but no stable public machine-readable skill catalog was accepted as verified. Do not add a URL until one is published and tested.

## 6. License audit

| Scope | Result |
| --- | --- |
| Anthropic skills | Apache-2.0 per-skill `LICENSE.txt` |
| OpenAI skills | Apache-2.0 per-skill `LICENSE.txt` |
| Vercel agent-browser | Apache-2.0 repository `LICENSE` |
| Vercel agent-desktop | Apache-2.0 repository `LICENSE` |
| Microsoft playwright-cli | Apache-2.0 repository `LICENSE` |
| HeyGen hyperframes | Apache-2.0 repository `LICENSE` |
| This repository | MIT for code and original metadata |

The catalog's MIT license does not relicense upstream skills. License URLs are pinned to each source commit.

## 7. Compatibility audit

- Every published `SKILL.md` follows the Agent Skills name/path rule.
- All selected descriptions are within the 1024-character limit.
- `claude-api` was excluded because it is not.
- No skill was executed in an agent.
- Anthropic entries record `claude-code` as **compatible by publisher intent**, not verified.
- OpenAI entries record `openai-codex` as **compatible by publisher intent**, not verified.
- No `verified` agent status exists.
- Platform metadata exists for `agent-desktop` (Windows, Linux, macOS) based on upstream claims; it was not runtime-tested.
- Empty environment arrays mean "not assessed", not "incompatible".

## 8. Dependency audit

Dependencies were derived from the pinned `SKILL.md` and file inventory. Examples:

- Anthropic `mcp-builder`: `python-package/anthropic >=0.39.0`, `python-package/mcp >=1.1.0` from `scripts/requirements.txt`.
- Anthropic PDF: `pypdf`, `pdfplumber`, `reportlab`, optional `pandas` and Poppler.
- DOCX/PPTX/XLSX: Python, Node.js, `docx`/`pptxgenjs`, LibreOffice, Poppler; XLSX also `openpyxl`, `pandas`, `markitdown`.
- OpenAI speech/transcribe: `openai` Python package and `OPENAI_API_KEY`.
- Browser/desktop/HyperFrames: external CLIs, network targets, FFmpeg/FFprobe where stated.
- No version constraint was invented.
- No dependency was installed.
- `registryId` remains `null` for every dependency because the RTL Terminal Tool Registry contract was not verified.

## 9. Security audit

| Question | Answer |
| --- | --- |
| Any security review? | No |
| Any malware scan? | No |
| Any dependency audit? | No |
| Any script execution? | No |
| Any publisher identity verification? | No |
| Any verified agent compatibility? | No |
| Scripts disclosed? | Yes, with counts and concerns |
| Network/services disclosed? | Yes, where evident |
| Elevated permissions disclosed? | Yes, for `agent-desktop` |
| Reviews tied to revisions? | Yes, when present; none present |
| Safe/trusted claims? | None |

`reviewStatus` is `not-reviewed` for all 24 entries. `knownConcerns: []` is not a safety claim.

## 10. Reproducibility

Verified with:

```bash
npm run validate
npm test
npm run check:upstream -- --strict --concurrency 4
npm run check:sources -- --strict
```

Result on 2026-12-09:

- offline validation: pass;
- tests: 17 pass;
- pinned upstream entry points and license URLs: 24/24 pass;
- external sources: 3 healthy, 1 self healthy after publication, 1 skipped by design;
- network failures: none at audit time.

## 11. Limitations

1. Verification is a snapshot. Upstream objects can be deleted or made private.
2. Pinned checks do not prove that a skill is safe or useful.
3. Frontmatter validation is structural, not semantic.
4. Dependency metadata is documentation-derived, not runtime-tested.
5. OpenAI's source repository is deprecated; its entries will age.
6. Tech Leads Club cannot be integrated until it publishes a stable catalog contract.
7. Large external catalogs may contain unverified or malicious entries. They are disabled by default and must not be trusted wholesale.
8. The catalog is curated and incomplete by design.
9. License declarations are not legal advice.

## 12. Maintenance

Run the scheduled **Catalog health** workflow or locally:

```bash
npm run check:upstream
npm run check:sources
```

A failure does not authorize automatic removal. Investigate whether:

- the pinned object disappeared;
- the upstream content or hash changed (it should not at a fixed commit);
- the license URL moved;
- the external source changed format or became unavailable;
- the source now requires authentication.

Update the catalog only after verifying the new revision and its license. Keep the prior last-known-good catalog in consumers.
