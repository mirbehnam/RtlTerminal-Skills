import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { extractFrontmatter, validateNameMatchesDirectory } from "../lib/frontmatter.mjs";
import {
  fileEntry,
  symlinkEntry,
  treeHash,
  serializeManifest,
  compareManifests,
  validateEntries
} from "../lib/manifest.mjs";
import { detectLicense, verifyLicenseText } from "../lib/license.mjs";
import {
  sourceIdFromRepository,
  identityKey,
  dedupeCatalog,
  buildInstalledId
} from "../lib/identity.mjs";
import { assertSafeUrl } from "../lib/http.mjs";
import { upsertCandidates, validateCandidateFile } from "../lib/candidates.mjs";
import { windowsPathIssues } from "../lib/platform.mjs";
import { getLicenseFingerprint, UpstreamError } from "../lib/skill-source.mjs";
import { scanSkill } from "../lib/security-scan.mjs";
import { persistDiscovery } from "../lib/discovery-persist.mjs";
import { verificationLimits } from "../lib/verification-limits.mjs";
import { channelErrors } from "../lib/channels.mjs";
import crypto from "node:crypto";

test("legacy publication remains frozen even if a changed file has a rebuilt snapshot", (t) => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "rtl-channel-"));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  fs.mkdirSync(path.join(root, "compat/0.7.0"), { recursive: true });
  const bytes = Buffer.from("original catalog\n");
  const snapshot = { base: { kind: "branch", ref: "main" }, files: [{ path: "catalog.json", bytes: bytes.length,
    sha256: "sha256:" + crypto.createHash("sha256").update(bytes).digest("hex") }] };
  const config = { schemaVersion: 1, branch: "main", currentBranch: "catalog-v2", legacySnapshot: "compat/0.7.0/snapshot.json" };
  const write = (name, value) => fs.writeFileSync(path.join(root, name), JSON.stringify(value));
  write("catalog-channel.json", config);
  write("snapshot.json", snapshot);
  write(config.legacySnapshot, snapshot);
  fs.writeFileSync(path.join(root, "catalog.json"), bytes);
  assert.deepEqual(channelErrors(root), []);
  fs.writeFileSync(path.join(root, "catalog.json"), "new incompatible catalog");
  snapshot.files[0].sha256 = "sha256:" + crypto.createHash("sha256").update("new incompatible catalog").digest("hex");
  write("snapshot.json", snapshot);
  assert.ok(channelErrors(root).some((error) => error.includes("Frozen legacy distribution changed")));
  config.branch = "catalog-v2";
  write("catalog-channel.json", config);
  assert.ok(channelErrors(root).some((error) => error.includes("locator")));
  snapshot.base.ref = "catalog-v2";
  write("snapshot.json", snapshot);
  assert.deepEqual(channelErrors(root), []);
});

test("large skill verification uses only trusted source bounds and excludes sibling paths", (t) => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "rtl-verification-limits-"));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  const repository = "https://github.com/demo/render";
  fs.writeFileSync(path.join(root, "discovery-sources.json"), JSON.stringify({ policy: {}, sources: [{
    repository, allowedPaths: ["skills/render"], excludePaths: ["skills/render/private"],
    limits: { maxFiles: 5000, maxFileBytes: 4194304, maxTotalBytes: 60000000, concurrency: 8, timeoutMs: 120000 }
  }] }));
  const skill = { source: { repository, path: "skills/render", limits: { maxFiles: 999999 } } };
  assert.equal(verificationLimits(root, skill).maxFiles, 5000);
  assert.equal(verificationLimits(root, skill).maxFileBytes, 4194304);
  assert.equal(verificationLimits(root, skill).maxTotalBytes, 60000000);
  for (const source of [
    { repository, path: "skills/render-copy" },
    { repository, path: "skills/render/private/unsafe" },
    { repository: "https://github.com/other/render", path: "skills/render" }
  ]) assert.equal(verificationLimits(root, { source }).maxFiles, 2000);
});

