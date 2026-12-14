# RTL Terminal agent handoff

Add client support for the proposed `cpp-video-animation-production` pack. Catalog work is staged on `fix/publish-cpp-video-pack` in `mirbehnam/RtlTerminal-Skills`; do not publish it yet.

- `SkillIntegrity.Manifest` currently rejects inventories above 2,048 entries, including during catalog loading. The pinned `petergpt/cpp-3d-styles/code-to-video-cpp` inventory has 3,870 files / 46,387,316 bytes; its largest file is 2,228,224 bytes. Support a bounded 4,000-entry inventory. This source's catalog retrieval budget is 60,000,000 bytes total / 3,000,000 bytes per file. Preserve existing limits for unrelated sources and snapshot transport.
- Check download, installation, progress, cancellation, inventory persistence and pack dependency handling for this size. Keep path, hash, license, local-profile and security gates intact. Never omit upstream assets to fit the old limit.
- The pack should appear first under default ordering (`order: 1`, `featured: true`); preserve explicit user sorting and the two separate Godot packs.
- Required workflow tools include C++20 clang++, Python 3, Bash, FFmpeg and FFprobe; Git is used for manual source acquisition. g++ / Visual Studio compatibility needs verification. Installing skill files must not execute build commands or install tools automatically. Preserve the excluded upstream cloud-review requirement and report unavailable review honestly.
- Test a valid 3,870-entry manifest, overflow, byte limits, tampering, unsafe paths and existing catalogs. Keep tests deterministic and offline.
- Coordinate publication: older clients reject the new manifest even when merely loading the catalog. Keep their current feed working; establish a tested rollout/compatibility path before merging this pack into the public catalog. Do not change server/IP/API configuration as part of this work.

Deliver the client patch, test results and a brief catalog-publication handoff.
