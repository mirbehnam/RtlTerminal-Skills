import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

export const ROOT = path.resolve(fileURLToPath(new URL("../..", import.meta.url)));

export const DATA_FILES = {
  catalog: "catalog.json",
  localReviews: "local-reviews.json",
  categories: "categories.json",
  sources: "sources.json",
  packs: "packs.json",
  discoverySources: "discovery-sources.json",
  candidates: "discovery/candidates.json",
  snapshot: "snapshot.json"
};

export const SCHEMA_FILES = {
  catalog: "schemas/catalog.schema.json",
  categories: "schemas/categories.schema.json",
  sources: "schemas/sources.schema.json",
  packs: "schemas/packs.schema.json",
  discoverySources: "schemas/discovery-sources.schema.json",
  candidates: "schemas/candidates.schema.json",
  snapshot: "schemas/snapshot.schema.json"
};

export const JSON_FORMAT_FILES = [
  ...Object.values(DATA_FILES),
  ...Object.values(SCHEMA_FILES),
  "package.json"
];

export function readText(root, relativePath) {
  return fs.readFileSync(path.join(root, relativePath), "utf8");
}

export function readJson(root, relativePath) {
  const text = readText(root, relativePath);
  return { text, data: JSON.parse(text) };
}

export function loadDocuments(root = ROOT) {
  const documents = {};
  const texts = {};
  const issues = [];

  for (const [key, relativePath] of Object.entries(DATA_FILES)) {
    try {
      const { text, data } = readJson(root, relativePath);
      documents[key] = data;
      texts[key] = text;
    } catch (error) {
      issues.push({
        severity: "error",
        code: "json.invalid",
        file: relativePath,
        message: error instanceof Error ? error.message : String(error)
      });
    }
  }

  return { documents, texts, issues };
}

const environmentOrder = new Map([
  ["windows", 0],
  ["wsl", 1],
  ["linux", 2],
  ["macos", 3]
]);

function byString(a, b) {
  return a.localeCompare(b, "en");
}

function sortDependencies(dependencies) {
  if (!dependencies) return;
  dependencies.required?.sort((a, b) => byString(a.id, b.id));
  dependencies.optional?.sort((a, b) => byString(a.id, b.id));
}

function normalizeSkill(skill) {
  skill.tags?.sort(byString);
  sortDependencies(skill.dependencies);
  skill.compatibility?.agents?.sort((a, b) => byString(a.id, b.id));
  skill.compatibility?.environments?.sort(
    (a, b) => (environmentOrder.get(a.id) ?? 99) - (environmentOrder.get(b.id) ?? 99)
  );
  skill.security?.externalServices?.sort(byString);
  return skill;
}

export function normalizeDocuments(documents) {
  const normalized = structuredClone(documents);

  if (normalized.catalog?.skills) {
    normalized.catalog.skills.sort((a, b) => byString(a.id, b.id));
    normalized.catalog.skills.forEach(normalizeSkill);
  }

  if (normalized.categories?.categories) {
    normalized.categories.categories.sort(
      (a, b) => (a.order ?? 999) - (b.order ?? 999) || byString(a.id, b.id)
    );
    for (const category of normalized.categories.categories) {
      category.aliases?.sort(byString);
    }
  }

  if (normalized.sources?.sources) {
    normalized.sources.sources.sort(
      (a, b) => (a.priority ?? 1001) - (b.priority ?? 1001) || byString(a.id, b.id)
    );
  }

  if (normalized.packs?.packs) {
    normalized.packs.packs.sort(
      (a, b) => (a.order ?? 999) - (b.order ?? 999) || byString(a.id, b.id)
    );
  }

  if (normalized.discoverySources?.sources) {
    normalized.discoverySources.sources.sort(
      (a, b) => (a.priority ?? 1001) - (b.priority ?? 1001) || byString(a.id, b.id)
    );
  }

  if (normalized.candidates?.candidates) {
    normalized.candidates.candidates.sort((a, b) => byString(a.candidateId, b.candidateId));
  }

  if (normalized.snapshot?.files) {
    normalized.snapshot.files.sort((a, b) => byString(a.path, b.path));
  }

  return normalized;
}

export function canonicalJson(data) {
  return `${JSON.stringify(data, null, 2)}\n`;
}

export function isCanonical(text, data) {
  return text === canonicalJson(normalizeDocuments(data));
}

export function listFiles(root = ROOT) {
  return {
    documents: Object.fromEntries(
      Object.entries(DATA_FILES).map(([key, file]) => [key, path.join(root, file)])
    ),
    schemas: Object.fromEntries(
      Object.entries(SCHEMA_FILES).map(([key, file]) => [key, path.join(root, file)])
    )
  };
}
