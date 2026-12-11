#!/usr/bin/env node
import fs from "node:fs";
import path from "node:path";
import { canonicalJson } from "./lib/repository.mjs";
import { selectDiscoveryState } from "./lib/discovery-state-cache.mjs";

function parseArgs(argv) {
  const options = { cached: null, target: null, json: false };
  for (let index = 0; index < argv.length; index += 1) {
    const arg = argv[index];
    if (arg === "--cached") options.cached = path.resolve(argv[++index]);
    else if (arg === "--target") options.target = path.resolve(argv[++index]);
    else if (arg === "--json") options.json = true;
    else throw new Error(`Unknown argument: ${arg}`);
  }
  if (!options.target) throw new Error("--target is required.");
  return options;
}

function readJson(file) {
  if (!file || !fs.existsSync(file)) return null;
  try {
    return JSON.parse(fs.readFileSync(file, "utf8"));
  } catch {
    return null;
  }
}

let options;
try {
  options = parseArgs(process.argv.slice(2));
} catch (error) {
  console.error(error.message);
  process.exit(2);
}

const repositoryState = readJson(options.target);
const cachedState = readJson(options.cached);
const selection = selectDiscoveryState({ repositoryState, cachedState });

if (selection.state && selection.source === "cache") {
  const text = canonicalJson(selection.state);
  const current = fs.existsSync(options.target) ? fs.readFileSync(options.target, "utf8") : null;
  if (current !== text) {
    fs.mkdirSync(path.dirname(options.target), { recursive: true });
    fs.writeFileSync(options.target, text, "utf8");
  }
}

const result = {
  source: selection.source,
  reason: selection.reason,
  changed: selection.source === "cache",
  cachedRunCounter: cachedState?.runCounter ?? null,
  repositoryRunCounter: repositoryState?.runCounter ?? null,
  selectedRunCounter: selection.state?.runCounter ?? null
};

if (options.json) {
  process.stdout.write(`${JSON.stringify(result, null, 2)}\n`);
} else {
  console.log(`Discovery state: ${result.source} (${result.reason})`);
}
