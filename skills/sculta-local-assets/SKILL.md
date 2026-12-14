---
name: sculta-local-assets
description: "Generate and inspect local 3D props and scene meshes with Sculta for C++ video scenes, Godot or Unity projects. Use for parametric solids, GLB/OBJ/STL assets, strict geometry checks and PNG/SVG previews. This is an independently authored integration adapter for the official Sculta engine, not the upstream root-level skill or a game engine installer."
license: GPL-3.0-or-later
---

# Sculta local asset integration

Use the official Sculta engine to produce local geometry and reusable scene assets. This adapter is authored for RTL Terminal Skills; the engine and original skill remain at `wrong-nebula/sculta`. Read [references/upstream.md](references/upstream.md) for the pinned source, licensing, reviewed runtime and exclusions. The engine is not bundled with these instructions.

## Local preflight

The reviewed route is the Node.js/WASM CLI from the source revision and file hashes in [references/engine-integrity.json](references/engine-integrity.json). Use an already provisioned local copy and a compatible Node.js runtime; verify `node <sculta-home>/bin/sculta.mjs --version` and the recorded hashes before execution. The source package's development version is not proof that an identically named npm release or native binary contains the reviewed bytes.

If the runtime is missing or differs, report the prerequisite and stop execution until a reviewed local copy is supplied. Do not fetch a moving npm `latest`, pipe a download into a shell, install dependencies automatically, edit MCP configuration, contact cloud providers or start the optional HTTP server. The consumer must enforce a credential-free process with external egress denied. Downloading free dependencies is a separate user-authorized preparation step.

## Model and export

1. Establish the target application, required dimensions, unit, output format and new output directory. Work from a local design brief or user-provided assets. Start with a small static prop before a complex scene.
2. Write a `.sculta` input file. Use named parts and underscore-prefixed temporary cutters. Keep separate scene objects separate; do not boolean-merge objects just to export them together. Consult the pinned CLI's `spec` or `spec --topic scene` for supported syntax.
3. Use strict evaluation and `--scene` for multi-part exports. In a fresh directory, an example command is:

   ```text
   node <sculta-home>/bin/sculta.mjs eval --strict --scene --json --out prop.glb --render prop.png --draw prop.svg prop.sculta
   ```

   The CLI can overwrite outputs: check every destination is new before running. Set the unit explicitly, for example `units("mm")`; inspect scale and axis conventions when transferring the resulting asset.
4. Inspect the JSON result and every part's geometry invariants. Require success, watertight geometry and zero non-manifold defects for a strict solid. Stop and correct rejected geometry rather than silently switching to permissive mode. These checks do not establish artistic quality or complete collision/rigging suitability.
5. View the preview with the agent's existing image-reading capability if available and report what was actually examined. If image viewing is unavailable, mark visual inspection unverified. Retain the input, JSON observations and exported files; preserve existing user assets.

## Use the asset in a larger workflow

- **C++ video/animation:** supply GLB or OBJ geometry plus scale/material notes to the rendering code. Confirm that the specific renderer has a compatible importer; existing C++ scene recipes are not automatically compatible with arbitrary mesh files. Sculta produces geometry and previews, not a finished animated film or soundtrack.
- **Godot / Godot Prompter:** offer a GLB asset for an existing, user-managed Godot project. Check import scale, materials, transforms and any project-specific collision requirements. Do not install Godot or claim an editor import was tested unless it was.
- **Unity:** offer the format accepted by that project's existing importer. GLB support depends on the project's import tooling; do not assume it is built in or install an importer without authorization. Preserve the user-managed Unity installation.

The local profile covers CLI geometry, supported mesh exports and built-in previews. Blender `.blend` export, the HTTP server, cloud/edge deployment, cross-engine goal-planner integrations, rigging/animation engines and unreviewed native/npm releases are outside this adapter's reviewed route. Do not install full applications to unlock an excluded feature. Attribute the official engine and retain its GPL notices when distributing its code or binaries; do not present it as MIT software or claim ownership of upstream code.
