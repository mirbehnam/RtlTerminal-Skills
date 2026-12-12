import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { localReviews, makeTempRoot, PROMOTION_DATE, NEW_ID, CANDIDATE } from "./fixture.mjs";
import path from "node:path";
import crypto from "node:crypto";
import { spawnSync } from "node:child_process";
import { runDiscovery } from "../lib/discovery.mjs";
import { makeProvider, makeSnapshot, sourcesDocument, DATE } from "./fixture-provider.mjs";
import { validateRepository } from "../lib/validation.mjs";
import { ROOT, canonicalJson } from "../lib/repository.mjs";

const SCRIPT = path.join(ROOT, "scripts", "promote-candidate.mjs");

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
      PROMOTION_DATE
    ],
    {
      cwd: ROOT,
      encoding: "utf8",
      env: { ...process.env, RTL_PROMOTION_TEST_MODE: "1", ...extraEnv },
      timeout: 120000
    }
  );
}

function addSecurityStatusCandidate(tempRoot, skillId = "demo/skills/demo-a") {
  const catalogPath = path.join(tempRoot, "catalog.json");
  const candidatesPath = path.join(tempRoot, "discovery", "candidates.json");
  const catalog = JSON.parse(fs.readFileSync(catalogPath, "utf8"));
  const skill = catalog.skills.find((entry) => entry.id === skillId);
  assert.ok(skill, `expected the ${skillId} catalog entry`);
  const newRevision = "e".repeat(40);
  const proposedSkill = structuredClone(skill);
  proposedSkill.status = "needs-review";
  proposedSkill.statusNotes =
    "New automated security findings require maintainer review at the pinned content revision.";
  proposedSkill.updatedAt = PROMOTION_DATE;
  proposedSkill.featured = false;
  proposedSkill.security.reviewStatus = "flagged";
  proposedSkill.security.automatedScan = {
    ...proposedSkill.security.automatedScan,
    commit: skill.source.commit,
    checkedAt: PROMOTION_DATE,
    findings: [
      {
        rule: "demo-high",
        severity: "high",
        file: "SKILL.md",
        line: 1,
        message: "Synthetic high finding for promotion testing."
      }
    ],
    summary: { info: 0, low: 0, medium: 0, high: 1, critical: 0 }
  };
  proposedSkill.security.knownConcerns = [
    ...new Set([
      ...(proposedSkill.security.knownConcerns || []),
      "Automated static scan found high-severity patterns; manual review is required."
    ])
  ];
  const candidate = {
    candidateId: `metadata-correction:${skill.id}:${newRevision}:security-status`,
    kind: "metadata-correction",
    status: "pending",
    logicalId: skill.id,
    sourceId: skill.identity.sourceId,
    sourcePath: skill.source.path,
    title: `Security review required: ${skill.id}`,
    summary: "Automated security assessment changed for the pinned content.",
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
    proposedSkill,
    changes: {
      filesAdded: [],
      filesRemoved: [],
      filesModified: [],
      licenseChanged: false,
      dependenciesChanged: false,
      lifecycleChanged: true
    },
    evidence: {
      reason: "New automated security findings require review without publishing changed content.",
      securityStatus: true,
      observedRevision: newRevision,
      lastValidRevision: skill.source.commit,
      contentId: skill.source.integrity.contentId,
      securitySummary: proposedSkill.security.automatedScan.summary
    },
    observation: { runId: 1, observedAt: PROMOTION_DATE, observedCommit: newRevision },
    blockers: [],
    reasons: ["The pinned content is unchanged; only the published status is downgraded."],
    createdAt: PROMOTION_DATE,
    updatedAt: PROMOTION_DATE,
    approvedAt: null,
    reviewNotes: null
  };
  const candidateFile = JSON.parse(fs.readFileSync(candidatesPath, "utf8"));
  candidateFile.candidates.push(candidate);
  fs.writeFileSync(candidatesPath, `${JSON.stringify(candidateFile, null, 2)}\n`, "utf8");
  return { candidate, skill };
}

