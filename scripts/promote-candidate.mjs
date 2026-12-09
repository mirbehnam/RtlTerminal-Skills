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
    else if (arg === "--skip-upstream-verify") {
      if (process.env.RTL_PROMOTION_TEST_MODE !== "1") {
        throw new Error("--skip-upstream-verify is only available in explicit test mode.");
      }
      options.verifyUpstream = false;
    }
    else if (arg === "--write") options.write = true;
    else throw new Error(`Unknown argument: ${arg}`);
  }
  return options;
}

function parseSemver(version) {
  const match = String(version).match(
    /^(0|[1-9][0-9]*)\.(0|[1-9][0-9]*)\.(0|[1-9][0-9]*)(?:-([0-9A-Za-z.-]+))?(?:\+[0-9A-Za-z.-]+)?$/
  );
  if (!match) return null;
  return {
    major: Number(match[1]),
    minor: Number(match[2]),
    patch: Number(match[3]),
    prerelease: match[4] ? match[4].split(".") : []
  };
}

function compareSemver(a, b) {
  const left = parseSemver(a);
  const right = parseSemver(b);
  if (!left || !right) throw new Error(`Invalid semver comparison: ${a} vs ${b}`);
  for (const key of ["major", "minor", "patch"]) {
    if (left[key] > right[key]) return 1;
    if (left[key] < right[key]) return -1;
  }
  if (left.prerelease.length === 0 && right.prerelease.length > 0) return 1;
  if (left.prerelease.length > 0 && right.prerelease.length === 0) return -1;
  for (let index = 0; index < Math.max(left.prerelease.length, right.prerelease.length); index += 1) {
    const leftPart = left.prerelease[index];
    const rightPart = right.prerelease[index];
    if (leftPart === undefined) return -1;
    if (rightPart === undefined) return 1;
    const leftNumeric = /^[0-9]+$/.test(leftPart);
    const rightNumeric = /^[0-9]+$/.test(rightPart);
    if (leftNumeric && rightNumeric) {
      if (Number(leftPart) > Number(rightPart)) return 1;
      if (Number(leftPart) < Number(rightPart)) return -1;
    } else if (leftNumeric !== rightNumeric) {
      return leftNumeric ? -1 : 1;
    } else {
      const order = leftPart.localeCompare(rightPart, "en");
      if (order !== 0) return order > 0 ? 1 : -1;
    }
  }
  return 0;
}

