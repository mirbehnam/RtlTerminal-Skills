import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import crypto from "node:crypto";
import { spawnSync } from "node:child_process";
import { ROOT } from "../lib/repository.mjs";

const SCRIPT = path.join(ROOT, "scripts", "promote-candidate.mjs");
const CANDIDATE = "new-skill:anthropics/skills/slack-gif-creator:c82f95bc9d46711013adb11f692bcd915f559ce0";

function copyFile(relativePath, tempRoot) {
  const target = path.join(tempRoot, relativePath);
  fs.mkdirSync(path.dirname(target), { recursive: true });
  fs.copyFileSync(path.join(ROOT, relativePath), target);
}

function makeTempRoot() {
  const tempRoot = fs.mkdtempSync(path.join(os.tmpdir(), "rtl-promotion-"));
  for (const file of [
    "catalog.json",
    "categories.json",
    "sources.json",
    "packs.json",
    "snapshot.json",
    "discovery-sources.json",
    "package.json"
  ]) {
    copyFile(file, tempRoot);
  }
  copyFile("discovery/candidates.json", tempRoot);
  fs.cpSync(path.join(ROOT, "schemas"), path.join(tempRoot, "schemas"), { recursive: true });
  return tempRoot;
}

function hashFile(file) {
  return crypto.createHash("sha256").update(fs.readFileSync(file)).digest("hex");
}

function runPromotion(tempRoot, extraEnv = {}, candidateId = CANDIDATE) {
  return spawnSync(
    process.execPath,
    [
      SCRIPT,
      "--root",
      tempRoot,
      "--candidate",
      candidateId,
      "--category",
      "image-processing",
      "--skip-upstream-verify",
      "--write",
      "--date",
      "2026-12-09"
    ],
    {
      cwd: ROOT,
      encoding: "utf8",
      env: { ...process.env, RTL_PROMOTION_TEST_MODE: "1", ...extraEnv },
      timeout: 120000
    }
  );
}

function addLifecycleCandidate(tempRoot) {
  const catalogPath = path.join(tempRoot, "catalog.json");
  const candidatesPath = path.join(tempRoot, "discovery", "candidates.json");
  const catalog = JSON.parse(fs.readFileSync(catalogPath, "utf8"));
  const skill = catalog.skills.find((entry) => entry.id === "anthropics/skills/pdf");
  assert.ok(skill, "expected the pdf catalog entry");
  const newRevision = "d".repeat(40);
  const candidate = {
    candidateId: `broken-source:${skill.id}:${skill.source.commit}->${newRevision}`,
    kind: "broken-source",
    status: "pending",
    logicalId: skill.id,
    sourceId: skill.identity.sourceId,
    sourcePath: skill.source.path,
    title: `Missing source path: ${skill.id}`,
    summary: "The pinned path is missing at the latest tree.",
    publisher: skill.publisher,
    source: {
      repository: skill.source.repository,
      ref: "main",
      commit: newRevision,
      path: skill.source.path,
      entryPoint: "SKILL.md"
    },
    fromRevision: skill.source.commit,
    toRevision: newRevision,
    proposedSkill: {
      ...structuredClone(skill),
      status: "needs-review",
      statusNotes: "Source path is missing at the latest tree; verify a move or removal."
    },
    changes: {
      filesAdded: [],
      filesRemoved: [],
      filesModified: [],
      licenseChanged: false,
      dependenciesChanged: false,
      lifecycleChanged: true
    },
    evidence: {
      reason: "Path missing from repository tree; no network failure occurred.",
      observedRevision: newRevision,
      lastValidRevision: skill.source.commit,
      contentId: skill.source.integrity.contentId
    },
    observation: { runId: 1, observedAt: "2026-12-09", observedCommit: newRevision },
    blockers: [],
    reasons: ["Review whether the skill moved or was removed."],
    createdAt: "2026-12-09",
    updatedAt: "2026-12-09",
    approvedAt: null,
    reviewNotes: null
  };
  const candidateFile = JSON.parse(fs.readFileSync(candidatesPath, "utf8"));
  candidateFile.candidates.push(candidate);
  fs.writeFileSync(candidatesPath, `${JSON.stringify(candidateFile, null, 2)}\n`, "utf8");
  return { candidate, skill };
}

test("candidate promotion writes catalog, candidate state and snapshot", () => {
  const tempRoot = makeTempRoot();
  const result = runPromotion(tempRoot);
  assert.equal(result.status, 0, `${result.stdout}\n${result.stderr}`);
  const catalog = JSON.parse(fs.readFileSync(path.join(tempRoot, "catalog.json"), "utf8"));
  const candidateFile = JSON.parse(fs.readFileSync(path.join(tempRoot, "discovery", "candidates.json"), "utf8"));
  const promoted = catalog.skills.find((skill) => skill.id === "anthropics/skills/slack-gif-creator");
  const candidate = candidateFile.candidates.find((entry) => entry.candidateId === CANDIDATE);
  assert.ok(promoted, "promoted skill must exist");
  assert.equal(promoted.category, "image-processing");
  assert.equal(candidate.status, "approved");
  assert.ok(candidate.approvedAt);
  assert.ok(candidate.reviewHistory.some((entry) => entry.reason === "Promoted to catalog."));
  assert.ok(fs.existsSync(path.join(tempRoot, "snapshot.json")));
});

