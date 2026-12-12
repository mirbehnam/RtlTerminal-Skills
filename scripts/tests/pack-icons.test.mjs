import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import test from "node:test";
import { packIconFiles } from "../lib/pack-icons.mjs";
import { ROOT, readJson } from "../lib/repository.mjs";

test("every published pack has a static Material icon and license", () => {
  const { packs } = readJson(ROOT, "packs.json").data;
  const files = packIconFiles(ROOT, packs);
  assert.deepEqual(files.filter((file) => file.endsWith(".svg")),
    packs.map(({ id }) => `assets/packs/${id}.svg`));
  assert.ok(files.includes("assets/packs/LICENSE.txt"));
});

test("pack icon validation rejects unsafe markup, traversal and missing icons", (t) => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "rtl-pack-icons-"));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  const assets = path.join(root, "assets", "packs");
  fs.mkdirSync(assets, { recursive: true });
  for (const notice of ["LICENSE.txt", "README.md"]) fs.writeFileSync(path.join(assets, notice), "fixture");
  const packs = [{ id: "fixture" }];
  assert.throws(() => packIconFiles(root, packs), /Missing or invalid pack asset/);
  assert.throws(() => packIconFiles(root, [{ id: "../unsafe" }]), /Invalid pack icon ID/);
  fs.writeFileSync(path.join(assets, "fixture.svg"),
    '<svg xmlns="http://www.w3.org/2000/svg" height="24" viewBox="0 0 24 24" width="24"><path d="M1 1L2 2" onload="bad()"/></svg>');
  assert.throws(() => packIconFiles(root, packs), /Unsafe or invalid pack icon/);
});
