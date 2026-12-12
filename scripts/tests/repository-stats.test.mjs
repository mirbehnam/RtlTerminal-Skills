import assert from "node:assert/strict";
import fs from "node:fs";
import test from "node:test";
import { ROOT } from "../lib/repository.mjs";
import { fetchGitHubRepository, refreshRepositoryStats, repositoryKey, statisticsChecksum, validateRepositoryStats } from "../lib/repository-stats.mjs";

const schema = JSON.parse(fs.readFileSync(new URL("../../schemas/repository-stats.schema.json", import.meta.url)));
const now = "2026-12-12T12:00:00.000Z";
const empty = { schemaVersion: 1, repositories: [] };
const catalog = (...urls) => ({ skills: urls.map((repository) => ({ source: { repository } })) });
const gh = (name, id = 5, stars = 0) => ({
  id, full_name: name, html_url: "https://github.com/" + name, stargazers_count: stars,
  forks_count: 0, updated_at: "2026-12-01T10:00:00Z", pushed_at: null
});

test("normalize equivalent URLs, use a single lookup, and preserve real zeros", async () => {
  const calls = [];
  const result = await refreshRepositoryStats({
    catalog: catalog("https://GitHub.com/Example/Repo.git/", "https://github.com/example/repo"),
    previous: empty, now, fetchRepository: async (target) => {
      calls.push(target);
      return { data: gh("Example/Repo") };
    }
  });
  assert.deepEqual(calls, ["repos/example/repo"]);
  validateRepositoryStats(schema, result.data);
  assert.equal(result.data.repositories[0].stars, 0);
  for (const unsafe of ["https://github.com/a/../b", "https://evil.example/a/b", "https://x@github.com/a/b", "https://github.com/a/b?token=abc"]) {
    assert.equal(repositoryKey(unsafe), null);
  }
});

test("GitHub ID survives a rename, new and old URLs share a single lookup after resolution", async () => {
  const old = await refreshRepositoryStats({
    catalog: catalog("https://github.com/old/skill"), previous: empty, now,
    fetchRepository: async () => ({ data: gh("old/skill") })
  });
  const catalogAfterRename = catalog("https://github.com/old/skill", "https://github.com/new/skill");
  const moved = await refreshRepositoryStats({
    catalog: catalogAfterRename, previous: old.data, now, fetchRepository: async () => ({ data: gh("New/Skill") })
  });
  assert.equal(moved.data.repositories.length, 1);
  assert.deepEqual(moved.data.repositories[0].aliases, ["old/skill"]);
  const calls = [];
  const repeated = await refreshRepositoryStats({
    catalog: catalogAfterRename, previous: moved.data, now, fetchRepository: async (endpoint) => {
      calls.push(endpoint);
      return { data: gh("New/Skill") };
    }
  });
  assert.deepEqual(calls, ["repositories/5"]);
  assert.deepEqual(repeated.data, moved.data);
});

test("partial failure and rate exhaustion preserve last known good data without inventing counts", async () => {
  const input = catalog(...["a", "b", "c", "d"].map((name) => "https://github.com/example/" + name));
  const first = await refreshRepositoryStats({
    catalog: input, previous: empty, now, fetchRepository: async (target) =>
      target.endsWith("/a") ? { data: gh("example/a", 11, 42) } : {}
  });
  const result = await refreshRepositoryStats({
    catalog: input, previous: first.data, now: "2026-12-13T12:00:00.000Z",
    fetchRepository: async (endpoint) => {
      if (endpoint.startsWith("repositories/")) throw new Error("transport timeout");
      if (endpoint.endsWith("/b")) return { data: gh("example/b", 22), rateLimited: true };
      assert.fail("Should not contact the API again after rate exhaustion");
    }
  });
  validateRepositoryStats(schema, result.data);
  assert.equal(result.requests, 2);
  assert.equal(result.rateLimited, true);
  const [a, b, c] = result.data.repositories;
  assert.deepEqual([a.status, a.stars, a.fetchedAt], ["stale", 42, now]);
  assert.deepEqual([b.status, b.stars, c.status, c.stars], ["available", 0, "unavailable", null]);
});

test("unchanged checks avoid timestamp-only churn for three days and do not mutate the catalog", async () => {
  const input = catalog("https://github.com/owner/skill");
  const saved = structuredClone(input);
  const options = { catalog: input, fetchRepository: async () => ({ data: gh("owner/skill") }) };
  const first = await refreshRepositoryStats({ ...options, previous: empty, now });
  const repeated = await refreshRepositoryStats({ ...options, previous: first.data, now: "2026-12-13T12:00:00.000Z" });
  assert.deepEqual(repeated.data, first.data);
  const due = await refreshRepositoryStats({ ...options, previous: repeated.data, now: "2026-12-15T12:00:00.000Z" });
  assert.notEqual(due.data.repositories[0].fetchedAt, now);
  assert.deepEqual(input, saved);
});

test("bounded REST fetch only targets the API, retries transport once and stops on rate limits", async () => {
  let calls = 0;
  const result = await fetchGitHubRepository("repos/owner/skill", async (url, options) => {
    assert.equal(url, "https://api.github.com/repos/owner/skill");
    assert.deepEqual(options.allowedHosts, ["api.github.com"]);
    assert.ok(options.timeoutMs <= 10000);
    if (++calls === 1) throw new DOMException("timeout", "TimeoutError");
    return { status: 403, ok: false, headers: new Headers({ "retry-after": "120" }) };
  });
  assert.equal(calls, 2);
  assert.deepEqual(result, { rateLimited: true });
});

test("schema rejects duplicate identities, tampering and API fields outside the allowlist", async () => {
  const out = await refreshRepositoryStats({
    catalog: catalog("https://github.com/owner/skill"), previous: empty, now,
    fetchRepository: async () => ({ data: { ...gh("owner/skill"), arbitrary: "secret value" } })
  });
  assert.doesNotMatch(JSON.stringify(out.data), /secret value/);
  const record = out.data.repositories[0];
  assert.throws(() => validateRepositoryStats(schema, { ...empty, repositories: [record, record] }), /Duplicate/);
  assert.throws(() => validateRepositoryStats(schema, { ...empty, repositories: [{ ...record, command: "bad" }] }), /Invalid/);
  assert.notEqual(statisticsChecksum({ data: "one", schema: "fixed" }), statisticsChecksum({ data: "two", schema: "fixed" }));
  const workflow = fs.readFileSync(`${ROOT}/.github/workflows/repository-stats.yml`, "utf8");
  assert.match(workflow, /scripts\/publish-repository-stats\.sh/);
  const publisher = fs.readFileSync(`${ROOT}/scripts/publish-repository-stats.sh`, "utf8");
  assert.match(publisher, /ref=refs\/heads\/data\/repository-stats/);
  assert.match(publisher, /git push origin "\$commit:\$ref"/);
  assert.doesNotMatch(publisher, /--force|git (?:add|commit) -a/);
});
