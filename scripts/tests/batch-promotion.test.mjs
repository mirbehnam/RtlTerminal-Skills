import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { localReviews, makeTempRoot, PROMOTION_DATE } from "./fixture.mjs";
import path from "node:path";
import crypto from "node:crypto";
import { spawnSync } from "node:child_process";
import { runDiscovery } from "../lib/discovery.mjs";
import { DATE, makeProvider, makeSnapshot, sourcesDocument } from "./fixture-provider.mjs";
import { buildSnapshot, writeSnapshot } from "../lib/snapshot.mjs";
import { reconcileCandidates, validateCandidateFile } from "../lib/candidates.mjs";
import { bumpVersion } from "../lib/semver.mjs";
import { ROOT, canonicalJson } from "../lib/repository.mjs";
import { validateRepository } from "../lib/validation.mjs";
import { suggestCategory } from "../lib/category-suggest.mjs";

const SCRIPT = path.join(ROOT, "scripts", "batch-promote.mjs");

function hashFile(file) {
  return crypto.createHash("sha256").update(fs.readFileSync(file)).digest("hex");
}

function runBatch(tempRoot, { write = true, extraArgs = [], extraEnv = {}, verify = false } = {}) {
  const output = path.join(tempRoot, "batch-output.json");
  const report = path.join(tempRoot, "batch-report.md");
  const args = [
    ...(verify ? ["--import", new URL("./fixture-upstream.mjs", import.meta.url).href] : []),
    SCRIPT,
    "--root",
    tempRoot,
    "--source-candidates",
    path.join(tempRoot, "discovery", "candidates.json"),
    ...(verify ? [] : ["--skip-upstream-verify"]),
    "--date",
    PROMOTION_DATE,
    "--json",
    "--output",
    output,
    "--report",
    report,
    ...extraArgs
  ];
  if (write) args.push("--write");
  else args.push("--dry-run");
  const result = spawnSync(process.execPath, args, {
    cwd: ROOT,
    encoding: "utf8",
    env: { ...process.env, RTL_PROMOTION_TEST_MODE: verify ? "" : "1", ...extraEnv },
    timeout: 120000
  });
  return { result, output, report };
}

function readJson(file) {
  return JSON.parse(fs.readFileSync(file, "utf8"));
}

test("batch promotion writes one catalog update and preserves queue history", (t) => {
  const tempRoot = makeTempRoot(t);
  const beforeCatalog = readJson(path.join(tempRoot, "catalog.json"));
  const beforeCandidates = readJson(path.join(tempRoot, "discovery", "candidates.json"));
  const { result, output } = runBatch(tempRoot);
  assert.equal(result.status, 0, `${result.stdout}\n${result.stderr}`);
  const batch = readJson(output);
  assert.ok(batch.promoted.length > 0, "expected at least one promotion");
  assert.equal(batch.catalogVersion, readJson(path.join(tempRoot, "catalog.json")).catalogVersion);
  assert.notEqual(batch.catalogVersion, beforeCatalog.catalogVersion);

  const catalog = readJson(path.join(tempRoot, "catalog.json"));
  const candidates = readJson(path.join(tempRoot, "discovery", "candidates.json"));
  assert.ok(catalog.skills.length > beforeCatalog.skills.length);

  const byId = new Map(candidates.candidates.map((candidate) => [candidate.candidateId, candidate]));
  for (const promoted of batch.promoted) {
    const candidate = [...byId.values()].find((entry) => entry.logicalId === promoted.id && entry.status === "approved");
    assert.ok(candidate, `expected an approved candidate for ${promoted.id}`);
  }
  for (const skipped of batch.skipped) {
    const before = beforeCandidates.candidates.find((entry) => entry.candidateId === skipped.candidateId);
    if (before?.status === "pending" || before?.status === "blocked") {
      assert.ok(byId.has(skipped.candidateId), `skipped active candidate was lost: ${skipped.candidateId}`);
    }
  }
  const validation = validateRepository(tempRoot);
  assert.equal(validation.ok, true, JSON.stringify(validation.errors.slice(0, 5), null, 2));
});

test("batch promotion dry-run writes no data files", (t) => {
  const tempRoot = makeTempRoot(t);
  const before = {
    catalog: hashFile(path.join(tempRoot, "catalog.json")),
    candidates: hashFile(path.join(tempRoot, "discovery", "candidates.json")),
    snapshot: hashFile(path.join(tempRoot, "snapshot.json"))
  };
  const { result, output } = runBatch(tempRoot, { write: false });
  assert.equal(result.status, 0, `${result.stdout}\n${result.stderr}`);
  const batch = readJson(output);
  assert.equal(batch.dryRun, true);
  assert.equal(hashFile(path.join(tempRoot, "catalog.json")), before.catalog);
  assert.equal(hashFile(path.join(tempRoot, "discovery", "candidates.json")), before.candidates);
  assert.equal(hashFile(path.join(tempRoot, "snapshot.json")), before.snapshot);
});

