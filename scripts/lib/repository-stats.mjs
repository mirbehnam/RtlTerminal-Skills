import { createHash } from "node:crypto";
import Ajv2020 from "ajv/dist/2020.js";
import addFormats from "ajv-formats";
import { boundedFetch } from "./http.mjs";

const publishInterval = 72 * 60 * 60 * 1000;
const limit = (response) => response.status === 429 || (response.status === 403 &&
  (response.headers.get("x-ratelimit-remaining") === "0" || response.headers.has("retry-after")));
const compare = (a, b) => a.localeCompare(b, "en");
const repositoryNames = (record) => [record.fullName.toLowerCase(), ...record.aliases];
const canonicalUrl = (name) => "https://github.com/" + name;

export function repositoryKey(value) {
  const match = /^https:\/\/github\.com\/([a-z0-9][a-z0-9-]{0,38})\/([a-z0-9_.-]{1,104})\/?$/i.exec(value ?? "");
  const repository = match?.[2].replace(/\.git$/i, "");
  if (!repository || repository === "." || repository === ".." || repository.length > 100) return null;
  return (match[1] + "/" + repository).toLowerCase();
}

export function validateRepositoryStats(schema, data) {
  const ajv = new Ajv2020({ allErrors: true });
  addFormats(ajv);
  const validate = ajv.compile(schema);
  if (!validate(data)) throw new Error("Invalid repository statistics: " + ajv.errorsText(validate.errors));
  const ids = new Set();
  const names = new Set();
  for (const record of data.repositories) {
    if (record.repositoryUrl !== canonicalUrl(record.fullName)) throw new Error("Repository URL/name mismatch");
    if (record.repositoryId !== null) {
      if (ids.has(record.repositoryId)) throw new Error("Duplicate repository ID");
      ids.add(record.repositoryId);
    }
    for (const name of repositoryNames(record)) {
      if (repositoryKey(canonicalUrl(name)) !== name || names.has(name)) throw new Error("Invalid or duplicate repository name");
      names.add(name);
    }
  }
}

export function statisticsChecksum(files) {
  return Object.entries(files).sort(([a], [b]) => compare(a, b)).map(([name, bytes]) =>
    createHash("sha256").update(bytes).digest("hex") + "  " + name + "\n").join("");
}

export async function fetchGitHubRepository(endpoint, request = boundedFetch) {
  const url = "https://api.github.com/" + endpoint;
  const options = {
    allowedHosts: ["api.github.com"], timeoutMs: 8000, maxBytes: 256 * 1024, retries: 0,
    maxRedirects: 2, useGitHubToken: true,
    headers: { Accept: "application/vnd.github+json", "X-GitHub-Api-Version": "2022-11-28" }
  };
  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      const response = await request(url, options);
      if (limit(response)) return { rateLimited: true };
      if (response.status >= 500 && attempt === 0) continue;
      if (!response.ok) return {};
      return {
        data: JSON.parse(response.buffer),
        rateLimited: response.headers.get("x-ratelimit-remaining") === "0"
      };
    } catch {
      if (attempt === 1) return {};
    }
  }
  return {};
}

function parseGitHub(data, now) {
  if (!data || !Number.isSafeInteger(data.id) || data.id < 1 ||
      typeof data.full_name !== "string" ||
      repositoryKey(data.html_url) !== data.full_name.toLowerCase() ||
      data.html_url !== canonicalUrl(data.full_name) ||
      ![data.stargazers_count, data.forks_count].every((n) => Number.isSafeInteger(n) && n >= 0)) return null;
  const date = (value) => typeof value === "string" && /^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\dZ$/.test(value) &&
    Number.isFinite(Date.parse(value)) ? value : null;
  return {
    repositoryId: data.id, fullName: data.full_name, repositoryUrl: data.html_url, aliases: [],
    stars: data.stargazers_count, forks: data.forks_count, repositoryUpdatedAt: date(data.updated_at),
    repositoryPushedAt: date(data.pushed_at), fetchedAt: now, status: "available", freshness: "fresh"
  };
}

export async function refreshRepositoryStats({ catalog, previous, now, fetchRepository = fetchGitHubRepository }) {
  const keys = new Set(catalog.skills.map((skill) => repositoryKey(skill.source?.repository)).filter(Boolean));
  const byName = new Map(previous.repositories.flatMap((record) => repositoryNames(record).map((name) => [name, record])));
  const groups = new Map();
  for (const key of [...keys].sort(compare)) {
    const old = byName.get(key);
    const id = old?.repositoryId ?? key;
    if (!groups.has(id)) groups.set(id, { old, keys: [] });
    groups.get(id).keys.push(key);
  }
  const results = new Map();
  let rateLimited = false;
  let requests = 0;
  for (const { old, keys: group } of groups.values()) {
    const endpoint = old?.repositoryId ? "repositories/" + old.repositoryId : "repos/" + group[0];
    let response = {};
    if (!rateLimited) {
      requests++;
      try { response = await fetchRepository(endpoint); } catch { /* Preserve verified data on transport failure. */ }
    }
    rateLimited ||= Boolean(response.rateLimited);
    let record = parseGitHub(response.data, now);
    if (record && old?.repositoryId && record.repositoryId !== old.repositoryId) record = null;
    if (record && old?.status === "available" &&
        ["fullName", "stars", "forks", "repositoryUpdatedAt", "repositoryPushedAt"].every((key) => old[key] === record[key]) &&
        Date.parse(now) - Date.parse(old.fetchedAt) < publishInterval) record.fetchedAt = old.fetchedAt;
    record ??= old?.repositoryId
      ? { ...old, status: "stale", freshness: "stale" }
      : {
          repositoryId: null, fullName: group[0], repositoryUrl: canonicalUrl(group[0]), aliases: [],
          stars: null, forks: null, repositoryUpdatedAt: null, repositoryPushedAt: null, fetchedAt: null,
          status: "unavailable", freshness: "unknown"
        };
    const id = record.repositoryId ?? group[0];
    const existing = results.get(id);
    const aliases = [...group, ...(old ? repositoryNames(old) : []), ...(existing ? repositoryNames(existing) : [])];
    const newest = existing?.status === "available" && record.status !== "available" ? existing : record;
    newest.aliases = [...new Set(aliases)].filter((name) => name !== newest.fullName.toLowerCase()).sort(compare);
    results.set(id, newest);
  }
  const resolvedNames = new Set([...results.values()].filter((row) => row.repositoryId !== null)
    .map((row) => row.fullName.toLowerCase()));
  const repositories = [...results.values()].filter((row) =>
    row.repositoryId !== null || !resolvedNames.has(row.fullName.toLowerCase()))
    .sort((a, b) => compare(a.fullName.toLowerCase(), b.fullName.toLowerCase()));
  const claimed = new Set(repositories.map((record) => record.fullName.toLowerCase()));
  for (const record of repositories) {
    record.aliases = record.aliases.filter((alias) => {
      if (claimed.has(alias)) return false;
      claimed.add(alias);
      return true;
    });
  }
  return { data: { schemaVersion: 1, repositories }, requests, rateLimited };
}
