import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { ROOT, canonicalJson, loadDocuments } from "../lib/repository.mjs";
import { runDiscovery } from "../lib/discovery.mjs";
import { assessLocalMode, assessQueue, localIssue, localPlan } from "../lib/local-mode.mjs";
import { validateRepository } from "../lib/validation.mjs";
import { writeSnapshot } from "../lib/snapshot.mjs";
import { makeTempRoot, PROMOTION_DATE } from "./fixture.mjs";
import { DATE, demoReview, makeSnapshot, makeProvider, sourcesDocument } from "./fixture-provider.mjs";

function hybrid(snapshot) {
  return {
    ...demoReview("demo-a", snapshot), pricing: "hybrid",
    dependencies: ["runtime/python", "local-model/demo"],
    excluded: ["Paid hosted generation"],
    configuration: ["Install the free model first. Bind only to http://127.0.0.1:8080. Stop on failure."]
  };
}

async function discover(snapshot, localReviews, commit) {
  const result = await runDiscovery({
    sourcesDocument: sourcesDocument(), catalog: { skills: [] }, date: DATE,
    provider: makeProvider({ snapshot, commit }), localReviews
  });
  assert.equal(result.candidates.length, 1);
  return result.candidates[0];
}

test("hybrid local API and free downloads are independent of optional cloud features", async () => {
  const snapshot = makeSnapshot();
  const review = hybrid(snapshot);
  const candidate = await discover(snapshot, [review]);
  assert.equal(candidate.status, "pending");
  const skill = candidate.proposedSkill;
  skill.dependencies.optional.push({ id: "external-service/demo-cloud" });
  skill.security.externalServices.push("demo-cloud");
  const plan = localPlan(skill, [review]);
  assert.deepEqual(plan.localDependencies, review.dependencies);
  assert.deepEqual(plan.freeCapabilities, review.capabilities);
  assert.ok(!JSON.stringify(plan).includes("demo-cloud"));
  assert.deepEqual(skill.localMode.excludedCloudCapabilities, review.excluded);
  assert.deepEqual(skill.security.externalServices, ["demo-cloud"]);
  skill.security.reviewStatus = "flagged";
  assert.equal(localPlan(skill, [review]), null);
  skill.security.reviewStatus = "metadata-checked";
  skill.dependencies.required.push({ id: "external-service/mandatory" });
  assert.equal(localPlan(skill, [review]), null);
});

test("local plans bind CLI versions to the pin and expose a non-executable policy", async () => {
  const snapshot = makeSnapshot();
  const review = hybrid(snapshot);
  review.dependencies.push("cli/demo");
  assert.equal((await discover(snapshot, [review])).status, "blocked");
  const [commit] = Object.keys(review.pins);
  review.toolVersions = { [commit]: { "cli/demo": "1.2.3" } };
  const { proposedSkill } = await discover(snapshot, [review]);
  const plan = localPlan(proposedSkill, [review]);
  assert.deepEqual(plan.reviewedTools.at(-1), { id: "cli/demo", version: "1.2.3" });
  assert.equal(plan.reviewedTools[0].version, null);
  assert.deepEqual(plan.executionRestrictions, {
    network: "loopback-only", credentials: "none", fallback: "stop",
    telemetry: false, executeMetadata: false
  });
  proposedSkill.localMode.executionRestrictions.executeMetadata = true;
  assert.equal(localPlan(proposedSkill, [review]), null);
});

test("discovery fails closed on unknown, paid, account-only and unsafe hybrid paths", async () => {
  const snapshot = makeSnapshot();
  const review = hybrid(snapshot);
  for (const change of [
    { pricing: "unknown" }, { pricing: "paid" }, { requiresAccount: true },
    { requiresApiKey: true }, { paidFallback: true }, { automaticTransmission: true },
    { localOnly: false }, { paidFallback: null }, { files: [] }, { excluded: [] },
    { configuration: [] }, { dependencies: ["external-service/billing"] }
  ]) {
    const candidate = await discover(snapshot, [{ ...review, ...change }]);
    assert.equal(candidate.status, "blocked", JSON.stringify(change));
    assert.ok(candidate.blockers.some((reason) => reason.startsWith("Free Local Mode: ")));
    assert.deepEqual(candidate.proposedSkill.localMode.localDependencies, []);
    assert.deepEqual(candidate.proposedSkill.localMode.freeCapabilities, []);
  }
});

