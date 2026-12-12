#!/usr/bin/env node
import fs from "node:fs/promises";
import path from "node:path";
import { ROOT, canonicalJson } from "./lib/repository.mjs";
import { refreshRepositoryStats, statisticsChecksum, validateRepositoryStats } from "./lib/repository-stats.mjs";

const dataFile = "repository-stats.json";
const hashFile = "repository-stats.sha256";
const schemaFile = "schemas/repository-stats.schema.json";
const schema = JSON.parse(await fs.readFile(path.join(ROOT, schemaFile)));
const read = (file) => fs.readFile(path.join(ROOT, file));

async function readBundle(directory) {
  const [data, bundleSchema, checksum] = await Promise.all([dataFile, schemaFile, hashFile].map((file) =>
    fs.readFile(path.join(directory, file))));
  if (statisticsChecksum({ [dataFile]: data, [schemaFile]: bundleSchema }) !== checksum.toString("utf8")) {
    throw new Error("Repository statistics checksum mismatch");
  }
  const parsed = JSON.parse(data);
  validateRepositoryStats(schema, parsed);
  return parsed;
}

const [action, output, previousDirectory, ...extra] = process.argv.slice(2);
if (extra.length || !((action === "--refresh" && output) ||
    (action === "--verify" && output && !previousDirectory) || (!action && !output))) {
  throw new Error("Usage: repository-stats.mjs [--refresh OUTPUT [PREVIOUS_BUNDLE] | --verify DIRECTORY]");
}

if (action === "--verify") {
  const { repositories } = await readBundle(output);
  console.log(`Verified statistics bundle for ${repositories.length} repositories.`);
} else if (action === "--refresh") {
  const previous = previousDirectory ? await readBundle(previousDirectory) : JSON.parse(await read(dataFile));
  validateRepositoryStats(schema, previous);
  const result = await refreshRepositoryStats({
    catalog: JSON.parse(await read("catalog.json")), previous, now: new Date().toISOString()
  });
  validateRepositoryStats(schema, result.data);
  const files = { [dataFile]: canonicalJson(result.data), [schemaFile]: await read(schemaFile) };
  await fs.mkdir(path.join(output, "schemas"), { recursive: true });
  for (const [file, contents] of Object.entries(files)) await fs.writeFile(path.join(output, file), contents);
  await fs.writeFile(path.join(output, hashFile), statisticsChecksum(files));
  const counts = { available: 0, stale: 0, unavailable: 0 };
  for (const record of result.data.repositories) counts[record.status]++;
  const summary = `Repositories: ${result.data.repositories.length}. Available: ${counts.available}. Stale: ${counts.stale}. Unavailable: ${counts.unavailable}. Lookups: ${result.requests}. Rate limited: ${result.rateLimited}.\n`;
  console.log(summary);
  if (process.env.GITHUB_STEP_SUMMARY) await fs.appendFile(process.env.GITHUB_STEP_SUMMARY, summary);
} else {
  validateRepositoryStats(schema, JSON.parse(await read(dataFile)));
  console.log("Repository statistics schema and identities verified.");
}
