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

function runPromotion(tempRoot, extraEnv = {}) {
  return spawnSync(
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
      env: { ...process.env, ...extraEnv },
      timeout: 120000
    }
  );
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

test("a promoted candidate cannot be promoted a second time", () => {
  const tempRoot = makeTempRoot();
  const first = runPromotion(tempRoot);
  assert.equal(first.status, 0, `${first.stdout}\n${first.stderr}`);
  const second = runPromotion(tempRoot);
  assert.notEqual(second.status, 0);
  assert.match(second.stderr, /must be pending/);
});
