#!/usr/bin/env node
import { isDeepStrictEqual } from "node:util";
import fs from "node:fs";
import path from "node:path";
import { ROOT, readJson, canonicalJson, loadDocuments, normalizeDocuments } from "./lib/repository.mjs";
import { loadSchemas, validateDocuments, validateRepository } from "./lib/validation.mjs";
import {
  loadCandidateFile,
  writeCandidateFile,
  validateCandidateFile,
  sortCandidates
} from "./lib/candidates.mjs";
import { writeSnapshot } from "./lib/snapshot.mjs";
import { readSkillSnapshot } from "./lib/skill-source.mjs";
import { scanSkill, hasBlockingFindings } from "./lib/security-scan.mjs";
import { verifyLicenseText } from "./lib/license.mjs";
import { sourceIdFromRepository } from "./lib/identity.mjs";
import { suggestCategory } from "./lib/category-suggest.mjs";
import { parseSemver, compareSemver, bumpVersion } from "./lib/semver.mjs";

function parseArgs(argv) {
  const options = {
    root: ROOT,
    sourceCandidates: null,
    write: false,
    date: null,
    max: 20,
    verifyUpstream: true,
    json: false,
    output: null,
    report: null
  };
  for (let index = 0; index < argv.length; index += 1) {
    const arg = argv[index];
    if (arg === "--root") options.root = path.resolve(argv[++index]);
    else if (arg === "--source-candidates") options.sourceCandidates = path.resolve(argv[++index]);
    else if (arg === "--write") options.write = true;
    else if (arg === "--dry-run") options.write = false;
    else if (arg === "--date") options.date = argv[++index];
    else if (arg === "--max") options.max = Number(argv[++index]);
    else if (arg === "--skip-upstream-verify") {
      if (process.env.RTL_PROMOTION_TEST_MODE !== "1") {
        throw new Error("--skip-upstream-verify is only available in explicit test mode.");
      }
      options.verifyUpstream = false;
    } else if (arg === "--json") options.json = true;
    else if (arg === "--output") options.output = path.resolve(argv[++index]);
    else if (arg === "--report") options.report = path.resolve(argv[++index]);
    else throw new Error(`Unknown argument: ${arg}`);
  }
  return options;
}

function fail(message) {
  console.error(message);
  process.exit(1);
}

function atomicWrite(file, text) {
  const temp = `${file}.tmp-${process.pid}-${Date.now()}`;
  fs.writeFileSync(temp, text, "utf8");
  fs.renameSync(temp, file);
}

function summarizeFindings(findings = []) {
  const summary = { info: 0, low: 0, medium: 0, high: 0, critical: 0 };
  for (const finding of findings) {
    if (Object.hasOwn(summary, finding.severity)) summary[finding.severity] += 1;
  }
  return summary;
}

function sameSummary(left, right) {
  return ["info", "low", "medium", "high", "critical"].every(
    (severity) => (left?.[severity] ?? 0) === (right?.[severity] ?? 0)
  );
}

function findingsKey(findings = []) {
  return findings
    .map((finding) => `${finding.rule}|${finding.severity}|${finding.file}|${finding.line}`)
    .sort()
    .join("\n");
}

function loadSourceCandidateFile(options, rootCandidateFile) {
  if (!options.sourceCandidates) return rootCandidateFile;
  const document = JSON.parse(fs.readFileSync(options.sourceCandidates, "utf8"));
  const errors = validateCandidateFile(document);
  if (errors.length > 0) {
    fail(`Source candidate file is invalid:\n- ${errors.join("\n- ")}`);
  }
  return document;
}

function candidateGroups(candidates) {
  const groups = new Map();
  for (const candidate of candidates) {
    if (candidate.status !== "pending" || candidate.supersededBy) continue;
    const group = groups.get(candidate.logicalId) || [];
    group.push(candidate);
    groups.set(candidate.logicalId, group);
  }
  return groups;
}