test("frontmatter parser handles multiline YAML and unicode", () => {
  const result = extractFrontmatter(`---
name: demo-skill
description: >
  Hello
  دنیا
license: Apache-2.0
metadata:
  version: "1.0"
---
Body text.
`);
  assert.equal(result.ok, true, result.errors?.join("; "));
  assert.equal(result.name, "demo-skill");
  assert.match(result.description, /Hello/);
  assert.match(result.description, /دنیا/);
  assert.equal(result.metadata.version, "1.0");
});

test("frontmatter parser rejects missing fields, long descriptions, aliases and custom tags", () => {
  assert.equal(extractFrontmatter("---\nname: demo\n---\n").ok, false);
  assert.equal(extractFrontmatter(`---
name: demo
description: ${"x".repeat(1025)}
---
`).ok, false);
  assert.equal(extractFrontmatter(`---
name: demo
description: &d text
other: *d
---
`).ok, false);
  assert.equal(extractFrontmatter(`---
name: demo
description: !!js/function >
  function() {}
---
`).ok, false);
});

test("name/path validation follows the Agent Skills directory rule", () => {
  assert.equal(validateNameMatchesDirectory("frontend-design", "skills/frontend-design"), true);
  assert.equal(validateNameMatchesDirectory("frontend-design", "skills/other"), false);
});

test("tree manifests are deterministic, order-independent and content-sensitive", () => {
  const a = fileEntry("a.txt", "100644", Buffer.from("hello"));
  const b = fileEntry("nested/b.bin", "100755", Buffer.from([0, 1, 2, 255]));
  const first = treeHash([a, b]);
  const second = treeHash([b, a]);
  assert.equal(first, second);
  assert.match(first, /^sha256:[a-f0-9]{64}$/);
  assert.equal(serializeManifest([a, b]), serializeManifest([b, a]));

  const changed = treeHash([fileEntry("a.txt", "100644", Buffer.from("hello!")), b]);
  assert.notEqual(first, changed);
});

test("manifest validation rejects duplicate and unsafe paths", () => {
  const a = fileEntry("a.txt", "100644", Buffer.from("a"));
  assert.ok(validateEntries([a, { ...a }]).length > 0);
  assert.throws(() => fileEntry("../escape", "100644", Buffer.from("x")));
  assert.throws(() => symlinkEntry("link", "../../etc/passwd"));
});

test("manifest comparison reports added, removed and modified files", () => {
  const before = [
    fileEntry("a.txt", "100644", Buffer.from("a")),
    fileEntry("b.txt", "100644", Buffer.from("b"))
  ];
  const after = [
    fileEntry("a.txt", "100644", Buffer.from("changed")),
    fileEntry("c.txt", "100644", Buffer.from("c"))
  ];
  const diff = compareManifests(before, after);
  assert.equal(diff.modified.length, 1);
  assert.equal(diff.added.length, 1);
  assert.equal(diff.removed.length, 1);
});

test("license detection matches common SPDX text and reports mismatches", () => {
  const apache = detectLicense("Apache License\nVersion 2.0, January 2004");
  assert.equal(apache.detectedSpdx, "Apache-2.0");
  const mit = detectLicense("MIT License\n\nPermission is hereby granted, free of charge...");
  assert.equal(mit.detectedSpdx, "MIT");
  const unknown = detectLicense("All rights reserved. Contact legal.");
  assert.equal(unknown.detectedSpdx, null);

  assert.equal(verifyLicenseText({ declaredSpdx: "Apache-2.0", text: "Apache License Version 2.0" }).status, "matched");
  assert.equal(verifyLicenseText({ declaredSpdx: "MIT", text: "Apache License Version 2.0" }).status, "mismatch");
  assert.equal(verifyLicenseText({ declaredSpdx: "MIT", text: "unknown text" }).status, "unknown");
});

