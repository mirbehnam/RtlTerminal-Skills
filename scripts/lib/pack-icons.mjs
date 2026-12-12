import fs from "node:fs";
import path from "node:path";

const directory = "assets/packs";
const notices = ["LICENSE.txt", "README.md"];
// This catalog only distributes simple, monochrome Material paths.
const svg = /^<svg xmlns="http:\/\/www\.w3\.org\/2000\/svg" height="24" viewBox="0 0 24 24" width="24">(?:\s*<path d="[Mm][MmZzLlHhVvCcSsQqTtAa0-9., +\-\s]+"(?: fill="none")?\s*\/>)+\s*<\/svg>$/;

export function packIconFiles(root, packs) {
  const assetDirectory = path.join(root, directory);
  const iconFiles = packs.map(({ id }) => {
    if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(id)) throw new Error(`Invalid pack icon ID: ${id}`);
    return `${id}.svg`;
  });
  const present = new Set(fs.readdirSync(assetDirectory));
  const expected = new Set([...iconFiles, ...notices]);
  // Staged icons can ship with the PR even when their pack awaits review.
  for (const name of present) if (name.endsWith(".svg")) expected.add(name);
  for (const name of expected) {
    const file = path.join(assetDirectory, name);
    if (!present.has(name) || !fs.lstatSync(file).isFile()) throw new Error(`Missing or invalid pack asset: ${name}`);
    const contents = fs.readFileSync(file, "utf8").trim();
    if (name.endsWith(".svg") && (!/^[a-z0-9]+(?:-[a-z0-9]+)*\.svg$/.test(name) ||
        contents.length > 8192 || !svg.test(contents))) {
      throw new Error(`Unsafe or invalid pack icon: ${name}`);
    }
    if (!contents) throw new Error(`Empty pack asset: ${name}`);
  }
  return [...iconFiles, ...notices].map((file) => `${directory}/${file}`);
}
