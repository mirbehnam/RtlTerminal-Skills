#!/usr/bin/env node
import fs from "node:fs";

function readReport(file) {
  try {
    return JSON.parse(fs.readFileSync(file, "utf8"));
  } catch {
    return null;
  }
}

const sourceReport = readReport(process.argv[2] || "artifacts/source-health.json");
const upstreamReport = readReport(process.argv[3] || "artifacts/upstream-health.json");

console.log("## Catalog health\n");

if (sourceReport) {
  console.log(
    `External sources: **${sourceReport.healthy} healthy**, ${sourceReport.failed} failed, ${sourceReport.skipped} skipped/unsupported.\n`
  );
  console.log("| Source | Status | HTTP | Bytes |");
  console.log("| --- | --- | ---: | ---: |");
  for (const result of sourceReport.results || []) {
    console.log(`| ${result.id} | ${result.status} | ${result.httpStatus ?? "—"} | ${result.bytes ?? "—"} |`);
  }
  console.log("");
} else {
  console.log("Source health report unavailable.\n");
}

if (upstreamReport) {
  console.log(
    `Pinned entries: **${upstreamReport.healthy}/${upstreamReport.checked} healthy**, ${upstreamReport.failed} failed, ${upstreamReport.skipped} skipped.\n`
  );
  const failures = (upstreamReport.results || []).filter((result) => result.ok === false);
  if (failures.length > 0) {
    console.log("| Skill | Status | Detail |");
    console.log("| --- | --- | --- |");
    for (const failure of failures) {
      const detail =
        failure.error ||
        (failure.status === "integrity-mismatch" ? "content manifest mismatch" : null) ||
        (failure.status === "license-changed" ? `license ${failure.license?.status || "mismatch"}` : null) ||
        (failure.status === "invalid-format" ? "frontmatter invalid" : null) ||
        `HTTP ${failure.httpStatus ?? "unknown"}`;
      console.log(`| ${failure.id} | ${failure.status} | ${detail} |`);
    }
    console.log("");
  }
} else {
  console.log("Pinned upstream report unavailable.\n");
}

console.log("> Health is a point-in-time report. Failures never remove catalog entries automatically.");
