# Skill audit — 2026-12-19

## Decisions

- Suspend `lukas-hinterleitner-visual-app-skills`: native Android uses links such as `references/capture-loop.md -> ../../../shared/references/capture-loop.md`, outside the installable skill root. The configured React Native path was also renamed. Neither entry is published. Preserve review history; re-enable only after a self-contained upstream directory is verified and the configured paths are corrected. Do not follow external links or copy only SKILL.md.
- Suspend `hugohe3-ppt-master`: live discovery rejects its current skill tree with `Skill contains more than 500 files`. No published entry is affected. Re-enable only after a bounded packaging/installation review; do not silently enlarge its source budget.
- Admit `jayrha/agent-skills/sql-schema-designer` in Full Stack, category databases: six-file MIT tree at `090f63b7598402117263a52e55f7d0cd3b1404a9`. Reviewed scope is schema design guidance; live database mutation and optional validator execution are excluded.
- Admit `ianinspire/agent-skills2/ffmpeg` in Video Creator and C++ production, category video-multimedia: 45-file MIT tree at `92c327e525da69c9ad3812fd223a1770e977c2e3`. Full manifest retained. Static scanner supports 34 text files; 11 extensionless scripts were separately retrieved and inspected for imports/process/network surfaces. Reviewed scope is instruction guidance with preinstalled local FFmpeg/FFprobe, not runtime certification of those scripts. Online acquisition, uploads, external vision and bundled-script execution are excluded.
- Retain all previously published entries. The initial inventory has 153 active and five deprecated entries; no identical full-tree hashes and no inactive pack members were found. Existing deprecated OpenAI entries preserve installed identity. Similar names across publishers are not sufficient evidence for deletion. Godot packs remain separate and Phaser stays outside Godot.
- PR #19 (`09c9fac`) contains review data, not ready-to-install content: 295 records including 82 blocked, 135 approved and 78 superseded. Android formatting, Unity license matching and missing independent local evidence remain blockers; do not merge/promote its contents wholesale. Existing queue history and approvals are preserved.

## Research and rejected alternatives

