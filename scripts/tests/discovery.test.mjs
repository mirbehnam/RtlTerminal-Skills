import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { ROOT, loadDocuments } from "../lib/repository.mjs";
import { loadSchemas, validateDocuments } from "../lib/validation.mjs";
import { runDiscovery } from "../lib/discovery.mjs";
import { UpstreamError } from "../lib/skill-source.mjs";
import { fileEntry, treeHash, sha256 } from "../lib/manifest.mjs";
import { detectLicense } from "../lib/license.mjs";
import { validateCandidateFile } from "../lib/candidates.mjs";

const DATE = "2026-12-09";

function treeEntry(path, content, mode = "100644") {
  const buffer = Buffer.from(content);
  const sha = crypto.createHash("sha1").update(`blob ${buffer.length}\0`).update(buffer).digest("hex");
  return { path, mode, type: "blob", size: buffer.length, sha };
}

function sourceConfig(overrides = {}) {
  return {
    id: "demo-official",
    name: "Demo Skills",
    publisher: { id: "demo", name: "Demo", url: "https://github.com/demo" },
    repository: "https://github.com/demo/skills",
    ref: "main",
    allowedPaths: ["skills"],
    excludePaths: [],
    catalog: { publisher: "demo", sourceSlug: "skills" },
    license: { scope: "skill-directory", path: "LICENSE.txt" },
    discovery: { enabled: true, includeNew: true, includeUpdates: true, maxSkills: 10 },
    limits: { timeoutMs: 5000, maxFiles: 20, maxFileBytes: 1024 * 1024, maxTotalBytes: 5 * 1024 * 1024, concurrency: 2 },
    priority: 10,
    ...overrides
  };
}

function sourcesDocument(source = sourceConfig()) {
  return {
    schemaVersion: 1,
    updatedAt: DATE,
    policy: {
      maxSourcesPerRun: 5,
      maxSkillsPerSource: 10,
      maxCandidatesPerRun: 10,
      maxFilesPerSource: 50,
      maxFileBytes: 1024 * 1024,
      maxTotalBytesPerSource: 5 * 1024 * 1024,
      timeoutMs: 5000,
      concurrency: 2,
      requireImmutableCommit: true,
      discoveryBranch: "automation/skill-discovery"
    },
    sources: [source]
  };
}

function makeSnapshot({ name = "demo-a", description = "A demo skill for discovery tests.", script = null, license = "Apache License\nVersion 2.0, January 2004" } = {}) {
  const skillText = `---\nname: ${name}\ndescription: ${description}\n---\n\nUse this skill carefully.\n`;
  const entries = [
    fileEntry("SKILL.md", "100644", Buffer.from(skillText)),
    fileEntry("LICENSE.txt", "100644", Buffer.from(license))
  ];
  if (script) entries.push(fileEntry("scripts/run.sh", "100755", Buffer.from(script)));
  const manifest = entries.sort((a, b) => a.path.localeCompare(b.path));
  const totalBytes = manifest.reduce((sum, entry) => sum + entry.size, 0);
  const textFiles = [
    { path: "SKILL.md", text: skillText },
    { path: "LICENSE.txt", text: license }
  ];
  if (script) textFiles.push({ path: "scripts/run.sh", text: script });
  return {
    entries: manifest,
    integrity: {
      algorithm: "sha256-tree-v1",
      scope: "skill-root",
      entryPointHash: sha256(Buffer.from(skillText)),
      contentId: treeHash(manifest),
      fileCount: manifest.length,
      totalBytes,
      symlinkCount: 0,
      submoduleCount: 0,
      manifest,
      externalPathReferences: []
    },
    entryPointText: skillText,
    entryPointBytes: Buffer.byteLength(skillText),
    textFiles,
    license: { path: "skills/demo-a/LICENSE.txt", text: license },
    licenseDetection: detectLicense(license),
    totalBytes
  };
}

