#!/usr/bin/env node
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { parseArgs } from "node:util";

const distribution = ["catalog.json", "categories.json", "packs.json", "sources.json",
  ...["catalog", "categories", "packs", "sources", "snapshot", "candidates", "discovery-sources"]
    .map((name) => `schemas/${name}.schema.json`)];
const digest = (bytes) => "sha256:" + crypto.createHash("sha256").update(bytes).digest("hex");
const optional = (root, name) => fs.existsSync(path.join(root, name)) ? read(root, name) : null;
const official = "https://github.com/mirbehnam/rtlterminal-skills";

function canonicalRepository(value) {
  if (typeof value !== "string") throw new Error("An HTTPS GitHub owner/repository URL is required.");
  const url = new URL(value);
  const match = url.pathname.match(/^\/([a-zA-Z0-9_.-]+)\/([a-zA-Z0-9_.-]+?)\/?$/);
  if (url.protocol !== "https:" || url.hostname !== "github.com" || url.username || url.password ||
      url.port !== "" || url.search || url.hash || !match || !match[2].replace(/\.git$/i, "")) {
    throw new Error("An HTTPS GitHub owner/repository URL without credentials is required.");
  }
  return `https://github.com/${match[1]}/${match[2].replace(/\.git$/i, "")}`.toLowerCase();
}

function read(root, name) {
  const file = path.join(root, name);
  if (fs.statSync(file).size > 64 * 1024 * 1024) throw new Error(`Metadata file exceeds inspection budget: ${name}`);
  return JSON.parse(fs.readFileSync(file, "utf8"));
}

function checkFiles(root, snapshot) {
  const errors = [];
  const entries = snapshot.files;
  if (!Array.isArray(entries) || entries.length !== distribution.length ||
      new Set(entries.map((file) => file.path)).size !== distribution.length ||
      entries.some((file) => !distribution.includes(file.path))) {
    return ["Snapshot distribution paths differ from the supported file set."];
  }
  for (const file of entries) {
    const target = path.join(root, file.path);
    if (!fs.existsSync(target)) { errors.push(`Missing distribution file: ${file.path}`); continue; }
    if (fs.statSync(target).size !== file.bytes) { errors.push(`Byte size mismatch: ${file.path}`); continue; }
    if (fs.statSync(target).size > 64 * 1024 * 1024) { errors.push(`Inspection budget exceeded: ${file.path}`); continue; }
    if (digest(fs.readFileSync(target)) !== file.sha256) errors.push(`Hash mismatch: ${file.path}`);
  }
  const lines = [...entries].sort((a, b) => a.path < b.path ? -1 : a.path > b.path ? 1 : 0)
    .map((file) => `${file.path}\t${file.sha256}\n`).join("");
  if (digest(lines) !== snapshot.contentId) errors.push("Snapshot aggregate content ID mismatch.");
  return errors;
}

