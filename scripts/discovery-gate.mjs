#!/usr/bin/env node
import fs from "node:fs";

const file = process.argv[2] || "artifacts/discovery-run.json";
let report;
try {
  report = JSON.parse(fs.readFileSync(file, "utf8"));
} catch {
  console.error(`Discovery run report is missing or invalid: ${file}`);
  process.exit(1);
}

const status = report.summary?.status;
console.log(`Discovery status: ${status}`);
if (report.errors?.length) {
  for (const error of report.errors) {
    console.error(`- ${error.sourceId}${error.sourcePath ? `/${error.sourcePath}` : ""}: ${error.message}`);
  }
}

if (status === "failed" || status === "rate-limited") {
  console.error("Discovery gate failed: source/skill checks did not complete.");
  process.exit(1);
}
if (status === "partial") {
  console.log("Discovery completed partially; failed or truncated work remains queued for retry.");
}
console.log("Discovery gate passed for completed work.");