test("candidate promotion rolls back all files after a simulated post-write failure", () => {
  const tempRoot = makeTempRoot();
  const before = {
    catalog: hashFile(path.join(tempRoot, "catalog.json")),
    candidates: hashFile(path.join(tempRoot, "discovery", "candidates.json")),
    snapshot: hashFile(path.join(tempRoot, "snapshot.json"))
  };
  const result = runPromotion(tempRoot, { RTL_PROMOTION_TEST_FAIL: "after-write" });
  assert.notEqual(result.status, 0);
  assert.equal(hashFile(path.join(tempRoot, "catalog.json")), before.catalog);
  assert.equal(hashFile(path.join(tempRoot, "discovery", "candidates.json")), before.candidates);
  assert.equal(hashFile(path.join(tempRoot, "snapshot.json")), before.snapshot);
});

test("candidate promotion dry-run performs checks without writing", () => {
  const tempRoot = makeTempRoot();
  const before = {
    catalog: hashFile(path.join(tempRoot, "catalog.json")),
    candidates: hashFile(path.join(tempRoot, "discovery", "candidates.json")),
    packs: hashFile(path.join(tempRoot, "packs.json")),
    snapshot: hashFile(path.join(tempRoot, "snapshot.json"))
  };
  const result = spawnSync(
    process.execPath,
    [
      SCRIPT,
      "--root",
      tempRoot,
      "--candidate",
      CANDIDATE,
      "--category",
      "image-processing",
      "--skip-upstream-verify",
      "--date",
      "2026-12-09"
    ],
    {
      cwd: ROOT,
      encoding: "utf8",
      env: { ...process.env, RTL_PROMOTION_TEST_MODE: "1" },
      timeout: 120000
    }
  );
  assert.equal(result.status, 0, `${result.stdout}\n${result.stderr}`);
  assert.match(result.stdout, /Dry run/);
  assert.equal(hashFile(path.join(tempRoot, "catalog.json")), before.catalog);
  assert.equal(hashFile(path.join(tempRoot, "discovery", "candidates.json")), before.candidates);
  assert.equal(hashFile(path.join(tempRoot, "packs.json")), before.packs);
  assert.equal(hashFile(path.join(tempRoot, "snapshot.json")), before.snapshot);
});

test("a promoted candidate cannot be promoted a second time", () => {
  const tempRoot = makeTempRoot();
  const first = runPromotion(tempRoot);
  assert.equal(first.status, 0, `${first.stdout}\n${first.stderr}`);
  const second = runPromotion(tempRoot);
  assert.notEqual(second.status, 0);
  assert.match(second.stderr, /must be pending/);
});

test("a lifecycle candidate preserves the last valid revision and updates packs", () => {
  const tempRoot = makeTempRoot();
  const { candidate, skill } = addLifecycleCandidate(tempRoot);
  const result = runPromotion(tempRoot, {}, candidate.candidateId);
  assert.equal(result.status, 0, `${result.stdout}\n${result.stderr}`);

  const catalog = JSON.parse(fs.readFileSync(path.join(tempRoot, "catalog.json"), "utf8"));
  const promoted = catalog.skills.find((entry) => entry.id === skill.id);
  assert.equal(promoted.status, "needs-review");
  assert.equal(promoted.source.commit, candidate.fromRevision);
  assert.equal(promoted.source.integrity.contentId, skill.source.integrity.contentId);

  const packs = JSON.parse(fs.readFileSync(path.join(tempRoot, "packs.json"), "utf8"));
  const documentPack = packs.packs.find((pack) => pack.id === "document-processing");
  assert.ok(!documentPack.skills.includes(skill.id));
  assert.notEqual(packs.packsVersion, "0.1.0");

  const candidateFile = JSON.parse(
    fs.readFileSync(path.join(tempRoot, "discovery", "candidates.json"), "utf8")
  );
  assert.equal(
    candidateFile.candidates.find((entry) => entry.candidateId === candidate.candidateId).status,
    "approved"
  );
});

test("production promotion cannot skip upstream verification", () => {
  const tempRoot = makeTempRoot();
  const result = spawnSync(
    process.execPath,
    [
      SCRIPT,
      "--root",
      tempRoot,
      "--candidate",
      CANDIDATE,
      "--category",
      "image-processing",
      "--skip-upstream-verify",
      "--write",
      "--date",
      "2026-12-09"
    ],
    {
      cwd: ROOT,
      encoding: "utf8",
      env: { ...process.env, RTL_PROMOTION_TEST_MODE: "" },
      timeout: 120000
    }
  );
  assert.notEqual(result.status, 0);
  assert.match(result.stderr, /only available in explicit test mode/);
});
