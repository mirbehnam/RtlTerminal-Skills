#!/usr/bin/env node
import fs from "node:fs";
import path from "node:path";
import { ROOT } from "./lib/repository.mjs";
import { buildSnapshot, writeSnapshot } from "./lib/snapshot.mjs";

const args = new Set(process.argv.slice(2));
const checkOnly = args.has("--check");

const result = buildSnapshot(ROOT);
const target = path.join(ROOT, "snapshot.json");

if (checkOnly) {
  if (!fs.existsSync(target) || fs.readFileSync(target, "utf8") !== result.output) {
    console.error("snapshot.json is missing or stale; run npm run snapshot:build.");
    process.exit(1);
  }
  console.log("snapshot.json is current.");
} else {
  writeSnapshot(ROOT);
  console.log(
    `Wrote snapshot.json for catalog ${result.snapshot.catalogVersion} (${result.files.length} files, ${result.contentId.slice(0, 20)}...).`
  );
}
