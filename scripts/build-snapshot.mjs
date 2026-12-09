#!/usr/bin/env node
import fs from "node:fs";
import path from "node:path";
import { ROOT, readJson } from "./lib/repository.mjs";
import { buildSnapshot, writeSnapshot } from "./lib/snapshot.mjs";

const args = process.argv.slice(2);
const checkOnly = args.includes("--check");
let baseCommit = null;
for (let index = 0; index < args.length; index += 1) {
  if (args[index] === "--base-commit") baseCommit = args[++index];
  else if (args[index] === "--check") continue;
  else throw new Error(`Unknown argument: ${args[index]}`);
}

const catalog = readJson(ROOT, "catalog.json").data;
const base = baseCommit
  ? { kind: "commit", repository: catalog.repository, ref: null, commit: baseCommit }
  : undefined;
const result = buildSnapshot(ROOT, base ? { base } : {});
const target = path.join(ROOT, "snapshot.json");

if (checkOnly) {
  if (!fs.existsSync(target) || fs.readFileSync(target, "utf8") !== result.output) {
    console.error("snapshot.json is missing or stale; run npm run snapshot:build.");
    process.exit(1);
  }
  console.log("snapshot.json is current.");
} else {
  writeSnapshot(ROOT, base ? { base } : {});
  console.log(
    `Wrote snapshot.json for catalog ${result.snapshot.catalogVersion} (${result.files.length} files, ${result.contentId.slice(0, 20)}...).`
  );
}