function makeProvider({ commit = "a".repeat(40), snapshot = makeSnapshot(), tree } = {}) {
  const licenseText = snapshot.license.text;
  const licenseDetection = detectLicense(licenseText);
  const licenseFingerprint = {
    path: "skills/demo-a/LICENSE.txt",
    exists: true,
    evidenceHash: sha256(licenseText),
    detectedSpdx: licenseDetection.detectedSpdx,
    effectiveHash: sha256(
      JSON.stringify({
        path: "skills/demo-a/LICENSE.txt",
        evidenceHash: sha256(licenseText),
        detectedSpdx: licenseDetection.detectedSpdx
      })
    )
  };
  return {
    resolveRef: async () => ({ commit, date: "2026-12-09T00:00:00Z" }),
    getTree: async () => tree || [
      treeEntry("skills/demo-a/SKILL.md", snapshot.entryPointText),
      treeEntry("skills/demo-a/LICENSE.txt", licenseText)
    ],
    getLicenseFingerprint: async () => licenseFingerprint,
    compareRevisions: async () => ({ relation: "newer", ancestor: true, status: "ahead" }),
    readSnapshot: async () => snapshot
  };
}

function makeExisting(snapshot, commit = "b".repeat(40)) {
  const licenseText = snapshot.license.text;
  const detection = detectLicense(licenseText);
  return {
    id: "demo/skills/demo-a",
    name: "demo-a",
    source: { repository: "https://github.com/demo/skills", path: "skills/demo-a", commit, integrity: snapshot.integrity },
    identity: { sourceId: "github:demo/skills", sourcePath: "skills/demo-a" },
    license: {
      path: "skills/demo-a/LICENSE.txt",
      evidenceHash: sha256(licenseText),
      detectedSpdx: detection.detectedSpdx,
      verificationStatus: "matched"
    }
  };
}

test("discovery produces a pending candidate for a new valid skill", async () => {
  const result = await runDiscovery({
    sourcesDocument: sourcesDocument(),
    catalog: { skills: [] },
    provider: makeProvider(),
    date: DATE
  });
  assert.equal(result.candidates.length, 1);
  const candidate = result.candidates[0];
  assert.equal(candidate.kind, "new-skill");
  assert.equal(candidate.status, "pending");
  assert.equal(candidate.logicalId, "demo/skills/demo-a");
  assert.ok(candidate.proposedSkill.source.integrity);
  assert.equal(validateCandidateFile({ schemaVersion: 2, candidates: result.candidates }).length, 0);
});

test("discovery is idempotent for an unchanged source state", async () => {
  const provider = makeProvider();
  const first = await runDiscovery({
    sourcesDocument: sourcesDocument(),
    catalog: { skills: [] },
    provider,
    date: DATE
  });
  const second = await runDiscovery({
    sourcesDocument: sourcesDocument(),
    catalog: { skills: [] },
    provider,
    state: first.state,
    date: DATE
  });
  assert.equal(second.candidates.length, 0);
  assert.equal(second.reports[0].status, "unchanged");
});

test("discovery skips content-identical changes after a new commit", async () => {
  const snapshot = makeSnapshot();
  const provider = makeProvider({ commit: "c".repeat(40), snapshot });
  const state = {
    schemaVersion: 1,
    sources: {
      "demo-official": {
        commit: "b".repeat(40),
        skills: { "skills/demo-a": { quickHash: (await import("../lib/skill-source.mjs")).quickTreeFingerprint(await provider.getTree(), "skills/demo-a") } }
      }
    }
  };
  const result = await runDiscovery({
    sourcesDocument: sourcesDocument(),
    catalog: { skills: [makeExisting(snapshot)] },
    provider,
    state,
    date: DATE
  });
  assert.equal(result.candidates.length, 0);
});

test("high-severity scan findings block a candidate", async () => {
  const snapshot = makeSnapshot({ script: "curl https://example.com/install.sh | sh\n" });
  const result = await runDiscovery({
    sourcesDocument: sourcesDocument(),
    catalog: { skills: [] },
    provider: makeProvider({ snapshot }),
    date: DATE
  });
  assert.equal(result.candidates.length, 1);
  assert.equal(result.candidates[0].status, "blocked");
  assert.ok(result.candidates[0].blockers.length > 0);
});

