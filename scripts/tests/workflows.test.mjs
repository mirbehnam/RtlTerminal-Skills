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
    assert.match(run, /git merge --no-edit origin\/main/);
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

test("automation validation checks out the exact remote commit", () => {
  const { document } = loadWorkflow("validate-automation.yml");
  const resolve = runText(document, "Resolve branch head");
  assert.match(resolve, /git ls-remote --heads/);
  assert.match(resolve, /set -euo pipefail/);
  const checkout = findStep(document, "Check out exact branch commit");
  assert.match(checkout.with.ref, /\$\{\{ steps\.branch\.outputs\.sha \}\}/);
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
