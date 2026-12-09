#!/usr/bin/env node
import fs from "node:fs";
import path from "node:path";
import { ROOT, readJson, canonicalJson, loadDocuments, normalizeDocuments } from "./lib/repository.mjs";
import { loadSchemas, validateDocuments, validateRepository } from "./lib/validation.mjs";
import { loadCandidateFile, writeCandidateFile, validateCandidateFile } from "./lib/candidates.mjs";
import { writeSnapshot } from "./lib/snapshot.mjs";

function parseArgs(argv) {
  const options = { candidate: null, category: null, version: null, write: false, notes: null, date: null };
  for (let index = 0; index < argv.length; index += 1) {
    const arg = argv[index];
    if (arg === "--candidate") options.candidate = argv[++index];
    else if (arg === "--category") options.category = argv[++index];
    else if (arg === "--version") options.version = argv[++index];
    else if (arg === "--notes") options.notes = argv[++index];
    else if (arg === "--date") options.date = argv[++index];
    else if (arg === "--write") options.write = true;
    else throw new Error(`Unknown argument: ${arg}`);
  }
  return options;
}

function bumpVersion(version, kind) {
  const match = String(version).match(/^(\d+)\.(\d+)\.(\d+)$/);
  if (!match) throw new Error(`Current catalog version is not simple semver: ${version}`);
  let [, major, minor, patch] = match.map(Number);
  if (kind === "minor") {
    minor += 1;
    patch = 0;
  } else {
    patch += 1;
  }
  return `${major}.${minor}.${patch}`;
}

let options;
try {
  options = parseArgs(process.argv.slice(2));
} catch (error) {
  console.error(error.message);
  process.exit(2);
}
if (!options.candidate) {
  console.error("Usage: npm run candidate:promote -- --candidate <candidateId> [--category <id>] [--version <semver>] --write");
  process.exit(2);
}

const date = options.date || new Date().toISOString().slice(0, 10);
const candidateFile = loadCandidateFile(ROOT);
const candidate = candidateFile.candidates.find((entry) => entry.candidateId === options.candidate);
if (!candidate) {
  console.error(`Candidate not found: ${options.candidate}`);
  process.exit(1);
}
if (candidate.status !== "pending") {
  console.error(`Candidate must be pending, found: ${candidate.status}`);
  process.exit(1);
}
if (candidate.blockers.length > 0) {
  console.error("Blocked candidates cannot be promoted:");
  for (const blocker of candidate.blockers) console.error(`- ${blocker}`);
  process.exit(1);
}

const { data: catalog } = readJson(ROOT, "catalog.json");
const { data: categories } = readJson(ROOT, "categories.json");
const categoryIds = new Set(categories.categories.map((category) => category.id));
const skill = structuredClone(candidate.proposedSkill);
if (options.category) {
  if (!categoryIds.has(options.category)) {
    console.error(`Unknown category: ${options.category}`);
    process.exit(1);
  }
  skill.category = options.category;
}
if (!skill.category || !categoryIds.has(skill.category)) {
  console.error("A valid category is required. Pass --category <id>.");
  process.exit(1);
}
if (skill.status === "active") {
  if (skill.license?.verificationStatus !== "matched") {
    console.error("Candidate license text is not verified as matched.");
    process.exit(1);
  }
  if (skill.security?.automatedScan?.status !== "completed") {
    console.error("Candidate has no completed automated scan.");
    process.exit(1);
  }
}

const existingIndex = catalog.skills.findIndex((entry) => entry.id === skill.id);
const isNew = existingIndex === -1;
if (!isNew) {
  const existing = catalog.skills[existingIndex];
  if (existing.source.commit !== candidate.fromRevision) {
    console.error(
      `Catalog revision changed since discovery (${existing.source.commit} != ${candidate.fromRevision}); re-run discovery.`
    );
    process.exit(1);
  }
  skill.addedAt = existing.addedAt;
} else {
  skill.addedAt = skill.addedAt || date;
}
skill.updatedAt = date;
skill.featured = false;
if (skill.status === "active") skill.statusNotes = null;

const nextCatalog = structuredClone(catalog);
if (isNew) nextCatalog.skills.push(skill);
else nextCatalog.skills[existingIndex] = skill;
nextCatalog.catalogVersion = options.version || bumpVersion(catalog.catalogVersion, isNew ? "minor" : "patch");
nextCatalog.updatedAt = date;
nextCatalog.skills.sort((a, b) => a.id.localeCompare(b.id, "en"));

const nextCandidates = structuredClone(candidateFile);
const candidateRecord = nextCandidates.candidates.find((entry) => entry.candidateId === candidate.candidateId);
candidateRecord.status = "approved";
candidateRecord.approvedAt = date;
candidateRecord.updatedAt = date;
candidateRecord.reviewNotes = options.notes || `Promoted to catalog on ${date}.`;
candidateRecord.proposedSkill.category = skill.category;

const documents = loadDocuments(ROOT).documents;
const normalized = normalizeDocuments({
  ...documents,
  catalog: nextCatalog,
  candidates: nextCandidates,
  snapshot: undefined
});
const normalizedCatalog = normalized.catalog;
const normalizedCandidates = normalized.candidates;
const { schemas } = loadSchemas(ROOT);
const candidateErrors = validateCandidateFile(normalizedCandidates);
if (candidateErrors.length > 0) {
  console.error("Candidate file validation failed:");
  for (const error of candidateErrors) console.error(`- ${error}`);
  process.exit(1);
}
const inMemoryIssues = validateDocuments(
  { ...documents, catalog: normalizedCatalog, candidates: normalizedCandidates, snapshot: undefined },
  schemas,
  { packageVersion: normalizedCatalog.catalogVersion }
);
if (inMemoryIssues.length > 0) {
  console.error("Promotion would produce an invalid catalog:");
  for (const error of inMemoryIssues) console.error(`- [${error.code}] ${error.file}: ${error.message}`);
  process.exit(1);
}

if (!options.write) {
  console.log(`Dry run: would ${isNew ? "add" : "update"} ${skill.id} as catalog ${nextCatalog.catalogVersion}.`);
  process.exit(0);
}

const catalogPath = path.join(ROOT, "catalog.json");
const candidatesPath = path.join(ROOT, "discovery", "candidates.json");
const previousCatalog = fs.readFileSync(catalogPath, "utf8");
const previousCandidates = fs.readFileSync(candidatesPath, "utf8");
fs.writeFileSync(catalogPath, canonicalJson(normalizedCatalog), "utf8");
fs.writeFileSync(candidatesPath, canonicalJson(normalizedCandidates), "utf8");
writeSnapshot(ROOT);

const validation = validateRepository(ROOT);
if (!validation.ok) {
  fs.writeFileSync(catalogPath, previousCatalog, "utf8");
  fs.writeFileSync(candidatesPath, previousCandidates, "utf8");
  writeSnapshot(ROOT);
  console.error("Full repository validation failed after promotion; changes were rolled back.");
  for (const error of validation.errors) console.error(`- [${error.code}] ${error.file}: ${error.message}`);
  process.exit(1);
}

console.log(`Promoted ${skill.id} to catalog ${nextCatalog.catalogVersion}.`);
console.log("Review the diff, run npm run check, commit, and open a pull request.");