function baseEligibility(candidate, catalog, categoryIds) {
  const skill = candidate.proposedSkill;
  if (!skill || skill.status !== "active") {
    return { ok: false, reason: "Proposed skill is not active." };
  }
  if (!["new-skill", "update", "license-change", "dependency-change", "metadata-correction"].includes(candidate.kind)) {
    return { ok: false, reason: `Candidate kind is not batch-eligible: ${candidate.kind}.` };
  }
  if (candidate.sourceId !== sourceIdFromRepository(candidate.source?.repository)) {
    return { ok: false, reason: "Candidate source identity does not match its repository." };
  }
  if (candidate.source?.path !== candidate.sourcePath || skill.source?.path !== candidate.sourcePath) {
    return { ok: false, reason: "Candidate source path is inconsistent." };
  }
  if (skill.source?.repository !== candidate.source?.repository) {
    return { ok: false, reason: "Proposed skill repository is inconsistent." };
  }
  if (skill.identity?.sourceId !== candidate.sourceId || skill.identity?.sourcePath !== candidate.sourcePath) {
    return { ok: false, reason: "Proposed skill identity is inconsistent." };
  }
  if (skill.identity?.logicalId !== candidate.logicalId) {
    return { ok: false, reason: "Proposed skill logical id is inconsistent." };
  }
  if (skill.source?.commit !== candidate.toRevision) {
    return { ok: false, reason: "Proposed skill revision does not match toRevision." };
  }
  if (candidate.observation?.observedCommit !== candidate.toRevision) {
    return { ok: false, reason: "Candidate observation is missing or stale." };
  }
  if (!skill.source?.integrity?.contentId) {
    return { ok: false, reason: "Candidate has no content integrity evidence." };
  }
  if (skill.license?.verificationStatus !== "matched") {
    return { ok: false, reason: "License evidence is not matched." };
  }
  if (!skill.license?.evidenceHash || skill.license?.path !== skill.source?.licensePath) {
    return { ok: false, reason: "License path or evidence hash is inconsistent." };
  }
  if (skill.license?.verifiedCommit !== candidate.toRevision) {
    return { ok: false, reason: "License evidence is for a different revision." };
  }
  const scan = skill.security?.automatedScan;
  if (scan?.status !== "completed" || scan?.commit !== candidate.toRevision) {
    return { ok: false, reason: "Automated scan is missing, incomplete or for a different revision." };
  }
  if (scan.coverage?.incomplete) {
    return { ok: false, reason: "Automated scan coverage is incomplete." };
  }
  if (skill.security?.reviewStatus === "flagged") {
    return { ok: false, reason: "Candidate security review is flagged." };
  }
  if (hasBlockingFindings(scan.summary)) {
    return { ok: false, reason: "Candidate has high or critical scan findings." };
  }
  if (!sameSummary(summarizeFindings(scan.findings), scan.summary)) {
    return { ok: false, reason: "Scan summary does not match recorded findings." };
  }

  const existingIndex = catalog.skills.findIndex((entry) => entry.id === skill.id);
  if (candidate.kind === "new-skill") {
    if (existingIndex !== -1) return { ok: false, reason: "New-skill candidate already exists in the catalog." };
    if (candidate.fromRevision !== null) return { ok: false, reason: "New-skill candidate has a fromRevision." };
  } else {
    if (existingIndex === -1) return { ok: false, reason: "Update candidate has no existing catalog entry." };
    const existing = catalog.skills[existingIndex];
    if (!isDeepStrictEqual(existing.dependencies, skill.dependencies)) {
      return { ok: false, reason: "Dependency metadata changed and requires maintainer review." };
    }
    if (existing.status !== "active" || existing.security.reviewStatus === "flagged") {
      return { ok: false, reason: "Reactivation requires explicit maintainer review." };
    }
    if (existing.source.repository !== skill.source.repository || existing.source.path !== skill.source.path) {
      return { ok: false, reason: "Existing catalog entry has a different source identity." };
    }
    if (existing.source.commit !== candidate.fromRevision) {
      return { ok: false, reason: "Catalog revision changed since discovery." };
    }
  }

  const suggestion = suggestCategory({
    name: skill.name,
    description: skill.description,
    tags: skill.tags,
    categoryIds,
    existingCategory: catalog.skills[existingIndex]?.category ?? skill.category
  });
  if (!suggestion.category) {
    return { ok: false, reason: `Category could not be assigned confidently: ${suggestion.reason}` };
  }

  return { ok: true, skill, existingIndex, suggestion };
}

