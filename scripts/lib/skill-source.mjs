import {
  boundedFetch,
  GITHUB_HOSTS,
  mapLimit
} from "./http.mjs";
import {
  fileEntry,
  symlinkEntry,
  submoduleEntry,
  treeHash,
  manifestSummary,
  sha256,
  findExternalPathReferences
} from "./manifest.mjs";
import { detectLicense } from "./license.mjs";

const treeCache = new Map();
const licenseFingerprintCache = new Map();

export class UpstreamError extends Error {
  constructor(message, { status = null, code = "upstream-error", retryable = false } = {}) {
    super(message);
    this.name = "UpstreamError";
    this.status = status;
    this.code = code;
    this.retryable = retryable;
  }
}

export function githubRepoPath(repository) {
  const match = String(repository || "").match(/^https:\/\/github\.com\/([^/]+)\/([^/]+?)(?:\.git)?\/?$/);
  if (!match) throw new UpstreamError(`Unsupported GitHub repository: ${repository}`, { code: "unsupported-repository" });
  return `${match[1]}/${match[2]}`;
}

export function encodeRepoPath(path) {
  return String(path).split("/").map(encodeURIComponent).join("/");
}

export async function resolveGitRef(repository, ref, limits = {}) {
  const repoPath = githubRepoPath(repository);
  const url = `https://api.github.com/repos/${repoPath}/commits/${encodeURIComponent(ref)}`;
  const result = await boundedFetch(url, {
    allowedHosts: GITHUB_HOSTS,
    useGitHubToken: true,
    timeoutMs: limits.timeoutMs ?? 20000,
    maxBytes: 2 * 1024 * 1024,
    headers: { Accept: "application/vnd.github+json" }
  });
  if (result.status === 403 || result.status === 429) {
    throw new UpstreamError("GitHub API rate limit reached while resolving ref.", {
      status: result.status,
      code: "rate-limited",
      retryable: true
    });
  }
  if (!result.ok) throw new UpstreamError(`Unable to resolve ${ref}: HTTP ${result.status}`, { status: result.status });
  const data = JSON.parse(result.buffer.toString("utf8"));
  if (!data.sha) throw new UpstreamError("GitHub did not return a commit SHA.");
  return { commit: data.sha, date: data.commit?.committer?.date ?? null };
}

export async function getTree(repository, commit, limits = {}) {
  const cacheKey = `${repository}@${commit}`;
  if (treeCache.has(cacheKey)) return treeCache.get(cacheKey);
  const repoPath = githubRepoPath(repository);
  const url = `https://api.github.com/repos/${repoPath}/git/trees/${commit}?recursive=1`;
  const result = await boundedFetch(url, {
    allowedHosts: GITHUB_HOSTS,
    useGitHubToken: true,
    timeoutMs: limits.timeoutMs ?? 20000,
    maxBytes: 8 * 1024 * 1024,
    headers: { Accept: "application/vnd.github+json" }
  });
  if (result.status === 403 || result.status === 429) {
    throw new UpstreamError("GitHub API rate limit reached while reading the repository tree.", {
      status: result.status,
      code: "rate-limited",
      retryable: true
    });
  }
  if (!result.ok) throw new UpstreamError(`Unable to read repository tree: HTTP ${result.status}`, { status: result.status });
  const data = JSON.parse(result.buffer.toString("utf8"));
  if (data.truncated) throw new UpstreamError("GitHub returned a truncated tree.", { code: "truncated-tree" });
  const tree = (data.tree || []).filter((entry) => ["blob", "commit"].includes(entry.type));
  treeCache.set(cacheKey, tree);
  return tree;
}

export async function fetchRawFile(repository, commit, repoPath, limits = {}) {
  const repo = githubRepoPath(repository);
  const url = `https://raw.githubusercontent.com/${repo}/${commit}/${encodeRepoPath(repoPath)}`;
  const result = await boundedFetch(url, {
    allowedHosts: ["raw.githubusercontent.com"],
    timeoutMs: limits.timeoutMs ?? 20000,
    maxBytes: limits.maxFileBytes ?? 1024 * 1024
  });
  if (result.status === 403 || result.status === 429) {
    throw new UpstreamError(`Rate limit reached while reading ${repoPath}: HTTP ${result.status}`, {
      status: result.status,
      code: "rate-limited",
      retryable: true
    });
  }
  if (result.status >= 500 && result.status <= 599) {
    throw new UpstreamError(`Temporary upstream failure while reading ${repoPath}: HTTP ${result.status}`, {
      status: result.status,
      code: "temporarily-unavailable",
      retryable: true
    });
  }
  if (!result.ok) throw new UpstreamError(`Unable to read ${repoPath}: HTTP ${result.status}`, { status: result.status });
  return result;
}

