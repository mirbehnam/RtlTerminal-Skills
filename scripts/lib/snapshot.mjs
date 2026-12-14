import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { DATA_FILES, SCHEMA_FILES, readJson, canonicalJson } from "./repository.mjs";
import { channelConfig } from "./channels.mjs";

export function buildSnapshot(root, options = {}) {
  const catalog = readJson(root, "catalog.json").data;
  const distributionFiles = [
    DATA_FILES.catalog,
    DATA_FILES.categories,
    DATA_FILES.sources,
    DATA_FILES.packs,
    ...Object.values(SCHEMA_FILES)
  ].sort((a, b) => a.localeCompare(b, "en"));

  const files = distributionFiles.map((relativePath) => {
    const buffer = fs.readFileSync(path.join(root, relativePath));
    return {
      path: relativePath,
      bytes: buffer.byteLength,
      sha256: `sha256:${crypto.createHash("sha256").update(buffer).digest("hex")}`
    };
  });

  const contentId = `sha256:${crypto
    .createHash("sha256")
    .update(files.map((file) => `${file.path}\t${file.sha256}\n`).join(""))
    .digest("hex")}`;

  const base = options.base ?? {
    kind: "branch",
    repository: catalog.repository,
    ref: channelConfig(root)?.branch ?? "main",
    commit: null
  };
  const snapshot = {
    $schema: "./schemas/snapshot.schema.json",
    schemaVersion: 2,
    snapshotVersion: catalog.catalogVersion,
    catalogId: catalog.id,
    catalogVersion: catalog.catalogVersion,
    catalogUpdatedAt: catalog.updatedAt,
    base,
    algorithm: "sha256-files-v1",
    files,
    contentId
  };

  return { snapshot, output: canonicalJson(snapshot), files, contentId };
}

export function writeSnapshot(root, options = {}) {
  const result = buildSnapshot(root, options);
  fs.writeFileSync(path.join(root, "snapshot.json"), result.output, "utf8");
  return result;
}
