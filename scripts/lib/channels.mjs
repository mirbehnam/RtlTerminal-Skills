import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";

export function channelConfig(root) {
  const file = path.join(root, "catalog-channel.json");
  if (!fs.existsSync(file)) return null; // Isolated fixtures and historical bundles.
  const config = JSON.parse(fs.readFileSync(file, "utf8"));
  if (config.schemaVersion !== 1 || !["main", "catalog-v2"].includes(config.branch) ||
      config.currentBranch !== "catalog-v2" || config.legacySnapshot !== "compat/0.7.0/snapshot.json") {
    throw new Error("Invalid catalog publication channel.");
  }
  return config;
}

export function channelErrors(root) {
  try {
    const config = channelConfig(root);
    if (!config) return [];
    const snapshot = JSON.parse(fs.readFileSync(path.join(root, "snapshot.json"), "utf8"));
    if (snapshot.base.kind === "branch" && snapshot.base.ref !== config.branch)
      return ["Snapshot locator does not match the publication channel."];
    if (config.branch !== "main") return [];
    const baseline = JSON.parse(fs.readFileSync(path.join(root, config.legacySnapshot), "utf8"));
    const errors = [];
    for (const file of baseline.files) {
      const bytes = fs.readFileSync(path.join(root, file.path));
      const digest = "sha256:" + crypto.createHash("sha256").update(bytes).digest("hex");
      if (digest !== file.sha256 || bytes.length !== file.bytes)
        errors.push(`Frozen legacy distribution changed: ${file.path}. Publish content to catalog-v2 instead.`);
    }
    if (JSON.stringify(snapshot) !== JSON.stringify(baseline)) errors.push("Frozen legacy snapshot changed.");
    return errors;
  } catch (error) { return [error.message]; }
}
