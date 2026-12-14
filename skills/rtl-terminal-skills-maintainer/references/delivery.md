# Deliver packs and onboard sources

## Intake without making the user learn the schema

Translate the request into: target checkout/owner, pack title and purpose, supplied repositories or skill paths, ordering, source update policy and requested stopping point. Derive stable IDs, category suggestions and publisher metadata from evidence. Use the existing compatible channel for an existing catalog. If order is unspecified, append using the next free order; if the user requests first place, use order 1 and shift existing orders without changing memberships. Preserve an existing pack ID when updating it.

Treat the user's verbs separately:

| Request | Authorized outcome |
| --- | --- |
| Build/add/fix | Complete and verify local changes |
| Push / پوش کن | Also commit logically and push the working branch to the requested existing remote |
| Open a PR | Also create/update the PR targeting the correct publication branch |
| Merge / مرج کن | Also inspect exact-head CI and merge once checks pass |
| Create a GitHub repository | Also create the specified repository once owner/name/visibility are resolved |
| Release | Publish a release only when requested, not merely because a local bundle was built |

A push alone does not mean users see the pack in the live catalog. Explain that distinction in the result. If the user asks for live publication but specifies a conflicting stopping point, ask one focused question; do not silently merge or stop at a proposal. Reuse authorization already given for this task.

## Build a requested pack end to end

1. Inspect the working tree and channel configuration. Fetch remote state if remote work is requested, then use an isolated feature branch/worktree based on the content channel without overwriting local work. Discover GitHub tools or an authenticated `gh` CLI as available; do not require a particular connector or expose credentials.
2. Resolve each requested capability to actual skill entrypoints at the supplied repositories. Reuse an existing active entry only if it represents the requested capability and its reviewed revision. For broad repositories, inspect their real layout; ask about materially different alternatives instead of importing everything. Report missing skills rather than inventing upstream paths. If authoring missing native skills is within the request, write and validate them, then review their published immutable revision before catalog admission.
3. Configure missing publishers in `discovery-sources.json`: canonical repository, allowed/excluded paths, branch/ref, verified license scope, unique priority, reasonable retrieval limits and update policy. This is different from registering an external catalog in `sources.json`. Follow the configured reviewed scope; do not broaden it without reason.
4. Run source-specific Discovery, inspect the complete trees/licenses/security scans and pin independent local workflow evidence. Promote only requested eligible members with the existing CLI. See [operations.md](operations.md); a batch input file does not exclude other root-queue candidates. Keep blocked items with reasons. Do not present a pack missing required members as completed; an optional subset needs the user's agreement if it changes the requested outcome.
5. Add or update the real `packs.json` entry: stable ID, requested title, accurate description, category, licensed icon, unique order, featured setting, audience, active member IDs and honest tool/dependency notes. Preserve memberships elsewhere. Add the corresponding static SVG and attribution; proposals alone are not publication. Update the pack version, and any catalog version not already advanced by promotion, according to existing versioning rules.
6. Normalize, rebuild Snapshot, run the channel gate, full offline checks and relevant upstream verification, and build the local bundle if distribution changed. Replay promotion where applicable. Add meaningful regression coverage when behavior changes; do not create tests tied to transient production counts. Update the roadmap and necessary docs.
7. Honor the requested stopping point. For push, inspect staged paths and diff, commit, and push the feature branch with its upstream set. Reuse an existing PR for that branch/base if present. For merge, verify CI on the exact current head; fix real failures and recheck before merging. Do not force-push, bypass gates or change repository settings to obtain green checks. After publishing, verify the live channel's immutable Snapshot and all requested pack members, and check the legacy feed remains intact.

If authentication or a required upstream check prevents completion, leave a tested local result and report the exact blocked external action. A transient failure is not permission to disable validation. Do not fabricate a pushed branch URL, PR, merge or live catalog result.

## Add a publisher without a pack

If only source registration is requested, stop after a validated configuration change and controlled Discovery run, plus the requested commit/push/PR steps. Candidate detection does not grant catalog admission. If the user also wants automatic updates, wire the configured source into the existing incremental workflow; keep pinned license, security, local-mode and maintainer decisions in that flow. Do not introduce a separate scheduler or backend just to add a source.

## Example request interpretation

«از repo A و repo B یک پک انیمیشن بساز و اول بگذار و پوش کن» means inspect A/B, resolve actual skills, review/admit them, create the first-position pack, validate and push a feature branch. It does not mean edit only a proposal file or merge without authorization. Re-running the same request should update/reuse the pack, source entries, branch/PR and stable identities instead of duplicating them.
