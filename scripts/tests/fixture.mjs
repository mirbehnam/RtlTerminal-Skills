import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { ROOT, DATA_FILES, canonicalJson, normalizeDocuments } from "../lib/repository.mjs";
import { runDiscovery } from "../lib/discovery.mjs";
import { writeSnapshot } from "../lib/snapshot.mjs";
import { DATE, demoReview, makeSnapshot, makeProvider, sourcesDocument } from "./fixture-provider.mjs";

export const PROMOTION_DATE = "2026-12-10";
const { catalog, sources, categories, packs, agent, dependency } =
  JSON.parse(fs.readFileSync(new URL("./fixture-data.json", import.meta.url)));
const discoverySources = sourcesDocument();

export const localReviews = [];

async function discover(name) {
  const snapshot = makeSnapshot({ name, description: "Creates animated GIF images for Slack." });
  snapshot.license.path = `skills/${name}/LICENSE.txt`;
  localReviews.push(demoReview(name, snapshot));
  const result = await runDiscovery({
    localReviews,
    sourcesDocument: discoverySources,
    catalog: { skills: [] },
    provider: makeProvider({ name, snapshot }),
    date: DATE
  });
  const [candidate] = result.candidates;
  candidate.proposedSkill.category = "image-processing";
  return candidate;
}

for (const suffix of ["a", "b", "c", "d"]) {
  const { proposedSkill: skill } = await discover(`demo-${suffix}`);
  skill.compatibility.agents = [agent];
  skill.dependencies.status = "audited";
  skill.dependencies.required = [dependency];
  catalog.skills.push(skill);
}
const [a, b, c, d] = catalog.skills;
packs.packs[0].skills = [b.id, d.id];
packs.packs[1].skills = [a.id, b.id, c.id];
const pending = [await discover("demo-gif"), await discover("demo-image")];
export const { logicalId: NEW_ID, candidateId: CANDIDATE } = pending[0];

for (const [letter, description] of [
  ["b", "Changed image editing instructions."],
  ["c", "Updated image generation instructions."]
]) {
  const snapshot = makeSnapshot({ description });
  localReviews[0].pins[letter.repeat(40)] = snapshot.integrity.contentId;
}

const documents = normalizeDocuments({
  localReviews,
  catalog, sources, categories, packs, discoverySources,
  candidates: { schemaVersion: 2, candidates: pending }
});

export function makeTempRoot(t) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "rtl-catalog-"));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  fs.mkdirSync(path.join(root, "discovery"));
  fs.cpSync(path.join(ROOT, "schemas"), path.join(root, "schemas"), { recursive: true });
  fs.writeFileSync(path.join(root, "package.json"), canonicalJson({ version: "1.0.0" }));
  for (const [key, document] of Object.entries(documents)) {
    fs.writeFileSync(path.join(root, DATA_FILES[key]), canonicalJson(document));
  }
  writeSnapshot(root);
  return root;
}