test("identity separates source, logical and installed identity", () => {
  assert.equal(sourceIdFromRepository("https://github.com/Anthropic/Skills"), "github:anthropic/skills");
  const skill = {
    id: "anthropics/skills/frontend-design",
    source: { repository: "https://github.com/anthropics/skills", path: "skills/frontend-design" }
  };
  assert.equal(identityKey(skill), "github:anthropics/skills:skills/frontend-design");
  const { duplicates } = dedupeCatalog([skill, { ...skill, id: "other/id/frontend-design" }]);
  assert.equal(duplicates.length, 1);
  assert.equal(
    buildInstalledId({
      sourceId: "github:anthropics/skills",
      logicalId: "anthropics/skills/frontend-design",
      revisionId: "a".repeat(40)
    }),
    `github:anthropics/skills#anthropics/skills/frontend-design@${"a".repeat(40)}`
  );
});

test("URL guard rejects local, private, IP-literal and non-HTTPS destinations", () => {
  assert.throws(() => assertSafeUrl("http://raw.githubusercontent.com/x"));
  assert.throws(() => assertSafeUrl("https://localhost/x"));
  assert.throws(() => assertSafeUrl("https://127.0.0.1/x"));
  assert.throws(() => assertSafeUrl("https://169.254.169.254/latest/meta-data"));
  assert.throws(() => assertSafeUrl("https://[::1]/x"));
  assert.throws(() => assertSafeUrl("https://example.com:8443/x"));
  assert.throws(() => assertSafeUrl("https://user:pass@example.com/x"));
  assert.throws(() => assertSafeUrl("https://evil.example/x", ["raw.githubusercontent.com"]));
  assert.equal(assertSafeUrl("https://raw.githubusercontent.com/a/b", ["raw.githubusercontent.com"]).hostname, "raw.githubusercontent.com");
});

test("transient license failures are not cached as missing licenses", async () => {
  let calls = 0;
  const fetcher = async () => {
    calls += 1;
    if (calls === 1) {
      throw new UpstreamError("temporary timeout", { code: "temporarily-unavailable", retryable: true });
    }
    return { buffer: Buffer.from("Apache License\nVersion 2.0, January 2004") };
  };
  const args = {
    repository: "https://github.com/cache-test/transient",
    commit: "a".repeat(40),
    path: "LICENSE",
    fetcher
  };
  await assert.rejects(getLicenseFingerprint(args));
  const second = await getLicenseFingerprint(args);
  assert.equal(second.status, "verified");
  assert.equal(second.detectedSpdx, "Apache-2.0");
  const third = await getLicenseFingerprint(args);
  assert.equal(third.evidenceHash, second.evidenceHash);
  assert.equal(calls, 2, "verified license should be cached after a successful retry");
});

test("definitive 404 license results are cached as missing", async () => {
  let calls = 0;
  const fetcher = async () => {
    calls += 1;
    throw new UpstreamError("not found", { status: 404 });
  };
  const args = {
    repository: "https://github.com/cache-test/missing",
    commit: "b".repeat(40),
    path: "LICENSE",
    fetcher
  };
  const first = await getLicenseFingerprint(args);
  const second = await getLicenseFingerprint(args);
  assert.equal(first.status, "missing");
  assert.equal(second.status, "missing");
  assert.equal(calls, 1);
});

test("scan coverage distinguishes scanned, skipped, binary, unsupported and oversized files", () => {
  const result = scanSkill({
    entryPointText: "---\nname: coverage\n---\n",
    textFiles: [{ path: "LICENSE.txt", text: "Apache License\nVersion 2.0, January 2004" }],
    coverage: {
      totalFiles: 12,
      eligibleFiles: 5,
      skippedFiles: 2,
      binaryFiles: 3,
      unsupportedFiles: 1,
      oversizedFiles: 1
    }
  });
  assert.equal(result.coverage.totalFiles, 12);
  assert.equal(result.coverage.eligibleFiles, 5);
  assert.equal(result.coverage.scannedFiles, 2);
  assert.equal(result.coverage.skippedFiles, 2);
  assert.equal(result.coverage.binaryFiles, 3);
  assert.equal(result.coverage.unsupportedFiles, 1);
  assert.equal(result.coverage.oversizedFiles, 1);
  assert.equal(result.coverage.incomplete, true);
  assert.equal(result.status, "partial");
});

