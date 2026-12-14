import { readJson } from "./repository.mjs";
import { isPathAllowed } from "./discovery-sources.mjs";

// Only the maintainer's checked-out configuration can increase retrieval bounds.
// Candidate metadata and its manifest never choose their own verification limits.
export function verificationLimits(root, skill) {
  const defaults = { concurrency: 4, maxFiles: 2000, maxFileBytes: 2097152,
    maxTotalBytes: 67108864, timeoutMs: 20000 };
  const { data } = readJson(root, "discovery-sources.json");
  const source = data.sources.find((entry) => entry.repository === skill.source.repository &&
    isPathAllowed(entry, skill.source.path));
  // Preserve existing bounds unless a maintainer explicitly configured a larger tree.
  if (!source || !(source.limits?.maxFiles > defaults.maxFiles)) return defaults;
  return { ...defaults, ...source.limits };
}
