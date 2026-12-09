import { boundedFetch, GITHUB_HOSTS } from "./http.mjs";

const compareCache = new Map();

export function githubRepoPath(repository) {
  const match = String(repository || "").match(/^https:\/\/github\.com\/([^/]+)\/([^/]+?)(?:\.git)?\/?$/);
  if (!match) throw new Error(`Unsupported GitHub repository: ${repository}`);
  return `${match[1]}/${match[2]}`;
}

/**
 * Determine the relationship between two revisions using Git ancestry.
 * Returns one of: same, newer, older, divergent, unknown.
 */
export async function compareRevisions(repository, ancestor, descendant, limits = {}) {
  if (!ancestor || !descendant) return { relation: "unknown", ancestor: null, status: null };
  if (ancestor === descendant) return { relation: "same", ancestor: true, status: "identical" };

  const cacheKey = `${repository}@${ancestor}...${descendant}`;
  if (compareCache.has(cacheKey)) return compareCache.get(cacheKey);

  const repoPath = githubRepoPath(repository);
  const url = `https://api.github.com/repos/${repoPath}/compare/${ancestor}...${descendant}`;
  let result;
  try {
    const response = await boundedFetch(url, {
      allowedHosts: GITHUB_HOSTS,
      useGitHubToken: true,
      timeoutMs: limits.timeoutMs ?? 20000,
      maxBytes: 4 * 1024 * 1024,
      headers: { Accept: "application/vnd.github+json" }
    });
    if (!response.ok) {
      result = { relation: "unknown", ancestor: null, status: response.status };
    } else {
      const data = JSON.parse(response.buffer.toString("utf8"));
      const status = data.status || "unknown";
      const relation =
        status === "ahead"
          ? "newer"
          : status === "behind"
            ? "older"
            : status === "identical"
              ? "same"
              : status === "diverged"
                ? "divergent"
                : "unknown";
      result = {
        relation,
        ancestor: relation === "newer" || relation === "same",
        status
      };
    }
  } catch (error) {
    result = {
      relation: "unknown",
      ancestor: null,
      status: null,
      error: error instanceof Error ? error.message : String(error)
    };
  }
  compareCache.set(cacheKey, result);
  return result;
}

export function isNewerRelation(relation) {
  return relation === "newer";
}
