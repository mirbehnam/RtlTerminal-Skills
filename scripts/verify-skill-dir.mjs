#!/usr/bin/env node
import fs from "node:fs";
import path from "node:path";
import { ROOT, readJson } from "./lib/repository.mjs";
import {
  fileEntry,
  symlinkEntry,
  treeHash,
  sha256,
  compareManifests,
  sortEntries
} from "./lib/manifest.mjs";
import { windowsPathIssues } from "./lib/platform.mjs";

function parseArgs(argv) {
  const options = { skill: null, dir: null, ignoreModes: false, platform: process.platform === "win32" ? "windows" : "linux" };
  for (let index = 0; index < argv.length; index += 1) {
    const arg = argv[index];
    if (arg === "--skill") options.skill = argv[++index];
    else if (arg === "--dir") options.dir = argv[++index];
    else if (arg === "--ignore-modes") options.ignoreModes = true;
    else if (arg === "--platform") options.platform = argv[++index];
    else throw new Error(`Unknown argument: ${arg}`);
  }
  return options;
}

function walk(root, current = "") {
  const directory = path.join(root, current);
  const entries = [];
  for (const name of fs.readdirSync(directory)) {
    const relative = current ? `${current}/${name}` : name;
    const absolute = path.join(root, relative);
    const stat = fs.lstatSync(absolute);
    if (stat.isSymbolicLink()) {
      entries.push({ type: "symlink", path: relative, target: fs.readlinkSync(absolute) });
    } else if (stat.isDirectory()) {
      if (fs.existsSync(path.join(absolute, ".git"))) {
        throw new Error(`Submodule content is present at ${relative}; verify the submodule revision separately.`);
      }
      entries.push(...walk(root, relative));
    } else if (stat.isFile()) {
      entries.push({ type: "file", path: relative, absolute, mode: stat.mode & 0o111 ? "100755" : "100644" });
    } else {
      throw new Error(`Unsupported file type: ${relative}`);
    }
  }
  return entries;
}

let options;
try {
  options = parseArgs(process.argv.slice(2));
} catch (error) {
  console.error(error.message);
  process.exit(2);
}
if (!options.skill || !options.dir) {
  console.error("Usage: npm run verify:skill -- --skill <catalogId> --dir <downloaded-skill-directory> [--ignore-modes]");
  process.exit(2);
}

const { skills } = readJson(ROOT, "catalog.json").data;
const skill = skills.find((entry) => entry.id === options.skill);
if (!skill) {
  console.error(`Unknown skill: ${options.skill}`);
  process.exit(1);
}
if (!skill.source.integrity) {
  console.error("Catalog entry has no full manifest.");
  process.exit(1);
}

const root = path.resolve(options.dir);
if (!fs.existsSync(root) || !fs.statSync(root).isDirectory()) {
  console.error(`Directory not found: ${root}`);
  process.exit(1);
}

const entries = [];
for (const item of walk(root)) {
  if (item.type === "symlink") entries.push(symlinkEntry(item.path, item.target));
  else entries.push(fileEntry(item.path, options.ignoreModes ? "100644" : item.mode, fs.readFileSync(item.absolute)));
}
const sorted = sortEntries(entries);
const actualTreeHash = treeHash(sorted);
const expected = skill.source.integrity;
const entryPoint = sorted.find((entry) => entry.path === skill.source.entryPoint);
const entryPointHash = entryPoint ? sha256(fs.readFileSync(path.join(root, skill.source.entryPoint))) : null;
const diff = compareManifests(expected.manifest, sorted);
const expectedByPath = new Map(expected.manifest.map((entry) => [entry.path, entry]));
const actualByPath = new Map(sorted.map((entry) => [entry.path, entry]));
const contentMatches =
  expectedByPath.size === actualByPath.size &&
  [...expectedByPath].every(([entryPath, expectedEntry]) => {
    const actual = actualByPath.get(entryPath);
    return actual && actual.type === expectedEntry.type && actual.sha256 === expectedEntry.sha256;
  });
const windowsIssues = ["windows", "wsl"].includes(options.platform) ? windowsPathIssues(sorted) : [];
const crlfFiles = sorted
  .filter((entry) => entry.type === "file")
  .filter((entry) => {
    const buffer = fs.readFileSync(path.join(root, entry.path));
    return buffer.includes(Buffer.from("\r\n"));
  })
  .map((entry) => entry.path);
const treeMatches = actualTreeHash === expected.contentId && entryPointHash === skill.source.contentHash;
const ok = (options.ignoreModes ? contentMatches : treeMatches) && windowsIssues.length === 0;

console.log(`Skill: ${skill.id}`);
console.log(`Directory: ${root}`);
console.log(`Platform checks: ${options.platform}`);
console.log(`Expected tree: ${expected.contentId}`);
console.log(`Actual tree:   ${actualTreeHash}`);
console.log(`Entry point:   ${entryPointHash || "missing"}`);
console.log(`Files: ${sorted.length}; added ${diff.added.length}, removed ${diff.removed.length}, modified ${diff.modified.length}`);
for (const entry of diff.added) console.log(`  + ${entry.path}`);
for (const entry of diff.removed) console.log(`  - ${entry.path}`);
for (const entry of diff.modified) console.log(`  ~ ${entry.path}`);
if (options.ignoreModes) console.log("Mode-insensitive content comparison was used; file modes are not verified.");
if (crlfFiles.length > 0) console.log(`CRLF detected in ${crlfFiles.length} file(s); hashes cover raw bytes.`);
for (const issue of windowsIssues) console.log(`  ! ${issue}`);
console.log(ok ? "VERIFIED: content matches the pinned manifest." : "MISMATCH: content does not match the pinned manifest.");
process.exitCode = ok ? 0 : 1;
