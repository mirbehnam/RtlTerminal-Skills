---
name: rtl-terminal-skills-maintainer
description: "Turn requests such as add this pack and push it or create a new skills catalog from these repositories into completed work. Maintain RTL Terminal Skills catalogs, onboard publisher sources, review skills, build and order packs, test and push changes, open authorized PRs, and bootstrap independent catalog repositories. Not for rendering videos or editing the RTL Terminal application."
license: MIT
---

# RTL Terminal Skills Maintainer

Turn the user's desired outcome into a working, validated repository change. Manage `mirbehnam/RtlTerminal-Skills`, or bootstrap an independent catalog in a separate directory when requested. A catalog entry describes pinned upstream content; it is not the installed skill itself. A proposed pack or Discovery source does not make a pack appear in clients.

## Accept requests in ordinary language

Users should not need candidate IDs, JSON fields, CLI flags or Git commands. Recognize requests such as:

- «با این لینک‌ها یک پک بساز، اول لیست بگذار و پوش کن.»
- «این ریپازیتوری را منبع کن و آپدیت اسکیل‌هایش را خودکار پیدا کن.»
- «یک مخزن جدید به نام من با این منابع بساز و روی گیت‌هاب قرار بده.»
- «این پک را آپدیت کن، تست بگیر و PR آن را مرج کن.»

For pack delivery or source onboarding, follow [references/delivery.md](references/delivery.md). For a new GitHub catalog or fork, follow [references/new-repository.md](references/new-repository.md). These are execution playbooks: carry out the requested work rather than giving the user a list of steps to perform.

Infer routine metadata from the supplied sources and checkout. Ask only for missing decisions that materially affect the result, such as the destination owner/name/visibility, an ambiguous skill selection or whether an existing repository should be reused. Group necessary questions and continue independent local preparation while waiting. Do not invent licenses, audit results or publication permission. State reasonable defaults briefly; do not ask the user to approve each mechanical step.

## Orient once

Find the user's checkout, read its applicable `AGENTS.md`, and inspect the working tree before changing branches. Do not assume the installed skill's directory is the checkout. Use the bundled, read-only overview:

```text
node <installed-skill>/scripts/repo-status.mjs --repo <checkout>
```

It reads local metadata, verifies distribution hashes and reports Git state without fetching, writing or running repository scripts. For an explicitly requested independent repository, supply `--expected-repository https://github.com/<owner>/<name>` after its identity is configured; the default scope remains the original repository. It does not replace full validation or upstream review. For a nonexistent destination, use the new-repository playbook instead of trying to inspect an absent checkout.

Use the checkout's `catalog-channel.json`, `package.json`, `TODO.md`, schemas and actual workflow definitions as current facts. Derive counts, versions, dates, source limits and candidate IDs from files; do not copy old chat numbers. Load only relevant repository documents: `docs/MAINTAINER-GUIDE.md`, `docs/CATALOG-SPECIFICATION.md`, `docs/DISCOVERY.md`, `docs/FREE-LOCAL-MODE.md`, `docs/INTEGRATION.md` and `docs/REPOSITORY-STATISTICS.md`. The publication-channel sections and live configuration supersede older examples mentioning `main` as the content target.

## Protect publication channels

The following legacy-channel rules describe the original RTL Terminal Skills repository. Inspect the target's actual policy for an independent catalog; do not impose the original owner's identity, frozen baseline, branch names or client endpoints on a new project.

- `main` serves the frozen legacy distribution. Its baseline is named by `catalog-channel.json`; `scripts/lib/channels.mjs` verifies it. Preserve its catalog, packs, categories, sources, Snapshot and distribution schemas exactly. A rebuild with new hashes is still an incompatible change.
- `catalog-v2` is the current content channel. Base content work and promotion PRs on that branch. Feature branch names differ from the **publication target**; pass the target to `scripts/check-channel.mjs --expected <target>`.
- Shared tooling/documentation can be maintained on either branch as requested; synchronize necessary fixes without merging current catalog data into the legacy channel. Consumer caches and immutable Snapshot downloads must remain isolated by channel.
- Old clients reject skill inventories above their supported entry count while loading the whole catalog. Check the consumer handoff and source budgets before publication; changing a producer download limit does not fix a client limit. Keep server/IP settings and the separate `RtlTerminal` application outside this task unless the user includes them.

## Choose the operation

Read [references/operations.md](references/operations.md) for commands, data locations and focused validation.

- **Add/update a skill:** verify the actual upstream path and license, run bounded source-specific Discovery, inspect the candidate and independent local-mode evidence, then use the existing promotion CLI. Keep upstream content intact. Match review evidence to repository, path, immutable commit and complete tree hash.
- **Add/reorder a pack:** publish every required member as its own active catalog entry first. Edit `packs.json`, not only a file under `docs/proposed-packs/`. Include licensed static artwork under `assets/packs/<pack-id>.svg`. Choose unique orders; preserve unrelated metadata, memberships and the two separate Godot packs.
- **Onboard a source:** distinguish an upstream publisher from a catalog registry; inspect the supplied paths and license, configure bounded Discovery, review the actual candidates and include the requested update policy. Follow through to promotion and pack creation if those outcomes were requested.
- **Create a repository:** prepare an isolated, self-owned catalog from the requested sources or create a fork when requested. Apply the new-repository identity and bootstrap checks before publishing; do not blindly copy the original catalog and frozen-channel settings.
- **Repair tests/automation:** reproduce the failure and fix its cause. Mutation tests use isolated deterministic fixtures, not production counts, candidate IDs or dates. Maintain review history, curated metadata, supersession, security downgrades and no-op replay behavior.
- **Maintain statistics:** the `data/repository-stats` feed has its own lifecycle. Stars, forks and timestamps must not bump content versions or change Snapshot identity.
- **Diagnose a missing pack:** follow the chain proposal → reviewed members → active catalog IDs → pack references/order/icon → matching Snapshot → merged publication branch → client channel/cache/compatibility. Report the first broken link with evidence.

## Admission and completion

Only independently verified free/local workflows may become active. Hybrid tools can expose a reviewed local subset while retaining cloud/paid disclosures. Optional API wording alone is not evidence: inspect scripts and fallback behavior. Unknown pricing, missing licenses, serious findings and stale reviews remain blocked. Never bypass a gate or omit upstream assets to fit a limit. Runtime isolation belongs to the consumer; static review is not whole-tool certification.

Read `package.json` before running commands; Windows may require `npm.cmd`. Preview mutations first, then write within the user's authorized scope. Do not infer publication authority from installing or invoking this skill, or from an old task's merge permission. When merge/publication is authorized, finish checks and inspect real CI for the exact head before merging; release tags require release authorization. No additional confirmation is needed for an action already authorized in the current task.

Update the living roadmap and relevant documents with observed results. Verify normalization, channel agreement, Snapshot integrity and the appropriate tests. For promotions, revalidate upstream and check repeat execution produces no content changes. Keep long-running commands tracked; after interruption, confirm child processes stopped before leaving, switching branches or restoring files.

Report briefly in the user's language: what changed, target channel, validation actually performed, remaining blockers, and whether changes are local, pushed, merged or released. Never describe a proposal, local commit, dry run or unperformed visual/runtime review as published or verified.
