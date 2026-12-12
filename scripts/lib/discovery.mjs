import { assessLocalMode, localIssue } from "./local-mode.mjs";
import {
  effectiveLimits,
  isPathAllowed,
  repositoryPathFromUrl
} from "./discovery-sources.mjs";
import {
  resolveGitRef,
  getTree,
  readSkillSnapshot,
  quickTreeFingerprint,
  getLicenseFingerprint,
  UpstreamError
} from "./skill-source.mjs";
import { extractFrontmatter, validateNameMatchesDirectory } from "./frontmatter.mjs";
import { verifyLicenseText } from "./license.mjs";
import { scanSkill, hasBlockingFindings, SCANNER_RULES_HASH } from "./security-scan.mjs";
import { compareManifests, sha256 } from "./manifest.mjs";
import { buildIdentity, sourceIdFromRepository, identityKey } from "./identity.mjs";
import { candidateIdFor } from "./candidates.mjs";

const ENGINE_VERSION = "4";
const PARSER_VERSION = "2";
const SCANNER_VERSION = "2";
const STATE_VERSION = 2;

const DEPENDENCY_FILES = /(^|\/)(requirements?.*\.txt|package\.json|pyproject\.toml|setup\.py|environment\.ya?ml|uv\.lock|Cargo\.toml)$/i;

const DISPLAY_WORDS = {
  ffi: "FFI",
  macos: "macOS",
  windows: "Windows",
  linux: "Linux",
  pdf: "PDF",
  docx: "Word",
  pptx: "PowerPoint",
  xlsx: "Excel",
  mcp: "MCP",
  api: "API",
  ui: "UI",
  ux: "UX",
  gif: "GIF",
  slack: "Slack",
  hyperframes: "HyperFrames",
  remotion: "Remotion",
  figma: "Figma"
};
const CONNECTORS = new Set(["to", "of", "and", "for", "in", "on"]);

function titleCase(name) {
  const parts = name.split("-").filter(Boolean);
  return parts
    .map((part, index) => {
      if (DISPLAY_WORDS[part]) return DISPLAY_WORDS[part];
      if (index > 0 && CONNECTORS.has(part)) return part;
      return part.charAt(0).toUpperCase() + part.slice(1);
    })
    .join(" ");
}

function cleanDescription(value) {
  const text = String(value || "").replace(/\s+/g, " ").trim();
  return text.length > 600 ? `${text.slice(0, 597)}...` : text;
}

function tagsFromName(name) {
  return [...new Set(name.split("-").filter((part) => part.length > 1))].slice(0, 8);
}

function licenseUrl(repository, commit, licensePath) {
  return licensePath ? `${repository}/blob/${commit}/${licensePath}` : null;
}

function configFingerprint(sourcesDocument, localReviews) {
  return sha256(
    JSON.stringify({
      engineVersion: ENGINE_VERSION,
      parserVersion: PARSER_VERSION,
      scannerVersion: SCANNER_VERSION,
      scannerRulesHash: SCANNER_RULES_HASH,
      localReviews,
      policy: sourcesDocument.policy,
      sources: sourcesDocument.sources
    })
  );
}

