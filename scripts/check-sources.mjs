#!/usr/bin/env node
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { ROOT, readJson } from "./lib/repository.mjs";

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

async function fetchBounded(url, timeoutMs, maxBytes) {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const response = await fetch(url, {
      headers: { "User-Agent": "rtl-terminal-skills-source-health/0.1" },
      redirect: "follow",
      signal: controller.signal
    });
    const chunks = [];
    let bytes = 0;
    if (response.body) {
      const reader = response.body.getReader();
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        bytes += value.byteLength;
        if (bytes > maxBytes) {
          await reader.cancel();
          throw new Error(`Response exceeded maxBytes (${maxBytes}).`);
        }
        chunks.push(Buffer.from(value));
      }
    }
    return {
      response,
      buffer: Buffer.concat(chunks),
      bytes
    };
  } finally {
    clearTimeout(timeout);
  }
}

function validatePayload(source, text) {
  if (source.catalogFormat === "custom-json") {
    const parsed = JSON.parse(text);
    if (!Array.isArray(parsed.skills)) return { valid: false, error: "Missing skills[] array." };
    return { valid: true, reportedTotal: parsed.total ?? parsed.skills.length };
  }
  if (source.catalogFormat === "rtl-terminal-catalog-v1") {
    const parsed = JSON.parse(text);
    if (parsed.schemaVersion !== 1) return { valid: false, error: "schemaVersion is not 1." };
    if (!Array.isArray(parsed.skills)) return { valid: false, error: "Missing skills[] array." };
    return { valid: true, reportedTotal: parsed.skills.length };
  }
  if (source.catalogFormat === "markdown-awesome-list") {
    if (text.trim().length === 0) return { valid: false, error: "Empty Markdown document." };
    return { valid: true, reportedTotal: null };
  }
  return { valid: false, error: `No health validator for format ${source.catalogFormat}.` };
}

async function checkSource(source) {
  const checkedAt = new Date().toISOString();
  if (!source.catalogUrl) {
    return {
      id: source.id,
      url: null,
      ok: null,
      status: "skipped",
      checkedAt,
      reason: "No verified machine-readable catalog URL is published for this source."
    };
  }

  try {
    const { response, buffer, bytes } = await fetchBounded(
      source.catalogUrl,
      source.refreshPolicy.timeoutMs,
      source.refreshPolicy.maxBytes
    );
    const text = buffer.toString("utf8");
    let payload = { valid: false, error: null };
    if (response.ok) {
      try {
        payload = validatePayload(source, text);
      } catch (error) {
        payload = { valid: false, error: error instanceof Error ? error.message : String(error) };
      }
    }
    return {
      id: source.id,
      url: source.catalogUrl,
      ok: response.ok && payload.valid,
      status: response.ok && payload.valid ? "healthy" : "failed",
      checkedAt,
      httpStatus: response.status,
      bytes,
      contentType: response.headers.get("content-type"),
      etag: response.headers.get("etag"),
      lastModified: response.headers.get("last-modified"),
      sha256: `sha256:${crypto.createHash("sha256").update(buffer).digest("hex")}`,
      formatValid: payload.valid,
      reportedTotal: payload.reportedTotal ?? null,
      error: payload.error
    };
  } catch (error) {
    return {
      id: source.id,
      url: source.catalogUrl,
      ok: false,
      status: "failed",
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
    const status = result.ok === true ? "OK" : result.ok === false ? "FAIL" : "SKIP";
    const detail = result.error ? ` — ${result.error}` : result.httpStatus ? ` — HTTP ${result.httpStatus}` : "";
    console.log(`[${status}] ${result.id}${detail}`);
  }
}

const report = {
  generatedAt: new Date().toISOString(),
  networkChecks: results.length,
  healthy: results.filter((result) => result.ok === true).length,
  failed: results.filter((result) => result.ok === false).length,
  skipped: results.filter((result) => result.ok === null).length,
  results
};

if (options.output) {
  fs.mkdirSync(path.dirname(path.resolve(options.output)), { recursive: true });
  fs.writeFileSync(path.resolve(options.output), `${JSON.stringify(report, null, 2)}\n`, "utf8");
}
if (options.json) process.stdout.write(`${JSON.stringify(report, null, 2)}\n`);
if (options.strict && report.failed > 0) process.exitCode = 1;
