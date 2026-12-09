import test from "node:test";
import assert from "node:assert/strict";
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
