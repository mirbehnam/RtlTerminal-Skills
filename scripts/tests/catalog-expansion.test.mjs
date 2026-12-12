import assert from "node:assert/strict";
import test from "node:test";
import { ROOT, readJson } from "../lib/repository.mjs";
import { repositoryKey } from "../lib/repository-stats.mjs";

test("Godot Game Development keeps Phaser and Godot Prompter has a separate pack", () => {
  const { packs } = readJson(ROOT, "packs.json").data;
  const godot = packs.filter(({ id, name }) => /godot/i.test(`${id} ${name}`));
  assert.deepEqual(godot.map(({ id }) => id), ["godot-game-development", "godot-prompter"]);
  for (const name of ["phaser-core", "phaser-arcade-physics"]) {
    assert.ok(godot[0].skills.some((id) => id.endsWith("/" + name)));
  }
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
