import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import crypto from "node:crypto";
import { spawnSync } from "node:child_process";
import { ROOT } from "../lib/repository.mjs";
import { validateRepository } from "../lib/validation.mjs";
import { suggestCategory } from "../lib/category-suggest.mjs";

const SCRIPT = path.join(ROOT, "scripts", "batch-promote.mjs");
const SOURCE_CANDIDATES = path.join(ROOT, "discovery", "candidates.json");

function copyFile(relativePath, tempRoot) {
  const target = path.join(tempRoot, relativePath);
  fs.mkdirSync(path.dirname(target), { recursive: true });
  fs.copyFileSync(path.join(ROOT, relativePath), target);
}

function makeTempRoot() {
  const tempRoot = fs.mkdtempSync(path.join(os.tmpdir(), "rtl-batch-"));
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

function runBatch(tempRoot, { write = true, extraArgs = [], extraEnv = {} } = {}) {
  const output = path.join(tempRoot, "batch-output.json");
  const report = path.join(tempRoot, "batch-report.md");
  const args = [
    SCRIPT,
    "--root",
    tempRoot,
    "--source-candidates",
    SOURCE_CANDIDATES,
    "--skip-upstream-verify",
    "--date",
    "2026-12-11",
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

test("batch promotion writes one catalog update and preserves queue history", () => {
  const tempRoot = makeTempRoot();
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

test("batch promotion dry-run writes no data files", () => {
  const tempRoot = makeTempRoot();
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

test("batch promotion limit leaves remaining candidates pending", () => {
  const tempRoot = makeTempRoot();
  const { result, output } = runBatch(tempRoot, { extraArgs: ["--max", "1"] });
  assert.equal(result.status, 0, `${result.stdout}\n${result.stderr}`);
  const batch = readJson(output);
  assert.equal(batch.promoted.length, 1);
  assert.ok(batch.skipped.some((entry) => /Batch limit/.test(entry.reason)));
  const candidates = readJson(path.join(tempRoot, "discovery", "candidates.json"));
  assert.ok(candidates.candidates.some((candidate) => candidate.status === "pending"));
});

test("batch promotion rolls back catalog, candidates and snapshot on failure", () => {
  const tempRoot = makeTempRoot();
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

test("category suggestions cover the current review queue", () => {
  const categories = readJson(path.join(ROOT, "categories.json")).categories;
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
