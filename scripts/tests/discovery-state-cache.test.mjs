import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { ROOT } from "../lib/repository.mjs";
import { selectDiscoveryState, isValidDiscoveryState } from "../lib/discovery-state-cache.mjs";

function state(runCounter, extra = {}) {
  return {
    schemaVersion: 2,
    runCounter,
    sources: {
      demo: {
        checkedCommit: "a".repeat(40),
        status: "complete",
        skills: {}
      }
    },
    ...extra
  };
}

test("newer repository state wins over an older cache", () => {
  const selection = selectDiscoveryState({
    repositoryState: state(5),
    cachedState: state(4)
  });
  assert.equal(selection.source, "repository");
  assert.equal(selection.state.runCounter, 5);
});

test("newer cache state wins over an older repository branch", () => {
  const selection = selectDiscoveryState({
    repositoryState: state(4),
    cachedState: state(5)
  });
  assert.equal(selection.source, "cache");
  assert.equal(selection.state.runCounter, 5);
});

test("equal run counters keep the repository branch state", () => {
  const selection = selectDiscoveryState({
    repositoryState: state(5),
    cachedState: state(5)
  });
  assert.equal(selection.source, "repository");
});

test("invalid or missing cache falls back to the repository state", () => {
  for (const cachedState of [null, { schemaVersion: 1, runCounter: 9, sources: {} }, { broken: true }]) {
    const selection = selectDiscoveryState({ repositoryState: state(3), cachedState });
    assert.equal(selection.source, "repository");
    assert.equal(selection.state.runCounter, 3);
  }
});

test("invalid repository state falls back to a valid cache", () => {
  const selection = selectDiscoveryState({
    repositoryState: { schemaVersion: 2, runCounter: 1, sources: [] },
    cachedState: state(2)
  });
  assert.equal(selection.source, "cache");
  assert.equal(selection.state.runCounter, 2);
  assert.equal(isValidDiscoveryState(selection.state), true);
});

test("both invalid produces no state instead of guessing", () => {
  const selection = selectDiscoveryState({ repositoryState: null, cachedState: { schemaVersion: 1 } });
  assert.equal(selection.source, "none");
  assert.equal(selection.state, null);
});

test("cache apply CLI writes only when the cache is newer", () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "rtl-state-cache-"));
  try {
    const target = path.join(root, "repository-state.json");
    const cached = path.join(root, "cached-state.json");
    const script = path.join(ROOT, "scripts", "apply-cached-discovery-state.mjs");
    fs.writeFileSync(target, JSON.stringify(state(2), null, 2), "utf8");
    fs.writeFileSync(cached, JSON.stringify(state(3), null, 2), "utf8");

    let result = spawnSync(process.execPath, [script, "--cached", cached, "--target", target, "--json"], {
      encoding: "utf8"
    });
    assert.equal(result.status, 0, result.stderr);
    assert.equal(JSON.parse(result.stdout).source, "cache");
    assert.equal(JSON.parse(fs.readFileSync(target, "utf8")).runCounter, 3);

    fs.writeFileSync(cached, JSON.stringify(state(1), null, 2), "utf8");
    result = spawnSync(process.execPath, [script, "--cached", cached, "--target", target, "--json"], {
      encoding: "utf8"
    });
    assert.equal(result.status, 0, result.stderr);
    assert.equal(JSON.parse(result.stdout).source, "repository");
    assert.equal(JSON.parse(fs.readFileSync(target, "utf8")).runCounter, 3);
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
});