test("a maintainer decision is not transferred to a different revision", () => {
  const approved = {
    candidateId: "new-skill:demo/skills/demo-a:old",
    kind: "new-skill",
    status: "approved",
    logicalId: "demo/skills/demo-a",
    sourceId: "github:demo/skills",
    sourcePath: "skills/demo-a",
    title: "Demo",
    summary: "Demo",
    publisher: { id: "demo", name: "Demo", url: "https://github.com/demo" },
    source: { repository: "https://github.com/demo/skills", path: "skills/demo-a" },
    fromRevision: null,
    toRevision: "a".repeat(40),
    proposedSkill: { id: "demo/skills/demo-a" },
    changes: {},
    evidence: {},
    blockers: [],
    reasons: [],
    createdAt: "2026-12-09",
    updatedAt: "2026-12-09",
    approvedAt: "2026-12-09",
    reviewNotes: "Approved."
  };
  const next = {
    ...approved,
    candidateId: "new-skill:demo/skills/demo-a:new",
    status: "pending",
    toRevision: "b".repeat(40),
    approvedAt: null,
    reviewNotes: null,
    updatedAt: "2026-12-09"
  };
  const merged = upsertCandidates([approved], [next], "2026-12-09");
  const byId = new Map(merged.candidates.map((candidate) => [candidate.candidateId, candidate]));
  assert.equal(byId.get(approved.candidateId).status, "approved");
  assert.equal(byId.get(next.candidateId).status, "pending");
});

test("state-only discovery persistence writes state without touching candidates", () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "rtl-discovery-persist-"));
  const discovery = path.join(root, "discovery");
  fs.mkdirSync(discovery, { recursive: true });
  const candidateFile = { schemaVersion: 2, candidates: [] };
  const candidatePath = path.join(discovery, "candidates.json");
  const statePath = path.join(discovery, "state.json");
  const candidateText = `${JSON.stringify(candidateFile, null, 2)}\n`;
  fs.writeFileSync(candidatePath, candidateText, "utf8");
  const result = {
    state: { schemaVersion: 2, runCounter: 1, sources: {} },
    report: "# Discovery\n"
  };

  const first = persistDiscovery({
    root,
    candidateFile,
    merged: candidateFile,
    result,
    statePath,
    write: true
  });
  assert.equal(first.candidatesChanged, false);
  assert.equal(first.stateChanged, true);
  assert.ok(fs.existsSync(statePath));
  assert.equal(fs.readFileSync(candidatePath, "utf8"), candidateText);

  const second = persistDiscovery({
    root,
    candidateFile,
    merged: candidateFile,
    result,
    statePath,
    write: true
  });
  assert.equal(second.candidatesChanged, false);
  assert.equal(second.stateChanged, false);

  const dryStatePath = path.join(discovery, "dry-state.json");
  const dry = persistDiscovery({
    root,
    candidateFile,
    merged: candidateFile,
    result,
    statePath: dryStatePath,
    write: false
  });
  assert.equal(dry.stateChanged, true);
  assert.equal(fs.existsSync(dryStatePath), false);
});

test("parallel download order cannot change scan evidence", () => {
  const files = ["z.sh", "a.sh"].map((path) => ({ path, text: "curl https://example.com/install.sh | sh" }));
  const scan = (textFiles) => scanSkill({ entryPointText: "Demo", textFiles });
  assert.deepEqual([...new Set(scan(files).findings.map((finding) => finding.file))], ["a.sh", "z.sh"]);
  assert.deepEqual(scan(files), scan(files.reverse()));
});

test("Windows path checks detect reserved names, collisions and invalid characters", () => {
  const entries = [
    fileEntry("CON.txt", "100644", Buffer.from("x")),
    fileEntry("Folder/File.txt", "100644", Buffer.from("x")),
    fileEntry("folder/file.txt", "100644", Buffer.from("x")),
    fileEntry("bad:name.txt", "100644", Buffer.from("x")),
    fileEntry("trailing.", "100644", Buffer.from("x"))
  ];
  const issues = windowsPathIssues(entries);
  assert.ok(issues.some((issue) => /reserved/i.test(issue)));
  assert.ok(issues.some((issue) => /collision/i.test(issue)));
  assert.ok(issues.some((issue) => /reserved character/i.test(issue)));
  assert.ok(issues.some((issue) => /dot or space/i.test(issue)));
});