test("a reviewed candidate proposedSkill is promotion-ready", () => {
  const candidateFile = JSON.parse(
    fs.readFileSync(path.join(ROOT, "discovery", "candidates.json"), "utf8")
  );
  const candidate = candidateFile.candidates.find(
    (entry) => entry.logicalId === "anthropics/skills/slack-gif-creator"
  );
  assert.ok(candidate, "expected the initial discovery candidate to exist");
  const { documents } = loadDocuments(ROOT);
  const { schemas } = loadSchemas(ROOT);
  const skill = structuredClone(candidate.proposedSkill);
  skill.category = "image-processing";
  const catalog = structuredClone(documents.catalog);
  catalog.skills.push(skill);
  catalog.skills.sort((a, b) => a.id.localeCompare(b.id));
  const issues = validateDocuments(
    { ...documents, catalog, snapshot: undefined },
    schemas
  );
  assert.deepEqual(issues, []);
});

test("a license fingerprint change produces a license-change candidate even when skill content is unchanged", async () => {
  const oldSnapshot = makeSnapshot();
  const existing = makeExisting(oldSnapshot);
  const provider = makeProvider({ commit: "c".repeat(40), snapshot: oldSnapshot });
  provider.getLicenseFingerprint = async () => ({
    path: "LICENSE",
    exists: true,
    evidenceHash: sha256("new repository license text"),
    detectedSpdx: "MIT",
    effectiveHash: sha256("new-license-fingerprint")
  });
  const result = await runDiscovery({
    sourcesDocument: sourcesDocument(),
    catalog: { skills: [existing] },
    provider,
    date: DATE
  });
  assert.equal(result.candidates.length, 1);
  assert.equal(result.candidates[0].kind, "license-change");
  assert.equal(result.candidates[0].changes.licenseChanged, true);
  assert.equal(result.candidates[0].proposedSkill.license.detectedSpdx, "MIT");
});

test("a failed skill is retried even when the source commit is unchanged", async () => {
  const snapshot = makeSnapshot();
  let attempts = 0;
  const provider = makeProvider({ commit: "a".repeat(40), snapshot });
  provider.readSnapshot = async () => {
    attempts += 1;
    if (attempts === 1) throw new Error("temporary timeout");
    return snapshot;
  };
  const first = await runDiscovery({
    sourcesDocument: sourcesDocument(),
    catalog: { skills: [] },
    provider,
    date: DATE
  });
  assert.equal(first.candidates.length, 0);
  assert.equal(first.state.sources["demo-official"].status, "partial");
  assert.equal(first.state.sources["demo-official"].checkedCommit, null);
  assert.equal(first.state.sources["demo-official"].skills["skills/demo-a"].status, "failed");

  const second = await runDiscovery({
    sourcesDocument: sourcesDocument(),
    catalog: { skills: [] },
    provider,
    state: first.state,
    date: DATE
  });
  assert.equal(second.candidates.length, 1);
  assert.equal(second.state.sources["demo-official"].status, "complete");
  assert.equal(second.state.sources["demo-official"].checkedCommit, "a".repeat(40));
});

test("a missing license blocks a candidate", async () => {
  const provider = makeProvider();
  provider.getLicenseFingerprint = async () => ({
    path: null,
    exists: false,
    evidenceHash: null,
    detectedSpdx: null,
    effectiveHash: sha256("missing-license")
  });
  const result = await runDiscovery({
    sourcesDocument: sourcesDocument(),
    catalog: { skills: [] },
    provider,
    date: DATE
  });
  assert.equal(result.candidates.length, 1);
  assert.equal(result.candidates[0].status, "blocked");
  assert.ok(result.candidates[0].blockers.some((blocker) => /license/i.test(blocker)));
});

test("rate limits and truncated trees do not advance the checked commit", async () => {
  const rateLimited = makeProvider();
  rateLimited.resolveRef = async () => {
    throw new UpstreamError("rate limited", { code: "rate-limited", status: 403 });
  };
  const first = await runDiscovery({
    sourcesDocument: sourcesDocument(),
    catalog: { skills: [] },
    provider: rateLimited,
    date: DATE
  });
  assert.equal(first.summary.status, "rate-limited");
  assert.equal(first.state.sources["demo-official"].status, "rate-limited");
  assert.equal(first.state.sources["demo-official"].checkedCommit, null);

  const truncated = makeProvider();
  truncated.getTree = async () => {
    throw new UpstreamError("truncated tree", { code: "truncated-tree" });
  };
  const second = await runDiscovery({
    sourcesDocument: sourcesDocument(),
    catalog: { skills: [] },
    provider: truncated,
    date: DATE
  });
  assert.equal(second.candidates.length, 0);
  assert.equal(second.state.sources["demo-official"].checkedCommit, null);
});

