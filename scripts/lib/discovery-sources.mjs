import path from "node:path";
import { readJson } from "./repository.mjs";

export function loadDiscoverySources(root) {
  const { data, text } = readJson(root, "discovery-sources.json");
  return { ...data, _text: text, _path: "discovery-sources.json" };
}

export function normalizePrefix(value) {
  return String(value || "").replace(/^\/+/, "").replace(/\/+$/, "");
}

export function isPathAllowed(source, skillPath) {
  const candidate = normalizePrefix(skillPath);
  if (!candidate) return false;
  const allowed = (source.allowedPaths || []).map(normalizePrefix);
  if (allowed.length > 0 && !allowed.some((prefix) => candidate === prefix || candidate.startsWith(`${prefix}/`))) {
    return false;
  }
  const excluded = (source.excludePaths || []).map(normalizePrefix);
  if (excluded.some((prefix) => candidate === prefix || candidate.startsWith(`${prefix}/`))) {
    return false;
  }
  return true;
}

export function effectiveLimits(source, policy) {
  return {
    timeoutMs: source.limits?.timeoutMs ?? policy.timeoutMs ?? 20000,
    maxFiles: source.limits?.maxFiles ?? policy.maxFilesPerSource ?? 250,
    maxFileBytes: source.limits?.maxFileBytes ?? policy.maxFileBytes ?? 1024 * 1024,
    maxTotalBytes: source.limits?.maxTotalBytes ?? policy.maxTotalBytesPerSource ?? 16 * 1024 * 1024,
    concurrency: source.limits?.concurrency ?? policy.concurrency ?? 4,
    maxSkills: source.discovery?.maxSkills ?? policy.maxSkillsPerSource ?? 50
  };
}

export function validateDiscoverySources(document) {
  const errors = [];
  if (!document || typeof document !== "object") return ["discovery-sources.json must be an object."];
  if (document.schemaVersion !== 1) errors.push("schemaVersion must be 1.");
  if (!Array.isArray(document.sources) || document.sources.length === 0) {
    errors.push("sources must be a non-empty array.");
    return errors;
  }
  const ids = new Set();
  const priorities = new Set();
  for (const source of document.sources) {
    if (!source.id || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(source.id)) {
      errors.push(`Invalid discovery source id: ${source.id}`);
    }
    if (ids.has(source.id)) errors.push(`Duplicate discovery source id: ${source.id}`);
    ids.add(source.id);
    if (priorities.has(source.priority)) errors.push(`Duplicate discovery priority: ${source.priority}`);
    priorities.add(source.priority);
    if (!source.repository?.startsWith("https://github.com/")) {
      errors.push(`Discovery source ${source.id} must use a GitHub HTTPS repository.`);
    }
    if (!source.ref || typeof source.ref !== "string") {
      errors.push(`Discovery source ${source.id} must declare a ref.`);
    }
    if (!Array.isArray(source.allowedPaths) || source.allowedPaths.length === 0) {
      errors.push(`Discovery source ${source.id} must declare allowedPaths.`);
    }
    if (!source.publisher?.id || !source.publisher?.name || !source.publisher?.url) {
      errors.push(`Discovery source ${source.id} must declare publisher id, name and url.`);
    }
    if (!source.catalog?.publisher || !source.catalog?.sourceSlug) {
      errors.push(`Discovery source ${source.id} must declare catalog publisher and sourceSlug.`);
    }
    if (source.discovery?.enabled !== true && source.discovery?.enabled !== false) {
      errors.push(`Discovery source ${source.id} must declare discovery.enabled as a boolean.`);
    }
    if (source.limits) {
      for (const field of ["timeoutMs", "maxFiles", "maxFileBytes", "maxTotalBytes", "concurrency"]) {
        if (source.limits[field] !== undefined && (!Number.isInteger(source.limits[field]) || source.limits[field] <= 0)) {
          errors.push(`Discovery source ${source.id} limits.${field} must be a positive integer.`);
        }
      }
    }
  }
  const sorted = [...document.sources].sort((a, b) => a.priority - b.priority);
  if (!sorted.every((source, index) => source.id === document.sources[index]?.id)) {
    errors.push("Discovery sources must be sorted by priority.");
  }
  return errors;
}

export function repositoryPathFromUrl(repository) {
  const match = String(repository || "").match(/^https:\/\/github\.com\/([^/]+)\/([^/]+?)(?:\.git)?\/?$/);
  if (!match) throw new Error(`Unsupported discovery repository: ${repository}`);
  return `${match[1]}/${match[2]}`;
}

export function discoverySourceLabel(source) {
  return `${source.id} (${path.basename(source.repository)})`;
}
