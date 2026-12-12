import { ROOT, loadDocuments, canonicalJson } from "./lib/repository.mjs";
import { assessQueue } from "./lib/local-mode.mjs";
import { writeCandidateFile } from "./lib/candidates.mjs";
import { loadSchemas, validateDocuments } from "./lib/validation.mjs";

const { documents, issues } = loadDocuments();
const { schemas, issues: schemaIssues } = loadSchemas();
if (issues.length || schemaIssues.length) throw new Error(JSON.stringify([...issues, ...schemaIssues]));

const before = canonicalJson(documents.candidates);
assessQueue(documents.candidates, documents.localReviews, new Date().toISOString().slice(0, 10));
const errors = validateDocuments(documents, schemas, { root: ROOT });
if (errors.length) throw new Error(JSON.stringify(errors));
if (before === canonicalJson(documents.candidates)) {
  console.log("Local admission decisions are current.");
} else if (process.argv.includes("--write")) {
  writeCandidateFile(ROOT, documents.candidates);
  console.log("Updated discovery/candidates.json. No catalog changes or approvals.");
} else {
  console.error("Candidate reviews are stale. Run npm run local:review -- --write and inspect the diff.");
  process.exitCode = 1;
}
