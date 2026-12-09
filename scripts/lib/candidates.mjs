import fs from "node:fs";
import path from "node:path";
import { canonicalJson } from "./repository.mjs";

export const CANDIDATE_STATUSES = new Set(["pending", "approved", "rejected", "blocked", "superseded"]);
export const CANDIDATE_KINDS = new Set([
  "new-skill",
  "update",
  "deprecation",
  "license-change",
  "dependency-change",
  "metadata-correction",
  "broken-source"
]);

export function candidateIdFor({ kind, logicalId, fromRevision = null, toRevision = null, sourcePath = null }) {
  if (kind === "update" || kind === "deprecation" || kind === "license-change") {
    return `${kind}:${logicalId}:${fromRevision || "none"}->${toRevision || "none"}`;
  }
  return `${kind}:${logicalId}:${toRevision || sourcePath || "unknown"}`;
}

export function loadCandidateFile(root) {
  const file = path.join(root, "discovery", "candidates.json");
  if (!fs.existsSync(file)) {
    return { schemaVersion: 1, candidates: [] };
  }
  return JSON.parse(fs.readFileSync(file, "utf8"));
}

export function sortCandidates(candidates) {
  return [...candidates].sort((a, b) => String(a.candidateId).localeCompare(String(b.candidateId), "en"));
}

export function candidateStats(candidates) {
  const stats = {};
  for (const candidate of candidates) {
    stats[candidate.status] = (stats[candidate.status] || 0) + 1;
  }
  return stats;
}

export function validateCandidate(candidate) {
  const errors = [];
  if (!candidate || typeof candidate !== "object") return ["Candidate must be an object."];
  if (typeof candidate.candidateId !== "string" || candidate.candidateId.length === 0) {
    errors.push("candidateId is required.");
  }
  if (!CANDIDATE_KINDS.has(candidate.kind)) errors.push(`Unknown candidate kind: ${candidate.kind}`);
  if (!CANDIDATE_STATUSES.has(candidate.status)) errors.push(`Unknown candidate status: ${candidate.status}`);
  if (typeof candidate.logicalId !== "string" || candidate.logicalId.length === 0) {
    errors.push("logicalId is required.");
  }
  if (!candidate.source || typeof candidate.source !== "object") errors.push("source is required.");
  if (!candidate.publisher || typeof candidate.publisher !== "object") errors.push("publisher is required.");
  if (candidate.status === "blocked" && (!Array.isArray(candidate.blockers) || candidate.blockers.length === 0)) {
    errors.push("Blocked candidates must include at least one blocker.");
  }
  if (candidate.status === "approved" && !candidate.approvedAt) {
    errors.push("Approved candidates must include approvedAt.");
  }
  return errors;
}

export function validateCandidateFile(document) {
  const errors = [];
  if (!document || typeof document !== "object") return ["Candidate file must be an object."];
  if (document.schemaVersion !== 1) errors.push("Candidate schemaVersion must be 1.");
  if (!Array.isArray(document.candidates)) {
    errors.push("candidates must be an array.");
    return errors;
  }
  const ids = new Set();
  for (const candidate of document.candidates) {
    for (const error of validateCandidate(candidate)) errors.push(`${candidate.candidateId || "unknown"}: ${error}`);
    if (ids.has(candidate.candidateId)) errors.push(`Duplicate candidateId: ${candidate.candidateId}`);
    ids.add(candidate.candidateId);
  }
  const sorted = sortCandidates(document.candidates);
  if (!sorted.every((candidate, index) => candidate.candidateId === document.candidates[index]?.candidateId)) {
    errors.push("Candidates must be sorted by candidateId.");
  }
  return errors;
}

/**
 * Merge discovered candidates idempotently.
 * - Existing statuses are preserved for the same candidateId.
 * - Pending/blocked candidates for the same logical skill are superseded by a newer revision.
 * - Approved/rejected history is never rewritten.
 */
function comparable(candidate) {
  const copy = { ...candidate };
  delete copy.updatedAt;
  return canonicalJson(copy);
}

export function upsertCandidates(existingCandidates, discoveredCandidates, date = new Date().toISOString().slice(0, 10)) {
  const byId = new Map(existingCandidates.map((candidate) => [candidate.candidateId, structuredClone(candidate)]));
  const latestByLogicalId = new Map();

  for (const discovered of discoveredCandidates) {
    const candidate = { ...structuredClone(discovered) };
    const existing = byId.get(candidate.candidateId);
    if (existing) {
      candidate.status = existing.status;
      candidate.createdAt = existing.createdAt;
      candidate.approvedAt = existing.approvedAt ?? null;
      candidate.reviewNotes = existing.reviewNotes ?? null;
      candidate.blockers = existing.blockers ?? candidate.blockers ?? [];
      candidate.updatedAt = date;
      if (comparable(candidate) === comparable(existing)) {
        byId.set(candidate.candidateId, existing);
        const prior = latestByLogicalId.get(candidate.logicalId);
        if (!prior || String(candidate.toRevision || "").localeCompare(String(prior.toRevision || "")) > 0) {
          latestByLogicalId.set(candidate.logicalId, existing);
        }
        continue;
      }
    } else {
      candidate.status = candidate.status ?? "pending";
      candidate.createdAt = date;
      candidate.updatedAt = date;
      candidate.approvedAt = null;
      candidate.reviewNotes = null;
      candidate.blockers = candidate.blockers ?? [];
    }
    byId.set(candidate.candidateId, candidate);
    const prior = latestByLogicalId.get(candidate.logicalId);
    if (!prior || String(candidate.toRevision || "").localeCompare(String(prior.toRevision || "")) > 0) {
      latestByLogicalId.set(candidate.logicalId, candidate);
    }
  }

  for (const [id, candidate] of byId) {
    if (candidate.status !== "pending" && candidate.status !== "blocked") continue;
    const latest = latestByLogicalId.get(candidate.logicalId);
    if (latest && latest.candidateId !== id) {
      byId.set(id, {
        ...candidate,
        status: "superseded",
        updatedAt: date,
        reviewNotes: `Superseded by ${latest.candidateId}.`
      });
    }
  }

  const candidates = sortCandidates([...byId.values()]);
  return { schemaVersion: 1, candidates };
}

export function writeCandidateFile(root, document) {
  const dir = path.join(root, "discovery");
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dir, "candidates.json"), canonicalJson(document), "utf8");
}

export function writeReport(root, report) {
  const dir = path.join(root, "discovery");
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dir, "report.md"), `${report.trim()}\n`, "utf8");
}
