import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { ROOT } from "../lib/repository.mjs";

const GATE = path.join(ROOT, "scripts", "discovery-gate.mjs");
const SUMMARY = path.join(ROOT, "scripts", "discovery-summary.mjs");

function writeReport(status) {
  const file = path.join(fs.mkdtempSync(path.join(os.tmpdir(), "rtl-discovery-")), "run.json");
  fs.writeFileSync(
    file,
    JSON.stringify({
      summary: { status, candidates: 0, errors: status === "failed" ? 1 : 0, truncated: 0 },
      reports: [
        {
          sourceId: "demo",
          status,
          observedCommit: "a".repeat(40),
          checkedCommit: "a".repeat(40),
          skills: 1,
          totalSkills: 1,
          candidates: 0,
          failedSkills: 0,
          deferredSkills: 0
        }
      ],
      errors: status === "failed" ? [{ sourceId: "demo", message: "timeout" }] : [],
      candidates: []
    }),
    "utf8"
  );
  return file;
}

test("discovery gate fails hard failures and passes partial work", () => {
  const failed = spawnSync(process.execPath, [GATE, writeReport("failed")], { encoding: "utf8" });
  assert.notEqual(failed.status, 0);
  const rateLimited = spawnSync(process.execPath, [GATE, writeReport("rate-limited")], { encoding: "utf8" });
  assert.notEqual(rateLimited.status, 0);
  const partial = spawnSync(process.execPath, [GATE, writeReport("partial")], { encoding: "utf8" });
  assert.equal(partial.status, 0, partial.stderr);
  const completed = spawnSync(process.execPath, [GATE, writeReport("completed")], { encoding: "utf8" });
  assert.equal(completed.status, 0, completed.stderr);
});

test("discovery summary reflects run status and deferred work", () => {
  const result = spawnSync(process.execPath, [SUMMARY, writeReport("partial")], { encoding: "utf8" });
  assert.equal(result.status, 0, result.stderr);
  assert.match(result.stdout, /Status: \*\*partial\*\*/);
  assert.match(result.stdout, /Deferred/);
});
