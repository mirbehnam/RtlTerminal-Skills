# Provenance and reviewed scope

This is an independently authored Sculta integration adapter maintained in `mirbehnam/RtlTerminal-Skills`. It is not a mirror of the original root-level `SKILL.md`, and it does not bundle or modify the Sculta engine. The original remains available at its official source.

Reviewed official revision: `bdf85539a2b458ba50e2acd92ec8a15d3bbc048b` in [wrong-nebula/sculta](https://github.com/wrong-nebula/sculta/tree/bdf85539a2b458ba50e2acd92ec8a15d3bbc048b).

- [Original skill](https://github.com/wrong-nebula/sculta/blob/bdf85539a2b458ba50e2acd92ec8a15d3bbc048b/SKILL.md)
- [README and interface documentation](https://github.com/wrong-nebula/sculta/blob/bdf85539a2b458ba50e2acd92ec8a15d3bbc048b/README.md)
- [License](https://github.com/wrong-nebula/sculta/blob/bdf85539a2b458ba50e2acd92ec8a15d3bbc048b/LICENSE), [package declaration](https://github.com/wrong-nebula/sculta/blob/bdf85539a2b458ba50e2acd92ec8a15d3bbc048b/package.json), [Cargo declaration](https://github.com/wrong-nebula/sculta/blob/bdf85539a2b458ba50e2acd92ec8a15d3bbc048b/Cargo.toml)
- [Node CLI](https://github.com/wrong-nebula/sculta/blob/bdf85539a2b458ba50e2acd92ec8a15d3bbc048b/bin/sculta.mjs), [local WASM loader](https://github.com/wrong-nebula/sculta/blob/bdf85539a2b458ba50e2acd92ec8a15d3bbc048b/lib/index.mjs), [engine binding](https://github.com/wrong-nebula/sculta/blob/bdf85539a2b458ba50e2acd92ec8a15d3bbc048b/lib/edge.mjs)

The upstream package and Cargo manifests declare `GPL-3.0-or-later`; this adapter uses the same license and includes the official GPL text as `LICENSE.txt`. The repository-wide MIT license does not replace this directory's GPL grant or the engine's license. This is source/license evidence, not legal advice or a publisher identity certification.

The pinned source package reports `0.4.8-dev`. `engine-integrity.json` records the exact Node/WASM runtime files reviewed; neither a development version string nor a moving npm command proves those files are identical. Node.js 18+ is declared upstream; the recorded smoke test identifies the runtime actually used.

The CLI's local loader reads packaged WASM from disk. The reviewed CLI path reads local input, evaluates strict geometry and writes local outputs. The imported Blender bridge is only invoked for `.blend` exports; that format is excluded here. HTTP/MCP servers, installation scripts, cross-engine orchestration and cloud/edge routes were not granted local admission by this adapter. No automatic fallback, account, API key or media transmission is required for the admitted route.

Inspection and smoke results are recorded in `engine-integrity.json`. They verify the stated local operations only; they do not certify every Sculta feature, Windows/native builds, artistic output quality, Godot/Unity editor imports, animation or C++ renderer compatibility.