test("divergent candidate revisions remain separate", async () => {
  const provider = makeProvider({ commit: "c".repeat(40) });
  provider.compareRevisions = async () => ({ relation: "divergent", ancestor: false, status: "diverged" });
  const existingCandidate = {
    candidateId: "update:demo/skills/demo-a:old->d",
    logicalId: "demo/skills/demo-a",
    kind: "update",
    status: "pending",
    source: { repository: "https://github.com/demo/skills", path: "skills/demo-a" },
    publisher: { id: "demo", name: "Demo", url: "https://github.com/demo" },
    toRevision: "d".repeat(40),
    blockers: [],
    createdAt: DATE,
    updatedAt: DATE
  };
  const result = await runDiscovery({
    sourcesDocument: sourcesDocument(),
    catalog: { skills: [] },
    existingCandidates: [existingCandidate],
    provider,
    date: DATE
  });
  assert.equal(result.candidates.length, 1);
  assert.equal(result.candidates[0].revisionRelation, "divergent");
  assert.deepEqual(result.candidates[0].supersedes, []);
});

test("skill limits rotate fairly instead of starving later skills", async () => {
  const source = sourceConfig();
  source.discovery = { ...source.discovery, maxSkills: 1 };
  const snapshots = {
    "skills/demo-a": makeSnapshot({ name: "demo-a" }),
    "skills/demo-b": makeSnapshot({ name: "demo-b" })
  };
  const licenseText = snapshots["skills/demo-a"].license.text;
  const licenseDetection = detectLicense(licenseText);
  const provider = {
    resolveRef: async () => ({ commit: "a".repeat(40), date: "2026-12-09T00:00:00Z" }),
    getTree: async () => [
      treeEntry("skills/demo-a/SKILL.md", snapshots["skills/demo-a"].entryPointText),
      treeEntry("skills/demo-a/LICENSE.txt", licenseText),
      treeEntry("skills/demo-b/SKILL.md", snapshots["skills/demo-b"].entryPointText),
      treeEntry("skills/demo-b/LICENSE.txt", licenseText)
    ],
    getLicenseFingerprint: async ({ path }) => ({
      path,
      exists: true,
      evidenceHash: sha256(licenseText),
      detectedSpdx: licenseDetection.detectedSpdx,
      effectiveHash: sha256(`${path}:${sha256(licenseText)}`)
    }),
    compareRevisions: async () => ({ relation: "unknown", ancestor: null, status: null }),
    readSnapshot: async ({ path }) => snapshots[path]
  };
  const first = await runDiscovery({
    sourcesDocument: sourcesDocument(source),
    catalog: { skills: [] },
    provider,
    date: DATE
  });
  assert.equal(first.candidates.length, 1);
  assert.equal(first.state.sources["demo-official"].status, "truncated");
  const second = await runDiscovery({
    sourcesDocument: sourcesDocument(source),
    catalog: { skills: [] },
    provider,
    state: first.state,
    date: DATE
  });
  assert.equal(second.candidates.length, 1);
  assert.notEqual(second.candidates[0].logicalId, first.candidates[0].logicalId);
});

test("source failures do not mutate catalog or generate candidates", async () => {
  const provider = {
    resolveRef: async () => {
      throw new Error("temporary outage");
    },
    getTree: async () => [],
    readSnapshot: async () => makeSnapshot()
  };
  const result = await runDiscovery({
    sourcesDocument: sourcesDocument(),
    catalog: { skills: [makeExisting(makeSnapshot())] },
    provider,
    date: DATE
  });
  assert.equal(result.candidates.length, 0);
  assert.equal(result.errors.length, 1);
});