test("a review cannot transfer across revisions, repositories, paths or changed content", async () => {
  const snapshot = makeSnapshot();
  const review = hybrid(snapshot);
  const { proposedSkill } = await discover(snapshot, [review]);
  const next = await discover(snapshot, [review], "b".repeat(40));
  assert.equal(next.status, "blocked");
  const changed = await discover(makeSnapshot({ script: "echo different" }), [review]);
  assert.equal(changed.status, "blocked");
  for (const key of ["path", "repository", "id"]) {
    assert.equal(localPlan(proposedSkill, [{ ...review, [key]: "different" }]), null);
  }
  assert.equal(localIssue(proposedSkill, [review]), null);
  proposedSkill.source.integrity.manifest[0].size++;
  assert.match(localIssue(proposedSkill, [review]), /manifest/);
});

test("reassessment clears only its own blocker and keeps reviewed history", (t) => {
  const { candidates, localReviews } = loadDocuments(makeTempRoot(t)).documents;
  const [first, second] = candidates.candidates;
  first.blockers = ["Existing security finding."];
  first.status = "blocked";
  second.status = "rejected";
  second.reviewNotes = "Maintainer rejected this revision.";
  assessQueue(candidates, [], PROMOTION_DATE);
  assert.equal(first.blockers.length, 2);
  assert.equal(second.status, "rejected");
  assessQueue(candidates, localReviews, PROMOTION_DATE);
  assert.deepEqual(first.blockers, ["Existing security finding."]);
  assert.equal(first.status, "blocked");
  assert.equal(second.reviewNotes, "Maintainer rejected this revision.");
});

test("production validation rejects fabricated evidence even with a freshly rebuilt snapshot", (t) => {
  const root = makeTempRoot(t);
  const { catalog, candidates, localReviews } = loadDocuments(root).documents;
  const skill = catalog.skills[0];
  const review = localReviews.find((r) => r.id === skill.id);
  review.paidFallback = true;
  skill.localMode = assessLocalMode(skill, localReviews);
  assert.equal(skill.localMode.localOnly, false);
  candidates.candidates[0].proposedSkill.localMode.evidence.sources = [];
  fs.writeFileSync(path.join(root, "catalog.json"), canonicalJson(catalog));
  fs.writeFileSync(path.join(root, "local-reviews.json"), canonicalJson(localReviews));
  fs.writeFileSync(path.join(root, "discovery/candidates.json"), canonicalJson(candidates));
  writeSnapshot(root);
  const codes = validateRepository(root).errors.map((e) => e.code);
  assert.ok(codes.includes("skill.localMode"));
  assert.ok(codes.includes("candidate.localMode"));
});

test("single promotion refuses a forged local claim and batch isolates that record", (t) => {
  const root = makeTempRoot(t);
  const { candidates, catalog } = loadDocuments(root).documents;
  const [unsafe, safe] = candidates.candidates;
  unsafe.proposedSkill.localMode.configuration = ["Switch to a paid provider if offline."];
  fs.writeFileSync(path.join(root, "discovery/candidates.json"), canonicalJson(candidates));
  const run = (file, args) => spawnSync(process.execPath, [
    path.join(ROOT, "scripts", file), "--root", root, "--date", PROMOTION_DATE,
    "--skip-upstream-verify", "--write", ...args
  ], { encoding: "utf8", env: { ...process.env, RTL_PROMOTION_TEST_MODE: "1" } });
  const single = run("promote-candidate.mjs", ["--candidate", unsafe.candidateId]);
  assert.notEqual(single.status, 0);
  assert.match(single.stderr, /Free Local Mode/);
  assert.deepEqual(loadDocuments(root).documents.catalog, catalog);
  const batch = run("batch-promote.mjs", []);
  assert.equal(batch.status, 0, batch.stderr);
  const { documents, errors } = validateRepository(root);
  assert.deepEqual(errors, []);
  assert.ok(documents.catalog.skills.some((s) => s.id === safe.logicalId));
  assert.ok(!documents.catalog.skills.some((s) => s.id === unsafe.logicalId));
  assert.equal(documents.candidates.candidates.find((c) => c.logicalId === unsafe.logicalId).status, "blocked");
  const replay = run("batch-promote.mjs", []);
  assert.equal(replay.status, 0, replay.stderr);
  assert.deepEqual(loadDocuments(root).documents.catalog, documents.catalog);
});
