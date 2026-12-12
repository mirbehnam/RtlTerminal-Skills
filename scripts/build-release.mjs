#!/usr/bin/env node
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { ROOT, readJson, canonicalJson } from "./lib/repository.mjs";
import { validateRepository } from "./lib/validation.mjs";
import { buildSnapshot } from "./lib/snapshot.mjs";
import { packIconFiles } from "./lib/pack-icons.mjs";

function parseArgs(argv) {
  const options = { expectTag: null, baseCommit: null };
  for (let index = 0; index < argv.length; index += 1) {
    if (argv[index] === "--expect-tag") options.expectTag = argv[++index];
    else if (argv[index] === "--base-commit") options.baseCommit = argv[++index];
    else throw new Error(`Unknown argument: ${argv[index]}`);
  }
  return options;
}

let options;
try {
  options = parseArgs(process.argv.slice(2));
} catch (error) {
  console.error(error.message);
  process.exit(2);
}

const validation = validateRepository(ROOT);
if (!validation.ok) {
  console.error("Validation failed; refusing to build a release bundle.");
  for (const error of validation.errors) {
    console.error(`  [${error.code}] ${error.file}: ${error.message}`);
  }
  process.exit(1);
}

const { catalog, packs, snapshot } = validation.documents;
const iconFiles = packIconFiles(ROOT, packs.packs);
if (options.expectTag) {
  const tagVersion = options.expectTag.replace(/^v/, "");
  if (tagVersion !== catalog.catalogVersion) {
    console.error(`Release tag ${options.expectTag} does not match catalogVersion ${catalog.catalogVersion}.`);
    process.exit(1);
  }
}

const dist = path.join(ROOT, "dist");
fs.rmSync(dist, { recursive: true, force: true });
fs.mkdirSync(path.join(dist, "schemas"), { recursive: true });

const files = [
  "catalog.json",
  "categories.json",
  "sources.json",
  "packs.json",
  "snapshot.json",
  "schemas/catalog.schema.json",
  "schemas/categories.schema.json",
  "schemas/sources.schema.json",
  "schemas/packs.schema.json",
  "schemas/snapshot.schema.json",
  "schemas/discovery-sources.schema.json",
  "schemas/candidates.schema.json",
  "README.md",
  "LICENSE",
  ...iconFiles
];

for (const relativePath of files.sort()) {
  const source = path.join(ROOT, relativePath);
  const target = path.join(dist, relativePath);
  fs.mkdirSync(path.dirname(target), { recursive: true });
  fs.copyFileSync(source, target);
}

let releaseSnapshot = snapshot;
if (options.baseCommit) {
  const generated = buildSnapshot(ROOT, {
    base: {
      kind: "commit",
      repository: catalog.repository,
      ref: null,
      commit: options.baseCommit
    }
  });
  fs.writeFileSync(path.join(dist, "snapshot.json"), generated.output, "utf8");
  releaseSnapshot = generated.snapshot;
}

const checksums = [];
for (const relativePath of files.sort()) {
  const buffer = fs.readFileSync(path.join(dist, relativePath));
  checksums.push({
    path: relativePath,
    bytes: buffer.length,
    sha256: crypto.createHash("sha256").update(buffer).digest("hex")
  });
}

const manifest = {
  schemaVersion: 2,
  catalogId: catalog.id,
  catalogVersion: catalog.catalogVersion,
  packsVersion: packs.packsVersion,
  catalogUpdatedAt: catalog.updatedAt,
  snapshotVersion: releaseSnapshot.snapshotVersion,
  snapshotContentId: releaseSnapshot.contentId,
  snapshotBase: releaseSnapshot.base,
  skillCount: catalog.skills.length,
  packCount: packs.packs.length,
  files: checksums
};
fs.writeFileSync(path.join(dist, "manifest.json"), canonicalJson(manifest), "utf8");

const manifestBuffer = fs.readFileSync(path.join(dist, "manifest.json"));
const sums = [
  ...checksums.map((file) => `${file.sha256}  ${file.path}`),
  `${crypto.createHash("sha256").update(manifestBuffer).digest("hex")}  manifest.json`
].sort();
fs.writeFileSync(path.join(dist, "SHA256SUMS"), `${sums.join("\n")}\n`, "utf8");

console.log(`Built deterministic release bundle in dist/ for catalog ${catalog.catalogVersion}.`);
console.log(`${manifest.skillCount} skills, ${manifest.packCount} packs, ${checksums.length + 1} files plus SHA256SUMS.`);
