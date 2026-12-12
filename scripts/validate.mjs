#!/usr/bin/env node
import { validateRepository } from "./lib/validation.mjs";
import { ROOT } from "./lib/repository.mjs";
import { packIconFiles } from "./lib/pack-icons.mjs";

const args = new Set(process.argv.slice(2));
const asJson = args.has("--json");
const quiet = args.has("--quiet");

const result = validateRepository();
if (result.ok) {
  try {
    packIconFiles(ROOT, result.documents.packs.packs);
  } catch (error) {
    result.ok = false;
    result.errors.push({ code: "pack.icons", file: "assets/packs", message: error.message });
  }
}

if (asJson) {
  process.stdout.write(
    `${JSON.stringify(
      {
        ok: result.ok,
        stats: result.stats,
        errors: result.errors
      },
      null,
      2
    )}\n`
  );
} else {
  if (!quiet) {
    console.log("RTL Terminal Skills — catalog validation");
    console.log(
      `Skills: ${result.stats.skills} (${result.stats.activeSkills} active, ${result.stats.deprecatedSkills} deprecated) | ` +
        `Categories: ${result.stats.categories} | Catalog sources: ${result.stats.sources} | Packs: ${result.stats.packs}`
    );
    console.log(
      `Discovery sources: ${result.stats.discoverySources} (${result.stats.enabledDiscoverySources} enabled) | ` +
        `Candidates: ${result.stats.candidates} (${result.stats.pendingCandidates} pending)`
    );
    console.log(`Featured: ${result.stats.featuredSkills} | Skills with scripts: ${result.stats.skillScripts}`);
    console.log("");
  }

  if (result.ok) {
    console.log("✔ All checks passed.");
  } else {
    console.error(`✖ ${result.errors.length} validation error(s):`);
    for (const error of result.errors) {
      const location = error.pointer ? ` ${error.pointer}` : "";
      console.error(`  [${error.code}] ${error.file}${location}`);
      console.error(`    ${error.message}`);
      if (error.hint) console.error(`    Hint: ${error.hint}`);
    }
  }
}

process.exitCode = result.ok ? 0 : 1;