function addLifecycleCandidate(tempRoot) {
  const catalogPath = path.join(tempRoot, "catalog.json");
  const candidatesPath = path.join(tempRoot, "discovery", "candidates.json");
  const catalog = JSON.parse(fs.readFileSync(catalogPath, "utf8"));
  const skill = catalog.skills.find((entry) => entry.id === "demo/skills/demo-a");
  assert.ok(skill, "expected the fixture document skill");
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
    observation: { runId: 1, observedAt: PROMOTION_DATE, observedCommit: newRevision },
    blockers: [],
    reasons: ["Review whether the skill moved or was removed."],
    createdAt: PROMOTION_DATE,
    updatedAt: PROMOTION_DATE,
    approvedAt: null,
    reviewNotes: null
  };
  const candidateFile = JSON.parse(fs.readFileSync(candidatesPath, "utf8"));
  candidateFile.candidates.push(candidate);
  fs.writeFileSync(candidatesPath, `${JSON.stringify(candidateFile, null, 2)}\n`, "utf8");
  return { candidate, skill };
}

test("candidate promotion writes catalog, candidate state and snapshot", (t) => {
  const tempRoot = makeTempRoot(t);
  const result = runPromotion(tempRoot);
  assert.equal(result.status, 0, `${result.stdout}\n${result.stderr}`);
  const catalog = JSON.parse(fs.readFileSync(path.join(tempRoot, "catalog.json"), "utf8"));
  const candidateFile = JSON.parse(fs.readFileSync(path.join(tempRoot, "discovery", "candidates.json"), "utf8"));
  const promoted = catalog.skills.find((skill) => skill.id === NEW_ID);
  const candidate = candidateFile.candidates.find((entry) => entry.candidateId === CANDIDATE);
  assert.ok(promoted, "promoted skill must exist");
  assert.equal(promoted.category, "image-processing");
  assert.equal(candidate.status, "approved");
  assert.ok(candidate.approvedAt);
  assert.ok(candidate.reviewHistory.some((entry) => entry.reason === "Promoted to catalog."));
  assert.ok(fs.existsSync(path.join(tempRoot, "snapshot.json")));
});

test("candidate promotion rolls back all files after a simulated post-write failure", (t) => {
  const tempRoot = makeTempRoot(t);
  const before = {
    catalog: hashFile(path.join(tempRoot, "catalog.json")),
    candidates: hashFile(path.join(tempRoot, "discovery", "candidates.json")),
    snapshot: hashFile(path.join(tempRoot, "snapshot.json"))
  };
  const result = runPromotion(tempRoot, { RTL_PROMOTION_TEST_FAIL: "after-write" });
  assert.notEqual(result.status, 0);
  assert.match(result.stderr, /Simulated .*promotion failure after file writes/);
  assert.equal(hashFile(path.join(tempRoot, "catalog.json")), before.catalog);
  assert.equal(hashFile(path.join(tempRoot, "discovery", "candidates.json")), before.candidates);
  assert.equal(hashFile(path.join(tempRoot, "snapshot.json")), before.snapshot);
});

