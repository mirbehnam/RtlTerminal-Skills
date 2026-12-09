import fs from "node:fs";
import path from "node:path";
import { canonicalJson } from "./repository.mjs";
import { writeCandidateFile, writeReport } from "./candidates.mjs";

/**
 * Persist discovery results independently:
 * - candidate/report changes are written together;
 * - state is written even when candidates did not change;
 * - dry-run writes nothing.
 */
export function persistDiscovery({ root, candidateFile, merged, result, statePath, write }) {
  const candidatesChanged = canonicalJson(merged) !== canonicalJson(candidateFile);
  const stateChanged =
    !fs.existsSync(statePath) || fs.readFileSync(statePath, "utf8") !== canonicalJson(result.state);

  if (write) {
    if (candidatesChanged) {
      writeCandidateFile(root, merged);
      writeReport(root, result.report);
    }
    if (stateChanged) {
      fs.mkdirSync(path.dirname(statePath), { recursive: true });
      fs.writeFileSync(statePath, canonicalJson(result.state), "utf8");
    }
  }

  return { candidatesChanged, stateChanged };
}