// Both the eligibility check and the write must validate the same merged entry.
// Revision-specific scan, license, integrity and manual review come from discovery.
function batchSkill(eligibility, catalog, date) {
  const skill = structuredClone(eligibility.skill);
  skill.category = eligibility.suggestion.category;
  skill.updatedAt = date;
  const existing = catalog.skills[eligibility.existingIndex];
  if (!existing) {
    skill.featured = false;
    skill.statusNotes = null;
    skill.addedAt ||= date;
    return skill;
  }
  for (const key of ["addedAt", "featured", "displayName", "description", "tags", "publisher",
    "statusNotes", "version", "replacementUrl", "previousLocations"]) {
    skill[key] = existing[key];
  }
  skill.identity.aliases = existing.identity.aliases;
  skill.security.publisherVerification = existing.security.publisherVerification;
  for (const key of ["agents", "environments", "notes"]) {
    skill.compatibility[key] = existing.compatibility[key];
  }
  const security = skill.security;
  for (const key of ["networkRequirements", "elevatedPrivileges"]) {
    if (security[key] === "unknown") security[key] = existing.security[key];
  }
  for (const key of ["externalServices", "knownConcerns"]) {
    security[key] = [...new Set([...existing.security[key], ...security[key]])];
  }
  return skill;
}

function validateCandidateEntry({ eligibility, catalog, documents, schemas, date }) {
  const testCatalog = structuredClone(catalog);
  const skill = batchSkill(eligibility, catalog, date);
  if (eligibility.existingIndex === -1) testCatalog.skills.push(skill);
  else testCatalog.skills[eligibility.existingIndex] = skill;
  testCatalog.skills.sort((a, b) => a.id.localeCompare(b.id, "en"));
  testCatalog.updatedAt = date;
  return validateDocuments(
    { ...documents, catalog: testCatalog, candidates: undefined, snapshot: undefined },
    schemas
  );
}

async function verifyUpstream(candidate, eligibility) {
  const skill = eligibility.skill;
  const snapshot = await readSkillSnapshot({
    repository: skill.source.repository,
    commit: candidate.toRevision,
    path: candidate.sourcePath,
    entryPoint: "SKILL.md",
    limits: {
      concurrency: 3,
      maxFiles: 2000,
      maxFileBytes: 2 * 1024 * 1024,
      maxTotalBytes: 64 * 1024 * 1024,
      timeoutMs: 20000
    },
    licensePath: skill.license.path,
    licenseScope: skill.license.path?.startsWith(`${candidate.sourcePath}/`)
      ? "skill-directory"
      : "repository-root"
  });
  if (snapshot.integrity.contentId !== skill.source.integrity.contentId) {
    throw new Error("Upstream content no longer matches the candidate content ID.");
  }
  if (snapshot.integrity.entryPointHash !== skill.source.contentHash) {
    throw new Error("Upstream entry point no longer matches the candidate hash.");
  }
  if (!snapshot.license || snapshot.license.path !== skill.license.path) {
    throw new Error("Upstream license path is missing or changed.");
  }
  const licenseCheck = verifyLicenseText({
    declaredSpdx: skill.license.spdx,
    text: snapshot.license.text,
    path: snapshot.license.path
  });
  if (licenseCheck.status !== "matched" || licenseCheck.evidenceHash !== skill.license.evidenceHash) {
    throw new Error("Upstream license text or evidence hash changed.");
  }
  const scan = scanSkill({
    entryPointText: snapshot.entryPointText,
    textFiles: snapshot.textFiles,
    coverage: snapshot.scanCoverage
  });
  if (scan.status !== "completed") throw new Error("Fresh scan coverage is incomplete.");
  if (hasBlockingFindings(scan.summary)) throw new Error("Fresh scan found high or critical findings.");
  if (!sameSummary(scan.summary, skill.security.automatedScan.summary)) {
    throw new Error("Fresh scan summary changed since discovery.");
  }
  if (findingsKey(scan.findings) !== findingsKey(skill.security.automatedScan.findings)) {
    throw new Error("Fresh scan findings changed since discovery.");
  }
}

