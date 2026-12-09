#!/usr/bin/env node
import fs from "node:fs";
import path from "node:path";
import { ROOT, readJson, canonicalJson } from "./lib/repository.mjs";
import { readSkillSnapshot, UpstreamError } from "./lib/skill-source.mjs";
import { verifyLicenseText } from "./lib/license.mjs";
import { scanSkill, hasBlockingFindings } from "./lib/security-scan.mjs";
import { buildIdentity } from "./lib/identity.mjs";

function parseArgs(argv) {
  const options = { write: false, only: null, concurrency: 3, date: null };
  for (let index = 0; index < argv.length; index += 1) {
    const arg = argv[index];
    if (arg === "--write") options.write = true;
    else if (arg === "--only") options.only = argv[++index];
    else if (arg === "--concurrency") options.concurrency = Number(argv[++index]);
    else if (arg === "--date") options.date = argv[++index];
    else throw new Error(`Unknown argument: ${arg}`);
  }
  return options;
}

function bumpPatch(version) {
  const match = String(version).match(/^(\d+)\.(\d+)\.(\d+)$/);
  if (!match) throw new Error(`Catalog version is not stable semver: ${version}`);
  return `${match[1]}.${match[2]}.${Number(match[3]) + 1}`;
}

function addConcern(skill, message) {
  if (!skill.security.knownConcerns.includes(message)) skill.security.knownConcerns.push(message);
}

let options;
try {
  options = parseArgs(process.argv.slice(2));
} catch (error) {
  console.error(error.message);
  process.exit(2);
}

const date = options.date || new Date().toISOString().slice(0, 10);
const { data: catalog } = readJson(ROOT, "catalog.json");
const selected = options.only
  ? catalog.skills.filter((skill) => skill.id === options.only)
  : catalog.skills;
if (selected.length === 0) {
  console.error("No matching skills.");
  process.exit(2);
}

const results = [];
let failed = 0;
for (const skill of selected) {
  const source = skill.source;
  try {
    if (source.provider !== "github" || source.type !== "git") {
      throw new UpstreamError("Only pinned GitHub git sources are supported by this enrichment tool.");
    }
    const licenseInsideSkill = Boolean(
      skill.license.path && skill.license.path.startsWith(`${source.path}/`)
    );
    const snapshot = await readSkillSnapshot({
      repository: source.repository,
      commit: source.commit,
      path: source.path,
      entryPoint: source.entryPoint,
      limits: { concurrency: options.concurrency, maxFiles: 1000, maxFileBytes: 2 * 1024 * 1024, maxTotalBytes: 32 * 1024 * 1024 },
      licensePath: skill.license.path,
      licenseScope: licenseInsideSkill ? "skill-directory" : "repository-root"
    });

    if (snapshot.integrity.entryPointHash !== source.contentHash) {
      throw new UpstreamError(
        `Entry hash mismatch: catalog ${source.contentHash}, upstream ${snapshot.integrity.entryPointHash}`
      );
    }
    if (!snapshot.license) {
      throw new UpstreamError("No license text could be read for this revision.");
    }

    const verification = verifyLicenseText({
      declaredSpdx: skill.license.spdx,
      text: snapshot.license.text,
      path: snapshot.license.path
    });
    skill.license.verificationStatus = verification.status;
    skill.license.detectedSpdx = verification.detectedSpdx;
    skill.license.evidenceHash = verification.evidenceHash;
    skill.license.verifiedAt = date;
    skill.license.verifiedCommit = source.commit;

    source.integrity = snapshot.integrity;
    skill.identity = buildIdentity({
      id: skill.id,
      repository: source.repository,
      sourcePath: source.path,
      commit: source.commit,
      contentId: snapshot.integrity.contentId,
      aliases: skill.identity?.aliases || []
    });
    skill.dependencies.registryMapping = "unmapped";

    const scan = scanSkill({
      entryPointText: snapshot.entryPointText,
      textFiles: snapshot.textFiles,
      coverage: snapshot.scanCoverage
    });
    skill.security.automatedScan = {
      status: scan.status,
      tool: "rtl-skills-static-scan/2",
      checkedAt: date,
      reportUrl: null,
      commit: source.commit,
      scope: scan.scope,
      scannedFiles: scan.scannedFiles,
      scannedBytes: scan.scannedBytes,
      findings: scan.findings,
      summary: scan.summary,
      rulesVersion: scan.rulesVersion,
      rulesHash: scan.rulesHash,
      coverage: scan.coverage
    };
    if (hasBlockingFindings(scan.summary)) {
      skill.security.reviewStatus = "flagged";
      addConcern(
        skill,
        "Automated static scan found high-severity patterns; manual review is required before use."
      );
    } else if (scan.incomplete) {
      skill.security.reviewStatus = "flagged";
      addConcern(
        skill,
        "Automated static scan coverage is incomplete; review unscanned or truncated content manually."
      );
    } else {
      skill.security.reviewStatus = "metadata-checked";
    }
    if (verification.status === "mismatch") {
      skill.security.reviewStatus = "flagged";
      addConcern(
        skill,
        `License text does not match declared ${skill.license.spdx}; detected ${verification.detectedSpdx}.`
      );
    }
    if (verification.status === "unknown") {
      skill.security.reviewStatus = "flagged";
      addConcern(skill, "License text could not be matched to the declared SPDX identifier.");
    }
    skill.updatedAt = date;

    results.push({
      id: skill.id,
      files: snapshot.integrity.fileCount,
      bytes: snapshot.integrity.totalBytes,
      treeHash: snapshot.integrity.contentId,
      license: verification.status,
      detectedLicense: verification.detectedSpdx,
      reviewStatus: skill.security.reviewStatus,
      findings: scan.summary
    });
    console.log(
      `[OK] ${skill.id} | ${snapshot.integrity.fileCount} files | ${verification.status} ${verification.detectedSpdx || "unknown"} | ${skill.security.reviewStatus}`
    );
  } catch (error) {
    failed += 1;
    const message = error instanceof Error ? error.message : String(error);
    console.error(`[FAIL] ${skill.id} | ${message}`);
  }
}

if (failed > 0) {
  console.error(`\n${failed} skill(s) failed; catalog was not written.`);
  process.exit(1);
}

if (options.write) {
  catalog.catalogVersion = bumpPatch(catalog.catalogVersion);
  catalog.updatedAt = date;
  fs.writeFileSync(path.join(ROOT, "catalog.json"), canonicalJson(catalog), "utf8");
  console.log(`\nWrote catalog.json for ${results.length} skill(s). Run npm run normalize && npm run snapshot:build.`);
} else {
  console.log(`\nDry run complete for ${results.length} skill(s). Re-run with --write to update catalog.json.`);
}