export function inspectRepo(directory, { expectedRepository } = {}) {
  const root = fs.realpathSync(path.resolve(directory));
  const expected = canonicalRepository(expectedRepository ?? official);
  const original = expected === official;
  const pkg = read(root, "package.json");
  const repository = typeof pkg.repository === "string" ? pkg.repository : pkg.repository?.url;
  const catalog = read(root, "catalog.json");
  if (typeof repository !== "string" || canonicalRepository(repository) !== expected || !Array.isArray(catalog.skills) ||
      (original && (pkg.name !== "rtl-terminal-skills" || catalog.id !== "rtl-terminal-skills")) ||
      (!original && (!pkg.name || !catalog.id || canonicalRepository(catalog.repository) !== expected))) {
    throw new Error("This directory is not the expected RTL Terminal Skills repository.");
  }
  const channel = optional(root, "catalog-channel.json");
  const snapshot = read(root, "snapshot.json");
  const packs = read(root, "packs.json");
  const queue = read(root, "discovery/candidates.json");
  const discovery = read(root, "discovery-sources.json");
  const integrityErrors = checkFiles(root, snapshot);
  const warnings = [];
  if (!original && canonicalRepository(snapshot.base.repository) !== expected)
    integrityErrors.push("Snapshot repository and explicitly requested repository differ.");
  if (snapshot.catalogVersion !== catalog.catalogVersion || snapshot.snapshotVersion !== catalog.catalogVersion)
    integrityErrors.push("Snapshot and catalog versions differ.");
  if (channel && snapshot.base.kind === "branch" && snapshot.base.ref !== channel.branch)
    integrityErrors.push("Snapshot locator and configured publication channel differ.");
  if (channel?.branch === "main" && (original || channel.legacySnapshot != null)) {
    if (!/^compat\/[a-zA-Z0-9._-]+\/snapshot\.json$/.test(channel.legacySnapshot ?? ""))
      throw new Error("Unsafe or missing legacy baseline path.");
    const baseline = read(root, channel.legacySnapshot);
    integrityErrors.push(...checkFiles(root, baseline).map((error) => "Frozen legacy baseline: " + error));
    if (JSON.stringify(snapshot) !== JSON.stringify(baseline)) integrityErrors.push("Frozen legacy Snapshot changed.");
  }
  if (!channel) warnings.push("No channel configuration; determine this checkout's publication policy before changing content.");
  let git = null;
  try {
    const run = (...args) => execFileSync("git", ["--no-optional-locks", "-c", "core.fsmonitor=false",
      "-c", "core.untrackedCache=false", "-C", root, ...args],
    { encoding: "utf8", timeout: 10000, maxBuffer: 8 * 1024 * 1024, stdio: ["ignore", "pipe", "pipe"] }).trimEnd();
    const gitRoot = fs.realpathSync(run("rev-parse", "--show-toplevel"));
    const canonical = (value) => process.platform === "win32" ? value.toLowerCase() : value;
    if (canonical(gitRoot) !== canonical(root)) throw new Error("The specified path is nested in another checkout.");
    const changes = run("status", "--porcelain=v1").split(/\r?\n/).filter(Boolean);
    git = { branch: run("branch", "--show-current") || "detached", dirty: changes.length > 0,
      changes: changes.slice(0, 100), changesTruncated: changes.length > 100 };
  } catch (error) {
    warnings.push("Git state unavailable: " + (error.code === "ENOENT" ? "Git is not installed." : "Inspect the checkout manually."));
  }
  return {
    root, git, repository: expected, scope: original ? "official" : "independent",
    publicationTarget: channel?.branch ?? null, currentContentBranch: channel?.currentBranch ?? null,
    catalogVersion: catalog.catalogVersion, packsVersion: packs.packsVersion, schemaVersion: catalog.schemaVersion,
    counts: { skills: catalog.skills.length, activeSkills: catalog.skills.filter((s) => s.status === "active").length,
      packs: packs.packs.length, discoverySources: discovery.sources.length,
      candidates: queue.candidates.length, candidateStatuses: queue.candidates.reduce((counts, c) => {
        counts[c.status] = (counts[c.status] ?? 0) + 1; return counts;
      }, {}) },
    firstPack: packs.packs[0]?.id ?? null,
    checks: { distributionHashesMatch: integrityErrors.length === 0, integrityErrors,
      fullRepositoryValidationRun: false, upstreamVerificationRun: false },
    availableScripts: Object.keys(pkg.scripts ?? {}).sort(), warnings
  };
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try {
    const { values } = parseArgs({ options: { repo: { type: "string" }, "expected-repository": { type: "string" }, help: { type: "boolean" } } });
    if (values.help) console.log("Usage: node repo-status.mjs --repo <checkout> [--expected-repository https://github.com/<owner>/<name>]\nRead-only metadata, distribution hash and Git-state overview. Defaults to the official repository. No network or repository scripts.");
    else {
      if (!values.repo) throw new Error("An explicit --repo <checkout> is required.");
      const report = inspectRepo(values.repo, { expectedRepository: values["expected-repository"] });
      console.log(JSON.stringify(report, null, 2));
      if (report.checks.integrityErrors.length) process.exitCode = 1;
    }
  } catch (error) { console.error(error.message); process.exitCode = 2; }
}