function bumpVersion(version, kind) {
  const parsed = parseSemver(version);
  if (!parsed || parsed.prerelease.length > 0) {
    throw new Error(`Current catalog version is not a stable semver release: ${version}`);
  }
  if (kind === "minor") {
    return `${parsed.major}.${parsed.minor + 1}.0`;
  }
  return `${parsed.major}.${parsed.minor}.${parsed.patch + 1}`;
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
if (!options.verifyUpstream && path.resolve(options.root) === path.resolve(ROOT)) {
  console.error("--skip-upstream-verify cannot be used against the repository root.");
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
if (candidate.proposedSkill?.source?.repository !== candidate.source?.repository) {
  fail("Proposed skill repository is inconsistent with the candidate source.");
}
if (candidate.proposedSkill?.identity?.sourceId !== candidate.sourceId) {
  fail("Proposed skill source identity is inconsistent.");
}
if (candidate.proposedSkill?.identity?.sourcePath !== candidate.sourcePath) {
  fail("Proposed skill source path identity is inconsistent.");
}
if (candidate.proposedSkill?.identity?.logicalId !== candidate.logicalId) fail("Proposed skill logical identity is inconsistent.");
if (candidate.observation?.observedCommit !== candidate.toRevision) {
  fail("Candidate observation does not match its target revision.");
}
const lifecycleCandidate =
  candidate.kind === "broken-source" ||
  candidate.kind === "deprecation" ||
  candidate.proposedSkill?.status !== "active";
const securityStatusCandidate = candidate.evidence?.securityStatus === true;
const proposedRevision = candidate.proposedSkill?.source?.commit;
if (candidate.kind === "broken-source") {
  if (proposedRevision !== candidate.fromRevision) {
    fail("Broken-source candidates must preserve the last valid content revision.");
  }
} else if (lifecycleCandidate) {
  if (![candidate.fromRevision, candidate.toRevision].includes(proposedRevision)) {
    fail("Lifecycle candidate revision is inconsistent with its source revisions.");
  }
} else if (proposedRevision !== candidate.toRevision) {
  fail("Proposed skill revision is inconsistent.");
}

const { data: catalog } = readJson(root, "catalog.json");
const { data: categories } = readJson(root, "categories.json");
const { data: packs } = readJson(root, "packs.json");
const categoryIds = new Set(categories.categories.map((category) => category.id));
const skill = structuredClone(candidate.proposedSkill);
if (options.category) {
  if (!categoryIds.has(options.category)) fail(`Unknown category: ${options.category}`);
  skill.category = options.category;
}
if (!skill.category || !categoryIds.has(skill.category)) {
  fail("A valid category is required. Pass --category <id>.");
}
if (!skill.source?.integrity?.contentId) fail("Candidate has no content integrity evidence.");
const scanEvidence = skill.security?.automatedScan;
if (skill.status === "active") {
  if (skill.license?.verificationStatus !== "matched") fail("Candidate license text is not verified as matched.");
  if (!skill.license?.evidenceHash) fail("Candidate has no license evidence hash.");
  if (skill.license?.path !== skill.source?.licensePath) fail("Candidate license path is inconsistent with its source.");
  if (skill.license?.verifiedCommit !== proposedRevision) fail("Candidate license evidence is for a different revision.");
  if (scanEvidence?.status !== "completed") fail("Candidate has no completed automated scan.");
  if (scanEvidence?.commit !== proposedRevision) fail("Candidate scan is for a different revision.");
  if (scanEvidence?.coverage?.incomplete) fail("Candidate automated scan coverage is incomplete.");
  if (skill.security?.reviewStatus === "flagged") fail("Candidate security review is flagged.");
  if (hasBlockingFindings(scanEvidence?.summary)) fail("Candidate has high or critical scan findings.");
  if (!sameSummary(summarizeFindings(scanEvidence?.findings), scanEvidence?.summary)) {
    fail("Candidate scan summary is inconsistent with its recorded findings.");
  }
} else {
  const allowedScanStatuses = securityStatusCandidate ? ["completed", "partial"] : ["completed"];
  if (!scanEvidence || !allowedScanStatuses.includes(scanEvidence.status)) {
    fail("Lifecycle candidate must preserve a complete security scan.");
  }
  if (scanEvidence.commit !== proposedRevision) {
    fail("Preserved security evidence is for a different revision.");
  }
  if (!skill.license?.evidenceHash) fail("Lifecycle candidate must preserve license evidence.");
  if (skill.license?.verifiedCommit !== proposedRevision) {
    fail("Preserved license evidence is for a different revision.");
  }
  if (hasBlockingFindings(scanEvidence.summary) && !securityStatusCandidate) {
    fail("Preserved security evidence contains blocking findings.");
  }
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
if (!parseSemver(nextCatalog.catalogVersion)) {
  fail(`Invalid catalog version: ${nextCatalog.catalogVersion}`);
}
if (compareSemver(nextCatalog.catalogVersion, catalog.catalogVersion) <= 0) {
  fail("New catalog version must be greater than the current version.");
}
nextCatalog.updatedAt = date;
nextCatalog.skills.sort((a, b) => a.id.localeCompare(b.id, "en"));

const nextPacks = structuredClone(packs);
let packsChanged = false;
if (skill.status !== "active") {
  const packsToRemove = [];
  for (const pack of nextPacks.packs) {
    if (!pack.skills.includes(skill.id)) continue;
    pack.skills = pack.skills.filter((id) => id !== skill.id);
    packsChanged = true;
    if (pack.skills.length < 2) {
      if (!securityStatusCandidate) {
        fail(`Pack ${pack.id} would have fewer than two skills after lifecycle change; update packs.json manually.`);
      }
      packsToRemove.push(pack.id);
    }
  }
  if (packsToRemove.length > 0) {
    nextPacks.packs = nextPacks.packs.filter((pack) => !packsToRemove.includes(pack.id));
  }
}
if (packsChanged) {
  nextPacks.packsVersion = bumpVersion(nextPacks.packsVersion, "patch");
  nextPacks.updatedAt = date;
}

const nextCandidates = structuredClone(candidateFile);
const candidateRecord = nextCandidates.candidates.find((entry) => entry.candidateId === candidate.candidateId);
candidateRecord.status = "approved";
candidateRecord.approvedAt = date;
candidateRecord.updatedAt = date;
candidateRecord.reviewNotes =
  options.notes ||
  (securityStatusCandidate
    ? `Security status downgraded to needs-review on ${date}.`
    : `Promoted to catalog on ${date}.`);
candidateRecord.reviewHistory = Array.isArray(candidateRecord.reviewHistory) ? candidateRecord.reviewHistory : [];
candidateRecord.reviewHistory.push({ at: date, reason: "Promoted to catalog." });
candidateRecord.proposedSkill.category = skill.category;

if (options.verifyUpstream) {
  try {
    const contentRevision = proposedRevision;
    const snapshot = await readSkillSnapshot({
      repository: skill.source.repository,
      commit: contentRevision,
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
    if (snapshot.license.path !== skill.license.path) {
      fail("Upstream license path no longer matches the candidate license path.");
    }
    const licenseCheck = verifyLicenseText({
      declaredSpdx: skill.license.spdx,
      text: snapshot.license.text,
      path: snapshot.license.path
    });
    if (licenseCheck.status !== "matched") fail("Upstream license text no longer matches the candidate license.");
    if (licenseCheck.evidenceHash !== skill.license.evidenceHash) {
      fail("Upstream license evidence hash no longer matches the candidate license evidence.");
    }

    const scan = scanSkill({
      entryPointText: snapshot.entryPointText,
      textFiles: snapshot.textFiles,
      coverage: snapshot.scanCoverage
    });
    if (scan.status !== "completed" && !(securityStatusCandidate && scan.status === "partial")) {
      fail("Fresh static scan coverage is incomplete; re-run discovery and review manually.");
    }
    if (securityStatusCandidate && scan.status !== scanEvidence.status) {
      fail("Fresh static scan coverage status changed since discovery; re-run discovery before promotion.");
    }
    if (hasBlockingFindings(scan.summary) && !securityStatusCandidate) {
      fail("Fresh static scan found high or critical findings.");
    }
    if (!sameSummary(scan.summary, scanEvidence.summary)) {
      fail("Fresh static scan results changed since discovery; re-run discovery before promotion.");
    }
    const freshFindings = (scan.findings || [])
      .map((finding) => `${finding.rule}|${finding.severity}|${finding.file}|${finding.line}`)
      .sort();
    const storedFindings = (scanEvidence.findings || [])
      .map((finding) => `${finding.rule}|${finding.severity}|${finding.file}|${finding.line}`)
      .sort();
    if (freshFindings.join("\n") !== storedFindings.join("\n")) {
      fail("Fresh static scan findings changed since discovery; re-run discovery before promotion.");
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
  packs: nextPacks,
  snapshot: undefined
});
const normalizedCatalog = normalized.catalog;
const normalizedCandidates = normalized.candidates;
const normalizedPacks = normalized.packs;
const { schemas } = loadSchemas(root);
const candidateErrors = validateCandidateFile(normalizedCandidates);
if (candidateErrors.length > 0) {
  console.error("Candidate file validation failed:");
  for (const error of candidateErrors) console.error(`- ${error}`);
  process.exit(1);
}
const inMemoryIssues = validateDocuments(
  {
    ...documents,
    catalog: normalizedCatalog,
    candidates: normalizedCandidates,
    packs: normalizedPacks,
    snapshot: undefined
  },
  schemas
);
if (inMemoryIssues.length > 0) {
  console.error("Promotion would produce an invalid catalog:");
  for (const error of inMemoryIssues) console.error(`- [${error.code}] ${error.file}: ${error.message}`);
  process.exit(1);
}

if (!options.write) {
  console.log(
    `Dry run: would ${isNew ? "add" : "update"} ${skill.id} as catalog ${nextCatalog.catalogVersion}${packsChanged ? " and update skill packs" : ""}.`
  );
  process.exit(0);
}

const catalogPath = path.join(root, "catalog.json");
const candidatesPath = path.join(root, "discovery", "candidates.json");
const packsPath = path.join(root, "packs.json");
const snapshotPath = path.join(root, "snapshot.json");
const previous = {
  catalog: fs.readFileSync(catalogPath, "utf8"),
  candidates: fs.readFileSync(candidatesPath, "utf8"),
  packs: fs.readFileSync(packsPath, "utf8"),
  snapshot: fs.existsSync(snapshotPath) ? fs.readFileSync(snapshotPath, "utf8") : null
};

try {
  atomicWrite(catalogPath, canonicalJson(normalizedCatalog));
  atomicWrite(candidatesPath, canonicalJson(normalizedCandidates));
  if (packsChanged) atomicWrite(packsPath, canonicalJson(normalizedPacks));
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
    if (packsChanged) fs.writeFileSync(packsPath, previous.packs, "utf8");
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
