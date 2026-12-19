import assert from "node:assert/strict";
import test from "node:test";
import { planSkillUpdates } from "../lib/skill-updates.mjs";

const skill = { id: "publisher/repo/skill", status: "active", localMode: { localOnly: true },
  source: { repository: "https://github.com/publisher/repo", path: "skills/skill", commit: "new", integrity: { contentId: "new-tree" } } };
const record = { installationId: "one", skillId: skill.id, sourceIdentity: skill.source.repository + ":" + skill.source.path,
  revision: "old", contentId: "old-tree", verification: "verified" };
const plan = (r = record, s = skill) => planSkillUpdates([r], { skills: s ? [s] : [] })[0];

test("updates require confirmation and distinguish changed bytes from commit-only changes", () => {
  assert.equal(plan().status, "available");
  assert.equal(plan().requiresConfirmation, true);
  const metadata = plan({ ...record, contentId: "new-tree" });
  assert.equal(metadata.status, "metadata-only");
  assert.equal(metadata.canReplaceFiles, false);
  assert.equal(metadata.requiresConfirmation, true);
  assert.equal(plan({ ...record, revision: "new", contentId: "new-tree" }).status, "current");
});
test("missing, changed-source, deprecated and locally edited installations cannot be overwritten", () => {
  assert.equal(plan(record, null).status, "unresolved");
  assert.equal(plan({ ...record, sourceIdentity: "other" }).status, "unresolved");
  assert.equal(plan(record, { ...skill, status: "needs-review" }).status, "blocked");
  assert.equal(plan(record, { ...skill, localMode: { localOnly: false } }).status, "blocked");
  for (const verification of ["modified", "missing", "unverified", undefined]) {
    assert.equal(plan({ ...record, verification }).status, "local-conflict");
    assert.equal(plan({ ...record, verification }).canReplaceFiles, false);
  }
});
test("one skill can have independent installation scopes without mutating inventory", () => {
  const records = [record, { ...record, installationId: "two", verification: "modified" }];
  const before = structuredClone(records);
  assert.deepEqual(planSkillUpdates(records, { skills: [skill] }).map(p => p.status), ["available", "local-conflict"]);
  assert.deepEqual(records, before);
});

test("canonical source identity is used when present in validated catalog metadata", () => {
  const entry = { ...skill, identity: { sourceId: "github:publisher/repo", sourcePath: "skills/skill" } };
  assert.equal(plan({ ...record, sourceIdentity: "github:publisher/repo:skills/skill" }, entry).status, "available");
  assert.equal(plan(record, entry).status, "unresolved");
});