test("batch promotion limit leaves remaining candidates pending", (t) => {
  const tempRoot = makeTempRoot(t);
  const { result, output } = runBatch(tempRoot, { extraArgs: ["--max", "1"] });
  assert.equal(result.status, 0, `${result.stdout}\n${result.stderr}`);
  const batch = readJson(output);
  assert.equal(batch.promoted.length, 1);
  assert.ok(batch.skipped.some((entry) => /Batch limit/.test(entry.reason)));
  const candidates = readJson(path.join(tempRoot, "discovery", "candidates.json"));
  assert.ok(candidates.candidates.some((candidate) => candidate.status === "pending"));
});

test("batch promotion rolls back catalog, candidates and snapshot on failure", (t) => {
  const tempRoot = makeTempRoot(t);
  const before = {
    catalog: hashFile(path.join(tempRoot, "catalog.json")),
    candidates: hashFile(path.join(tempRoot, "discovery", "candidates.json")),
    snapshot: hashFile(path.join(tempRoot, "snapshot.json"))
  };
  const { result } = runBatch(tempRoot, { extraEnv: { RTL_PROMOTION_TEST_FAIL: "after-write" } });
  assert.notEqual(result.status, 0);
  assert.match(result.stderr, /Simulated .*promotion failure after file writes/);
  assert.equal(hashFile(path.join(tempRoot, "catalog.json")), before.catalog);
  assert.equal(hashFile(path.join(tempRoot, "discovery", "candidates.json")), before.candidates);
  assert.equal(hashFile(path.join(tempRoot, "snapshot.json")), before.snapshot);
});

test("category suggestions cover representative review cases", (t) => {
  const categories = readJson(path.join(makeTempRoot(t), "categories.json")).categories;
  const categoryIds = new Set(categories.map((category) => category.id));
  const cases = [
    ["internal-comms", "Internal communications newsletter and FAQ workflows.", ["communication"], "office-productivity"],
    ["slack-gif-creator", "Creates animated GIF images for Slack.", ["gif", "image"], "image-processing"],
    ["figma", "Reads and edits Figma design files.", ["figma", "design"], "ui-ux-design"],
    ["hyperframes", "Renders video and motion graphics with HyperFrames.", ["video", "remotion"], "video-multimedia"],
    ["agent-desktop-ffi", "FFI bridge for desktop automation.", ["desktop", "ffi"], "desktop-automation"],
    ["style-sampling", "Samples visual styles from references.", ["style", "design"], "ui-ux-design"]
  ];
  for (const [name, description, tags, expected] of cases) {
    const suggestion = suggestCategory({ name, description, tags, categoryIds });
    assert.equal(suggestion.category, expected, `${name}: ${suggestion.reason}`);
  }
  const unknown = suggestCategory({ name: "mystery", description: "No known terms.", tags: [], categoryIds });
  assert.equal(unknown.category, null);
});

test("batch output passes all repository gates and replaying stale discovery is a no-op", (t) => {
  const root = makeTempRoot(t);
  const files = ["catalog.json", "discovery/candidates.json", "snapshot.json", "packs.json"]
    .map((file) => path.join(root, file));
  const [catalogPath, queuePath, snapshotPath] = files;
  const catalog = readJson(catalogPath);
  catalog.catalogVersion = bumpVersion(catalog.catalogVersion, "minor");
  fs.writeFileSync(catalogPath, canonicalJson(catalog));
  writeSnapshot(root);
  const stale = path.join(root, "discovery-branch.json");
  fs.copyFileSync(queuePath, stale);
  const queue = readJson(stale);
  const extraArgs = ["--source-candidates", stale];
  const first = runBatch(root, { extraArgs, verify: true });
  assert.equal(first.result.status, 0, first.result.stderr);
  assert.deepEqual(readJson(first.output).skipped, []);
  assert.equal(readJson(first.output).promoted.length, queue.candidates.length);
  const { ok, errors, documents } = validateRepository(root);
  assert.equal(ok, true, JSON.stringify(errors));
  assert.deepEqual(validateCandidateFile(documents.candidates), []);
  assert.equal(documents.catalog.catalogVersion, bumpVersion(catalog.catalogVersion, "minor"));
  assert.equal(documents.catalog.skills.length, catalog.skills.length + queue.candidates.length);
  assert.equal(fs.readFileSync(snapshotPath, "utf8"), buildSnapshot(root).output);
  for (const candidate of documents.candidates.candidates) {
    assert.equal(candidate.status, "approved");
    assert.equal(candidate.approvedAt, PROMOTION_DATE);
    const skill = documents.catalog.skills.find((entry) => entry.id === candidate.logicalId);
    assert.equal(skill.source.integrity.contentId, candidate.proposedSkill.source.integrity.contentId);
  }
  const hashes = files.map(hashFile);
  const replay = runBatch(root, { extraArgs: [...extraArgs, "--date", "2026-12-11"] });
  assert.equal(replay.result.status, 0, replay.result.stderr);
  assert.equal(readJson(replay.output).changed, false);
  assert.deepEqual(files.map(hashFile), hashes);
});

