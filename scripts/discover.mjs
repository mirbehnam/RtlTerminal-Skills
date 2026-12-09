#!/usr/bin/env node
import fs from "node:fs";
import path from "node:path";
import { ROOT, readJson, canonicalJson } from "./lib/repository.mjs";
import { runDiscovery } from "./lib/discovery.mjs";
import { resolveGitRef, getTree, readSkillSnapshot } from "./lib/skill-source.mjs";
import {
  loadCandidateFile,
  upsertCandidates,
  writeCandidateFile,
  writeReport,
  validateCandidateFile
} from "./lib/candidates.mjs";

function parseArgs(argv) {
  const options = { write: false, source: null, limit: null, json: false, date: null, force: false };
  for (let index = 0; index < argv.length; index += 1) {
    const arg = argv[index];
    if (arg === "--write") options.write = true;
    else if (arg === "--source") options.source = argv[++index];
    else if (arg === "--limit") options.limit = Number(argv[++index]);
    else if (arg === "--json") options.json = true;
    else if (arg === "--date") options.date = argv[++index];
    else if (arg === "--dry-run") options.write = false;
    else if (arg === "--force") options.force = true;
    else throw new Error(`Unknown argument: ${arg}`);
  }
  return options;
}

let options;
try {
  options = parseArgs(process.argv.slice(2));
} catch (error) {
  console.error(error.message);
  process.exit(2);
}

const date = options.date || new Date().toISOString().slice(0, 10);
const sourcesDocument = readJson(ROOT, "discovery-sources.json").data;
const catalog = readJson(ROOT, "catalog.json").data;
const candidateFile = loadCandidateFile(ROOT);
let state = { schemaVersion: 1, sources: {} };
const statePath = path.join(ROOT, "discovery", "state.json");
if (fs.existsSync(statePath)) {
  try {
    state = JSON.parse(fs.readFileSync(statePath, "utf8"));
  } catch {
    console.error("discovery/state.json is invalid; continuing without incremental state.");
  }
}

const provider = {
  resolveRef: (source) =>
    resolveGitRef(source.repository, source.ref, {
      timeoutMs: source.limits.timeoutMs
    }),
  getTree: (source, commit) =>
    getTree(source.repository, commit, {
      timeoutMs: source.limits.timeoutMs
    }),
  readSnapshot: (args) => readSkillSnapshot(args)
};

const result = await runDiscovery({
  sourcesDocument,
  catalog,
  existingCandidates: candidateFile.candidates,
  state,
  provider,
  date,
  sourceFilter: options.source,
  maxCandidates: options.limit,
  categoryIds: new Set(),
  force: options.force
});

const merged = {
  ...(candidateFile.$schema ? { $schema: candidateFile.$schema } : {}),
  ...upsertCandidates(candidateFile.candidates, result.candidates, date)
};
const candidateErrors = validateCandidateFile(merged);
if (candidateErrors.length > 0) {
  console.error("Candidate validation failed:");
  for (const error of candidateErrors) console.error(`- ${error}`);
  process.exit(1);
}

const candidatesChanged = canonicalJson(merged) !== canonicalJson(candidateFile);
const hasCandidates = result.candidates.length > 0;
const reportPath = path.join(ROOT, "discovery", "report.md");
const reportChanged = !fs.existsSync(reportPath) || fs.readFileSync(reportPath, "utf8") !== result.report;
const stateChanged = !fs.existsSync(statePath) || fs.readFileSync(statePath, "utf8") !== canonicalJson(result.state);

if (options.write && hasCandidates) {
  if (candidatesChanged) writeCandidateFile(ROOT, merged);
  if (reportChanged) writeReport(ROOT, result.report);
  if (stateChanged) {
    fs.mkdirSync(path.join(ROOT, "discovery"), { recursive: true });
    fs.writeFileSync(statePath, canonicalJson(result.state), "utf8");
  }
  if (candidatesChanged || reportChanged || stateChanged) {
    console.log(
      `Wrote ${result.candidates.length} discovered candidate(s); review queue now has ${merged.candidates.length} record(s).`
    );
  } else {
    console.log("Discovery produced no file changes; nothing was written.");
  }
} else if (options.write && !hasCandidates) {
  console.log("No candidates found; no files were written.");
} else {
  console.log(`Dry run: ${result.candidates.length} candidate(s), ${merged.candidates.length} in the merged review queue.`);
}

if (options.json) {
  process.stdout.write(
    `${JSON.stringify(
      {
        dryRun: !options.write,
        candidatesChanged,
        discovered: result.candidates.length,
        queue: merged.candidates.length,
        reports: result.reports,
        errors: result.errors,
        candidates: result.candidates.map((candidate) => ({
          candidateId: candidate.candidateId,
          kind: candidate.kind,
          status: candidate.status,
          logicalId: candidate.logicalId,
          blockers: candidate.blockers
        }))
      },
      null,
      2
    )}\n`
  );
} else {
  for (const report of result.reports) {
    console.log(
      `[${report.status.toUpperCase()}] ${report.sourceId} | commit ${report.commit?.slice(0, 12) || "—"} | skills ${report.skills ?? "—"} | candidates ${report.candidates ?? "—"}`
    );
  }
  for (const candidate of result.candidates) {
    console.log(`  ${candidate.status.toUpperCase()} ${candidate.candidateId}${candidate.blockers.length ? ` — ${candidate.blockers.join("; ")}` : ""}`);
  }
  if (result.errors.length > 0) {
    console.error(`\n${result.errors.length} source error(s):`);
    for (const error of result.errors) console.error(`- ${error.sourceId}: ${error.message}`);
  }
  if (result.candidates.length > 0) {
    console.log("\nRun `npm run discovery:report` or inspect discovery/report.md after a write run.");
  }
}
