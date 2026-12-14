# Free Local Mode

UI/UX Pro Max profiles scope operations to packaged references, supplied assets and the local Python text search. Hosted fonts, generation providers and sibling-only automation are excluded where applicable. Software Engineering Books uses the existing agent and packaged instructions. Godot Prompter profiles disclose user-managed engines and SDKs, with separate bounds for optional add-ons, exports and networking. See [pack coverage](PACK-COVERAGE.md).

This catalog describes a restricted workflow for a specific upstream revision. It distributes no modified skill, runtime or network sandbox. A consumer that cannot enforce the profile must decline the operation. An existing subscription, trial balance or saved login does not make an operation free.

## Consumer contract

### Dependency installation scope

Required local capabilities remain disclosed even when the user must install them manually. `localMode.localDependencies` is not an unrestricted software-install list. Full applications and engines such as Godot, Blender, Unity and LibreOffice are user-managed prerequisites; a pack may install its skill files without installing those applications. Consumers may offer only locally allowlisted helper-tool installation, such as FFmpeg/FFprobe, Python and Node.js, with consent for the actual package and scope. Unknown capabilities default to manual. Enforce eligibility in the execution path as well as the UI; do not trust remote metadata or a package-manager mapping to authorize it. See the [client-agent handoff](TOOL-INSTALLATION-CLIENT-HANDOFF.md).

1. Verify the snapshot, schema, pinned commit, entry point and complete tree as described in [the specification](CATALOG-SPECIFICATION.md). Only use active entries with a verified local profile and acceptable security evidence. Treat missing fields, unknown pricing and unverified revisions as unavailable.
2. Use `npm run --silent local:plan -- heygen-com/hyperframes/media-use` in a validated checkout to see the scoped plan. This command prints JSON and never installs software. Use `localMode.localDependencies` to determine required local capabilities, then apply the helper-only installation eligibility policy above. Required full applications remain manual. Upstream `dependencies`, `security.externalServices` and excluded features remain visible for disclosure. They can describe services that the local workflow never needs.
3. Separate user-approved downloads of free dependencies, models and browsers from execution. Preload them before exposing project data. Use a fresh home and profile with no credentials, inherited provider settings, project environment files or authenticated browser sessions. Never prompt for tokens, sign-in, credit purchase or payment.
4. Enforce an outbound network deny rule covering the host process and all descendants during execution. Allow only necessary local IPC and loopback endpoints under the user's control. Do not allow local relays to contact hosted providers. Reject remote assets, unapproved tools and instructions outside the operation list, including beacons in upstream instructions. Do not rewrite those instructions on disk.
5. On a missing binary, exhausted cache, unavailable model or failed local command, stop. A paid or remote retry, including one made with an existing credential, violates the policy.

## Admission

| Pricing | Decision |
| --- | --- |
| `free` | Allow only the reviewed local operation. Free provider accounts still fail the independence test. |
| `hybrid` | Require an independent local operation, explicit excluded features, offline configuration and affirmative checks for account, API key, automatic transmission and paid fallback. |
| `paid` | Block publication of the active proposal. |
| `unknown` | Keep unavailable until the exact revision has evidence. |

The four risk flags describe the scoped operation. A false value does not describe the unrestricted upstream defaults. A null value means no assurance. An inactive catalog record or superseded proposal never becomes installable through a pricing label.

## HyperFrames review