function buildProposedSkill({
  source,
  commit,
  sourcePath,
  name,
  description,
  existing,
  snapshot,
  frontmatterValid,
  licenseFingerprint,
  scan,
  identity,
  date,
  blockers,
  licenseChanged
}) {
  const scriptCount = snapshot.integrity.manifest.filter(
    (entry) => entry.path.startsWith("scripts/") || entry.mode === "100755"
  ).length;
  const detected = licenseFingerprint?.detectedSpdx ?? snapshot.licenseDetection?.detectedSpdx ?? null;
  const licensePath = licenseFingerprint?.path ?? snapshot.license?.path ?? existing?.license?.path ?? null;
  const concerns = [];
  if (scriptCount > 0) concerns.push("Bundled scripts have not been manually security-reviewed.");
  if (hasBlockingFindings(scan.summary)) {
    concerns.push("Automated static scan found high-severity patterns; manual review is required.");
  }
  if (!licensePath) concerns.push("No license file was detected at the pinned revision.");
  if (!detected) concerns.push("License text could not be matched to a supported SPDX identifier.");
  if (!frontmatterValid) concerns.push("Agent Skills frontmatter validation failed.");
  if (scan.incomplete) {
    concerns.push("Automated static scan did not cover all eligible content; manual review is required.");
  }

  const reviewStatus =
    hasBlockingFindings(scan.summary) || scan.incomplete || !licensePath || !detected || !frontmatterValid
      ? "flagged"
      : "metadata-checked";
  const statusNotes = blockers.length > 0 ? blockers.join(" ") : existing?.statusNotes ?? null;

  return {
    id: existing?.id || `${source.catalog.publisher}/${source.catalog.sourceSlug}/${name}`,
    name,
    displayName: existing?.displayName || titleCase(name),
    description: existing?.description || cleanDescription(description),
    publisher: source.publisher,
    category: existing?.category ?? null,
    tags: existing?.tags || tagsFromName(name),
    source: {
      type: "git",
      provider: "github",
      repository: source.repository,
      ref: source.ref,
      commit,
      tag: null,
      path: sourcePath,
      entryPoint: "SKILL.md",
      contentHash: snapshot.integrity.entryPointHash,
      contentHashScope: "entryPoint",
      licensePath,
      integrity: snapshot.integrity
    },
    version: existing?.version ?? null,
    license: {
      spdx: detected,
      status: licensePath ? "declared" : "not-declared",
      path: licensePath,
      url: licenseUrl(source.repository, commit, licensePath),
      notes: licensePath
        ? "License text was read and matched by the discovery pipeline; legal review is still required."
        : "No license file was detected at the pinned revision.",
      verificationStatus: detected ? "matched" : "unknown",
      detectedSpdx: detected,
      evidenceHash: licenseFingerprint?.evidenceHash ?? null,
      verifiedAt: date,
      verifiedCommit: commit
    },
    compatibility: {
      standard: "agent-skills",
      specificationUrl: "https://agentskills.io/specification",
      frontmatterValid,
      agents: existing?.compatibility?.agents || [],
      environments: existing?.compatibility?.environments || [],
      notes: "Candidate metadata was structurally checked; no agent or runtime execution was performed."
    },
    dependencies: existing?.dependencies || {
      status: "unverified",
      evidence: ["Discovered from the pinned file inventory; dependency manifests were not interpreted."],
      required: [],
      optional: [],
      registryMapping: "unmapped"
    },
    security: {
      reviewStatus,
      publisherVerification: {
        status: "not-verified",
        evidenceUrl: null,
        notes: "Publisher organization was inferred from the configured discovery source; identity was not independently verified."
      },
      structuralValidation: {
        status: frontmatterValid ? "passed" : "failed",
        commit,
        checkedAt: date
      },
      manualReview: { status: "not-reviewed", reviewer: null, reviewedAt: null, scope: null },
      automatedScan: {
        status: scan.status,
        tool: "rtl-skills-static-scan/2",
        checkedAt: date,
        reportUrl: null,
        commit,
        scope: scan.scope,
        scannedFiles: scan.scannedFiles,
        scannedBytes: scan.scannedBytes,
        findings: scan.findings,
        summary: scan.summary,
        rulesVersion: scan.rulesVersion,
        rulesHash: scan.rulesHash,
        coverage: scan.coverage
      },
      reviewedCommit: null,
      reviewedAt: null,
      containsScripts: scriptCount > 0,
      scriptCount,
      networkRequirements: existing?.security?.networkRequirements ?? "unknown",
      elevatedPrivileges: existing?.security?.elevatedPrivileges ?? "unknown",
      externalServices: existing?.security?.externalServices ?? [],
      knownConcerns: [...new Set([...(existing?.security?.knownConcerns ?? []), ...concerns])]
    },
    status: "active",
    statusNotes,
    replacementUrl: existing?.replacementUrl ?? null,
    previousLocations: existing?.previousLocations || [],
    featured: existing?.featured ?? false,
    documentationUrl: `${source.repository}/tree/${commit}/${sourcePath}`,
    addedAt: existing?.addedAt || date,
    updatedAt: date,
    identity
  };
}

function compareFileSets(existing, snapshot) {
  if (!existing?.source?.integrity?.manifest || !snapshot) {
    return { added: [], removed: [], modified: [] };
  }
  return compareManifests(existing.source.integrity.manifest, snapshot.integrity.manifest);
}

function sourceLicensePath(source, sourcePath, tree) {
  const scope = source.license?.scope;
  if (scope === "skill-directory" || scope === "unknown") {
    const candidates = tree
      .filter((entry) => entry.type === "blob" && entry.mode !== "120000" && entry.path.startsWith(`${sourcePath}/`))
      .map((entry) => entry.path.slice(sourcePath.length + 1))
      .filter((relative) => /^(LICENSE|LICENCE|COPYING)(\..*)?$/i.test(relative));
    if (candidates.length > 0) return `${sourcePath}/${candidates[0]}`;
    if (scope === "skill-directory") return null;
  }
  if (source.license?.path) {
    const direct = tree.find((entry) => entry.path === source.license.path);
    if (direct) return source.license.path;
  }
  const root = tree.find((entry) => /^(LICENSE|LICENCE|COPYING)(\..*)?$/i.test(entry.path));
  return root?.path ?? null;
}

function skillRank(stateSkill, cataloged, path) {
  if (stateSkill?.status === "failed") return 0;
  if (!stateSkill) return 1;
  if (cataloged) return 2;
  return 3;
}

function sourceRank(state, runCounter) {
  if (state?.nextRetryRun && state.nextRetryRun > runCounter) return 3;
  if (!state?.checkedCommit) return 0;
  if (state.status === "failed" || state.status === "rate-limited") return 0;
  if (state.status === "partial" || state.status === "truncated") return 1;
  return 2;
}

function candidateRevisionKey(sourceId, sourcePath, commit) {
  return `${sourceId}:${sourcePath}:${commit}`;
}

function skillNeedsCheck({
  sourceId,
  sourcePath,
  stateSkill,
  cataloged,
  candidateRevisions,
  resolvedCommit,
  configCurrent
}) {
  if (!configCurrent || !stateSkill) return true;
  const hasCandidate = candidateRevisions.has(
    candidateRevisionKey(sourceId, sourcePath, resolvedCommit)
  );
  if (stateSkill.status === "missing") return !hasCandidate;
  if (stateSkill.status === "security-status") return !hasCandidate;
  if (stateSkill.status !== "complete") return true;
  if (stateSkill.commit !== resolvedCommit) return true;
  if (cataloged) {
    if (cataloged.source.integrity?.contentId !== stateSkill.contentId && !hasCandidate) return true;
  } else if (!hasCandidate) {
    return true;
  }
  return false;
}

