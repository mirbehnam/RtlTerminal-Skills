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
    return { schemaVersion: 2, candidates: [] };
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
  if (document.schemaVersion !== 2) errors.push("Candidate schemaVersion must be 2.");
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
 * - Maintainer decisions are preserved.
 * - Automated blockers are always replaced by the current assessment.
 * - Superseding is explicit (`supersedes` from revision ancestry), never SHA string ordering.
 * - Approved/rejected history is preserved; an approved candidate can be invalidated by new blockers.
 */
function comparable(candidate) {
  const copy = { ...candidate };
  delete copy.updatedAt;
  return canonicalJson(copy);
}

function historyEntry(candidate, reason, date) {
  const history = Array.isArray(candidate.reviewHistory) ? [...candidate.reviewHistory] : [];
  history.push({ at: date, reason });
  return history;
}

export function upsertCandidates(existingCandidates, discoveredCandidates, date = new Date().toISOString().slice(0, 10)) {
  const byId = new Map(existingCandidates.map((candidate) => [candidate.candidateId, structuredClone(candidate)]));

  for (const discovered of discoveredCandidates) {
    const candidate = { ...structuredClone(discovered) };
    const existing = byId.get(candidate.candidateId);
    if (existing) {
      candidate.createdAt = existing.createdAt;
      candidate.approvedAt = existing.approvedAt ?? null;
      candidate.reviewNotes = existing.reviewNotes ?? null;
      candidate.reviewHistory = existing.reviewHistory ?? [];
      candidate.supersedes = existing.supersedes ?? candidate.supersedes ?? [];
      candidate.supersededBy = existing.supersededBy ?? null;
      candidate.invalidatedAt = existing.invalidatedAt ?? null;
      candidate.invalidatedReason = existing.invalidatedReason ?? null;
      candidate.updatedAt = date;

      // Automated findings are current, not historical.
      candidate.blockers = candidate.blockers ?? [];

      if (existing.status === "approved") {
        if (candidate.blockers.length > 0) {
          candidate.status = "blocked";
          candidate.invalidatedAt = date;
          candidate.invalidatedReason = "New automated findings require re-review.";
          candidate.reviewHistory = historyEntry(existing, candidate.invalidatedReason, date);
        } else {
          candidate.status = "approved";
        }
      } else if (existing.status === "rejected") {
        candidate.status = "rejected";
      } else if (existing.status === "superseded") {
        candidate.status = "superseded";
        candidate.supersededBy = existing.supersededBy ?? null;
      } else {
        candidate.status = candidate.blockers.length > 0 ? "blocked" : "pending";
      }

      if (comparable(candidate) === comparable(existing)) {
        byId.set(candidate.candidateId, existing);
        continue;
      }
    } else {
      candidate.status = candidate.status ?? (candidate.blockers?.length ? "blocked" : "pending");
      candidate.createdAt = date;
      candidate.updatedAt = date;
      candidate.approvedAt = null;
      candidate.reviewNotes = null;
      candidate.reviewHistory = [];
      candidate.supersedes = candidate.supersedes ?? [];
      candidate.supersededBy = null;
      candidate.invalidatedAt = null;
      candidate.invalidatedReason = null;
      candidate.blockers = candidate.blockers ?? [];
    }
    byId.set(candidate.candidateId, candidate);
  }

  // Explicit supersede instructions only. No SHA or date guessing.
  for (const [id, candidate] of byId) {
    if (!Array.isArray(candidate.supersedes)) continue;
    for (const supersededId of candidate.supersedes) {
      const target = byId.get(supersededId);
      if (!target) continue;
      if (target.status !== "pending" && target.status !== "blocked") continue;
      byId.set(supersededId, {
        ...target,
        status: "superseded",
        supersededBy: id,
        updatedAt: date,
        reviewHistory: historyEntry(target, `Superseded by ${id}.`, date)
      });
    }
  }

  const candidates = sortCandidates([...byId.values()]);
  return { schemaVersion: 2, candidates };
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