function renderReport({ date, previousVersion, nextVersion, promoted, skipped, errors }) {
  const lines = [];
  lines.push("# Batch promotion review");
  lines.push("");
  lines.push(`Date: ${date}`);
  lines.push("");
  lines.push(`Catalog: \`${previousVersion}\` -> \`${nextVersion}\``);
  lines.push("");
  lines.push(`Promoted: **${promoted.length}** | Skipped: **${skipped.length}** | Errors: **${errors.length}**`);
  lines.push("");
  lines.push("## Promoted");
  lines.push("");
  if (promoted.length === 0) {
    lines.push("No candidate was promoted.");
  } else {
    lines.push("| Skill | Kind | Category | Confidence | Revision |");
    lines.push("| --- | --- | --- | --- | --- |");
    for (const entry of promoted) {
      lines.push(
        `| \`${entry.id}\` | ${entry.kind} | \`${entry.category}\` | ${entry.confidence} | \`${entry.revision.slice(0, 12)}...\` |`
      );
    }
  }
  lines.push("");
  lines.push("## Skipped");
  lines.push("");
  if (skipped.length === 0) {
    lines.push("No candidate was skipped.");
  } else {
    lines.push("| Candidate | Reason |");
    lines.push("| --- | --- |");
    for (const entry of skipped) {
      lines.push(`| \`${entry.candidateId}\` | ${entry.reason} |`);
    }
  }
  if (errors.length > 0) {
    lines.push("");
    lines.push("## Errors");
    lines.push("");
    for (const error of errors) lines.push(`- ${error}`);
  }
  lines.push("");
  lines.push("> This PR is a draft. It is not auto-merged. Candidate review and final merge remain manual.");
  return `${lines.join("\n")}\n`;
}

let options;
try {
  options = parseArgs(process.argv.slice(2));
} catch (error) {
  console.error(error.message);
  process.exit(2);
}
if (!options.verifyUpstream && path.resolve(options.root) === path.resolve(ROOT)) {
  console.error("--skip-upstream-verify cannot be used against the repository root.");
  process.exit(2);
}
if (!Number.isInteger(options.max) || options.max < 1) {
  console.error("--max must be a positive integer.");
  process.exit(2);
}

const date = options.date || new Date().toISOString().slice(0, 10);
const root = options.root;
const catalog = readJson(root, "catalog.json").data;
const categories = readJson(root, "categories.json").data;
const categoryIds = new Set(categories.categories.map((category) => category.id));
const documents = loadDocuments(root).documents;
const { schemas } = loadSchemas(root);
const rootCandidateFile = loadCandidateFile(root);
const sourceCandidateFile = loadSourceCandidateFile(options, rootCandidateFile);
const rootCandidatesById = new Map(
  rootCandidateFile.candidates.map((candidate) => [candidate.candidateId, structuredClone(candidate)])
);
const rootCandidateIds = new Set(rootCandidatesById.keys());

for (const candidate of sourceCandidateFile.candidates) {
  const existing = rootCandidatesById.get(candidate.candidateId);
  if (!existing) {
    rootCandidatesById.set(candidate.candidateId, structuredClone(candidate));
    continue;
  }
  if (existing.status === "approved" || existing.status === "rejected") {
    // Maintainer decisions in the target branch always win.
    continue;
  }
  // The discovery branch is authoritative for pending, blocked and superseded
  // records because it contains the latest revision history.
  rootCandidatesById.set(candidate.candidateId, structuredClone(candidate));
}

for (const candidate of [...rootCandidatesById.values()]) {
  for (const supersededId of candidate.supersedes || []) {
    const target = rootCandidatesById.get(supersededId);
    if (!target || (target.status !== "pending" && target.status !== "blocked")) continue;
    rootCandidatesById.set(supersededId, {
      ...target,
      status: "superseded",
      supersededBy: candidate.candidateId,
      updatedAt: date,
      reviewHistory: [
        ...(Array.isArray(target.reviewHistory) ? target.reviewHistory : []),
        { at: date, reason: `Superseded by ${candidate.candidateId}.` }
      ]
    });
  }
}