export async function getLicenseFingerprint({
  repository,
  commit,
  path: licensePath,
  limits = {},
  fetcher = fetchRawFile
}) {
  if (!licensePath) {
    return {
      path: null,
      exists: false,
      status: "missing",
      evidenceHash: null,
      detectedSpdx: null,
      effectiveHash: sha256("no-license")
    };
  }
  const cacheKey = `${repository}@${commit}:${licensePath}`;
  if (licenseFingerprintCache.has(cacheKey)) return licenseFingerprintCache.get(cacheKey);

  try {
    const result = await fetcher(repository, commit, licensePath, {
      ...limits,
      maxFileBytes: limits.maxFileBytes ?? 1024 * 1024
    });
    const text = result.buffer.toString("utf8");
    const detection = detectLicense(text);
    const evidenceHash = sha256(result.buffer);
    const fingerprint = {
      path: licensePath,
      exists: true,
      status: detection.detectedSpdx ? "verified" : "unknown",
      evidenceHash,
      detectedSpdx: detection.detectedSpdx,
      effectiveHash: sha256(
        JSON.stringify({
          path: licensePath,
          status: detection.detectedSpdx ? "verified" : "unknown",
          evidenceHash,
          detectedSpdx: detection.detectedSpdx
        })
      )
    };
    // Only definitive, successfully read license results are cached.
    licenseFingerprintCache.set(cacheKey, fingerprint);
    return fingerprint;
  } catch (error) {
    if (error instanceof UpstreamError && error.status === 404) {
      const fingerprint = {
        path: licensePath,
        exists: false,
        status: "missing",
        evidenceHash: null,
        detectedSpdx: null,
        effectiveHash: sha256(JSON.stringify({ path: licensePath, status: "missing" }))
      };
      licenseFingerprintCache.set(cacheKey, fingerprint);
      return fingerprint;
    }

    // Transient failures must not poison the shared license cache or become
    // "missing license" evidence for other skills using the same file.
    if (error instanceof UpstreamError) {
      throw error;
    }
    throw new UpstreamError(
      `Temporary license fetch failure for ${licensePath}: ${error instanceof Error ? error.message : String(error)}`,
      { code: "temporarily-unavailable", retryable: true }
    );
  }
}

export function quickTreeFingerprint(tree, skillPath) {
  const prefix = `${skillPath.replace(/\/+$/, "")}/`;
  const lines = tree
    .filter((entry) => entry.path.startsWith(prefix))
    .map((entry) => {
      const relative = entry.path.slice(prefix.length);
      return `${entry.mode}\t${entry.type}\t${entry.size ?? 0}\t${entry.sha}\t${relative}`;
    })
    .sort((a, b) => Buffer.compare(Buffer.from(a), Buffer.from(b)))
    .map((line) => `sha256-tree-v1\t${line}\n`)
    .join("");
  return sha256(lines);
}

function isTextCandidate(relativePath) {
  if (/^(LICENSE|LICENCE|COPYING|NOTICE)(\..*)?$/i.test(relativePath.split("/").at(-1))) return true;
  return /\.(md|mdx|txt|py|js|mjs|cjs|ts|tsx|jsx|sh|bash|zsh|ps1|bat|cmd|rb|go|rs|java|cs|json|ya?ml|toml|ini|cfg|html|css|svg)$/i.test(
    relativePath
  );
}

function isProbablyText(buffer) {
  const sample = buffer.subarray(0, 4096);
  return !sample.includes(0);
}

/**
 * Read a skill directory at an immutable commit without executing any content.
 * Returns a deterministic manifest plus bounded text content for static scanning.
 */