function sourceStateReconciled({
  sourceId,
  sourceState,
  catalogBySourcePath,
  candidateRevisions,
  resolvedCommit
}) {
  const skills = sourceState.skills || {};
  for (const [sourcePath, skillState] of Object.entries(skills)) {
    if (
      skillNeedsCheck({
        sourceId,
        sourcePath,
        stateSkill: skillState,
        cataloged: catalogBySourcePath.get(sourcePath),
        candidateRevisions,
        resolvedCommit,
        configCurrent: true
      })
    ) {
      return false;
    }
  }
  for (const sourcePath of catalogBySourcePath.keys()) {
    if (!skills[sourcePath]) return false;
  }
  return true;
}

function fingerprintFor(quickHash, licenseFingerprint, configHash) {
  return sha256(
    JSON.stringify({
      quickHash,
      licensePath: licenseFingerprint.path,
      licenseHash: licenseFingerprint.effectiveHash,
      licenseSpdx: licenseFingerprint.detectedSpdx,
      configHash
    })
  );
}

function licenseChangedFor(existing, licenseFingerprint) {
  if (!existing) return false;
  return (
    existing.license?.path !== licenseFingerprint.path ||
    existing.license?.evidenceHash !== licenseFingerprint.evidenceHash ||
    existing.license?.detectedSpdx !== licenseFingerprint.detectedSpdx ||
    existing.license?.verificationStatus !== "matched"
  );
}

function securityOutcomeSignature(security) {
  if (!security) return null;
  const scan = security.automatedScan || {};
  const findings = (scan.findings || [])
    .map((finding) => `${finding.rule}|${finding.severity}|${finding.file}|${finding.line}`)
    .sort();
  return JSON.stringify({
    reviewStatus: security.reviewStatus,
    structural: security.structuralValidation?.status ?? null,
    scanStatus: scan.status ?? null,
    summary: scan.summary ?? null,
    findings
  });
}

function securityOutcomeChanged(existingSecurity, proposedSecurity) {
  if (!proposedSecurity) return false;
  const proposedSignature = securityOutcomeSignature(proposedSecurity);
  const existingSignature = securityOutcomeSignature(existingSecurity);
  // Catalog entries created before security evidence was recorded have no
  // baseline. A clean first scan is not a change; a flagged or incomplete
  // result is actionable and must be reviewed.
  if (existingSignature === null) {
    return (
      proposedSecurity.reviewStatus === "flagged" ||
      proposedSecurity.automatedScan?.status === "partial"
    );
  }
  return existingSignature !== proposedSignature;
}