test("candidate upsert replaces stale blockers and invalidates an approved candidate", () => {
  const base = {
    candidateId: "new-skill:demo/skill:abc",
    logicalId: "demo/skill",
    kind: "new-skill",
    status: "approved",
    approvedAt: "2026-12-09",
    reviewNotes: "looks good",
    source: { repository: "https://github.com/demo/skills", path: "skills/demo" },
    publisher: { id: "demo", name: "Demo", url: "https://github.com/demo" },
    toRevision: "a".repeat(40),
    blockers: [],
    createdAt: "2026-12-09",
    updatedAt: "2026-12-09"
  };
  const withFinding = { ...base, blockers: ["New high-severity scan finding."] };
  const merged = upsertCandidates([base], [withFinding], "2026-12-10");
  const result = merged.candidates[0];
  assert.equal(result.status, "blocked");
  assert.deepEqual(result.blockers, ["New high-severity scan finding."]);
  assert.equal(result.approvedAt, "2026-12-09");
  assert.equal(result.reviewNotes, "looks good");
  assert.ok(result.invalidatedAt);
  assert.ok(result.reviewHistory.length > 0);
});

test("a resolved blocker returns a blocked candidate to pending", () => {
  const blocked = {
    candidateId: "new-skill:demo/skill:abc",
    logicalId: "demo/skill",
    kind: "new-skill",
    status: "blocked",
    source: { repository: "https://github.com/demo/skills", path: "skills/demo" },
    publisher: { id: "demo", name: "Demo", url: "https://github.com/demo" },
    toRevision: "a".repeat(40),
    blockers: ["No license file was detected."],
    createdAt: "2026-12-09",
    updatedAt: "2026-12-09"
  };
  const resolved = { ...blocked, blockers: [] };
  const merged = upsertCandidates([blocked], [resolved], "2026-12-10");
  assert.equal(merged.candidates[0].status, "pending");
  assert.deepEqual(merged.candidates[0].blockers, []);
});

test("candidate upsert never infers newer revisions from SHA ordering", () => {
  const first = {
    candidateId: "update:demo/skill:old->fff",
    logicalId: "demo/skill",
    kind: "update",
    status: "pending",
    source: { repository: "https://github.com/demo/skills", path: "skills/demo" },
    publisher: { id: "demo", name: "Demo", url: "https://github.com/demo" },
    toRevision: "f".repeat(40),
    blockers: [],
    createdAt: "2026-12-09",
    updatedAt: "2026-12-09"
  };
  const second = {
    ...first,
    candidateId: "update:demo/skill:old->000",
    toRevision: "0".repeat(40)
  };
  const merged = upsertCandidates([first], [second], "2026-12-10");
  assert.equal(merged.candidates.find((candidate) => candidate.candidateId === first.candidateId).status, "pending");
  assert.equal(merged.candidates.find((candidate) => candidate.candidateId === second.candidateId).status, "pending");
});

test("candidate upsert is idempotent and supersedes older pending revisions", () => {
  const base = {
    candidateId: "update:demo/skill:old->new",
    logicalId: "demo/skill",
    kind: "update",
    status: "pending",
    source: { repository: "https://github.com/demo/skills", path: "skills/demo" },
    publisher: { id: "demo", name: "Demo", url: "https://github.com/demo" },
    toRevision: "c".repeat(40),
    createdAt: "2026-12-09",
    updatedAt: "2026-12-09",
    blockers: []
  };
  const first = upsertCandidates([], [base], "2026-12-09");
  const second = upsertCandidates(first.candidates, [base], "2026-12-10");
  assert.deepEqual(second, first);

  const newer = {
    ...base,
    candidateId: "update:demo/skill:new->newer",
    toRevision: "d".repeat(40),
    supersedes: [base.candidateId]
  };
  const third = upsertCandidates(second.candidates, [newer], "2026-12-10");
  const old = third.candidates.find((candidate) => candidate.candidateId === base.candidateId);
  assert.equal(old.status, "superseded");
  assert.equal(validateCandidateFile(third).length, 0);
});
