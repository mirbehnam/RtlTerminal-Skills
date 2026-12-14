import { treeHash } from "./manifest.mjs";
import { isDeepStrictEqual } from "node:util";

export const LOCAL_BLOCKER = "Free Local Mode: ";
const conflict = LOCAL_BLOCKER + "Conflicting metadata. Refresh discovery before promotion.";
const list = (values) => Array.isArray(values) && values.every((v) => typeof v === "string" && v.trim());

export function reviewErrors(reviews) {
  if (!Array.isArray(reviews)) return ["Expected an array of local reviews."];
  const keys = new Set();
  const errors = [];
  for (const review of reviews) {
    if (!review || !list([review.id, review.repository, review.path, review.finding]) ||
        !["free", "hybrid", "paid", "unknown"].includes(review.pricing) ||
        typeof review.localOnly !== "boolean" ||
        !["capabilities", "excluded", "configuration", "dependencies", "files"].every((key) => list(review[key])) ||
        !review.files.includes(review.path + "/SKILL.md") ||
        review.files.some((file) => !/^[a-zA-Z0-9._/-]+$/.test(file) || file.split("/").some((part) => !part || part === "..")) ||
        !review.pins || !Object.keys(review.pins).length) {
      errors.push("Invalid local review for " + (review?.id ?? "unknown skill"));
      continue;
    }
    for (const [commit, digest] of Object.entries(review.pins)) {
      const key = review.id + "@" + commit;
      if (!/^[a-f0-9]{40}$/.test(commit) || !/^sha256:[a-f0-9]{64}$/.test(digest) || keys.has(key)) {
        errors.push("Invalid or duplicate review pin for " + key);
      }
      keys.add(key);
    }
  }
  return errors;
}

// The review ledger belongs to the target checkout. Neither upstream frontmatter
// nor a proposedSkill on an automation branch can grant itself local admission.
export function assessLocalMode(skill, reviews = []) {
  const { repository, path, commit, integrity } = skill?.source ?? {};
  const contentId = integrity?.contentId;
  const review = (Array.isArray(reviews) ? reviews : []).find((r) => r?.id === skill?.id && r.repository === repository &&
    r.path === path && commit && contentId && r.pins?.[commit] === contentId);
  const pricing = review?.pricing ?? "unknown";
  const evidence = (list(review?.files) ? review.files : []).map((file) => repository + "/blob/" + commit + "/" + file);
  const versions = review?.toolVersions?.[commit] ?? {};
  const safe = ["free", "hybrid"].includes(pricing) && review?.localOnly === true &&
    review.paidFallback === false && review.automaticTransmission === false &&
    review.requiresAccount === false && review.requiresApiKey === false &&
    list(review.files) && review.files.includes(path + "/SKILL.md") &&
    review.files.every((file) => !file.startsWith(path + "/") ||
      integrity.manifest?.some((entry) => path + "/" + entry.path === file && entry.type === "file")) &&
    typeof review.finding === "string" && review.finding.trim() &&
    list(review.capabilities) && review.capabilities.length > 0 &&
    list(review.excluded) && (pricing !== "hybrid" || review.excluded.length > 0) &&
    list(review.configuration) && review.configuration.length > 0 &&
    list(review.dependencies) && review.dependencies.every((id) =>
      (!id.startsWith("cli/") || /^\d+\.\d+\.\d+$/.test(versions[id])) &&
      /^(runtime|cli|system-tool|node-package|python-package|local-model|library)\/[A-Za-z0-9@._+/-]+$/.test(id)) &&
    !(skill.dependencies?.required ?? []).some((d) => d.id.startsWith("external-service/"));
  return {
    pricing, localOnly: Boolean(safe),
    freeCapabilities: safe ? review.capabilities : [],
    excludedCloudCapabilities: review?.excluded ?? [],
    localDependencies: safe ? review.dependencies : [],
    reviewedTools: safe ? review.dependencies.map((id) => ({ id, version: versions[id] ?? null })) : [],
    executionRestrictions: {
      network: "loopback-only", credentials: "none", fallback: "stop",
      telemetry: false, executeMetadata: false
    },
    configuration: safe ? review.configuration : [],
    paidFallback: review?.paidFallback ?? null,
    automaticTransmission: review?.automaticTransmission ?? null,
    requiresAccount: review?.requiresAccount ?? null,
    requiresApiKey: review?.requiresApiKey ?? null,
    evidence: { commit, contentId, sources: evidence,
      finding: review?.finding ?? "No independent local workflow verified for this revision and tree." }
  };
}

export function localIssue(skill, reviews, requireAdmission = true) {
  const expected = assessLocalMode(skill, reviews);
  if (!isDeepStrictEqual(skill.localMode, expected)) return LOCAL_BLOCKER + "Missing, altered or stale local review.";
  if (requireAdmission && expected.localOnly) {
    try {
      if (treeHash(skill.source.integrity.manifest) !== expected.evidence.contentId) {
        return LOCAL_BLOCKER + "Reviewed tree does not match the manifest.";
      }
    } catch {
      return LOCAL_BLOCKER + "Invalid reviewed manifest.";
    }
  }
  if (requireAdmission && !expected.localOnly) return LOCAL_BLOCKER + expected.evidence.finding;
  return null;
}

export function assessQueue(document, reviews, date, { rejectMismatch = false } = {}) {
  for (const candidate of document.candidates) {
    const skill = candidate.proposedSkill;
    const mode = assessLocalMode(skill, reviews);
    const mismatch = rejectMismatch && skill.localMode && !isDeepStrictEqual(skill.localMode, mode);
    skill.localMode = mode;
    // Preserve historical decisions. Active publication has its own independent gate.
    if (!["pending", "blocked"].includes(candidate.status) || skill.status !== "active") continue;
    const previous = candidate.blockers;
    const blockers = previous.filter((reason) => !reason.startsWith(LOCAL_BLOCKER));
    if (!mode.localOnly) blockers.push(LOCAL_BLOCKER + mode.evidence.finding);
    else if (mismatch || (rejectMismatch && previous.includes(conflict))) blockers.push(conflict);
    if (!isDeepStrictEqual(previous, blockers)) {
      candidate.blockers = blockers;
      candidate.updatedAt = date;
      candidate.status = blockers.length ? "blocked" : "pending";
    }
  }
  return document;
}

// Consumers use this scoped capability list, never the upstream dependency union.
// Required applications may be manual; localPlan does not grant installation permission.
export function localPlan(skill, reviews) {
  if (!skill || skill.status !== "active" || localIssue(skill, reviews)) return null;
  const scan = skill.security?.automatedScan;
  if (skill.security?.reviewStatus === "flagged" || scan?.status !== "completed" ||
      scan.commit !== skill.source.commit || scan.coverage?.incomplete || scan.summary?.high ||
      scan.summary?.critical || skill.license?.verificationStatus !== "matched") return null;
  return { id: skill.id, ...skill.localMode };
}
