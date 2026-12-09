import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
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
