# RTL Terminal agent handoff

Use the new catalog channel for updated clients; keep older clients unchanged.

Also apply the [helper-only dependency installation policy](TOOL-INSTALLATION-CLIENT-HANDOFF.md); full applications and engines remain user-managed.

- Resolve `catalog-v2` once using `https://api.github.com/repos/mirbehnam/RtlTerminal-Skills/commits/catalog-v2`, then fetch `snapshot.json` and every listed file from that exact commit under `https://raw.githubusercontent.com/mirbehnam/RtlTerminal-Skills/<commit>/`. Accept `snapshot.base.ref == "catalog-v2"` for this configured channel. Keep repository/locator allowlists, schema checks, all hashes and last-known-good caching. Isolate cache validators by channel; never mix files across commits or feeds.
- The existing `main/snapshot.json` and its distribution remain frozen at catalog `0.7.0` for old clients. The new feed is `https://raw.githubusercontent.com/mirbehnam/RtlTerminal-Skills/catalog-v2/snapshot.json`. No server/IP/API change is needed.
- `SkillIntegrity.Manifest` currently caps inventories at 2,048 entries, including catalog loading. Support at most 4,000 entries. The C++ skill has 3,870 files / 46,387,316 bytes; largest file 2,228,224 bytes. Bound this skill to 60,000,000 bytes total / 3,000,000 per file, preserving other source and transport limits. Keep path, hash, license and security gates.
- Check download, installation, cancellation, progress and inventory persistence. Show pack `cpp-video-animation-production` first under default ordering (`order: 1`, `featured: true`), preserving user sorting and separate Godot packs.
- Tools: C++20 clang++, Python 3, Bash, FFmpeg/FFprobe; Git for manual acquisition. g++/Visual Studio builds are unverified. Never execute metadata or install tools automatically. The upstream cloud picture/sound reviewer remains outside local mode and must be reported unverified when unavailable.
- Offline tests: old client feed still loads unchanged; new channel resolves one immutable commit; valid 3,870-entry install; count/byte overflow, tampering and unsafe paths rejected; caches remain isolated. Deliver the patch and test results. Do not redirect old clients to the new feed.
