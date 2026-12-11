import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { makeTempRoot, PROMOTION_DATE } from "./fixture.mjs";
import path from "node:path";
import crypto from "node:crypto";
import { spawnSync } from "node:child_process";
import { buildSnapshot, writeSnapshot } from "../lib/snapshot.mjs";
import { validateCandidateFile } from "../lib/candidates.mjs";
import { bumpVersion } from "../lib/semver.mjs";
import { ROOT, canonicalJson } from "../lib/repository.mjs";
import { validateRepository } from "../lib/validation.mjs";
import { suggestCategory } from "../lib/category-suggest.mjs";

const SCRIPT = path.join(ROOT, "scripts", "batch-promote.mjs");

function hashFile(file) {
  return crypto.createHash("sha256").update(fs.readFileSync(file)).digest("hex");
}

function runBatch(tempRoot, { write = true, extraArgs = [], extraEnv = {} } = {}) {
  const output = path.join(tempRoot, "batch-output.json");
  const report = path.join(tempRoot, "batch-report.md");
  const args = [
    SCRIPT,
    "--root",
    tempRoot,
    "--source-candidates",
    path.join(tempRoot, "discovery", "candidates.json"),
    "--skip-upstream-verify",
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
    env: { ...process.env, RTL_PROMOTION_TEST_MODE: "1", ...extraEnv },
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
  const first = runBatch(root, { extraArgs });
  assert.equal(first.result.status, 0, first.result.stderr);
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
