#!/usr/bin/env node
import fs from "node:fs";
import path from "node:path";
import { ROOT, readJson, canonicalJson, loadDocuments, normalizeDocuments } from "./lib/repository.mjs";
import { loadSchemas, validateDocuments, validateRepository } from "./lib/validation.mjs";
import { loadCandidateFile, writeCandidateFile, validateCandidateFile } from "./lib/candidates.mjs";
import { writeSnapshot } from "./lib/snapshot.mjs";
import { readSkillSnapshot } from "./lib/skill-source.mjs";
import { scanSkill, hasBlockingFindings } from "./lib/security-scan.mjs";
import { verifyLicenseText } from "./lib/license.mjs";
import { sourceIdFromRepository } from "./lib/identity.mjs";

function parseArgs(argv) {
  const options = {
    candidate: null,
    category: null,
    version: null,
    write: false,
    notes: null,
    date: null,
    root: ROOT,
    verifyUpstream: true
  };
  for (let index = 0; index < argv.length; index += 1) {
    const arg = argv[index];
    if (arg === "--candidate") options.candidate = argv[++index];
    else if (arg === "--category") options.category = argv[++index];
    else if (arg === "--version") options.version = argv[++index];
    else if (arg === "--notes") options.notes = argv[++index];
    else if (arg === "--date") options.date = argv[++index];
    else if (arg === "--root") options.root = path.resolve(argv[++index]);
    else if (arg === "--skip-upstream-verify") options.verifyUpstream = false;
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

function compareSemver(a, b) {
  const pa = String(a).split(".").map(Number);
  const pb = String(b).split(".").map(Number);
  for (let index = 0; index < 3; index += 1) {
    if ((pa[index] || 0) > (pb[index] || 0)) return 1;
    if ((pa[index] || 0) < (pb[index] || 0)) return -1;
  }
  return 0;
}

function atomicWrite(file, text) {
  const temp = `${file}.tmp-${process.pid}-${Date.now()}`;
  fs.writeFileSync(temp, text, "utf8");
  fs.renameSync(temp, file);
}

function fail(message) {
  console.error(message);
  process.exit(1);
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
const root = options.root;
const candidateFile = loadCandidateFile(root);
const candidate = candidateFile.candidates.find((entry) => entry.candidateId === options.candidate);
if (!candidate) fail(`Candidate not found: ${options.candidate}`);
if (candidate.status !== "pending") fail(`Candidate must be pending, found: ${candidate.status}`);
if (candidate.blockers.length > 0) {
  console.error("Blocked candidates cannot be promoted:");
  for (const blocker of candidate.blockers) console.error(`- ${blocker}`);
  process.exit(1);
}
if (candidate.supersededBy) fail(`Candidate was superseded by ${candidate.supersededBy}.`);
if (candidate.sourceId !== sourceIdFromRepository(candidate.source?.repository)) {
  fail("Candidate source identity does not match its repository.");
}
if (candidate.source?.path !== candidate.sourcePath) fail("Candidate source path is inconsistent.");
if (candidate.proposedSkill?.source?.path !== candidate.sourcePath) fail("Proposed skill path is inconsistent.");
if (candidate.proposedSkill?.source?.commit !== candidate.toRevision) fail("Proposed skill revision is inconsistent.");
if (candidate.proposedSkill?.identity?.logicalId !== candidate.logicalId) fail("Proposed skill logical identity is inconsistent.");

const { data: catalog } = readJson(root, "catalog.json");
const { data: categories } = readJson(root, "categories.json");
const categoryIds = new Set(categories.categories.map((category) => category.id));
const skill = structuredClone(candidate.proposedSkill);
if (options.category) {
  if (!categoryIds.has(options.category)) fail(`Unknown category: ${options.category}`);
  skill.category = options.category;
}
if (!skill.category || !categoryIds.has(skill.category)) {
  fail("A valid category is required. Pass --category <id>.");
}
if (skill.status === "active") {
  if (skill.license?.verificationStatus !== "matched") fail("Candidate license text is not verified as matched.");
  if (skill.license?.verifiedCommit !== candidate.toRevision) fail("Candidate license evidence is for a different revision.");
  if (skill.security?.automatedScan?.status !== "completed") fail("Candidate has no completed automated scan.");
  if (skill.security?.automatedScan?.commit !== candidate.toRevision) fail("Candidate scan is for a different revision.");
  if (hasBlockingFindings(skill.security?.automatedScan?.summary)) fail("Candidate has high or critical scan findings.");
}

const existingIndex = catalog.skills.findIndex((entry) => entry.id === skill.id);
const isNew = existingIndex === -1;
if (!isNew) {
  const existing = catalog.skills[existingIndex];
  if (existing.source.repository !== skill.source.repository || existing.source.path !== skill.source.path) {
    fail("Existing catalog entry has a different source identity; refusing to overwrite it.");
  }
  if (existing.source.commit !== candidate.fromRevision) {
    fail(`Catalog revision changed since discovery (${existing.source.commit} != ${candidate.fromRevision}); re-run discovery.`);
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
if (compareSemver(nextCatalog.catalogVersion, catalog.catalogVersion) <= 0) {
  fail("New catalog version must be greater than the current version.");
}
nextCatalog.updatedAt = date;
nextCatalog.skills.sort((a, b) => a.id.localeCompare(b.id, "en"));

const nextCandidates = structuredClone(candidateFile);
const candidateRecord = nextCandidates.candidates.find((entry) => entry.candidateId === candidate.candidateId);
candidateRecord.status = "approved";
candidateRecord.approvedAt = date;
candidateRecord.updatedAt = date;
candidateRecord.reviewNotes = options.notes || `Promoted to catalog on ${date}.`;
candidateRecord.reviewHistory = Array.isArray(candidateRecord.reviewHistory) ? candidateRecord.reviewHistory : [];
candidateRecord.reviewHistory.push({ at: date, reason: "Promoted to catalog." });
candidateRecord.proposedSkill.category = skill.category;

if (options.verifyUpstream) {
  try {
    const snapshot = await readSkillSnapshot({
      repository: skill.source.repository,
      commit: candidate.toRevision,
      path: candidate.sourcePath,
      entryPoint: "SKILL.md",
      limits: { concurrency: 4, maxFiles: 2000, maxFileBytes: 2 * 1024 * 1024, maxTotalBytes: 64 * 1024 * 1024, timeoutMs: 20000 },
      licensePath: skill.license.path,
      licenseScope: skill.license.path?.startsWith(`${candidate.sourcePath}/`) ? "skill-directory" : "repository-root"
    });
    if (snapshot.integrity.contentId !== skill.source.integrity?.contentId) {
      fail("Upstream content no longer matches the candidate content ID.");
    }
    if (snapshot.integrity.entryPointHash !== skill.source.contentHash) {
      fail("Upstream entry point no longer matches the candidate hash.");
    }
    if (!snapshot.license) fail("Upstream license file is no longer available.");
    const licenseCheck = verifyLicenseText({
      declaredSpdx: skill.license.spdx,
      text: snapshot.license.text,
      path: snapshot.license.path
    });
    if (licenseCheck.status !== "matched") fail("Upstream license text no longer matches the candidate license.");
    const scan = scanSkill({ entryPointText: snapshot.entryPointText, textFiles: snapshot.textFiles });
    if (hasBlockingFindings(scan.summary)) fail("Fresh static scan found high or critical findings.");
    if (scan.rulesVersion !== skill.security.automatedScan.rulesVersion) {
      fail("Scanner rules changed since discovery; re-run discovery before promotion.");
    }
  } catch (error) {
    fail(`Upstream verification failed: ${error instanceof Error ? error.message : String(error)}`);
  }
}

const documents = loadDocuments(root).documents;
const normalized = normalizeDocuments({
  ...documents,
  catalog: nextCatalog,
  candidates: nextCandidates,
  snapshot: undefined
});
const normalizedCatalog = normalized.catalog;
const normalizedCandidates = normalized.candidates;
const { schemas } = loadSchemas(root);
const candidateErrors = validateCandidateFile(normalizedCandidates);
if (candidateErrors.length > 0) {
  console.error("Candidate file validation failed:");
  for (const error of candidateErrors) console.error(`- ${error}`);
  process.exit(1);
}
const inMemoryIssues = validateDocuments(
  { ...documents, catalog: normalizedCatalog, candidates: normalizedCandidates, snapshot: undefined },
  schemas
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

const catalogPath = path.join(root, "catalog.json");
const candidatesPath = path.join(root, "discovery", "candidates.json");
const snapshotPath = path.join(root, "snapshot.json");
const previous = {
  catalog: fs.readFileSync(catalogPath, "utf8"),
  candidates: fs.readFileSync(candidatesPath, "utf8"),
  snapshot: fs.existsSync(snapshotPath) ? fs.readFileSync(snapshotPath, "utf8") : null
};

try {
  atomicWrite(catalogPath, canonicalJson(normalizedCatalog));
  atomicWrite(candidatesPath, canonicalJson(normalizedCandidates));
  writeSnapshot(root);
  if (process.env.RTL_PROMOTION_TEST_FAIL === "after-write") {
    throw new Error("Simulated promotion failure after file writes.");
  }
  const validation = validateRepository(root);
  if (!validation.ok) {
    throw new Error(
      `Full repository validation failed after promotion: ${validation.errors.map((error) => `[${error.code}] ${error.file}: ${error.message}`).join("; ")}`
    );
  }
} catch (error) {
  try {
    fs.writeFileSync(catalogPath, previous.catalog, "utf8");
    fs.writeFileSync(candidatesPath, previous.candidates, "utf8");
    if (previous.snapshot === null) fs.rmSync(snapshotPath, { force: true });
    else fs.writeFileSync(snapshotPath, previous.snapshot, "utf8");
  } catch (rollbackError) {
    console.error("Rollback failed; manual recovery is required.");
    console.error(rollbackError instanceof Error ? rollbackError.message : String(rollbackError));
  }
  console.error(error instanceof Error ? error.message : String(error));
  process.exit(1);
}

console.log(`Promoted ${skill.id} to catalog ${nextCatalog.catalogVersion}.`);
console.log("Review the diff, run npm run check, commit, and open a pull request.");
