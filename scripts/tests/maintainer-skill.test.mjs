import assert from "node:assert/strict";
import test from "node:test";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import crypto from "node:crypto";
import { execFileSync, spawnSync } from "node:child_process";
import { inspectRepo } from "../../skills/rtl-terminal-skills-maintainer/scripts/repo-status.mjs";
import { ROOT } from "../lib/repository.mjs";

const script = path.join(ROOT, "skills/rtl-terminal-skills-maintainer/scripts/repo-status.mjs");
const hash = (bytes) => "sha256:" + crypto.createHash("sha256").update(bytes).digest("hex");
function fixture(t) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "rtl-maintainer-"));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  const write = (name, data) => {
    fs.mkdirSync(path.dirname(path.join(root, name)), { recursive: true });
    fs.writeFileSync(path.join(root, name), JSON.stringify(data) + "\n");
  };
  write("package.json", { name: "rtl-terminal-skills", repository: { url: "https://github.com/mirbehnam/RtlTerminal-Skills.git" },
    scripts: { validate: "node should-not-run.mjs" } });
  fs.writeFileSync(path.join(root, "should-not-run.mjs"), "throw new Error('Repository scripts must not execute');");
  write("catalog.json", { id: "rtl-terminal-skills", catalogVersion: "1.2.3", schemaVersion: 2,
    skills: [{ id: "fixture/one/demo", status: "active" }] });
  write("packs.json", { packsVersion: "1.0.0", packs: [{ id: "fixture-pack" }] });
  write("discovery-sources.json", { sources: [{ id: "fixture" }] });
  write("discovery/candidates.json", { candidates: [{ status: "pending" }, { status: "blocked" }] });
  write("catalog-channel.json", { schemaVersion: 1, branch: "catalog-v2", currentBranch: "catalog-v2",
    legacySnapshot: "compat/0.7.0/snapshot.json" });
  for (const name of ["categories.json", "sources.json"]) write(name, {});
  for (const name of ["catalog", "categories", "packs", "sources", "snapshot", "candidates", "discovery-sources"])
    write(`schemas/${name}.schema.json`, {});
  const paths = ["catalog.json", "categories.json", "packs.json", "sources.json",
    ...fs.readdirSync(path.join(root, "schemas")).map((name) => "schemas/" + name)].sort();
  const snapshot = { catalogVersion: "1.2.3", snapshotVersion: "1.2.3", base: { kind: "branch", ref: "catalog-v2" },
    files: paths.map((name) => { const bytes = fs.readFileSync(path.join(root, name));
      return { path: name, bytes: bytes.length, sha256: hash(bytes) }; }) };
  snapshot.contentId = hash(snapshot.files.map((file) => `${file.path}\t${file.sha256}\n`).join(""));
  write("snapshot.json", snapshot);
  return { root, write, snapshot };
}

test("installed maintainer inspector uses an explicit checkout without changing files or Git index", (t) => {
  const { root } = fixture(t);
  execFileSync("git", ["init", root], { stdio: "pipe" });
  execFileSync("git", ["-C", root, "add", "--", "."], { stdio: "pipe" });
  const names = ["catalog.json", "packs.json", "snapshot.json", "package.json", ".git/index"];
  const before = names.map((name) => fs.readFileSync(path.join(root, name)));
  const run = spawnSync(process.execPath, [script, "--repo", root], { cwd: os.tmpdir(), encoding: "utf8" });
  assert.equal(run.status, 0, run.stderr);
  const report = JSON.parse(run.stdout);
  assert.equal(report.publicationTarget, "catalog-v2");
  assert.equal(report.counts.skills, 1);
  assert.deepEqual(report.counts.candidateStatuses, { pending: 1, blocked: 1 });
  assert.equal(report.checks.distributionHashesMatch, true);
  assert.equal(report.checks.fullRepositoryValidationRun, false);
  assert.equal(report.checks.upstreamVerificationRun, false);
  for (const [index, name] of names.entries()) assert.deepEqual(fs.readFileSync(path.join(root, name)), before[index]);
});

test("maintainer inspector detects same-size tampering and rejects Snapshot path escapes", (t) => {
  const { root, write, snapshot } = fixture(t);
  const catalog = path.join(root, "catalog.json");
  fs.writeFileSync(catalog, fs.readFileSync(catalog, "utf8").replace("fixture/one/demo", "fixture/two/demo"));
  assert.ok(inspectRepo(root).checks.integrityErrors.some((error) => error.includes("Hash mismatch: catalog.json")));
  snapshot.files[0].path = "../outside.json";
  write("snapshot.json", snapshot);
  assert.match(inspectRepo(root).checks.integrityErrors[0], /distribution paths/);
});

