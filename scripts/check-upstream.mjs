#!/usr/bin/env node
import fs from "node:fs";
import path from "node:path";
import { ROOT, readJson } from "./lib/repository.mjs";
import { readSkillSnapshot, UpstreamError } from "./lib/skill-source.mjs";
import { extractFrontmatter, validateNameMatchesDirectory } from "./lib/frontmatter.mjs";
import { verifyLicenseText } from "./lib/license.mjs";
import { boundedFetch, mapLimit } from "./lib/http.mjs";

function parseArgs(argv) {
  const options = { json: false, strict: false, output: null, only: null, concurrency: 2, quick: false };
  for (let index = 0; index < argv.length; index += 1) {
    const arg = argv[index];
    if (arg === "--json") options.json = true;
    else if (arg === "--strict") options.strict = true;
    else if (arg === "--output") options.output = argv[++index];
    else if (arg === "--only") options.only = argv[++index];
    else if (arg === "--concurrency") options.concurrency = Number(argv[++index]);
    else if (arg === "--quick") options.quick = true;
    else throw new Error(`Unknown argument: ${arg}`);
  }
  if (!Number.isInteger(options.concurrency) || options.concurrency < 1 || options.concurrency > 8) {
    throw new Error("--concurrency must be an integer between 1 and 8.");
  }
  return options;
}

function statusFor(error) {
  if (error instanceof UpstreamError) {
    if (error.code === "rate-limited") return "rate-limited";
    if (error.status === 404) return "temporarily-unavailable";
    if (error.code === "missing-entry") return "invalid-format";
  }
  if (error?.name === "TimeoutError") return "temporarily-unavailable";
  return "unknown";
}

async function checkQuick(skill) {
  const source = skill.source;
  const repoPath = source.repository.replace("https://github.com/", "");
  const url = `https://raw.githubusercontent.com/${repoPath}/${source.commit}/${source.path}/${source.entryPoint}`;
  const result = await boundedFetch(url, {
    allowedHosts: ["raw.githubusercontent.com"],
    timeoutMs: 15000,
    maxBytes: 2 * 1024 * 1024
  });
  if (!result.ok) {
    throw new UpstreamError(`HTTP ${result.status}`, { status: result.status });
  }
  const text = result.buffer.toString("utf8");
  const frontmatter = extractFrontmatter(result.buffer);
  const nameMatches = frontmatter.ok && validateNameMatchesDirectory(frontmatter.name, source.path);
  return {
    ok: frontmatter.ok && nameMatches,
    status: frontmatter.ok && nameMatches ? "healthy" : "invalid-format",
    httpStatus: result.status,
    frontmatter: {
      valid: frontmatter.ok,
      nameMatches,
      errors: frontmatter.errors || []
    },
    text
  };
}

async function checkSkill(skill, options) {
  const base = {
    id: skill.id,
    commit: skill.source.commit,
    path: skill.source.path
  };
  try {
    if (skill.source.provider !== "github" || skill.source.type !== "git") {
      return { ...base, ok: null, status: "unsupported-schema", reason: "Only pinned GitHub git sources are supported." };
    }

    if (options.quick) {
      const quick = await checkQuick(skill);
      return { ...base, ...quick };
    }

    const snapshot = await readSkillSnapshot({
      repository: skill.source.repository,
      commit: skill.source.commit,
      path: skill.source.path,
      entryPoint: skill.source.entryPoint,
      limits: {
        concurrency: 4,
        maxFiles: 2000,
        maxFileBytes: 2 * 1024 * 1024,
        maxTotalBytes: 64 * 1024 * 1024,
        timeoutMs: 20000
      },
      licensePath: skill.license.path,
      licenseScope: skill.license.path?.startsWith(`${skill.source.path}/`) ? "skill-directory" : "repository-root"
    });

    const frontmatter = extractFrontmatter(snapshot.entryPointText);
    const nameMatches = frontmatter.ok && validateNameMatchesDirectory(frontmatter.name, skill.source.path);
    const frontmatterValid = frontmatter.ok && nameMatches;
    const entryPointMatches = snapshot.integrity.entryPointHash === skill.source.contentHash;
    const integrityMatches = snapshot.integrity.contentId === skill.source.integrity?.contentId;
    const license = snapshot.license
      ? verifyLicenseText({ declaredSpdx: skill.license.spdx, text: snapshot.license.text, path: snapshot.license.path })
      : { status: "unknown", detectedSpdx: null, declaredSpdx: skill.license.spdx };

    let status = "healthy";
    if (!frontmatterValid) status = "invalid-format";
    else if (!entryPointMatches || !integrityMatches) status = "integrity-mismatch";
    else if (license.status !== "matched") status = "license-changed";
    const ok = status === "healthy";

    return {
      ...base,
      ok,
      status,
      httpStatus: 200,
      files: snapshot.integrity.fileCount,
      bytes: snapshot.integrity.totalBytes,
      expectedContentId: skill.source.integrity?.contentId ?? null,
      actualContentId: snapshot.integrity.contentId,
      integrityMatches,
      entryPointMatches,
      frontmatter: {
        valid: frontmatterValid,
        nameMatches,
        errors: frontmatter.errors || []
      },
      license
    };
  } catch (error) {
    return {
      ...base,
      ok: false,
      status: statusFor(error),
      httpStatus: error instanceof UpstreamError ? error.status : null,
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

const { skills } = readJson(ROOT, "catalog.json").data;
const selected = options.only ? skills.filter((skill) => skill.id === options.only) : skills;
if (selected.length === 0) {
  console.error("No matching skills.");
  process.exit(2);
}

const results = await mapLimit(selected, options.concurrency, (skill) => checkSkill(skill, options));
const report = {
  generatedAt: new Date().toISOString(),
  mode: options.quick ? "quick" : "full",
  checked: results.length,
  healthy: results.filter((result) => result.status === "healthy").length,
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
    const label = result.status === "healthy" ? "OK" : result.ok === null ? "SKIP" : "FAIL";
    const detail =
      result.error ||
      (result.status === "integrity-mismatch" ? "content manifest mismatch" : null) ||
      (result.status === "license-changed" ? `license ${result.license?.status || "mismatch"}` : null) ||
      (result.status === "invalid-format" ? "frontmatter invalid" : null) ||
      `HTTP ${result.httpStatus ?? "unknown"}`;
    console.log(`[${label}] ${result.id} — ${result.status}: ${detail}`);
  }
  console.log(`\n${report.healthy}/${report.checked} verified; ${report.failed} failed; ${report.skipped} skipped.`);
}

if (options.strict && report.failed > 0) process.exitCode = 1;
