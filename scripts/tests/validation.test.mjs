import test, { after } from "node:test";
import assert from "node:assert/strict";
import {
  ROOT,
  loadDocuments,
  normalizeDocuments,
  canonicalJson
} from "../lib/repository.mjs";
import {
  loadSchemas,
  validateDocuments,
  validateSchemaDocuments,
  validateRepository
} from "../lib/validation.mjs";

import { makeTempRoot } from "./fixture.mjs";
import { assessLocalMode } from "../lib/local-mode.mjs";
import { buildSnapshot } from "../lib/snapshot.mjs";

const { documents } = loadDocuments(ROOT);
const { schemas } = loadSchemas(ROOT);
const fixtureRoot = makeTempRoot({ after });
const baseline = loadDocuments(fixtureRoot).documents;

function codesFor(mutator, options = {}) {
  const copy = structuredClone(baseline);
  mutator(copy);
  return validateDocuments(copy, schemas, options).map((entry) => entry.code);
}

test("baseline documents pass schema and semantic validation", () => {
  const issues = validateDocuments(structuredClone(documents), schemas);
  assert.deepEqual(issues, []);
});

test("the repository passes end-to-end validation with consistent counts and snapshot", () => {
  const result = validateRepository(ROOT);
  assert.equal(result.ok, true, JSON.stringify(result.errors, null, 2));
  for (const key of ["categories", "sources", "packs"]) {
    assert.equal(result.stats[key], documents[key][key].length);
  }
  assert.equal(result.stats.skills, documents.catalog.skills.length);
  const agents = documents.catalog.skills.flatMap((skill) => skill.compatibility.agents);
  assert.equal(result.stats.verifiedAgentCompatibility, agents.filter((a) => a.status === "verified").length);
  assert.deepEqual(documents.snapshot, buildSnapshot(ROOT, { base: documents.snapshot.base }).snapshot);
});

test("schema validation rejects a missing required catalog field", () => {
  const copy = structuredClone(baseline);
  delete copy.catalog.skills;
  const codes = validateSchemaDocuments(schemas, copy).map((entry) => entry.code);
  assert.ok(codes.includes("schema.validation"));
});

test("duplicate skill ids are rejected", () => {
  const codes = codesFor((docs) => {
    docs.catalog.skills[1].id = docs.catalog.skills[0].id;
  });
  assert.ok(codes.includes("skill.id.duplicate"));
});

test("unknown categories are rejected", () => {
  const codes = codesFor((docs) => {
    docs.catalog.skills[0].category = "not-a-category";
  });
  assert.ok(codes.includes("skill.category.missing"));
});

test("packs cannot reference missing skills", () => {
  const codes = codesFor((docs) => {
    docs.packs.packs[0].skills[0] = "missing/publisher/missing-skill";
  });
  assert.ok(codes.includes("pack.skill.missing"));
});

test("packs cannot include deprecated or frontmatter-invalid skills", () => {
  const deprecated = codesFor((docs) => {
    docs.catalog.skills.find((s) => s.id === docs.packs.packs[0].skills[0]).status = "deprecated";
  });
  assert.ok(deprecated.includes("pack.skill.deprecated"));

  const invalid = codesFor((docs) => {
    const skill = docs.catalog.skills[0];
    skill.compatibility.frontmatterValid = false;
    skill.compatibility.notes = "Frontmatter is invalid for this synthetic test.";
    skill.security.knownConcerns.push("Frontmatter is invalid for this synthetic test.");
    docs.packs.packs[0].skills[0] = skill.id;
  });
  assert.ok(invalid.includes("pack.skill.frontmatter"));
});

test("verified agent compatibility requires evidence", () => {
  const codes = codesFor((docs) => {
    docs.catalog.skills[0].compatibility.agents[0].status = "verified";
  });
  assert.ok(codes.includes("skill.agent.verified"));
});

test("security review claims must match the pinned revision", () => {
  const codes = codesFor((docs) => {
    const skill = docs.catalog.skills[0];
    skill.security.reviewStatus = "reviewed";
    skill.security.reviewedCommit = "0".repeat(40);
    skill.security.reviewedAt = "2026-12-09";
    skill.security.manualReview = {
      status: "reviewed",
      reviewer: "reviewer",
      reviewedAt: "2026-12-09",
      scope: "metadata"
    };
  });
  assert.ok(codes.includes("skill.security.revision"));
  assert.ok(codes.includes("skill.security.stale"));
});

test("containsScripts must agree with scriptCount", () => {
  const codes = codesFor((docs) => {
    docs.catalog.skills[0].security.containsScripts = true;
    docs.catalog.skills[0].security.scriptCount = 0;
  });
  assert.ok(codes.includes("skill.security.scripts"));
});

test("external sources cannot be enabled by default", () => {
  const codes = codesFor((docs) => {
    docs.sources.sources.find((source) => source.id === "agent-skill-exchange").defaultEnabled = true;
  });
  assert.ok(codes.includes("source.default.external"));
});