test("maintainer inspector detects a rebuilt but changed frozen legacy distribution", (t) => {
  const { root, write, snapshot } = fixture(t);
  snapshot.base.ref = "main";
  write("snapshot.json", snapshot);
  write("compat/0.7.0/snapshot.json", snapshot);
  write("catalog-channel.json", { branch: "main", currentBranch: "catalog-v2", legacySnapshot: "compat/0.7.0/snapshot.json" });
  assert.equal(inspectRepo(root).checks.distributionHashesMatch, true);
  const changed = structuredClone(snapshot);
  const catalog = JSON.parse(fs.readFileSync(path.join(root, "catalog.json"), "utf8"));
  catalog.skills.push({ status: "active" });
  write("catalog.json", catalog);
  const file = changed.files.find((file) => file.path === "catalog.json");
  const bytes = fs.readFileSync(path.join(root, "catalog.json"));
  file.bytes = bytes.length; file.sha256 = hash(bytes);
  changed.contentId = hash(changed.files.map((file) => `${file.path}\t${file.sha256}\n`).join(""));
  write("snapshot.json", changed);
  assert.ok(inspectRepo(root).checks.integrityErrors.some((error) => error.startsWith("Frozen legacy baseline:")));
});

test("maintainer inspector rejects unrelated repositories and requires explicit CLI scope", (t) => {
  const { root, write } = fixture(t);
  write("package.json", { name: "different-project" });
  assert.throws(() => inspectRepo(root), /not the expected/);
  const noScope = spawnSync(process.execPath, [script], { encoding: "utf8" });
  assert.equal(noScope.status, 2);
  assert.match(noScope.stderr, /explicit --repo/);
});

test("maintainer inspector supports independent catalogs only with an explicit matching repository scope", (t) => {
  const { root, write, snapshot } = fixture(t);
  const expectedRepository = "https://github.com/example-owner/my-catalog";
  write("package.json", { name: "my-catalog", repository: { url: expectedRepository + ".git" }, scripts: {} });
  write("catalog.json", { id: "my-catalog", repository: expectedRepository, catalogVersion: "1.2.3", schemaVersion: 2, skills: [] });
  write("catalog-channel.json", { schemaVersion: 1, branch: "main", currentBranch: "main" });
  const bytes = fs.readFileSync(path.join(root, "catalog.json"));
  const file = snapshot.files.find((entry) => entry.path === "catalog.json");
  file.bytes = bytes.length; file.sha256 = hash(bytes);
  snapshot.contentId = hash(snapshot.files.map((entry) => `${entry.path}\t${entry.sha256}\n`).join(""));
  snapshot.base = { kind: "branch", ref: "main", repository: expectedRepository };
  write("snapshot.json", snapshot);
  assert.throws(() => inspectRepo(root), /not the expected/);
  const report = inspectRepo(root, { expectedRepository });
  assert.equal(report.scope, "independent");
  assert.equal(report.repository, expectedRepository);
  assert.equal(report.publicationTarget, "main");
  assert.equal(report.checks.distributionHashesMatch, true);
  assert.equal(report.checks.fullRepositoryValidationRun, false);
  const run = spawnSync(process.execPath, [script, "--repo", root, "--expected-repository", expectedRepository], { encoding: "utf8" });
  assert.equal(run.status, 0, run.stderr);
  assert.equal(JSON.parse(run.stdout).scope, "independent");
  snapshot.base.repository = "https://github.com/mirbehnam/RtlTerminal-Skills";
  write("snapshot.json", snapshot);
  assert.ok(inspectRepo(root, { expectedRepository }).checks.integrityErrors.some((error) => /Snapshot repository/.test(error)));
});

test("maintainer inspector refuses credentials and unexpected hosts in an independent scope", (t) => {
  const { root } = fixture(t);
  for (const expectedRepository of ["https://name:secret@github.com/demo/catalog", "https://example.com/demo/catalog",
    "https://github.com:8443/demo/catalog", "https://github.com/demo/catalog?token=redacted"]) {
    assert.throws(() => inspectRepo(root, { expectedRepository }), /without credentials/);
  }
});
