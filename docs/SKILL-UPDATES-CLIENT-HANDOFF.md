# Skill updates: client agent handoff

Implement in the separate RtlTerminal application. This catalog change does not implement a client updater.

## Feed and reference contract

Use the existing validated `catalog-v2` Snapshot and immutable source pins. No new HTTP endpoint, distribution schema or update feed is needed. Keep legacy `main` frozen. Never install from Discovery, a branch head, a candidate, or an arbitrary upstream latest revision.

`scripts/lib/skill-updates.mjs` exports the read-only reference `planSkillUpdates(installed, catalog)`. Its tests are interoperability examples. Adapt C# inventory names to camelCase: `installationId`, `skillId`, `sourceIdentity`, `revision`, `contentId`, `verification`. The last value is a **fresh full disk verification** result (`verified`, `modified`, `missing`, `unverified`), not the existing inventory's descriptive Verification string. Validate catalog schemas, Snapshot and local profiles before calling it.

States: `current`, `available` (different tree), `metadata-only` (same tree, different commit), `blocked` (inactive/unreviewed), `unresolved` (missing entry or changed source identity), `local-conflict` (disk not verified). Never match by display name. Source/path migrations require separate review. Metadata-only changes still require license/profile review and confirmation; do not silently relabel installed provenance.

## Client implementation

- Extend existing hourly maintenance to check updates without changing installed files. Show cached results offline, with last check time and a stale indicator. Add Update selected/Update all eligible actions to Updates. Show installed/target revisions, file additions/removals/changes, license/profile/dependency changes and all affected agents/scopes. Confirmation approves that exact plan.
- Reuse validated `SkillCatalogService`, manifest verification and install transport. Add a dedicated update transaction; do not implement uninstall followed by install. Recheck ownership, old full manifest, extra files, links and confirmed catalog identity immediately before publication. Stop if catalog/target changed after confirmation. Never overwrite local changes or adopt unmanaged files.
- Group by canonical physical destination and ownership; update shared destinations once, with consent covering every owner, then update all associated records. Separate destinations have separate outcomes; group updates are not an all-or-nothing transaction.
- Download into a sibling staging directory, verify all bytes/paths/license notices and existing source-specific limits (C++ 4,000 entries / 60,000,000 bytes). No install hooks, skill scripts, dependency installers or large application installation as an update side effect.
- Keep a durable transaction journal and verified old-tree backup. Publish with directory renames and an atomic inventory replacement under the existing process/file locks. Before commit, cancellation/error restores the old files and inventory; after commit report success. On restart recover only journal-owned verified trees; ambiguous/edited trees require review. Keep one previous verified revision for an explicit rollback action; use the same ownership/edited-file protections.
- Keep absent/deprecated skills installed and mark their state. Changed dependencies only change readiness; tool installation remains a separate explicit action. Do not hot-reload an active agent session: apply changes between sessions and tell the user to reload its skills.

## Required client tests

Current/changed/commit-only revisions; changed source identity; missing/deprecated/unreviewed entries; modified/missing/extra local files; invalid hashes, symlinks and size limits; download/cancellation failures; failure at every rename/inventory-save boundary; crash recovery; rollback; concurrent operations; shared physical destinations; independent User/Project scopes; stale confirmation; offline cache. Verify no original files or inventory are lost and no tools are installed automatically. Run existing Skills/pack/UI regressions and localized UI checks.

References: [Vercel check/update commands](https://github.com/vercel-labs/skills/blob/main/docs/commands.md), [OWASP reviewed immutable skills and update drift](https://cheatsheetseries.owasp.org/cheatsheets/AI_Agent_Security_Cheat_Sheet.html#10-third-party-agent-skills).
