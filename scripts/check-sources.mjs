#!/usr/bin/env node
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { ROOT, readJson } from "./lib/repository.mjs";
import { boundedFetch, GITHUB_HOSTS } from "./lib/http.mjs";

function parseArgs(argv) {
  const options = { json: false, strict: false, output: null, only: null };
  for (let index = 0; index < argv.length; index += 1) {
    const arg = argv[index];
    if (arg === "--json") options.json = true;
    else if (arg === "--strict") options.strict = true;
    else if (arg === "--output") options.output = argv[++index];
    else if (arg === "--only") options.only = argv[++index];
    else throw new Error(`Unknown argument: ${arg}`);
  }
  return options;
}

function validatePayload(source, text) {
  if (source.catalogFormat === "custom-json") {
    let parsed;
    try {
      parsed = JSON.parse(text);
    } catch {
      return { status: "invalid-format", error: "Response is not valid JSON." };
    }
    if (!Array.isArray(parsed.skills)) {
      return { status: "invalid-format", error: "Missing skills[] array." };
    }
    return { status: "healthy", reportedTotal: parsed.total ?? parsed.skills.length };
  }
  if (source.catalogFormat === "rtl-terminal-catalog-v1" || source.catalogFormat === "rtl-terminal-catalog-v2") {
    let parsed;
    try {
      parsed = JSON.parse(text);
    } catch {
      return { status: "invalid-format", error: "Response is not valid JSON." };
    }
    const expected = source.catalogFormat === "rtl-terminal-catalog-v2" ? 2 : 1;
    if (parsed.schemaVersion !== expected) {
      return { status: "unsupported-schema", error: `Unsupported schemaVersion: ${parsed.schemaVersion}; expected ${expected}` };
    }
    if (!Array.isArray(parsed.skills)) {
      return { status: "invalid-format", error: "Missing skills[] array." };
    }
    return { status: "healthy", reportedTotal: parsed.skills.length };
  }
  if (source.catalogFormat === "markdown-awesome-list") {
    if (text.trim().length === 0) return { status: "invalid-format", error: "Empty Markdown document." };
    return { status: "healthy", reportedTotal: null };
  }
  return { status: "unsupported-schema", error: `No health validator for format ${source.catalogFormat}.` };
}

function statusForHttp(status) {
  if (status === 403 || status === 429) return "rate-limited";
  if (status === 404) return "temporarily-unavailable";
  if (status >= 500) return "temporarily-unavailable";
  if (status >= 400) return "unknown";
  return "unknown";
}

async function checkSource(source) {
  const checkedAt = new Date().toISOString();
  if (!source.catalogUrl) {
    return {
      id: source.id,
      url: null,
      ok: null,
      status: "unsupported",
      checkedAt,
      reason: "No verified machine-readable catalog URL is published for this source."
    };
  }

  try {
    const hostname = new URL(source.catalogUrl).hostname;
    const result = await boundedFetch(source.catalogUrl, {
      allowedHosts: [...new Set([hostname, ...GITHUB_HOSTS])],
      timeoutMs: source.refreshPolicy.timeoutMs,
      maxBytes: source.refreshPolicy.maxBytes,
      retries: 1
    });
    const text = result.buffer.toString("utf8");
    const payload = result.ok
      ? validatePayload(source, text)
      : { status: statusForHttp(result.status), error: `HTTP ${result.status}` };

    return {
      id: source.id,
      url: source.catalogUrl,
      ok: result.ok && payload.status === "healthy",
      status: result.ok ? payload.status : payload.status,
      checkedAt,
      httpStatus: result.status,
      bytes: result.bytes,
      contentType: result.headers.get("content-type"),
      etag: result.headers.get("etag"),
      lastModified: result.headers.get("last-modified"),
      sha256: `sha256:${crypto.createHash("sha256").update(result.buffer).digest("hex")}`,
      formatValid: payload.status === "healthy",
      reportedTotal: payload.reportedTotal ?? null,
      error: payload.error
    };
  } catch (error) {
    const name = error?.name;
    const status = name === "TimeoutError" ? "temporarily-unavailable" : "unknown";
    return {
      id: source.id,
      url: source.catalogUrl,
      ok: false,
      status,
      checkedAt,
      httpStatus: null,
      error: error instanceof Error ? error.message : String(error)
    };
  }
}

let options;
try {
  options = parseArgs(process.argv.slice(2));
} catch (error) {
  console.error(error.message);
  process.exit(2);
}

const { sources } = readJson(ROOT, "sources.json").data;
const selected = options.only ? sources.filter((source) => source.id === options.only) : sources;
if (selected.length === 0) {
  console.error("No matching sources.");
  process.exit(2);
}

const results = [];
for (const source of selected) {
  const result = await checkSource(source);
  results.push(result);
  if (!options.json) {
    console.log(`[${result.status.toUpperCase()}] ${result.id}${result.error ? ` — ${result.error}` : ""}`);
  }
}

const statusCounts = {};
for (const result of results) statusCounts[result.status] = (statusCounts[result.status] || 0) + 1;
const report = {
  generatedAt: new Date().toISOString(),
  networkChecks: results.filter((result) => result.url).length,
  healthy: statusCounts.healthy || 0,
  failed: results.filter((result) => result.ok === false).length,
  skipped: results.filter((result) => result.ok === null).length,
  statusCounts,
  results
};

if (options.output) {
  fs.mkdirSync(path.dirname(path.resolve(options.output)), { recursive: true });
  fs.writeFileSync(path.resolve(options.output), `${JSON.stringify(report, null, 2)}\n`, "utf8");
}
if (options.json) process.stdout.write(`${JSON.stringify(report, null, 2)}\n`);
if (options.strict && report.failed > 0) process.exitCode = 1;
