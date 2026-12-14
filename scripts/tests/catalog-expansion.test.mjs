import assert from "node:assert/strict";
import test from "node:test";
import { ROOT, readJson } from "../lib/repository.mjs";
import { repositoryKey } from "../lib/repository-stats.mjs";

test("the C++ production pack is first and all four workflow stages resolve to active local profiles", () => {
  const { packs } = readJson(ROOT, "packs.json").data;
  const { skills } = readJson(ROOT, "catalog.json").data;
  const pack = packs[0];
  assert.equal(pack.id, "cpp-video-animation-production");
  assert.equal(pack.order, 1);
  assert.equal(pack.featured, true);
  assert.deepEqual(pack.skills.map((id) => id.split("/").at(-1)),
    ["code-to-video-cpp", "video-storyboard-planner", "video-frame-qa", "ffmpeg-audio-mixer"]);
  for (const id of pack.skills) {
    const skill = skills.find((entry) => entry.id === id);
    assert.equal(skill.status, "active");
    assert.equal(skill.localMode.localOnly, true);
    assert.equal(skill.localMode.paidFallback, false);
  }
  const cpp = skills.find((entry) => entry.id === pack.skills[0]);
  assert.ok(cpp.localMode.excludedCloudCapabilities.some((value) => /independent.*review/i.test(value)));
});

test("Godot packs exclude Phaser while its standalone entries remain active", () => {
  const { packs } = readJson(ROOT, "packs.json").data;
  const { skills } = readJson(ROOT, "catalog.json").data;
  const godot = packs.filter(({ id, name }) => /godot/i.test(`${id} ${name}`));
  assert.deepEqual(godot.map(({ id }) => id), ["godot-game-development", "godot-prompter"]);
  for (const name of ["phaser-core", "phaser-arcade-physics"]) {
    const phaser = skills.find((skill) => skill.id.endsWith("/" + name));
    assert.ok(phaser, `Standalone ${name} was removed from the catalog`);
    assert.equal(phaser.status, "active");
    assert.ok(godot.every((pack) => !pack.skills.includes(phaser.id)));
  }
  assert.ok(godot.every((pack) => !/phaser/i.test(`${pack.description} ${pack.audience} ${pack.notes}`)));
  assert.ok(godot[0].skills.every((id) => !id.startsWith("jame581/godotprompter/")));
  assert.ok(godot[1].skills.every((id) => id.startsWith("jame581/godotprompter/")));
});

test("every curated UI and books source path resolves to its own pack member only", () => {
  const { skills } = readJson(ROOT, "catalog.json").data;
  const { packs } = readJson(ROOT, "packs.json").data;
  const { sources } = readJson(ROOT, "discovery-sources.json").data;
  for (const [sourceId, packId] of [
    ["nextlevelbuilder-ui-ux-pro-max", "ui-ux-pro-max"],
    ["ciembor-agent-rules-books", "software-engineering-books"]
  ]) {
    const source = sources.find((entry) => entry.id === sourceId);
    const pack = packs.find((entry) => entry.id === packId);
    assert.equal(source.discovery.includeNew, false);
    assert.equal(source.discovery.includeUpdates, true);
    assert.deepEqual(new Set(pack.skills.map((id) => skills.find((skill) => skill.id === id).source.path)),
      new Set(source.allowedPaths));
    for (const other of packs.filter(({ id }) => id !== packId)) {
      assert.ok(other.skills.every((id) => !pack.skills.includes(id)));
    }
  }
});

test("statistics rows use canonical lookup keys and stay outside the catalog snapshot", () => {
  const { skills } = readJson(ROOT, "catalog.json").data;
  const { repositories } = readJson(ROOT, "repository-stats.json").data;
  for (const row of repositories) {
    assert.equal(repositoryKey(row.repositoryUrl), row.fullName.toLowerCase());
  }
  const sourceKeys = new Set(skills.map((skill) => repositoryKey(skill.source.repository)));
  assert.ok(repositories.some((row) => [repositoryKey(row.repositoryUrl), ...row.aliases]
    .some((key) => sourceKeys.has(key))));
  const { files } = readJson(ROOT, "snapshot.json").data;
  assert.ok(files.every(({ path }) => !path.includes("repository-stats")));
});
