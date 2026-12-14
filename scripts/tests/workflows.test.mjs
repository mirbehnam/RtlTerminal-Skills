import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import YAML from "yaml";
import { ROOT } from "../lib/repository.mjs";

function loadWorkflow(name) {
  const file = path.join(ROOT, ".github", "workflows", name);
  const text = fs.readFileSync(file, "utf8");
  return { file, text, document: YAML.parse(text) };
}

function findStep(document, name) {
  for (const job of Object.values(document.jobs || {})) {
    const step = (job.steps || []).find((entry) => entry.name === name);
    if (step) return step;
  }
  throw new Error(`Workflow step not found: ${name}`);
}

function runText(document, name) {
  return findStep(document, name).run || "";
}

test("automation branch preparation fails closed on remote query errors", () => {
  const workflows = [
    ["discovery.yml", "Prepare automation branch"],
    ["promote-candidate.yml", "Prepare promotion branch"]
  ];
  for (const [name, stepName] of workflows) {
    const { document } = loadWorkflow(name);
    const run = runText(document, stepName);
    assert.match(run, /git ls-remote --exit-code --heads origin "\$BRANCH"/);
    assert.match(run, /git fetch origin "\$BRANCH"/);
    assert.doesNotMatch(run, /\|\|\s*true/);
    assert.doesNotMatch(run, /git show-ref/);
    assert.match(run, /git merge --no-edit origin\/catalog-v2/);
  }
});

test("PR recovery decisions use the remote automation branch", () => {
  for (const name of ["discovery.yml", "promote-candidate.yml"]) {
    const { document } = loadWorkflow(name);
    const run = runText(document, "Recover or update draft PR");
    assert.match(run, /git fetch origin "\$BRANCH"/);
    assert.match(run, /origin\/\$BRANCH/);
    assert.match(run, /git rev-parse "\$remote_ref"/);
    assert.doesNotMatch(run, /git rev-parse HEAD/);
    assert.match(run, /automation-diff-sha256/);
  }
});

test("promotion recovery does not report recovered changes as a new promotion", () => {
  const { document } = loadWorkflow("promote-candidate.yml");
  const run = runText(document, "Recover or update draft PR");
  assert.match(run, /NEEDED/);
  assert.match(run, /promoted/);
  assert.match(run, /remote-candidates\.json/);
});

test("discovery cache is outside the worktree and applied after branch preparation", () => {
  const { document } = loadWorkflow("discovery.yml");
  const steps = Object.values(document.jobs || {}).flatMap((job) => job.steps || []);
  const names = steps.map((step) => step.name);
  const restore = findStep(document, "Restore incremental discovery state");
  assert.match(restore.uses, /actions\/cache\/restore@[0-9a-f]{40}/);
  assert.match(restore.with.path, /runner\.temp/);
  assert.doesNotMatch(restore.with.path, /discovery\/state/);
  assert.match(restore.with.key, /github\.ref_name/);

  const prepareIndex = names.indexOf("Prepare automation branch");
  const applyIndex = names.indexOf("Apply cached discovery state");
  assert.ok(prepareIndex >= 0, "branch preparation step is missing");
  assert.ok(applyIndex > prepareIndex, "cached state must be applied after branch preparation");

  const save = findStep(document, "Save incremental discovery state");
  assert.match(save.uses, /actions\/cache\/save@[0-9a-f]{40}/);
});

test("batch promotion workflow consumes discovery candidates and creates a draft PR only", () => {
  const { document } = loadWorkflow("batch-promote.yml");
  const prepare = runText(document, "Prepare batch branch");
  assert.match(prepare, /git ls-remote --exit-code --heads origin "\$BRANCH"/);
  assert.match(prepare, /git merge --no-edit origin\/catalog-v2/);

  const source = runText(document, "Fetch discovery candidate queue");
  assert.match(source, /origin\/\$DISCOVERY_BRANCH:discovery\/candidates\.json/);
  assert.match(source, /git ls-remote --exit-code --heads origin "\$DISCOVERY_BRANCH"/);

  const batch = runText(document, "Run batch review and promotion");
  assert.match(batch, /scripts\/batch-promote\.mjs/);
  assert.match(batch, /--source-candidates/);

  const commit = runText(document, "Commit and push batch branch");
  assert.match(commit, /catalog\.json|snapshot\.json|discovery\/candidates\.json/);
  assert.match(commit, /git diff --cached --name-only/);

  const pr = runText(document, "Recover or update draft batch PR");
  assert.match(pr, /gh pr create[\s\S]*--draft/);
  assert.match(pr, /automation-diff-sha256/);
  assert.match(pr, /git rev-parse "\$remote_ref"/);
  assert.doesNotMatch(pr, /gh pr merge/);
});

test("automation validation checks out the exact remote commit", () => {
  const { document } = loadWorkflow("validate-automation.yml");
  assert.ok(document.on.workflow_run.workflows.includes("Batch promotion review"));
  assert.ok(document.jobs.validate.strategy.matrix.branch.includes("automation/v2-catalog-batch"));
  const resolve = runText(document, "Resolve branch head");
  assert.match(resolve, /git ls-remote --heads/);
  assert.match(resolve, /set -euo pipefail/);
  const checkout = findStep(document, "Check out exact branch commit");
  assert.match(checkout.with.ref, /\$\{\{ steps\.branch\.outputs\.sha \}\}/);
});

test("health authenticates only pinned GitHub reads and discovery avoids state-only commits", () => {
  const { document } = loadWorkflow("catalog-health.yml");
  assert.equal(document.permissions.contents, "read");
  assert.equal(findStep(document, "Verify pinned full content, licenses and entry points").env.GITHUB_TOKEN,
    "${{ github.token }}");
  assert.equal(findStep(document, "Check external catalog sources").env?.GITHUB_TOKEN, undefined);
  const discovery = loadWorkflow("discovery.yml").document;
  assert.match(runText(discovery, "Commit and push candidate branch"),
    /if .*git status --porcelain discovery\/candidates.*report.*then\s+git add/);
  const validation = loadWorkflow("validate-automation.yml").document;
  assert.match(runText(validation, "Test merge with current main"),
    /automation\/v2-skill-discovery.*exit 1\s+RTL_CATALOG_BASE=origin\/catalog-v2 node scripts\/resolve-discovery-merge.mjs --no-commit/);
});

test("critical actions are pinned to immutable commit SHAs", () => {
  for (const name of fs.readdirSync(path.join(ROOT, ".github", "workflows"))) {
    if (!name.endsWith(".yml")) continue;
    const { document } = loadWorkflow(name);
    for (const job of Object.values(document.jobs || {})) {
      for (const step of job.steps || []) {
        if (!step.uses) continue;
        assert.match(step.uses, /@[0-9a-f]{40}(?:\s+#.*)?$/, `${name}: ${step.uses}`);
      }
    }
  }
});

test("scheduled publication targets only the current channel and independent automation branches", () => {
  for (const name of ["discovery.yml", "batch-promote.yml", "promote-candidate.yml"]) {
    const { document, text } = loadWorkflow(name);
    assert.equal(findStep(document, "Check out repository").with.ref, "catalog-v2");
    assert.match(text, /--base catalog-v2/);
    assert.doesNotMatch(text, /--base main\b|origin\/main\b|BRANCH: automation\/(?:skill-discovery|catalog-batch|candidate-promotion)\b/);
  }
  const validation = loadWorkflow("validate.yml").document;
  assert.ok(validation.on.push.branches.includes("catalog-v2"));
  assert.match(runText(validation, "Verify publication channel and frozen legacy feed"), /check-channel.mjs/);
});
