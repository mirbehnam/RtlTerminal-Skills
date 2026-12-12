// Preloaded only in the batch subprocess. Exercise the real tree, hash, license
// and scan checks while serving GitHub responses entirely from fixture bytes.
import { makeSnapshot, treeEntry } from "./fixture-provider.mjs";

const files = new Map();
for (const name of ["demo-gif", "demo-image"]) {
  const snapshot = makeSnapshot({ name, description: "Creates animated GIF images for Slack." });
  for (const file of snapshot.textFiles) files.set(`skills/${name}/${file.path}`, file.text);
}
const commit = "a".repeat(40);
const tree = [...files].map(([path, text]) => treeEntry(path, text));
globalThis.fetch = async (url) => {
  if (url.href === `https://api.github.com/repos/demo/skills/git/trees/${commit}?recursive=1`) {
    return Response.json({ tree, truncated: false });
  }
  const prefix = `https://raw.githubusercontent.com/demo/skills/${commit}/`;
  if (url.href.startsWith(prefix) && files.has(url.href.slice(prefix.length))) {
    return new Response(files.get(url.href.slice(prefix.length)));
  }
  throw new Error(`Unexpected upstream URL: ${url}`);
};
