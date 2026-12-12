#!/usr/bin/env node
import fs from "node:fs";

const file = process.argv[2] || "artifacts/discovery-run.json";
let report;
try {
  report = JSON.parse(fs.readFileSync(file, "utf8"));
} catch {
  console.log("Discovery run report unavailable.\n");
  process.exit(0);
}

const summary = report.summary || {};
console.log("## Discovery run\n");
console.log(
  `Status: **${summary.status || "unknown"}** | Candidates: ${summary.candidates ?? 0} | Errors: ${summary.errors ?? 0} | Truncated sources: ${summary.truncated ?? 0}\n`
);
console.log("| Source | Status | Observed | Checked | Skills | Candidates | Failed | Deferred |");
console.log("| --- | --- | --- | --- | ---: | ---: | ---: | ---: |");
for (const source of report.reports || []) {
  console.log(
    `| ${source.sourceId} | ${source.status} | ${source.observedCommit?.slice(0, 12) || "—"} | ${source.checkedCommit?.slice(0, 12) || "—"} | ${source.skills ?? "—"}/${source.totalSkills ?? "—"} | ${source.candidates ?? "—"} | ${source.failedSkills ?? 0} | ${source.deferredSkills ?? 0} |`
  );
}
const observations = (report.reports || []).filter((source) => source.releaseObservation);
if (observations.length) {
  console.log("\n### Release ZIPs awaiting independent review\n");
  for (const source of observations) {
    for (const asset of source.releaseObservation.assets) {
      console.log(`- ${source.sourceId} ${source.releaseObservation.tag} · ${asset.name} · ${asset.digest} · ${source.releaseChanged ? "changed" : "unchanged"}`);
    }
  }
}
if (report.candidates?.length) {
  console.log("\n### Candidates\n");
  for (const candidate of report.candidates) {
    console.log(`- \`${candidate.status}\` ${candidate.candidateId}${candidate.blockers?.length ? ` — ${candidate.blockers.join("; ")}` : ""}`);
  }
}
if (report.errors?.length) {
  console.log("\n### Errors\n");
  for (const error of report.errors) {
    console.log(`- ${error.sourceId}${error.sourcePath ? `/${error.sourcePath}` : ""}: ${error.message}`);
  }
}
console.log("\n> Candidate data is not installable. Publication requires maintainer promotion.");
