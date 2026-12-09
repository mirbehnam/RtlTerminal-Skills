#!/usr/bin/env node
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { ROOT, readJson } from "./lib/repository.mjs";

const NAME_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

function parseArgs(argv) {
  const options = { json: false, strict: false, output: null, only: null, concurrency: 4 };
  for (let index = 0; index < argv.length; index += 1) {
    const arg = argv[index];
    if (arg === "--json") options.json = true;
    else if (arg === "--strict") options.strict = true;
    else if (arg === "--output") options.output = argv[++index];
    else if (arg === "--only") options.only = argv[++index];
    else if (arg === "--concurrency") options.concurrency = Number(argv[++index]);
    else throw new Error(`Unknown argument: ${arg}`);
  }
  if (!Number.isInteger(options.concurrency) || options.concurrency < 1 || options.concurrency > 8) {
    throw new Error("--concurrency must be an integer between 1 and 8.");
  }
  return options;
}

function parseFrontmatter(text) {
  if (!text.startsWith("---")) return { valid: false, error: "Missing YAML frontmatter." };
  const end = text.indexOf("\n---", 3);
  if (end === -1) return { valid: false, error: "Unterminated YAML frontmatter." };
  const frontmatter = text.slice(4, end);
  const lines = frontmatter.split(/\r?\n/);
  let name = null;
  let description = "";
  let mode = null;
  for (const line of lines) {
    const pair = line.match(/^([A-Za-z0-9_-]+):\s*(.*)$/);
    if (pair) {
      if (pair[1] === "name") name = pair[2].trim().replace(/^['"]|['"]$/g, "");
      if (pair[1] === "description") {
        const value = pair[2].trim();
        if (["|", "|-", ">", ">-"].includes(value)) {
          mode = "description";
          description = "";
        } else {
          mode = null;
          description = value.replace(/^['"]|['"]$/g, "");
        }
      } else if (mode === "description") {
        mode = null;
      }
    } else if (mode === "description") {
      description += `${description ? " " : ""}${line.trim()}`;
    }
  }
  return { valid: true, name, description: description.trim() };
}

async function fetchText(url, timeoutMs = 15000, maxBytes = 2 * 1024 * 1024) {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const response = await fetch(url, {
      headers: { "User-Agent": "rtl-terminal-skills-upstream-check/0.1" },
      redirect: "follow",
      signal: controller.signal
    });
    if (!response.ok) return { response, buffer: null, bytes: 0 };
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
    return { response, buffer: Buffer.concat(chunks), bytes };
  } finally {
    clearTimeout(timeout);
  }
}

async function checkLicense(url) {
  if (!url) return { checked: false, ok: null };
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 10000);
  try {
    const response = await fetch(url, {
      method: "HEAD",
      headers: { "User-Agent": "rtl-terminal-skills-upstream-check/0.1" },
      redirect: "follow",
      signal: controller.signal
    });
    return { checked: true, ok: response.ok, httpStatus: response.status };
  } catch (error) {
    return { checked: true, ok: false, error: error instanceof Error ? error.message : String(error) };
  } finally {
    clearTimeout(timeout);
  }
}

async function checkSkill(skill) {
  const source = skill.source;
  const base = {
    id: skill.id,
    name: skill.name,
    commit: source.commit,
    path: source.path
  };

  if (source.provider !== "github" || source.type !== "git") {
    return { ...base, ok: null, status: "skipped", reason: "Only pinned GitHub git sources are supported." };
  }

  const repoPath = source.repository.replace("https://github.com/", "");
  const entryPointUrl = `https://raw.githubusercontent.com/${repoPath}/${source.commit}/${source.path}/${source.entryPoint}`;
  try {
    const { response, buffer, bytes } = await fetchText(entryPointUrl);
    if (!response.ok) {
      return { ...base, ok: false, status: "failed", url: entryPointUrl, httpStatus: response.status };
    }
    const text = buffer.toString("utf8");
    const hash = `sha256:${crypto.createHash("sha256").update(buffer).digest("hex")}`;
    const frontmatter = parseFrontmatter(text);
    const expectedDir = source.path.split("/").at(-1);
    const nameMatches = frontmatter.name === skill.name && frontmatter.name === expectedDir;
    const descriptionLength = frontmatter.description.length;
    const frontmatterValid =
      frontmatter.valid && nameMatches && NAME_PATTERN.test(frontmatter.name || "") &&
      descriptionLength >= 1 && descriptionLength <= 1024;
    const hashMatches = hash === source.contentHash;
    const license = await checkLicense(skill.license?.url);
    return {
      ...base,
      ok: hashMatches && frontmatterValid && license.ok !== false,
      status: hashMatches && frontmatterValid && license.ok !== false ? "healthy" : "failed",
      url: entryPointUrl,
      httpStatus: response.status,
      bytes,
      expectedHash: source.contentHash,
      actualHash: hash,
      hashMatches,
      nameMatches,
      descriptionLength,
      frontmatterValid,
      license
    };
  } catch (error) {
    return {
      ...base,
      ok: false,
      status: "failed",
      url: entryPointUrl,
      error: error instanceof Error ? error.message : String(error)
    };
  }
}

async function mapLimit(items, limit, worker) {
  const results = new Array(items.length);
  let next = 0;
  async function run() {
    while (true) {
      const index = next;
      next += 1;
      if (index >= items.length) return;
      results[index] = await worker(items[index]);
    }
  }
  await Promise.all(Array.from({ length: Math.min(limit, items.length) }, run));
  return results;
}

let options;
try {
  options = parseArgs(process.argv.slice(2));
} catch (error) {
  console.error(error.message);
  process.exit(2);
}

const { skills } = readJson(ROOT, "catalog.json").data;
const selected = options.only ? skills.filter((skill) => skill.id === options.only) : skills;
if (selected.length === 0) {
  console.error("No matching skills.");
  process.exit(2);
}

const results = await mapLimit(selected, options.concurrency, checkSkill);
const report = {
  generatedAt: new Date().toISOString(),
  checked: results.length,
  healthy: results.filter((result) => result.ok === true).length,
  failed: results.filter((result) => result.ok === false).length,
  skipped: results.filter((result) => result.ok === null).length,
  results
};

if (options.output) {
  fs.mkdirSync(path.dirname(path.resolve(options.output)), { recursive: true });
  fs.writeFileSync(path.resolve(options.output), `${JSON.stringify(report, null, 2)}\n`, "utf8");
}
if (options.json) {
  process.stdout.write(`${JSON.stringify(report, null, 2)}\n`);
} else {
  for (const result of results) {
    const label = result.ok === true ? "OK" : result.ok === false ? "FAIL" : "SKIP";
    const reason =
      result.error ||
      (result.hashMatches === false ? "entrypoint hash mismatch" : null) ||
      (result.frontmatterValid === false ? "frontmatter validation failed" : null) ||
      (result.license?.ok === false ? "license URL unavailable" : null) ||
      (result.httpStatus ? `HTTP ${result.httpStatus}` : result.reason || "");
    console.log(`[${label}] ${result.id}${reason ? ` — ${reason}` : ""}`);
  }
  console.log(`\n${report.healthy}/${report.checked} pinned entries verified; ${report.failed} failed; ${report.skipped} skipped.`);
}

if (options.strict && report.failed > 0) process.exitCode = 1;
