# Client agent: helper-only dependency installation

Implement this in `mirbehnam/RtlTerminal`; this catalog change does not modify application code.

- Installing a pack installs skill files. Keep required runtimes visible, but permit installing the files even when a prerequisite is missing. Report that prerequisite and block execution that needs it.
- Only locally reviewed, explicitly allowlisted helper capabilities may offer installation: FFmpeg/FFprobe, Python, Node.js and similarly scoped CLI utilities. Require user consent for the exact package/scope. Remote metadata, a `system-tool/` prefix, an available WinGet package or a command-line executable must not grant installation eligibility.
- Full applications, engines, IDEs, suites, large SDKs and model downloads are user-managed: Godot, Blender, Unity, Unreal, Android Studio, Visual Studio, LibreOffice, etc. Show detection/version status, “Install manually” and an official information link; do not download them, invoke their installers or provide an automatic-install action. Godot and Blender are already `Manual` in the inspected registry; LibreOffice currently has a WinGet path and needs this restriction.
- Review `ToolRegistry`, `SkillPackDependencies.CanInstall/Describe/InstallAsync`, `ToolInstallationService` and individual/pack install UI paths. Enforce the same local eligibility policy at the final execution boundary, not just by hiding a button. Explicitly reviewed CLI-package installs must not become a back door for application installers.
- Preserve dependency IDs, required/optional meaning, detection, integrity and security checks. `localMode.localDependencies` is a required-capability list, not blanket permission to install every item. Missing or unknown eligibility defaults to manual.
- Offline tests: a missing Godot/Blender/LibreOffice cannot produce or execute an install plan through any path; helper installs still work after consent; unknown or forged metadata stays manual; skill-files-only pack installation succeeds with clear missing-runtime status. Preserve existing installs and client compatibility.

Godot Game Development on `catalog-v2` excludes both Phaser skills. Keep Godot Prompter separate. The frozen legacy feed is unchanged; refresh the current channel to see the corrected pack.