- [kajisho5/ffmpeg-skill](https://github.com/kajisho5/ffmpeg-skill/tree/5d393606f424cab70e7591fac494b26305f8cd51): the nested skill contains only SKILL.md and requires `../../scripts` and other root resources. Reject direct directory installation under the current contract; do not publish an incomplete copy. Prefer the self-contained ianinspire directory.
- [Vercel check/update design](https://github.com/vercel-labs/skills/blob/main/docs/commands.md): separate checking from applying updates, track source/content and protect modified installations. The new reference planner and client handoff retain that separation without adding a dependency on this CLI.
- [OWASP Agent Security](https://cheatsheetseries.owasp.org/cheatsheets/AI_Agent_Security_Cheat_Sheet.html#10-third-party-agent-skills): reviewed immutable content, inventory, update review and runtime resource restrictions inform the update contract.
- [Red Hat: Agent Skills security](https://developers.redhat.com/articles/2026/03/10/agent-skills-explore-security-threats-and-controls) and [138K-file packaging study](https://arxiv.org/abs/2608.08453): packaging, routing and supporting resources matter; popularity does not replace full-tree/license and local-mode evidence. No automated reputation-based deletion is introduced.

## Validation boundaries

Quick live entrypoint check: 158/158 healthy. This is not a full-tree or runtime audit. A forced bounded discovery pass checked ten sources and generated 27 blocked proposals, detecting the PPT file-budget failure. Further source-specific checks and their outcomes are recorded below. New admissions undergo fresh full upstream verification during promotion. No unreviewed update is applied to an installed skill; the separate client updater remains to be implemented using [the handoff](SKILL-UPDATES-CLIENT-HANDOFF.md).

Additional deterministic exclusion: suspend `callstackincubator-agent-skills` (only configured path `skills/react-native-best-practices`): retrieval exceeds its 1,048,576-byte per-file bound. No published entry is affected. Preserve source/queue history and re-enable only after a bounded packaging review.

## Final source outcomes

Unauthenticated checks initially hit the GitHub API limit; remaining source checks were retried with existing Git authentication kept only in process memory. Network failures alone caused no removal.

| Source | Outcome | Evidence / boundary |
| --- | --- | --- |
| anthropic-official | checked | Forced bounded pass; 0 proposals; 0 failures |
| openai-official | checked | Forced bounded pass; 0 proposals; 0 failures |
| vercel-agent-browser | checked | Forced bounded pass; 0 proposals; 0 failures |
| vercel-agent-desktop | checked | Forced bounded pass; 5 proposals; 0 failures |
| microsoft-playwright-cli | checked | Forced bounded pass; 0 proposals; 0 failures |
| heygen-hyperframes | checked | Forced bounded pass; 10 proposals; 0 failures |
| el4cteo-blender-skills | checked | Forced bounded pass; 12 proposals; 0 failures |
| janestreet-agent-skills | checked | Forced bounded pass; 0 proposals; 0 failures |
| hugohe3-ppt-master | suspended | Over 500 files |
| erkamyaman-rust-anything | completed | Bounded live source check completed |
| wshobson-agents | checked | Forced bounded pass; 0 proposals; 0 failures |
| jayrha-agent-skills | completed | Bounded live source check completed |
| heydamir-unslop | completed | Bounded live source check completed |
| ibelick-skills | completed | Bounded live source check completed |
| gamedev-skills-awesome-gamedev-agent-skills | completed | Bounded live source check completed |
| unity-technologies-skills | completed | Bounded live source check completed |
| timelapsetech-mediaskills | completed | Bounded live source check completed |
| android-skills | completed | Bounded live source check completed |
| flutter-skills | completed | Bounded live source check completed |
| callstackincubator-agent-skills | suspended | Over 1,048,576 bytes per file |
| semgrep-skills | completed | Bounded live source check completed |
| j4flmao-agent-skills | completed | Bounded live source check completed |
| agmmnn-desktop-feel | completed | Bounded live source check completed |
| omansour-local-voice-skill | completed | Bounded live source check completed |
| xiongxianfei-skillsmith | completed | Bounded live source check completed |
| testland-qa | completed | Bounded live source check completed |
| netresearch-security-audit-skill | completed | Bounded live source check completed |
| lukas-hinterleitner-visual-app-skills | suspended | External-root symlinks and renamed path |
| expo-skills | completed | Bounded live source check completed |
| skydoves-compose-performance-skills | completed | Bounded live source check completed |
| microsoft-winui-gallery | completed | Bounded live source check completed |
| nextlevelbuilder-ui-ux-pro-max | completed | Bounded live source check completed |
| jame581-godot-prompter | partial | Bounded rotation: 16/59 skill paths selected |
| ciembor-agent-rules-books | completed | Bounded live source check completed |
| kangarooking-cangjie-skill | completed | Bounded live source check completed |
| petergpt-cpp-3d-styles | revision-unchanged | git ls-remote main = 839fc738a85513fc7bd14fb36076029e3d6ac89f; full reread cancelled; prior reviewed pin retained |
| conectlens-lenserfight-video | completed | Bounded live source check completed |
| rtl-terminal-native-video | completed | Bounded live source check completed |
| ianinspire-agent-skills2 | completed | Bounded live source check completed |

Final local checks: 135 offline tests passed; Snapshot and publication channel verified; deterministic bundle built (160 entries, 23 packs); promotion replay has zero promotions, zero errors and no changes. All 158 previous catalog entries remain byte-equivalent as JSON objects, all previous candidate IDs remain, and all prior approvals are unchanged. Legacy distribution on origin/main matches the frozen baseline. No client code was modified, no release was published, and GitHub workflow re-execution awaits publication.