const promoted = [];
const skipped = [];
const errors = [];
const selected = [];
const groups = candidateGroups([...rootCandidatesById.values()]);
for (const [logicalId, group] of [...groups.entries()].sort((a, b) => a[0].localeCompare(b[0], "en"))) {
  if (group.length > 1) {
    for (const candidate of group) {
      skipped.push({ candidateId: candidate.candidateId, reason: "Multiple pending candidates for the same logical id." });
    }
    continue;
  }
  const candidate = group[0];
  let eligibility;
  try {
    eligibility = baseEligibility(candidate, catalog, categoryIds);
  } catch (error) {
    errors.push(`${candidate.candidateId}: ${error.message}`);
    continue;
  }
  if (!eligibility.ok) {
    skipped.push({ candidateId: candidate.candidateId, reason: eligibility.reason });
    continue;
  }
  const entryIssues = validateCandidateEntry({
    candidate,
    eligibility,
    catalog,
    documents,
    schemas,
    date
  });
  if (entryIssues.length > 0) {
    skipped.push({
      candidateId: candidate.candidateId,
      reason: `Catalog validation would fail: ${entryIssues
        .map((issue) => `[${issue.code}] ${issue.message}`)
        .join("; ")}`
    });
    continue;
  }
  if (options.verifyUpstream) {
    try {
      await verifyUpstream(candidate, eligibility);
    } catch (error) {
      skipped.push({ candidateId: candidate.candidateId, reason: `Upstream verification failed: ${error.message}` });
      continue;
    }
  }
  selected.push({ candidate, eligibility });
}

const nextCatalog = structuredClone(catalog);
const nextCandidates = structuredClone(rootCandidateFile);
const nextCandidatesById = new Map(nextCandidates.candidates.map((candidate) => [candidate.candidateId, candidate]));
let hasNew = false;

for (const { candidate, eligibility } of selected.slice(0, options.max)) {
  const skill = batchSkill(eligibility, catalog, date);
  if (eligibility.existingIndex === -1) {
    hasNew = true;
    nextCatalog.skills.push(skill);
  } else {
    nextCatalog.skills[eligibility.existingIndex] = skill;
  }

  const record = nextCandidatesById.get(candidate.candidateId) || structuredClone(candidate);
  record.status = "approved";
  record.approvedAt = date;
  record.updatedAt = date;
  record.reviewNotes = `Batch-promoted on ${date}.`;
  record.reviewHistory = Array.isArray(record.reviewHistory) ? record.reviewHistory : [];
  record.reviewHistory.push({ at: date, reason: "Batch-promoted to catalog." });
  record.proposedSkill = skill;
  nextCandidatesById.set(record.candidateId, record);

  for (const supersededId of candidate.supersedes || []) {
    const target = nextCandidatesById.get(supersededId);
    if (!target || (target.status !== "pending" && target.status !== "blocked")) continue;
    nextCandidatesById.set(supersededId, {
      ...target,
      status: "superseded",
      supersededBy: candidate.candidateId,
      updatedAt: date,
      reviewHistory: [
        ...(Array.isArray(target.reviewHistory) ? target.reviewHistory : []),
        { at: date, reason: `Superseded by ${candidate.candidateId}.` }
      ]
    });
  }

  promoted.push({
    id: skill.id,
    kind: candidate.kind,
    category: skill.category,
    confidence: eligibility.suggestion.confidence,
    revision: candidate.toRevision
  });
}

if (selected.length > options.max) {
  for (const { candidate } of selected.slice(options.max)) {
    skipped.push({ candidateId: candidate.candidateId, reason: `Batch limit of ${options.max} reached.` });
  }
}

// Preserve active candidates that were skipped so a batch PR never drops work
// from the discovery queue. Historical superseded records stay on the discovery
// branch unless they are already present in the target branch.
for (const entry of skipped) {
  const record = rootCandidatesById.get(entry.candidateId);
  if (!record || (record.status !== "pending" && record.status !== "blocked")) continue;
  if (nextCandidatesById.has(record.candidateId)) continue;
  nextCandidatesById.set(record.candidateId, structuredClone(record));
}

