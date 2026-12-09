#!/usr/bin/env node
import fs from "node:fs";
import path from "node:path";
import {
  ROOT,
  DATA_FILES,
  loadDocuments,
  normalizeDocuments,
  canonicalJson
} from "./lib/repository.mjs";

const { documents, issues } = loadDocuments(ROOT);
if (issues.length > 0) {
  for (const issue of issues) console.error(`${issue.file}: ${issue.message}`);
  process.exitCode = 1;
} else {
  const normalized = normalizeDocuments(documents);
  let changed = 0;

  for (const [key, relativePath] of Object.entries(DATA_FILES)) {
    const output = canonicalJson(normalized[key]);
    const target = path.join(ROOT, relativePath);
    const current = fs.readFileSync(target, "utf8");
    if (current !== output) {
      fs.writeFileSync(target, output, "utf8");
      changed += 1;
      console.log(`updated ${relativePath}`);
    }
  }

  console.log(changed === 0 ? "All catalog files are already normalized." : `Normalized ${changed} file(s).`);
}
