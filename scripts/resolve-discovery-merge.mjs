import { execFileSync } from "node:child_process";
import { reconcileCandidates, writeCandidateFile } from "./lib/candidates.mjs";
import { validateRepository } from "./lib/validation.mjs";

// Only resolve a queue conflict during a merge of main into discovery.
// Any other failure, missing side or malformed document stops the workflow.
const git = (...args) => execFileSync("git", args, { encoding: "utf8", maxBuffer: 128 * 1024 * 1024 }).trim();
const file = "discovery/candidates.json";
if (git("diff", "--name-only", "--diff-filter=U") !== file ||
    git("rev-parse", "MERGE_HEAD") !== git("rev-parse", "origin/main")) {
  throw new Error("Expected only a discovery queue conflict with origin/main.");
}
const main = JSON.parse(git("show", `MERGE_HEAD:${file}`));
const discovery = JSON.parse(git("show", `HEAD:${file}`));
const date = new Date().toISOString().slice(0, 10);
writeCandidateFile(process.cwd(), reconcileCandidates(main, discovery, date));
const { ok, errors } = validateRepository(process.cwd());
if (!ok) throw new Error(JSON.stringify(errors));
git("add", "--", file);
git("commit", "--no-edit");