test("discovery and batch retain curated metadata but require external service evidence", async (t) => {
  const root = makeTempRoot(t);
  const catalogPath = path.join(root, "catalog.json");
  const queuePath = path.join(root, "discovery/candidates.json");
  const catalog = readJson(catalogPath);
  const skill = catalog.skills[0];
  skill.featured = true;
  skill.dependencies.optional = [{
    ...skill.dependencies.required[0], id: "external-service/demo-api", name: "Demo API"
  }];
  skill.security.externalServices = ["demo-api"];
  skill.security.networkRequirements = "optional";
  skill.security.knownConcerns = ["Optional service uses paid credits."];
  const result = await runDiscovery({
    localReviews,
    sourcesDocument: sourcesDocument(),
    catalog: { skills: [skill] },
    provider: makeProvider({
      commit: "b".repeat(40),
      snapshot: makeSnapshot({ description: "Changed image editing instructions." })
    }),
    date: DATE
  });
  const [update] = result.candidates;
  assert.equal(update.proposedSkill.featured, true);
  assert.deepEqual(update.proposedSkill.security.externalServices, ["demo-api"]);
  // A stale discovery branch predates the maintainer edits and service fix.
  update.proposedSkill.featured = false;
  update.proposedSkill.security.externalServices = [];
  update.proposedSkill.security.networkRequirements = "unknown";
  update.proposedSkill.security.knownConcerns = [];
  skill.displayName = "Curated Demo";
  skill.category = "development";
  fs.writeFileSync(catalogPath, canonicalJson(catalog));
  fs.writeFileSync(queuePath, canonicalJson({ schemaVersion: 2, candidates: [update] }));
  writeSnapshot(root);
  const batch = runBatch(root);
  assert.equal(batch.result.status, 0, batch.result.stderr);
  assert.deepEqual(readJson(batch.output).skipped, []);
  const updated = readJson(catalogPath).skills.find((s) => s.id === skill.id);
  for (const key of ["featured", "category", "displayName", "addedAt"]) {
    assert.equal(updated[key], skill[key]);
  }
  for (const key of ["externalServices", "networkRequirements", "knownConcerns"]) {
    assert.deepEqual(updated.security[key], skill.security[key]);
  }
  assert.equal(updated.security.automatedScan.commit, update.toRevision);
  assert.equal(updated.source.commit, update.toRevision);
  assert.deepEqual(validateRepository(root).errors, []);
  updated.security.externalServices = [];
  const invalid = readJson(catalogPath);
  invalid.skills[0] = updated;
  fs.writeFileSync(catalogPath, canonicalJson(invalid));
  writeSnapshot(root);
  assert.ok(validateRepository(root).errors.some((error) => error.code === "skill.dependencies.service"));
});

test("queue reconciliation respects supersession, review history and fresh security blockers", (t) => {
  const root = makeTempRoot(t);
  const target = readJson(path.join(root, "discovery/candidates.json"));
  const stale = structuredClone(target);
  const [first, second] = target.candidates;
  Object.assign(first, { status: "approved", approvedAt: PROMOTION_DATE, reviewNotes: "Reviewed." });
  Object.assign(second, { status: "superseded", supersededBy: "replacement" });
  assert.deepEqual(reconcileCandidates(target, stale, PROMOTION_DATE), target);
  Object.assign(stale.candidates[0], { status: "blocked", blockers: ["New high finding."] });
  const blocked = reconcileCandidates(target, stale, PROMOTION_DATE);
  const [invalidated] = blocked.candidates;
  assert.equal(invalidated.status, "blocked");
  assert.equal(invalidated.approvedAt, first.approvedAt);
  assert.equal(invalidated.reviewNotes, first.reviewNotes);
  assert.equal(invalidated.invalidatedAt, PROMOTION_DATE);
  assert.ok(invalidated.reviewHistory.length > 0);
  Object.assign(stale.candidates[0], { status: "pending", blockers: [] });
  assert.deepEqual(reconcileCandidates(blocked, stale, PROMOTION_DATE), blocked);
  stale.candidates[0].observation.runId++;
  const [refreshed] = reconcileCandidates(blocked, stale, PROMOTION_DATE).candidates;
  assert.equal(refreshed.status, "pending");
  assert.deepEqual(refreshed.reviewHistory, invalidated.reviewHistory);
});