The reviewed source trees correspond to [CLI 0.10.26](https://github.com/heygen-com/hyperframes/blob/f2aa3c60e2860f37228a0c7b0405189e52304f60/packages/cli/package.json) and [CLI 0.10.36](https://github.com/heygen-com/hyperframes/blob/18d67e145a3e8f28a039adb074d2030055fda88a/packages/cli/package.json). Match each skill to its evidence commit. An arbitrary newer binary has no inherited approval. Use a trusted preinstalled build, Node.js 22.19 or newer, and only the extra tools listed by its profile.

Before starting any reviewed command, use an empty home and config directory. Set `HYPERFRAMES_CONFIG_DIR` to that directory. Set `HYPERFRAMES_NO_TELEMETRY=1`, `DO_NOT_TRACK=1`, `HYPERFRAMES_NO_UPDATE_CHECK=1` and `HYPERFRAMES_NO_OPTIONAL_INSTALL=1`. Decline usage notes. Do not run `events`, `feedback`, automatic installation, the floating plugin launcher or unrestricted `npx`. See [the CLI manual](https://github.com/heygen-com/hyperframes/blob/f2aa3c60e2860f37228a0c7b0405189e52304f60/docs/packages/cli.mdx), [telemetry opt-outs](https://github.com/heygen-com/hyperframes/blob/f2aa3c60e2860f37228a0c7b0405189e52304f60/packages/cli/src/media-use/lib/telemetry-opt-out.mjs) and [update checks](https://github.com/heygen-com/hyperframes/blob/f2aa3c60e2860f37228a0c7b0405189e52304f60/packages/cli/src/utils/updateCheck.ts).

| Skill | Verified scope or reason for blocking |
| --- | --- |
| hyperframes and hyperframes-cli | Local HTML authoring, linting and rendering as listed per profile. Preload Chromium, FFmpeg, ffprobe, runtime and assets for render. No cloud renderer, upload or publishing. |
| hyperframes-registry | Cached keyword search only. Seed a reviewed free manifest cache separately. No installation, model refresh or feedback at runtime. |
| media-use | Bundled sound effects and local cache only. Use the command below. No generation, hosted search, HeyGen credits, voice or avatar providers. |
| slideshow and remotion-to-hyperframes | Local slide markup and conversion from supplied frames. No online sharing or execution of imported installers. |
| figma | Blocked. The documented import needs a [Figma token](https://github.com/heygen-com/hyperframes/blob/18d67e145a3e8f28a039adb074d2030055fda88a/skills/figma/SKILL.md#L12-L16). Local playback after import does not satisfy admission. |
| reverse-any-video and style-sampling | Blocked. [Reverse](https://github.com/heygen-com/hyperframes/blob/18d67e145a3e8f28a039adb074d2030055fda88a/skills/reverse-any-video/SKILL.md) and [style templates](https://github.com/heygen-com/hyperframes/blob/18d67e145a3e8f28a039adb074d2030055fda88a/skills/style-sampling/SKILL.md) require Pro checks. |

After applying isolation and configuration, the reviewed media operation is

```sh
hyperframes media-use resolve --type sfx --intent "door slam" --local-only
```

Accept plain search words only. Do not allow user-supplied flags, URLs or provider overrides. The [provider guide](https://github.com/heygen-com/hyperframes/blob/f2aa3c60e2860f37228a0c7b0405189e52304f60/skills/media-use/references/setup-providers.md#L87-L89) documents this flag. The [resolver](https://github.com/heygen-com/hyperframes/blob/f2aa3c60e2860f37228a0c7b0405189e52304f60/packages/cli/src/media-use/resolve.mjs#L486-L522) forwards it to the [provider dispatch loop](https://github.com/heygen-com/hyperframes/blob/f2aa3c60e2860f37228a0c7b0405189e52304f60/packages/cli/src/media-use/lib/registry.mjs#L199-L209). The [authentication setup](https://github.com/heygen-com/hyperframes/blob/f2aa3c60e2860f37228a0c7b0405189e52304f60/packages/cli/src/auth/media-environment.ts#L20-L42) can refresh a saved login before dispatch. The flag alone does not prevent this.

For both reviewed revisions the isolated, inspected `runProviders` function had SHA-256 `f28b448ba04befbfc951beb5668aabc27cde3b0da22cedd2d7abbca0c63b0e83` from its export through the closing brace with LF separators. With in-memory provider doubles it skipped the paid provider on local success, local miss, remote-only input and forced remote selection. A control without local mode reached the double. This checks dispatch logic. No live paid requests or whole-CLI network certification were performed.

## Maintaining the ledger

1. Inspect the exact entry point, scripts, referenced documentation, executable code and fallback order. Record a scoped operation and its installation subset in [local-reviews.json](../local-reviews.json). Include concrete source paths and a finding. Reviewers must check disclosures independently of the submitted queue.
2. Bind the review to ID, repository, path, commit and SHA-256 tree. Use a separate record if another revision needs different settings. The target checkout controls this ledger. Discovery invalidates its cache on ledger changes. An unreviewed tree is blocked even if its description claims offline support.
3. Run `npm run local:review -- --write` to refresh queue assessments after ledger edits. This does not approve proposals. Existing security blockers, rejections and historical decisions are retained. For new evidence on a published skill, update its profile, catalog version and snapshot in the same change. Remove any unsafe active entry from packs and mark it for review.
4. Run `npm run check` and `npm run snapshot:check`. Single and batch publication still perform license, scan, revision and upstream checks. A security downgrade remains possible without granting active admission. Test with both reachable and unavailable local providers. Keep network and billing doubles isolated from real credentials.