export async function runDiscovery({
  sourcesDocument,
  catalog,
  existingCandidates = [],
  localReviews = [],
  state = { schemaVersion: STATE_VERSION, sources: {} },
  provider,
  date,
  sourceFilter = null,
  maxCandidates = null,
  categoryIds = new Set(),
  force = false
}) {
  const policy = sourcesDocument.policy;
  const candidateLimit = maxCandidates ?? policy.maxCandidatesPerRun;
  const configHash = configFingerprint(sourcesDocument, localReviews);
  const runCounter = (state.runCounter || 0) + 1;
  const candidates = [];
  const reports = [];
  const errors = [];
  const nextState = {
    schemaVersion: STATE_VERSION,
    engineVersion: ENGINE_VERSION,
    parserVersion: PARSER_VERSION,
    scannerVersion: SCANNER_VERSION,
    configFingerprint: configHash,
    runCounter,
    sources: { ...(state.sources || {}) }
  };
  const existingBySourceKey = new Map(catalog.skills.map((skill) => [identityKey(skill), skill]));
  const existingById = new Map(catalog.skills.map((skill) => [skill.id, skill]));
  const generatedIds = new Set();

  const candidateRevisions = new Set(
    existingCandidates
      .filter((candidate) => candidate.toRevision && candidate.sourcePath)
      .map((candidate) =>
        candidateRevisionKey(candidate.sourceId, candidate.sourcePath, candidate.toRevision)
      )
  );

  const enabledSources = sourcesDocument.sources
    .filter((source) => source.discovery?.enabled)
    .filter((source) => !sourceFilter || source.id === sourceFilter)
    .sort((a, b) => {
      const stateA = nextState.sources[a.id];
      const stateB = nextState.sources[b.id];
      return (
        Number(Boolean(stateA?.nextRetryRun > runCounter)) -
          Number(Boolean(stateB?.nextRetryRun > runCounter)) ||
        (stateA?.lastCheckedRun ?? 0) - (stateB?.lastCheckedRun ?? 0) ||
        sourceRank(stateA, runCounter) - sourceRank(stateB, runCounter) ||
        (a.priority ?? 100) - (b.priority ?? 100) ||
        a.id.localeCompare(b.id, "en")
      );
    })
    .slice(0, policy.maxSourcesPerRun);

  for (const source of enabledSources) {
    if (candidates.length >= candidateLimit) {
      reports.push({ sourceId: source.id, status: "truncated", reason: "Candidate limit reached." });
      break;
    }
    const limits = effectiveLimits(source, policy);
    const sourceId = sourceIdFromRepository(source.repository);
    const sourceState = nextState.sources[source.id] || { skills: {} };
    const nextStateSkills = { ...(sourceState.skills || {}) };
    const previousCheckedCommit = sourceState.checkedCommit ?? null;
    const catalogBySourcePath = new Map(
      catalog.skills
        .filter((entry) => identityKey(entry).startsWith(`${sourceId}:`))
        .map((entry) => [entry.source.path, entry])
    );
    let resolved;
    let tree;
    try {
      resolved = await provider.resolveRef(source);
      if (source.discovery.watchReleaseZip) {
        const release = await provider.getReleaseObservation(source, limits);
        const changed = previousCheckedCommit !== resolved.commit ||
          JSON.stringify(sourceState.releaseObservation) !== JSON.stringify(release);
        nextState.sources[source.id] = {
          ...sourceState, status: "complete", checkedCommit: resolved.commit, observedCommit: resolved.commit,
          lastCheckedRun: runCounter, attempts: 0, lastError: null, nextRetryRun: null,
          releaseObservation: release, skills: nextStateSkills
        };
        reports.push({
          sourceId: source.id, status: changed ? "checked" : "unchanged",
          observedCommit: resolved.commit, checkedCommit: resolved.commit,
          releaseChanged: changed, releaseObservation: release, candidates: 0
        });
        continue;
      }
      const stateIsCurrent =
        sourceState.checkedCommit === resolved.commit &&
        sourceState.status === "complete" &&
        sourceState.configFingerprint === configHash &&
        sourceState.engineVersion === ENGINE_VERSION &&
        sourceState.parserVersion === PARSER_VERSION &&
        sourceState.scannerVersion === SCANNER_VERSION &&
        sourceStateReconciled({
          sourceId,
          sourceState,
          catalogBySourcePath,
          candidateRevisions,
          resolvedCommit: resolved.commit
        });
      if (!force && stateIsCurrent) {
        nextState.sources[source.id] = {
          ...sourceState,
          observedCommit: resolved.commit,
          checkedCommit: resolved.commit,
          status: "complete",
          attempts: 0,
          lastError: null,
          nextRetryRun: null,
          lastCheckedRun: runCounter,
          configFingerprint: configHash,
          engineVersion: ENGINE_VERSION,
          parserVersion: PARSER_VERSION,
          scannerVersion: SCANNER_VERSION,
          skills: nextStateSkills
        };
        reports.push({
          sourceId: source.id,
          status: "unchanged",
          observedCommit: resolved.commit,
          checkedCommit: resolved.commit,
          candidates: 0
        });
        continue;
      }
      tree = await provider.getTree(source, resolved.commit);
    } catch (error) {
      const code = error instanceof UpstreamError ? error.code : "error";
      const attempts = (sourceState.attempts || 0) + 1;
      errors.push({ sourceId: source.id, code, message: error instanceof Error ? error.message : String(error) });
      nextState.sources[source.id] = {
        ...sourceState,
        observedCommit: resolved?.commit ?? sourceState.observedCommit ?? null,
        checkedCommit: previousCheckedCommit,
        status: code === "rate-limited" ? "rate-limited" : "failed",
        attempts,
        nextRetryRun: runCounter + Math.min(3, attempts),
        lastError: error instanceof Error ? error.message : String(error),
        lastCheckedRun: runCounter,
        configFingerprint: configHash,
        engineVersion: ENGINE_VERSION,
        parserVersion: PARSER_VERSION,
        scannerVersion: SCANNER_VERSION,
        skills: nextStateSkills
      };
      reports.push({
        sourceId: source.id,
        status: code === "rate-limited" ? "rate-limited" : "temporarily-unavailable",
        error: error.message
      });
      continue;
    }

    const allSkillPaths = tree
      .filter((entry) => entry.type === "blob" && entry.path.endsWith("/SKILL.md"))
      .map((entry) => entry.path.slice(0, -"/SKILL.md".length))
      .filter((sourcePath) => isPathAllowed(source, sourcePath));
    const catalogPaths = new Set(
      catalog.skills
        .filter((entry) => identityKey(entry).startsWith(`${sourceId}:`))
        .map((entry) => entry.source.path)
    );
    const relevantPaths = allSkillPaths.filter((sourcePath) =>
      catalogPaths.has(sourcePath) ? source.discovery.includeUpdates !== false : source.discovery.includeNew !== false
    );
    const pendingPaths = force
      ? relevantPaths
      : relevantPaths.filter((sourcePath) =>
          skillNeedsCheck({
            sourceId,
            sourcePath,
            stateSkill: nextStateSkills[sourcePath],
            cataloged: existingBySourceKey.get(`${sourceId}:${sourcePath}`),
            candidateRevisions,
            resolvedCommit: resolved.commit,
            configCurrent: sourceState.configFingerprint === configHash
          })
        );
    const selectedPaths = [...pendingPaths]
      .sort(
        (a, b) =>
          skillRank(nextStateSkills[a], catalogPaths.has(a), a) -
            skillRank(nextStateSkills[b], catalogPaths.has(b), b) ||
          (nextStateSkills[a]?.lastCheckedRun ?? 0) - (nextStateSkills[b]?.lastCheckedRun ?? 0) ||
          a.localeCompare(b, "en")
      )
      .slice(0, limits.maxSkills);

    let sourceCandidates = 0;
    let sourceBlocked = 0;
    let sourceTruncated = pendingPaths.length > selectedPaths.length;
    let lifecycleDeferred = false;
    const failedSkills = [];
    const deferredSkills = [];

    for (const sourcePath of selectedPaths) {
      if (candidates.length >= candidateLimit) {
        sourceTruncated = true;
        break;
      }
      const priorState = force ? null : nextStateSkills[sourcePath];
      if (priorState?.status === "failed" && (priorState.nextRetryRun || 0) > runCounter) {
        deferredSkills.push(sourcePath);
        continue;
      }
      const cataloged = existingBySourceKey.get(`${sourceId}:${sourcePath}`) || null;
      let quickHash;
      let licenseFingerprint;
      let fingerprint;
      try {
        quickHash = quickTreeFingerprint(tree, sourcePath);
        const licensePath = sourceLicensePath(source, sourcePath, tree);
        licenseFingerprint = await provider.getLicenseFingerprint({
          repository: source.repository,
          commit: resolved.commit,
          path: licensePath,
          limits
        });
        fingerprint = fingerprintFor(quickHash, licenseFingerprint, configHash);

        const hasCandidateForRevision = candidateRevisions.has(
          candidateRevisionKey(sourceId, sourcePath, resolved.commit)
        );
        const stateCanSkip =
          priorState?.status === "complete" &&
          priorState.fingerprint === fingerprint &&
          (cataloged
            ? cataloged.source.integrity?.contentId === priorState.contentId || hasCandidateForRevision
            : hasCandidateForRevision);
        if (stateCanSkip) {
          nextStateSkills[sourcePath] = {
            ...priorState,
            commit: resolved.commit,
            lastCheckedRun: runCounter
          };
          continue;
        }
        if (cataloged && source.discovery.includeUpdates === false) {
          nextStateSkills[sourcePath] = {
            ...(priorState || {}),
            status: "complete",
            commit: resolved.commit,
            quickHash,
            fingerprint,
            licenseFingerprint,
            lastCheckedRun: runCounter
          };
          continue;
        }
        if (!cataloged && source.discovery.includeNew === false) {
          nextStateSkills[sourcePath] = {
            ...(priorState || {}),
            status: "complete",
            commit: resolved.commit,
            quickHash,
            fingerprint,
            licenseFingerprint,
            lastCheckedRun: runCounter
          };
          continue;
        }

        const snapshot = await provider.readSnapshot({
          repository: source.repository,
          commit: resolved.commit,
          path: sourcePath,
          entryPoint: "SKILL.md",
          limits,
          licensePath: licenseFingerprint.path,
          licenseScope: licenseFingerprint.path?.startsWith(`${sourcePath}/`) ? "skill-directory" : "repository-root"
        });
        const frontmatter = extractFrontmatter(snapshot.entryPointText);
        const name = frontmatter.ok ? frontmatter.name : sourcePath.split("/").at(-1);
        const nameMatches = frontmatter.ok && validateNameMatchesDirectory(name, sourcePath);
        const frontmatterValid = frontmatter.ok && nameMatches;
        const existing = existingBySourceKey.get(`${sourceId}:${sourcePath}`) || null;
        const existingKeyMatches = existing && existing.source.path === sourcePath;
        const logicalId = existing?.id || `${source.catalog.publisher}/${source.catalog.sourceSlug}/${name}`;
        const blockers = [];
        const reasons = [];

        if (!frontmatterValid) {
          blockers.push("Agent Skills frontmatter validation failed.");
          reasons.push(...(frontmatter.errors || []));
        }
        if (!licenseFingerprint.exists) {
          blockers.push("No license file was detected; the candidate cannot be published as installable.");
        } else if (!licenseFingerprint.detectedSpdx) {
          blockers.push("License text could not be matched to a supported SPDX identifier.");
        }
        if (!existingKeyMatches && existingById.has(logicalId)) {
          blockers.push("Generated skill id collides with a different source identity.");
        }
        if (generatedIds.has(logicalId)) {
          blockers.push("Another discovered skill generated the same logical id.");
        }
        generatedIds.add(logicalId);

        const scan = scanSkill({
          entryPointText: snapshot.entryPointText,
          textFiles: snapshot.textFiles,
          coverage: snapshot.scanCoverage
        });
        if (hasBlockingFindings(scan.summary) && !blockers.includes("Automated static scan produced high-severity findings.")) {
          blockers.push("Automated static scan produced high-severity findings.");
        }
        if (scan.incomplete) {
          blockers.push("Automated static scan coverage is incomplete.");
        }

        const identity = buildIdentity({
          id: logicalId,
          repository: source.repository,
          sourcePath,
          commit: resolved.commit,
          contentId: snapshot.integrity.contentId,
          aliases: existing?.identity?.aliases || []
        });
        const licenseChanged = licenseChangedFor(existingKeyMatches ? existing : null, licenseFingerprint);
        const proposedSkill = buildProposedSkill({
          source,
          commit: resolved.commit,
          sourcePath,
          name,
          description: frontmatter.description || "",
          existing: existingKeyMatches ? existing : null,
          snapshot,
          frontmatterValid,
          licenseFingerprint,
          scan,
          identity,
          date,
          blockers,
          licenseChanged
        });
        proposedSkill.localMode = assessLocalMode(proposedSkill, localReviews);
        if (proposedSkill.category === null) {
          reasons.push("Category is not assigned; maintainer must select a valid category before promotion.");
        }

        const contentUnchanged =
          existingKeyMatches &&
          proposedSkill.source.integrity?.contentId === existing.source.integrity?.contentId;
        const securityChanged =
          existingKeyMatches && securityOutcomeChanged(existing.security, proposedSkill.security);
        if (contentUnchanged && !licenseChanged && !securityChanged) {
          nextStateSkills[sourcePath] = {
            status: "complete",
            commit: resolved.commit,
            quickHash,
            fingerprint,
            licenseFingerprint,
            contentId: snapshot.integrity.contentId,
            lastCheckedRun: runCounter
          };
          continue;
        }

        const securityStatusChange =
          existingKeyMatches &&
          contentUnchanged &&
          !licenseChanged &&
          securityChanged &&
          existing.status === "active" &&
          proposedSkill.security?.reviewStatus === "flagged";
        if (securityStatusChange) {
          const securitySkill = structuredClone(existing);
          securitySkill.status = "needs-review";
          securitySkill.statusNotes =
            "New automated security findings require maintainer review at the pinned content revision.";
          securitySkill.security = structuredClone(existing.security || proposedSkill.security);
          securitySkill.security.reviewStatus = proposedSkill.security.reviewStatus;
          securitySkill.security.structuralValidation = {
            ...structuredClone(proposedSkill.security.structuralValidation),
            commit: existing.source.commit
          };
          securitySkill.security.automatedScan = {
            ...structuredClone(proposedSkill.security.automatedScan),
            commit: existing.source.commit
          };
          securitySkill.security.knownConcerns = [
            ...new Set([
              ...(existing.security?.knownConcerns || []),
              ...(proposedSkill.security.knownConcerns || [])
            ])
          ];
          securitySkill.updatedAt = date;
          securitySkill.featured = false;
          candidates.push({
            candidateId: `metadata-correction:${logicalId}:${resolved.commit}:security-status`,
            kind: "metadata-correction",
            status: "pending",
            logicalId,
            sourceId,
            sourcePath,
            title: `Security review required: ${securitySkill.displayName || securitySkill.id}`,
            summary: `Automated security assessment changed for the pinned content at ${existing.source.commit.slice(0, 12)}...; downgrade to needs-review for maintainer review.`,
            publisher: source.publisher,
            source: {
              repository: source.repository,
              ref: source.ref,
              commit: resolved.commit,
              path: sourcePath,
              entryPoint: "SKILL.md"
            },
            fromRevision: existing.source.commit,
            toRevision: resolved.commit,
            proposedSkill: securitySkill,
            changes: {
              filesAdded: [],
              filesRemoved: [],
              filesModified: [],
              licenseChanged: false,
              dependenciesChanged: false,
              lifecycleChanged: true
            },
            evidence: {
              reason: "New automated security findings require review without publishing changed content.",
              securityStatus: true,
              observedRevision: resolved.commit,
              lastValidRevision: existing.source.commit,
              contentId: existing.source.integrity?.contentId ?? null,
              securitySummary: proposedSkill.security.automatedScan.summary,
              scanCoverage: proposedSkill.security.automatedScan.coverage ?? null
            },
            observation: { runId: runCounter, observedAt: date, observedCommit: resolved.commit },
            blockers: [],
            reasons: [
              "The pinned content is unchanged; only the published status is downgraded to needs-review."
            ],
            createdAt: date,
            updatedAt: date,
            approvedAt: null,
            reviewNotes: null
          });
          candidateRevisions.add(candidateRevisionKey(sourceId, sourcePath, resolved.commit));
          nextStateSkills[sourcePath] = {
            status: "security-status",
            commit: resolved.commit,
            quickHash,
            fingerprint,
            licenseFingerprint,
            contentId: snapshot.integrity.contentId,
            lastCheckedRun: runCounter
          };
          sourceCandidates += 1;
          continue;
        }

        const diff = compareFileSets(existingKeyMatches ? existing : null, snapshot);
        const dependencyFiles = [...diff.added, ...diff.removed, ...diff.modified.map((entry) => entry.path)].filter(
          (path) => DEPENDENCY_FILES.test(path)
        );
        const dependencyChanged = dependencyFiles.length > 0;
        const kind = !existingKeyMatches
          ? "new-skill"
          : licenseChanged
            ? "license-change"
            : securityChanged
              ? "metadata-correction"
              : dependencyChanged
                ? "dependency-change"
                : "update";
        if (securityChanged) {
          reasons.push("Security scan, structural validation or review outcome changed for the pinned content.");
        }
        const candidateId = candidateIdFor({
          kind,
          logicalId,
          fromRevision: existing?.source?.commit ?? null,
          toRevision: resolved.commit,
          sourcePath
        });
        const supersedes = [];
        let revisionRelation = "unknown";
        if (provider.compareRevisions) {
          const priorCandidates = existingCandidates.filter(
            (candidate) =>
              candidate.logicalId === logicalId &&
              candidate.candidateId !== candidateId &&
              (candidate.status === "pending" || candidate.status === "blocked")
          );
          for (const prior of priorCandidates) {
            const relation = await provider.compareRevisions(
              source.repository,
              prior.toRevision,
              resolved.commit,
              limits
            );
            if (relation.relation === "newer" || relation.relation === "same") {
              supersedes.push(prior.candidateId);
              revisionRelation = relation.relation;
            } else if (relation.relation === "older" || relation.relation === "divergent") {
              revisionRelation = relation.relation;
            }
          }
        }
        const localError = localIssue(proposedSkill, localReviews);
        if (localError) blockers.push(localError);
        const status = blockers.length > 0 ? "blocked" : "pending";
        candidates.push({
          candidateId,
          kind,
          status,
          logicalId,
          sourceId,
          sourcePath,
          title: existingKeyMatches ? `Update ${logicalId}` : `New skill: ${proposedSkill.displayName}`,
          summary: existingKeyMatches
            ? `Revision ${existing.source.commit.slice(0, 12)}... -> ${resolved.commit.slice(0, 12)}... with ${diff.added.length + diff.removed.length + diff.modified.length} file change(s)${licenseChanged ? " and a license change" : ""}.`
            : `Discovered ${proposedSkill.displayName} at ${resolved.commit.slice(0, 12)}...`,
          publisher: source.publisher,
          source: {
            repository: source.repository,
            ref: source.ref,
            commit: resolved.commit,
            path: sourcePath,
            entryPoint: "SKILL.md"
          },
          fromRevision: existing?.source?.commit ?? null,
          toRevision: resolved.commit,
          proposedSkill,
          changes: {
            filesAdded: diff.added.map((entry) => entry.path),
            filesRemoved: diff.removed.map((entry) => entry.path),
            filesModified: diff.modified.map((entry) => entry.path),
            licenseChanged,
            dependenciesChanged: dependencyChanged,
            lifecycleChanged: false
          },
          evidence: {
            entryPointUrl: `https://raw.githubusercontent.com/${repositoryPathFromUrl(source.repository)}/${resolved.commit}/${sourcePath}/SKILL.md`,
            licenseUrl: proposedSkill.license.url,
            treeHash: snapshot.integrity.contentId,
            fileCount: snapshot.integrity.fileCount,
            totalBytes: snapshot.integrity.totalBytes,
            frontmatter: {
              valid: frontmatterValid,
              name,
              descriptionLength: frontmatter.description ? frontmatter.description.length : 0
            },
            licenseFingerprint,
            licenseDetection: snapshot.licenseDetection,
            securitySummary: scan.summary,
            securityChanged,
            scanCoverage: scan.coverage,
            scanScopeCount: scan.scope.length,
            dependencyFiles
          },
          observation: {
            runId: runCounter,
            observedAt: date,
            observedCommit: resolved.commit
          },
          revisionRelation,
          supersedes,
          blockers,
          reasons,
          createdAt: date,
          updatedAt: date,
          approvedAt: null,
          reviewNotes: null
        });
        nextStateSkills[sourcePath] = {
          status: "complete",
          commit: resolved.commit,
          quickHash,
          fingerprint,
          licenseFingerprint,
          contentId: snapshot.integrity.contentId,
          lastCheckedRun: runCounter
        };
        sourceCandidates += 1;
        if (status === "blocked") sourceBlocked += 1;
      } catch (error) {
        const code = error instanceof UpstreamError ? error.code : "error";
        const message = error instanceof Error ? error.message : String(error);
        failedSkills.push({ sourcePath, code, message });
        errors.push({ sourceId: source.id, sourcePath, code, message });
        const attempts = (priorState?.attempts || 0) + 1;
        nextStateSkills[sourcePath] = {
          ...(priorState || {}),
          status: "failed",
          commit: resolved.commit,
          attempts,
          nextRetryRun: runCounter + Math.min(3, attempts),
          lastError: message,
          lastCheckedRun: runCounter,
          ...(quickHash ? { quickHash } : {}),
          ...(licenseFingerprint ? { licenseFingerprint } : {}),
          ...(fingerprint ? { fingerprint } : {})
        };
      }
    }

    // A missing path is only a candidate when the tree was fetched completely and the path is absent.
    if (failedSkills.length === 0 && !sourceTruncated) {
      for (const skill of catalog.skills.filter((entry) => identityKey(entry).startsWith(`${sourceId}:`))) {
        if (allSkillPaths.includes(skill.source.path)) continue;
        const hasCandidateForRevision = candidateRevisions.has(
          candidateRevisionKey(sourceId, skill.source.path, resolved.commit)
        );
        if (hasCandidateForRevision) {
          nextStateSkills[skill.source.path] = {
            ...(nextStateSkills[skill.source.path] || {}),
            status: "missing",
            commit: resolved.commit,
            lastCheckedRun: runCounter
          };
          continue;
        }
        if (candidates.length >= candidateLimit) {
          lifecycleDeferred = true;
          sourceTruncated = true;
          break;
        }
        const candidateId = candidateIdFor({
          kind: "broken-source",
          logicalId: skill.id,
          fromRevision: skill.source.commit,
          toRevision: resolved.commit,
          sourcePath: skill.source.path
        });
        candidates.push({
          candidateId,
          kind: "broken-source",
          status: "pending",
          logicalId: skill.id,
          sourceId,
          sourcePath: skill.source.path,
          title: `Missing source path: ${skill.id}`,
          summary: `The pinned path was not present in a successfully fetched tree at ${resolved.commit.slice(0, 12)}....`,
          publisher: skill.publisher,
          source: { repository: source.repository, ref: source.ref, commit: resolved.commit, path: skill.source.path, entryPoint: "SKILL.md" },
          fromRevision: skill.source.commit,
          toRevision: resolved.commit,
          proposedSkill: { ...structuredClone(skill), status: "needs-review", statusNotes: "Source path is missing at the latest tree; verify a move or removal." },
          changes: { filesAdded: [], filesRemoved: [], filesModified: [], licenseChanged: false, dependenciesChanged: false, lifecycleChanged: true },
          evidence: {
            reason: "Path missing from repository tree; no network failure occurred.",
            observedRevision: resolved.commit,
            lastValidRevision: skill.source.commit,
            contentId: skill.source.integrity?.contentId ?? null
          },
          observation: { runId: runCounter, observedAt: date, observedCommit: resolved.commit },
          blockers: [],
          reasons: ["Review whether the skill moved or was removed. Do not deprecate automatically."],
          createdAt: date,
          updatedAt: date,
          approvedAt: null,
          reviewNotes: null
        });
        candidateRevisions.add(candidateRevisionKey(sourceId, skill.source.path, resolved.commit));
        nextStateSkills[skill.source.path] = {
          ...(nextStateSkills[skill.source.path] || {}),
          status: "missing",
          commit: resolved.commit,
          lastCheckedRun: runCounter
        };
      }
    }

    const sourceComplete =
      failedSkills.length === 0 &&
      deferredSkills.length === 0 &&
      !sourceTruncated &&
      !lifecycleDeferred;
    const keepPaths = new Set([...relevantPaths, ...catalogPaths]);
    for (const sourcePath of Object.keys(nextStateSkills)) {
      if (!keepPaths.has(sourcePath)) delete nextStateSkills[sourcePath];
    }
    nextState.sources[source.id] = {
      observedCommit: resolved.commit,
      checkedCommit: sourceComplete ? resolved.commit : previousCheckedCommit,
      status: sourceComplete ? "complete" : sourceTruncated ? "truncated" : "partial",
      attempts: sourceComplete ? 0 : (sourceState.attempts || 0) + 1,
      nextRetryRun: sourceComplete ? null : sourceState.nextRetryRun ?? null,
      lastError: failedSkills[0]?.message ?? null,
      lastCheckedRun: runCounter,
      configFingerprint: configHash,
      engineVersion: ENGINE_VERSION,
      parserVersion: PARSER_VERSION,
      scannerVersion: SCANNER_VERSION,
      skills: nextStateSkills
    };
    reports.push({
      sourceId: source.id,
      status: sourceComplete ? "checked" : sourceTruncated ? "truncated" : "partial",
      observedCommit: resolved.commit,
      checkedCommit: nextState.sources[source.id].checkedCommit,
      skills: selectedPaths.length,
      totalSkills: relevantPaths.length,
      candidates: sourceCandidates,
      blocked: sourceBlocked,
      failedSkills: failedSkills.length,
      deferredSkills: deferredSkills.length
    });
  }

  const summary = summarizeRun({ reports, errors, candidates, candidateLimit });
  const report = renderReport({ date, reports, candidates, errors, summary, candidateLimit });
  return { candidates, report, state: nextState, reports, errors, summary };
}