test("candidate promotion dry-run performs checks without writing", (t) => {
  const tempRoot = makeTempRoot(t);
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
      PROMOTION_DATE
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

test("a promoted candidate cannot be promoted a second time", (t) => {
  const tempRoot = makeTempRoot(t);
  const first = runPromotion(tempRoot);
  assert.equal(first.status, 0, `${first.stdout}\n${first.stderr}`);
  const second = runPromotion(tempRoot);
  assert.notEqual(second.status, 0);
  assert.match(second.stderr, /must be pending/);
});

test("a lifecycle candidate preserves the last valid revision and updates packs", (t) => {
  const tempRoot = makeTempRoot(t);
  const before = JSON.parse(fs.readFileSync(path.join(tempRoot, "packs.json"), "utf8"));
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
  assert.notEqual(packs.packsVersion, before.packsVersion);

  const candidateFile = JSON.parse(
    fs.readFileSync(path.join(tempRoot, "discovery", "candidates.json"), "utf8")
  );
  assert.equal(
    candidateFile.candidates.find((entry) => entry.candidateId === candidate.candidateId).status,
    "approved"
  );
});

test("a security status candidate downgrades an unsafe published skill without changing content", (t) => {
  const tempRoot = makeTempRoot(t);
  const { candidate, skill } = addSecurityStatusCandidate(tempRoot);
  const result = runPromotion(tempRoot, {}, candidate.candidateId);
  assert.equal(result.status, 0, `${result.stdout}\n${result.stderr}`);

  const catalog = JSON.parse(fs.readFileSync(path.join(tempRoot, "catalog.json"), "utf8"));
  const promoted = catalog.skills.find((entry) => entry.id === skill.id);
  assert.equal(promoted.status, "needs-review");
  assert.equal(promoted.source.commit, skill.source.commit);
  assert.equal(promoted.source.integrity.contentId, skill.source.integrity.contentId);
  assert.equal(promoted.security.reviewStatus, "flagged");
  assert.equal(promoted.security.automatedScan.summary.high, 1);

  const packs = JSON.parse(fs.readFileSync(path.join(tempRoot, "packs.json"), "utf8"));
  const documentPack = packs.packs.find((pack) => pack.id === "document-processing");
  assert.ok(!documentPack.skills.includes(skill.id));

  const candidateFile = JSON.parse(
    fs.readFileSync(path.join(tempRoot, "discovery", "candidates.json"), "utf8")
  );
  assert.equal(
    candidateFile.candidates.find((entry) => entry.candidateId === candidate.candidateId).status,
    "approved"
  );
});

test("a security downgrade removes a pack that would fall below two skills", (t) => {
  const tempRoot = makeTempRoot(t);
  const { candidate, skill } = addSecurityStatusCandidate(
    tempRoot,
    "demo/skills/demo-d"
  );
  const result = runPromotion(tempRoot, {}, candidate.candidateId);
  assert.equal(result.status, 0, `${result.stdout}\n${result.stderr}`);

  const catalog = JSON.parse(fs.readFileSync(path.join(tempRoot, "catalog.json"), "utf8"));
  const promoted = catalog.skills.find((entry) => entry.id === skill.id);
  assert.equal(promoted.status, "needs-review");

  const packs = JSON.parse(fs.readFileSync(path.join(tempRoot, "packs.json"), "utf8"));
  assert.equal(
    packs.packs.some((pack) => pack.id === "ai-agent-developer"),
    false,
    "a security downgrade must not be blocked by a two-skill pack"
  );
});

test("production promotion cannot skip upstream verification", (t) => {
  const tempRoot = makeTempRoot(t);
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
      PROMOTION_DATE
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

test("a stale active update cannot reactivate a skill after a security downgrade", async (t) => {
  const root = makeTempRoot(t);
  const { candidate, skill } = addSecurityStatusCandidate(root);
  const discovery = await runDiscovery({
    localReviews,
    sourcesDocument: sourcesDocument(),
    catalog: { skills: [skill] },
    provider: makeProvider({
      commit: "c".repeat(40),
      snapshot: makeSnapshot({ description: "Updated image generation instructions." })
    }),
    date: DATE
  });
  const [update] = discovery.candidates;
  assert.equal(update.status, "pending");
  const source = path.join(root, "stale.json");
  fs.writeFileSync(source, canonicalJson({ schemaVersion: 2, candidates: [update] }));
  const downgrade = runPromotion(root, {}, candidate.candidateId);
  assert.equal(downgrade.status, 0, downgrade.stderr);
  const batch = spawnSync(process.execPath, [
    path.join(ROOT, "scripts/batch-promote.mjs"), "--root", root, "--source-candidates", source,
    "--date", PROMOTION_DATE, "--write", "--skip-upstream-verify"
  ], { encoding: "utf8", env: { ...process.env, RTL_PROMOTION_TEST_MODE: "1" } });
  assert.equal(batch.status, 0, batch.stderr);
  assert.match(batch.stdout, /Reactivation requires explicit maintainer review/);
  const { errors, documents } = validateRepository(root);
  assert.deepEqual(errors, []);
  const current = documents.catalog.skills.find((entry) => entry.id === skill.id);
  assert.equal(current.status, "needs-review");
  assert.equal(current.security.reviewStatus, "flagged");
  assert.equal(current.source.commit, skill.source.commit);
  assert.ok(documents.packs.packs.every((pack) => !pack.skills.includes(skill.id)));
});
