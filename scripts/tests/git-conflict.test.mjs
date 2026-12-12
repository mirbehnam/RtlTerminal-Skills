import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { ROOT, canonicalJson } from "../lib/repository.mjs";
import { makeTempRoot, PROMOTION_DATE } from "./fixture.mjs";
import { spawnSync } from "node:child_process";

function git(cwd, ...args) {
  const result = spawnSync("git", args, { cwd, encoding: "utf8" });
  if (result.status !== 0) {
    throw new Error(`git ${args.join(" ")} failed: ${result.stderr}`);
  }
  return result.stdout.trim();
}

test("branch preparation detects a merge conflict with main", () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "rtl-git-conflict-"));
  try {
    const remote = path.join(root, "remote.git");
    git(root, "init", "--bare", remote);
    const work = path.join(root, "work");
    git(root, "clone", remote, work);
    git(work, "config", "user.name", "conflict-test");
    git(work, "config", "user.email", "conflict-test@example.invalid");

    const file = path.join(work, "f.txt");
    fs.writeFileSync(file, "base\n", "utf8");
    git(work, "add", "f.txt");
    git(work, "commit", "-m", "base");
    git(work, "branch", "-M", "main");
    git(work, "push", "-u", "origin", "main");

    git(work, "checkout", "-b", "automation/skill-discovery");
    fs.writeFileSync(file, "branch\n", "utf8");
    git(work, "add", "f.txt");
    git(work, "commit", "-m", "branch");
    git(work, "push", "origin", "automation/skill-discovery");

    git(work, "checkout", "main");
    fs.writeFileSync(file, "main\n", "utf8");
    git(work, "add", "f.txt");
    git(work, "commit", "-m", "main");
    git(work, "push", "origin", "main");

    git(work, "fetch", "origin", "automation/skill-discovery");
    git(work, "checkout", "-B", "automation/skill-discovery", "origin/automation/skill-discovery");
    const merge = spawnSync("git", ["merge", "--no-edit", "origin/main"], {
      cwd: work,
      encoding: "utf8"
    });
    assert.notEqual(merge.status, 0, "a conflicting merge must not succeed");
    assert.match(git(work, "status", "--porcelain"), /UU f\.txt/);
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
});

test("discovery merges batch decisions by id while preserving its own queue", (t) => {
  const root = makeTempRoot(t);
  const file = path.join(root, "discovery/candidates.json");
  const queue = JSON.parse(fs.readFileSync(file, "utf8"));
  const [approved, rejected] = queue.candidates;
  git(root, "init", "-b", "main");
  git(root, "config", "user.name", "queue-test");
  git(root, "config", "user.email", "queue@example.invalid");
  git(root, "config", "core.autocrlf", "false");
  function commit(document, message) {
    fs.writeFileSync(file, canonicalJson(document));
    git(root, "add", ".");
    git(root, "commit", "-m", message);
  }
  commit(queue, "pending");
  git(root, "checkout", "-b", "automation/skill-discovery");
  const branch = structuredClone(queue);
  branch.candidates[0].summary = "Refreshed pending proposal";
  branch.candidates[1].summary = "Refreshed second proposal";
  const extra = structuredClone(branch.candidates[1]);
  extra.candidateId += "-older";
  extra.status = "blocked";
  extra.blockers = ["Manual review required."];
  branch.candidates.push(extra);
  commit(branch, "discovery refresh");
  git(root, "checkout", "main");
  Object.assign(approved, { status: "approved", approvedAt: PROMOTION_DATE, reviewNotes: "Keep approval" });
  Object.assign(rejected, { status: "rejected", reviewNotes: "Do not publish" });
  commit(queue, "batch decisions");
  git(root, "update-ref", "refs/remotes/origin/main", "HEAD");
  git(root, "checkout", "automation/skill-discovery");
  assert.throws(() => git(root, "merge", "--no-edit", "origin/main"));
  const resolver = path.join(ROOT, "scripts/resolve-discovery-merge.mjs");
  const check = spawnSync(process.execPath, [resolver, "--no-commit"], { cwd: root, encoding: "utf8" });
  assert.equal(check.status, 0, check.stderr);
  assert.equal(git(root, "rev-parse", "MERGE_HEAD"), git(root, "rev-parse", "origin/main"));
  assert.deepEqual(JSON.parse(fs.readFileSync(file, "utf8")).candidates, [approved, rejected, extra]);
  git(root, "merge", "--abort");
  assert.throws(() => git(root, "merge", "--no-edit", "origin/main"));
  const result = spawnSync(process.execPath, [resolver],
    { cwd: root, encoding: "utf8" });
  assert.equal(result.status, 0, result.stderr);
  assert.equal(git(root, "status", "--porcelain"), "");
  assert.deepEqual(JSON.parse(fs.readFileSync(file, "utf8")).candidates, [approved, rejected, extra]);
});
