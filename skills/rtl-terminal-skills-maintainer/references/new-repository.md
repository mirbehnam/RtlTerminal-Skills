# Bootstrap an independent catalog or fork

## Resolve the destination

This mode creates the repository the user requested; it does not turn the original catalog into that project. Determine the local destination, GitHub owner/name, public/private visibility, requested source repositories/paths and whether the user wants a fork or an independent catalog. Infer the owner from a confirmed account/context when possible. Ask once for unresolved identity/visibility or a meaningful fork-versus-independent ambiguity. Do not guess public visibility or overwrite an existing destination.

The default interpretation of a new repository **with a specified source set** is a separately owned catalog. A publisher repository containing newly authored `SKILL.md` content is a different product; clarify if the wording could reasonably mean that instead.

## Prepare before external creation

1. Inspect the current template checkout and its license. Work in a new directory outside the original checkout; keep the original worktree, remote, channel files and consumer endpoints unchanged. Read the actual current template code rather than depending on these examples remaining complete.
2. For an independent catalog, copy/archive the reviewed template revision without its `.git`, secrets, installed dependencies, build artifacts or local runtime state. Retain the MIT license and attribution for reused code. Initialize a new Git history and destination remote. Do not push template branch history into an unrelated existing repository. For an explicitly requested fork, use the provider's fork operation, keep attribution/history and confirm the new fork's remote; do not claim independent ownership of upstream code.
3. Configure the new project's identity and publishing model. A fresh catalog without legacy clients does not need the original owner's frozen `main`, old `compat/` baselines or a two-channel migration by default. Choose a simple content branch and adapt the template's channel implementation and tests to that decision. Preserve path/integrity/license/security gates while replacing project-specific identities and assumptions.
4. Replace inherited production data with the requested source set. Retain reusable schemas, categories and tooling where suitable; build new Discovery configuration, candidates, local-review evidence and content from actual source inspection. Do not ship the original catalog's curated entries, approvals, scan reports, cached state or repository statistics as evidence for the new project. Keep necessary template attribution separate from current catalog data.
5. Review and admit eligible skills, then construct the requested packs. A source may be valid for discovery yet have no admissible skills. If no valid initial snapshot can be produced under the current schemas, deliver a clearly marked scaffold/review queue and explain the blocker; do not fabricate seed skills or weaken gates just to publish something.

## Template identity audit

The current template is **not a generic scaffold that can be made independent by changing `origin`**. Search and update the applicable references in the new checkout:

- `package.json` identity/homepage/repository; `catalog.json` identity, maintainer and repository; self-source identity, catalog URLs, documentation, refresh and verification metadata in `sources.json`.
- Schema `$id` values, Snapshot repository/base locator, channel configuration, freeze checks and legacy baselines. Only the original repository must keep its original consumer feed frozen; do not disable its guard while building a new project.
- Identity checks in `scripts/lib/validation.mjs`, branch/locator rules in `scripts/lib/channels.mjs` and `scripts/check-channel.mjs`, source readers, statistics publication, documentation and tests. Preserve interoperable format IDs only where the consumer protocol requires them; do not globally replace every matching string.
- Workflow checkout/base/automation branches, default-branch assumptions, permissions, cache keys, source endpoints, statistics publishing target, optional App configuration and references to the original owner. Keep Actions pinned and permissions scoped. Do not copy secrets or assume they exist in the new account.
- Generated catalog/review/statistics evidence and public feed examples. Verify self-source URLs target the new repository and that original project URLs remain only where attribution or genuine upstream dependencies justify them.

An independent repository must pass its **adapted** validator and tests with its new identity. Do not delete identity or security tests merely because they expose copied template assumptions. Validate a compatible client integration or provide the consumer configuration needed for the new feed; do not assert the existing RTL Terminal app automatically discovers an arbitrary new repository.

## Create, push and verify

Prepare the local change and initial validation before creating the external repository. When creation is authorized and all required destination details are known, use the available GitHub connector, or `gh repo create <owner>/<name> --public|--private` with the single agreed visibility flag. Check authentication without displaying tokens. Check whether the destination already exists and reuse only if it is the user's intended repository; otherwise stop at that conflict instead of replacing its content.

Create the destination once, set its remote, commit and push the intended branch, then establish only the branch/feed structure actually configured. Keep initial workflows from writing to the original repository. A fork's inherited Actions/secrets and public/private policies may require user/account setup; report concrete provider restrictions without inventing success. Creating the repository does not authorize unrelated organization settings or paid services.

Run offline checks, source review, upstream verification and a local bundle; inspect real CI after pushing. For a newly published feed, resolve its own repository/branch to one immutable commit, fetch the Snapshot and distribution files from that same commit, verify sizes/hashes/aggregate identity and pack references. For private repositories, state the client's authentication requirement; do not claim unauthenticated public consumption works.

Use the bundled inspector with an explicit identity after configuring the new checkout:

```text
node <installed-skill>/scripts/repo-status.mjs --repo <new-checkout> --expected-repository https://github.com/<owner>/<name>
```

This reports a format-compatible checkout; it does not perform template customization or certify the new validator. Finish with the actual repository/branch/PR/feed URLs, admitted and blocked source results, checks performed and any remaining client/account setup. Do not require the user to manually redo completed preparation.