for (const candidate of sourceCandidateFile.candidates) {
  if (rootCandidateIds.has(candidate.candidateId)) continue;
  if (candidate.status !== "approved" && candidate.status !== "rejected") continue;
  if (!nextCandidatesById.has(candidate.candidateId)) {
    nextCandidatesById.set(candidate.candidateId, structuredClone(candidate));
  }
}

const previousVersion = catalog.catalogVersion;
const nextVersion =
  promoted.length > 0
    ? bumpVersion(catalog.catalogVersion, hasNew ? "minor" : "patch")
    : catalog.catalogVersion;
nextCatalog.catalogVersion = nextVersion;
if (promoted.length > 0 && (!parseSemver(nextVersion) || compareSemver(nextVersion, previousVersion) <= 0)) {
  fail(`Batch catalog version must be greater than ${previousVersion}.`);
}
nextCatalog.updatedAt = date;
nextCatalog.skills.sort((a, b) => a.id.localeCompare(b.id, "en"));
nextCandidates.candidates = sortCandidates([...nextCandidatesById.values()]);

const normalized = normalizeDocuments({
  ...documents,
  catalog: nextCatalog,
  candidates: nextCandidates,
  snapshot: undefined
});
const candidateErrors = validateCandidateFile(normalized.candidates);
if (candidateErrors.length > 0) {
  fail(`Candidate file validation failed:\n- ${candidateErrors.join("\n- ")}`);
}
const inMemoryIssues = validateDocuments(
  { ...documents, catalog: normalized.catalog, candidates: normalized.candidates, snapshot: undefined },
  schemas
);
if (inMemoryIssues.length > 0) {
  fail(
    `Batch promotion would produce an invalid catalog:\n${inMemoryIssues
      .map((entry) => `- [${entry.code}] ${entry.file}: ${entry.message}`)
      .join("\n")}`
  );
}

const report = renderReport({ date, previousVersion, nextVersion, promoted, skipped, errors });
const result = {
  dryRun: !options.write,
  date,
  previousCatalogVersion: previousVersion,
  catalogVersion: nextVersion,
  changed: promoted.length > 0,
  promoted,
  skipped,
  errors,
  report
};

if (options.report) {
  fs.mkdirSync(path.dirname(options.report), { recursive: true });
  fs.writeFileSync(options.report, report, "utf8");
}
if (options.output) {
  fs.mkdirSync(path.dirname(options.output), { recursive: true });
  fs.writeFileSync(options.output, `${JSON.stringify(result, null, 2)}\n`, "utf8");
}
if (options.json) {
  process.stdout.write(`${JSON.stringify(result, null, 2)}\n`);
} else {
  console.log(
    `Batch ${options.write ? "write" : "dry run"}: ${promoted.length} promoted, ${skipped.length} skipped, ${errors.length} errors; catalog ${previousVersion} -> ${nextVersion}.`
  );
  for (const entry of promoted) console.log(`  APPROVED ${entry.id} -> ${entry.category}`);
  for (const entry of skipped) console.log(`  SKIPPED ${entry.candidateId}: ${entry.reason}`);
  for (const error of errors) console.error(`  ERROR ${error}`);
}

if (!options.write || promoted.length === 0) {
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
  atomicWrite(catalogPath, canonicalJson(normalized.catalog));
  atomicWrite(candidatesPath, canonicalJson(normalized.candidates));
  writeSnapshot(root);
  if (process.env.RTL_PROMOTION_TEST_FAIL === "after-write") {
    throw new Error("Simulated batch promotion failure after file writes.");
  }
  const validation = validateRepository(root);
  if (!validation.ok) {
    throw new Error(
      `Full repository validation failed after batch promotion: ${validation.errors
        .map((error) => `[${error.code}] ${error.file}: ${error.message}`)
        .join("; ")}`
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

console.log(`Batch-promoted ${promoted.length} candidate(s) to catalog ${nextVersion}.`);
