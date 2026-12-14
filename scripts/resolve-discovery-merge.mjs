import { assessQueue } from "./lib/local-mode.mjs";
import { readJson } from "./lib/repository.mjs";
import { execFileSync } from "node:child_process";
import { reconcileCandidates, writeCandidateFile } from "./lib/candidates.mjs";
import { validateRepository } from "./lib/validation.mjs";

// Only resolve a queue conflict during a merge of main into discovery.
// Any other failure, missing side or malformed document stops the workflow.
const git = (...args) => execFileSync("git", args, { encoding: "utf8", maxBuffer: 128 * 1024 * 1024 }).trim();
const file = "discovery/candidates.json";
const baseRef = process.env.RTL_CATALOG_BASE || "origin/main";
if (!["origin/main", "origin/catalog-v2"].includes(baseRef)) throw new Error("Unsupported catalog base.");
if (git("diff", "--name-only", "--diff-filter=U") !== file ||
    git("rev-parse", "MERGE_HEAD") !== git("rev-parse", baseRef)) {
  throw new Error("Expected only a discovery queue conflict with origin/main.");
}
const main = JSON.parse(git("show", `MERGE_HEAD:${file}`));
const discovery = JSON.parse(git("show", `HEAD:${file}`));
const date = new Date().toISOString().slice(0, 10);
const queue = reconcileCandidates(main, discovery, date);
assessQueue(queue, readJson(process.cwd(), "local-reviews.json").data, date);
writeCandidateFile(process.cwd(), queue);
const { ok, errors } = validateRepository(process.cwd());
if (!ok) throw new Error(JSON.stringify(errors));
git("add", "--", file);
if (!process.argv.includes("--no-commit")) git("commit", "--no-edit");
