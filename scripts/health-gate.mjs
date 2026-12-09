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
let failed = false;

if (!upstreamReport) {
  console.error("Upstream health report is missing.");
  failed = true;
} else {
  const bad = (upstreamReport.results || []).filter((result) => result.ok === false);
  console.log(`Upstream: ${upstreamReport.healthy}/${upstreamReport.checked} healthy, ${bad.length} failed.`);
  for (const result of bad) console.error(`- ${result.id}: ${result.status} ${result.error || ""}`);
  if (bad.length > 0) failed = true;
}

if (!sourceReport) {
  console.error("Source health report is missing.");
  failed = true;
} else {
  const bad = (sourceReport.results || []).filter(
    (result) => result.ok === false && !["temporarily-unavailable", "rate-limited"].includes(result.status)
  );
  const transient = (sourceReport.results || []).filter((result) =>
    ["temporarily-unavailable", "rate-limited"].includes(result.status)
  );
  console.log(
    `Sources: ${sourceReport.healthy} healthy, ${bad.length} hard failure(s), ${transient.length} transient failure(s).`
  );
  for (const result of bad) console.error(`- ${result.id}: ${result.status} ${result.error || ""}`);
  if (bad.length > 0) failed = true;
  if (transient.length > 0) {
    console.log("Transient source failures were recorded but did not fail the catalog validation.");
  }
}

if (failed) {
  console.error("Catalog health gate failed. Published catalog data was not modified.");
  process.exit(1);
}
console.log("Catalog health gate passed.");