export async function readSkillSnapshot({
  repository,
  commit,
  path,
  entryPoint = "SKILL.md",
  limits = {},
  licensePath = null,
  licenseScope = "unknown"
}) {
  if (!/^[a-f0-9]{40}$/.test(commit)) throw new UpstreamError("A full 40-character commit is required.");
  const prefix = `${path.replace(/\/+$/, "")}/`;
  const tree = await getTree(repository, commit, limits);
  const selected = tree.filter((entry) => entry.path.startsWith(prefix));
  if (selected.length === 0) throw new UpstreamError(`No files found under ${path}.`, { code: "empty-skill" });
  if (selected.length > (limits.maxFiles ?? 500)) {
    throw new UpstreamError(`Skill contains more than ${limits.maxFiles ?? 500} files.`, { code: "too-many-files" });
  }

  const entries = [];
  const textFiles = [];
  const scanCoverage = {
    totalFiles: selected.length,
    eligibleFiles: 0,
    skippedFiles: 0,
    binaryFiles: 0,
    unsupportedFiles: 0,
    oversizedFiles: 0
  };
  let totalBytes = 0;
  let entryPointBuffer = null;

  await mapLimit(selected, limits.concurrency ?? 4, async (entry) => {
    const relativePath = entry.path.slice(prefix.length);
    if (entry.type === "commit" || entry.mode === "160000") {
      scanCoverage.skippedFiles += 1;
      entries.push(submoduleEntry(relativePath, entry.sha));
      return;
    }
    if (entry.mode === "120000") {
      scanCoverage.skippedFiles += 1;
      const result = await fetchRawFile(repository, commit, entry.path, limits);
      const target = result.buffer.toString("utf8").trim();
      entries.push(symlinkEntry(relativePath, target));
      return;
    }
    if (entry.mode !== "100644" && entry.mode !== "100755") {
      throw new UpstreamError(`Unsupported file mode ${entry.mode} for ${relativePath}.`, { code: "unsupported-mode" });
    }
    const result = await fetchRawFile(repository, commit, entry.path, limits);
    totalBytes += result.bytes;
    if (totalBytes > (limits.maxTotalBytes ?? 16 * 1024 * 1024)) {
      throw new UpstreamError("Skill exceeds the total byte limit.", { code: "too-large" });
    }
    entries.push(fileEntry(relativePath, entry.mode, result.buffer));
    if (relativePath === entryPoint) entryPointBuffer = result.buffer;
    if (!isTextCandidate(relativePath)) {
      scanCoverage.unsupportedFiles += 1;
    } else if (!isProbablyText(result.buffer)) {
      scanCoverage.binaryFiles += 1;
    } else if (result.bytes > 512 * 1024) {
      scanCoverage.oversizedFiles += 1;
    } else {
      scanCoverage.eligibleFiles += 1;
      textFiles.push({ path: relativePath, text: result.buffer.toString("utf8") });
    }
  });

  const sortedEntries = entries.sort((a, b) => Buffer.compare(Buffer.from(a.path), Buffer.from(b.path)));
  if (!entryPointBuffer) throw new UpstreamError(`Entry point ${entryPoint} is missing.`, { code: "missing-entry" });
  const entryPointHash = sha256(entryPointBuffer);
  const summary = manifestSummary(sortedEntries);
  const contentId = treeHash(sortedEntries);

  let license = null;
  const candidatePaths = [];
  if (licensePath) {
    if (licensePath.startsWith(prefix)) candidatePaths.push(licensePath.slice(prefix.length));
    else candidatePaths.push(licensePath);
  }
  if (licenseScope === "skill-directory" || licenseScope === "unknown") {
    candidatePaths.push("LICENSE", "LICENSE.txt", "LICENSE.md", "COPYING");
  }
  const uniqueLicensePaths = [...new Set(candidatePaths)];
  for (const candidate of uniqueLicensePaths) {
    const inside = candidate.startsWith(prefix) ? candidate.slice(prefix.length) : candidate;
    const local = licenseScope === "repository-root"
      ? null
      : sortedEntries.find((entry) => entry.path === inside && entry.type === "file");
    const textFile = textFiles.find((file) => file.path === inside);
    if (local && textFile) {
      license = { path: candidate.startsWith(prefix) ? candidate : `${prefix}${inside}`, text: textFile.text };
      break;
    }
    if (local && !textFile) {
      const result = await fetchRawFile(repository, commit, candidate.startsWith(prefix) ? candidate : `${prefix}${inside}`, limits);
      license = { path: candidate.startsWith(prefix) ? candidate : `${prefix}${inside}`, text: result.buffer.toString("utf8") };
      break;
    }
    if (!candidate.startsWith(prefix) && !local) {
      try {
        const result = await fetchRawFile(repository, commit, candidate, limits);
        license = { path: candidate, text: result.buffer.toString("utf8") };
        break;
      } catch (error) {
        if (error instanceof UpstreamError && error.status === 404) {
          // Try the next license candidate.
          continue;
        }
        throw error;
      }
    }
  }

  return {
    entries: sortedEntries,
    integrity: {
      algorithm: "sha256-tree-v1",
      scope: "skill-root",
      entryPointHash,
      contentId,
      fileCount: summary.fileCount,
      totalBytes: summary.totalBytes,
      symlinkCount: summary.symlinkCount,
      submoduleCount: summary.submoduleCount,
      manifest: sortedEntries,
      externalPathReferences: findExternalPathReferences(entryPointBuffer.toString("utf8"))
    },
    entryPointText: entryPointBuffer.toString("utf8"),
    entryPointBytes: entryPointBuffer.byteLength,
    textFiles,
    scanCoverage,
    license,
    licenseDetection: license ? detectLicense(license.text) : null,
    totalBytes
  };
}