function summarizeRun({ reports, errors, candidates, candidateLimit }) {
  const rateLimited = errors.some((error) => error.code === "rate-limited") || reports.some((report) => report.status === "rate-limited");
  const failed = errors.some((error) => !["rate-limited"].includes(error.code)) || reports.some((report) => report.status === "temporarily-unavailable");
  const partial = reports.some((report) => ["partial", "truncated"].includes(report.status));
  const status = rateLimited ? "rate-limited" : failed ? "failed" : partial ? "partial" : "completed";
  return {
    status,
    candidateLimit,
    candidates: candidates.length,
    blocked: candidates.filter((candidate) => candidate.status === "blocked").length,
    pending: candidates.filter((candidate) => candidate.status === "pending").length,
    errors: errors.length,
    sources: reports.length,
    unchanged: reports.filter((report) => report.status === "unchanged").length,
    truncated: reports.filter((report) => report.status === "truncated").length
  };
}

function renderReport({ date, reports, candidates, errors, summary, candidateLimit }) {
  const lines = [
    `# Discovery Report - ${date}`,
    "",
    `Run status: **${summary.status}**. Candidate limit: ${candidateLimit}. Candidates are review artifacts and are not installable.`,
    "",
    "## Sources",
    "",
    "| Source | Status | Observed commit | Checked commit | Skills | Total | Candidates | Blocked | Failed |",
    "| --- | --- | --- | --- | ---: | ---: | ---: | ---: | ---: |"
  ];
  for (const report of reports) {
    lines.push(
      `| ${report.sourceId} | ${report.status} | ${report.observedCommit?.slice(0, 12) || "-"} | ${report.checkedCommit?.slice(0, 12) || "-"} | ${report.skills ?? "-"} | ${report.totalSkills ?? "-"} | ${report.candidates ?? "-"} | ${report.blocked ?? "-"} | ${report.failedSkills ?? "-"} |`
    );
  }
  lines.push("", "## Candidates", "");
  if (candidates.length === 0) {
    lines.push("No candidates were generated in this run.");
  } else {
    lines.push("| Candidate | Kind | Status | License | Findings (H/C) |");
    lines.push("| --- | --- | --- | --- | --- |");
    for (const candidate of candidates) {
      lines.push(
        `| ${candidate.title} | ${candidate.kind} | ${candidate.status} | ${candidate.proposedSkill.license.detectedSpdx || "unknown"} | ${candidate.evidence.securitySummary?.high ?? 0}/${candidate.evidence.securitySummary?.critical ?? 0} |`
      );
    }
  }
  if (errors.length > 0) {
    lines.push("", "## Errors", "");
    for (const error of errors) {
      lines.push(`- ${error.sourceId}${error.sourcePath ? ` (${error.sourcePath})` : ""}: ${error.message}`);
    }
  }
  lines.push(
    "",
    "## Review",
    "",
    "- `pending` candidates may be reviewed and promoted with `npm run candidate:promote -- --candidate <id> --write`.",
    "- `blocked` candidates must resolve their blockers first.",
    "- Discovery never changes a published revision or deletes an installed skill.",
    "- Failed or partial sources are retried; they are never treated as successful checks."
  );
  return `${lines.join("\n")}\n`;
}

export { ENGINE_VERSION, PARSER_VERSION, SCANNER_VERSION, STATE_VERSION };
