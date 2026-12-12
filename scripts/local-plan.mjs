import { validateRepository } from "./lib/validation.mjs";
import { localPlan } from "./lib/local-mode.mjs";

const { ok, documents, errors } = validateRepository();
if (!ok) {
  console.error(JSON.stringify(errors));
  process.exitCode = 1;
} else {
  const skill = documents.catalog.skills.find((entry) => entry.id === process.argv[2]);
  const plan = localPlan(skill, documents.localReviews);
  if (!plan) {
    console.error("No verified active local profile for this ID. Do not install or fall back.");
    process.exitCode = 1;
  } else {
    console.log(JSON.stringify(plan, null, 2));
  }
}