test("published skills must declare a license", () => {
  const codes = codesFor((docs) => {
    docs.catalog.skills[0].license = {
      spdx: null,
      status: "unknown",
      path: null,
      url: null,
      notes: null
    };
    docs.catalog.skills[0].source.licensePath = null;
  });
  assert.ok(codes.includes("skill.license.undeclared"));
});

test("tool registry ids remain provisional", () => {
  const codes = codesFor((docs) => {
    const skill = docs.catalog.skills.find((entry) => entry.dependencies.required.length > 0);
    skill.dependencies.required[0].registryId = "some-registry-id";
  });
  assert.ok(codes.includes("skill.dependencies.registryId"));
});

test("verified sources require a complete verification record", () => {
  const codes = codesFor((docs) => {
    const source = docs.sources.sources.find((entry) => entry.id === "voltagent-awesome-agent-skills");
    source.verification.checkedAt = null;
  });
  assert.ok(codes.includes("source.verification"));
});

test("catalog and tooling versions are independent", () => {
  const codes = codesFor(() => {}, { packageVersion: "9.9.9" });
  assert.ok(!codes.includes("catalog.version.package"));
});

test("future-dated skill updates are rejected", () => {
  const codes = codesFor((docs) => {
    docs.catalog.skills[0].updatedAt = "2027-01-01";
  });
  assert.ok(codes.includes("skill.dates.catalog"));
});

test("skills in one repository may pin independent commits", () => {
  const codes = codesFor((docs) => {
    const first = docs.catalog.skills.find((skill) => skill.source.repository === "https://github.com/demo/skills");
    const second = docs.catalog.skills.filter(
      (skill) => skill.source.repository === "https://github.com/demo/skills" && skill.id !== first.id
    )[0];
    const oldCommit = second.source.commit;
    const newCommit = "b".repeat(40);
    second.source.commit = newCommit;
    second.documentationUrl = second.documentationUrl.replace(oldCommit, newCommit);
    second.license.url = second.license.url.replace(oldCommit, newCommit);
    second.license.verifiedCommit = newCommit;
    second.identity.revisionId = newCommit;
    second.security.structuralValidation.commit = newCommit;
    second.security.automatedScan.commit = newCommit;
    const review = docs.localReviews.find((entry) => entry.id === second.id);
    review.pins[newCommit] = second.source.integrity.contentId;
    second.localMode = assessLocalMode(second, docs.localReviews);
  });
  assert.deepEqual(codes, []);
  assert.ok(!codes.includes("skill.source.repoCommit"));
  assert.ok(!codes.some((code) => code.includes("repoCommit")));
});

test("integrity manifest content ids must match", () => {
  const codes = codesFor((docs) => {
    docs.catalog.skills[0].source.integrity.contentId = `sha256:${"0".repeat(64)}`;
  });
  assert.ok(codes.includes("skill.integrity.contentId"));
});

test("license mismatches must be flagged before publication", () => {
  const codes = codesFor((docs) => {
    const skill = docs.catalog.skills[0];
    skill.license.verificationStatus = "mismatch";
    skill.license.detectedSpdx = "MIT";
    skill.security.reviewStatus = "metadata-checked";
  });
  assert.ok(codes.includes("skill.license.mismatch"));
});

test("schema v1 data is rejected by the v2 contract", () => {
  const codes = codesFor((docs) => {
    docs.catalog.schemaVersion = 1;
    docs.sources.schemaVersion = 1;
    docs.candidates.schemaVersion = 1;
  });
  assert.ok(codes.includes("schema.validation"));
});

test("commit snapshots require an immutable commit", () => {
  const codes = codesFor((docs) => {
    docs.snapshot.base = {
      kind: "commit",
      repository: docs.catalog.repository,
      ref: null,
      commit: null
    };
  });
  assert.ok(codes.includes("snapshot.base.commit"));
});

test("snapshot content ids detect tampering", () => {
  const codes = codesFor((docs) => {
    docs.snapshot.files[0].sha256 = `sha256:${"0".repeat(64)}`;
  });
  assert.ok(codes.includes("snapshot.contentId"));
});

test("snapshot version mismatches and stale file pointers are rejected", () => {
  const versionCodes = codesFor((docs) => {
    docs.snapshot.catalogVersion = "0.0.1";
    docs.snapshot.snapshotVersion = "0.0.1";
  });
  assert.ok(versionCodes.includes("snapshot.version"));

  const staleCodes = codesFor((docs) => {
    docs.snapshot.files[0].bytes += 1;
  }, { root: fixtureRoot });
  assert.ok(staleCodes.includes("snapshot.bytes") || staleCodes.includes("snapshot.hash"));
});

test("normalization is deterministic and idempotent", () => {
  const normalized = normalizeDocuments(structuredClone(baseline));
  const ids = normalized.catalog.skills.map((skill) => skill.id);
  assert.deepEqual(ids, [...ids].sort((a, b) => a.localeCompare(b, "en")));
  assert.deepEqual(
    normalized.catalog.skills[0].tags,
    [...normalized.catalog.skills[0].tags].sort((a, b) => a.localeCompare(b, "en"))
  );
  const once = canonicalJson(normalized);
  const twice = canonicalJson(normalizeDocuments(normalized));
  assert.equal(once, twice);
});
