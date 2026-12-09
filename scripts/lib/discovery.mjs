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
  UpstreamError
} from "./skill-source.mjs";
import { extractFrontmatter, validateNameMatchesDirectory } from "./frontmatter.mjs";
import { verifyLicenseText, detectLicense } from "./license.mjs";
import { scanSkill, hasBlockingFindings } from "./security-scan.mjs";
import { compareManifests } from "./manifest.mjs";
import { buildIdentity, sourceIdFromRepository, identityKey } from "./identity.mjs";
import { candidateIdFor } from "./candidates.mjs";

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

function findingFiles(scan) {
  return [...new Set((scan.findings || []).map((finding) => finding.file))];
}

function licenseUrl(repository, commit, licensePath) {
  return licensePath ? `${repository}/blob/${commit}/${licensePath}` : null;
}

function buildProposedSkill({
  source,
  commit,
  sourcePath,
  name,
  description,
  existing,
  snapshot,
  frontmatter,
  frontmatterValid,
  license,
  scan,
  identity,
  date,
  blockers
}) {
  const scriptCount = snapshot.integrity.manifest.filter(
    (entry) => entry.path.startsWith("scripts/") || entry.mode === "100755"
  ).length;
  const detected = snapshot.licenseDetection?.detectedSpdx ?? null;
  const licensePath = snapshot.license?.path ?? existing?.license?.path ?? null;
  const changedLicense = Boolean(existing?.license?.spdx && detected && existing.license.spdx !== detected);
  const concerns = [];
  if (scriptCount > 0) concerns.push("Bundled scripts have not been manually security-reviewed.");
  if (hasBlockingFindings(scan.summary)) {
    concerns.push("Automated static scan found high-severity patterns; manual review is required.");
  }
  if (!licensePath) concerns.push("No license file was detected at the pinned revision.");
  if (!frontmatterValid) concerns.push("Agent Skills frontmatter validation failed.");

  const reviewStatus = hasBlockingFindings(scan.summary) || !licensePath || !frontmatterValid ? "flagged" : "metadata-checked";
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
      spdx: changedLicense ? detected : existing?.license?.spdx ?? detected,
      status: licensePath ? "declared" : "not-declared",
      path: licensePath,
      url: licenseUrl(source.repository, commit, licensePath),
      notes: licensePath
        ? "License text was read and matched by the discovery pipeline; legal review is still required."
        : "No license file was detected at the pinned revision.",
      verificationStatus: detected ? (existing?.license?.spdx && !changedLicense ? "matched" : existing?.license?.spdx ? "mismatch" : "matched") : "unknown",
      detectedSpdx: detected,
      evidenceHash: snapshot.license ? verifyLicenseText({ declaredSpdx: detected, text: snapshot.license.text }).evidenceHash : null,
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
        status: "completed",
        tool: "rtl-skills-static-scan/1",
        checkedAt: date,
        reportUrl: null,
        commit,
        scope: scan.scope,
        scannedFiles: scan.scannedFiles,
        scannedBytes: scan.scannedBytes,
        findings: scan.findings,
        summary: scan.summary,
        rulesVersion: scan.rulesVersion
      },
      reviewedCommit: null,
      reviewedAt: null,
      containsScripts: scriptCount > 0,
      scriptCount,
      networkRequirements: "unknown",
      elevatedPrivileges: "unknown",
      externalServices: [],
      knownConcerns: concerns
    },
    status: "active",
    statusNotes,
    replacementUrl: existing?.replacementUrl ?? null,
    previousLocations: existing?.previousLocations || [],
    featured: false,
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
  if (source.license?.scope === "skill-directory") {
    const candidates = tree
      .filter((entry) => entry.path.startsWith(`${sourcePath}/`))
      .map((entry) => entry.path.slice(sourcePath.length + 1))
      .filter((relative) => /^(LICENSE|LICENCE|COPYING)(\..*)?$/i.test(relative));
    return candidates.length > 0 ? `${sourcePath}/${candidates[0]}` : null;
  }
  if (source.license?.path) {
    const direct = tree.find((entry) => entry.path === source.license.path);
    if (direct) return source.license.path;
  }
  const root = tree.find((entry) => /^(LICENSE|LICENCE|COPYING)(\..*)?$/i.test(entry.path));
  return root?.path ?? null;
}

export async function runDiscovery({
  sourcesDocument,
  catalog,
  existingCandidates = [],
  state = { schemaVersion: 1, sources: {} },
  provider,
  date,
  sourceFilter = null,
  maxCandidates = null,
  categoryIds = new Set(),
  force = false
}) {
  const policy = sourcesDocument.policy;
  const candidateLimit = maxCandidates ?? policy.maxCandidatesPerRun;
  const candidates = [];
  const reports = [];
  const errors = [];
  const nextState = {
    schemaVersion: 1,
    sources: { ...(state.sources || {}) }
  };
  const existingBySourceKey = new Map(catalog.skills.map((skill) => [identityKey(skill), skill]));
  const existingById = new Map(catalog.skills.map((skill) => [skill.id, skill]));
  const generatedIds = new Set();

  const enabledSources = sourcesDocument.sources
    .filter((source) => source.discovery?.enabled)
    .filter((source) => !sourceFilter || source.id === sourceFilter)
    .slice(0, policy.maxSourcesPerRun);

  for (const source of enabledSources) {
    if (candidates.length >= candidateLimit) {
      reports.push({ sourceId: source.id, status: "truncated", reason: "Candidate limit reached." });
      break;
    }
    const limits = effectiveLimits(source, policy);
    const sourceId = sourceIdFromRepository(source.repository);
    const stateSource = nextState.sources[source.id] || { skills: {} };
    const nextStateSkills = { ...(stateSource.skills || {}) };
    let resolved;
    let tree;
    try {
      resolved = await provider.resolveRef(source);
      if (!force && stateSource.commit === resolved.commit) {
        reports.push({ sourceId: source.id, status: "unchanged", commit: resolved.commit, candidates: 0 });
        nextState.sources[source.id] = { commit: resolved.commit, skills: nextStateSkills };
        continue;
      }
      tree = await provider.getTree(source, resolved.commit);
    } catch (error) {
      const code = error instanceof UpstreamError ? error.code : "error";
      errors.push({ sourceId: source.id, code, message: error instanceof Error ? error.message : String(error) });
      reports.push({ sourceId: source.id, status: code === "rate-limited" ? "rate-limited" : "temporarily-unavailable", error: error.message });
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
    const skills = [...allSkillPaths]
      .sort((a, b) => Number(catalogPaths.has(b)) - Number(catalogPaths.has(a)) || a.localeCompare(b, "en"))
      .slice(0, limits.maxSkills);

    const seenPaths = new Set();
    let sourceCandidates = 0;
    let sourceBlocked = 0;
    let sourceTruncated = false;

    for (const sourcePath of skills) {
      if (candidates.length >= candidateLimit) break;
      seenPaths.add(sourcePath);
      const quickHash = quickTreeFingerprint(tree, sourcePath);
      const priorState = force ? null : nextStateSkills[sourcePath];
      const cataloged = existingBySourceKey.get(`${sourceId}:${sourcePath}`) || null;
      if (cataloged && cataloged.source.commit === resolved.commit) {
        nextStateSkills[sourcePath] = { quickHash };
        continue;
      }
      if (cataloged && source.discovery.includeUpdates === false) {
        nextStateSkills[sourcePath] = { quickHash };
        continue;
      }
      if (!cataloged && source.discovery.includeNew === false) {
        nextStateSkills[sourcePath] = { quickHash };
        continue;
      }
      if (priorState?.quickHash === quickHash) {
        continue;
      }

      try {
        const licensePath = sourceLicensePath(source, sourcePath, tree);
        const snapshot = await provider.readSnapshot({
          repository: source.repository,
          commit: resolved.commit,
          path: sourcePath,
          entryPoint: "SKILL.md",
          limits,
          licensePath,
          licenseScope: source.license?.scope === "skill-directory" ? "skill-directory" : "repository-root"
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
        if (!snapshot.license) {
          blockers.push("No license file was detected; the candidate cannot be published as installable.");
        } else if (!snapshot.licenseDetection?.detectedSpdx) {
          blockers.push("License text could not be matched to a supported SPDX identifier.");
        }
        if (!existingKeyMatches && existingById.has(logicalId)) {
          blockers.push("Generated skill id collides with a different source identity.");
        }
        if (generatedIds.has(logicalId)) {
          blockers.push("Another discovered skill generated the same logical id.");
        }
        generatedIds.add(logicalId);

        // Reuse the scan result instead of scanning twice.
        const scan = scanSkill({ entryPointText: snapshot.entryPointText, textFiles: snapshot.textFiles });
        if (hasBlockingFindings(scan.summary) && !blockers.includes("Automated static scan produced high-severity findings.")) {
          blockers.push("Automated static scan produced high-severity findings.");
        }

        const identity = buildIdentity({
          id: logicalId,
          repository: source.repository,
          sourcePath,
          commit: resolved.commit,
          contentId: snapshot.integrity.contentId,
          aliases: existing?.identity?.aliases || []
        });
        const proposedSkill = buildProposedSkill({
          source,
          commit: resolved.commit,
          sourcePath,
          name,
          description: frontmatter.description || "",
          existing: existingKeyMatches ? existing : null,
          snapshot,
          frontmatter,
          frontmatterValid,
          license: snapshot.license,
          scan,
          identity,
          date,
          blockers
        });
        if (proposedSkill.category === null) {
          reasons.push("Category is not assigned; maintainer must select a valid category before promotion.");
        }

        if (existingKeyMatches && proposedSkill.source.integrity?.contentId === existing.source.integrity?.contentId) {
          nextStateSkills[sourcePath] = { quickHash };
          continue;
        }

        const diff = compareFileSets(existingKeyMatches ? existing : null, snapshot);
        const dependencyFiles = [...diff.added, ...diff.removed, ...diff.modified.map((entry) => entry.path)].filter(
          (path) => DEPENDENCY_FILES.test(path)
        );
        const dependencyChanged = dependencyFiles.length > 0;
        const licenseChanged = Boolean(
          existing?.license?.spdx && proposedSkill.license.spdx && existing.license.spdx !== proposedSkill.license.spdx
        );
        const kind = !existingKeyMatches
          ? "new-skill"
          : licenseChanged
            ? "license-change"
            : dependencyChanged
              ? "dependency-change"
              : "update";
        const candidateId = candidateIdFor({
          kind,
          logicalId,
          fromRevision: existing?.source?.commit ?? null,
          toRevision: resolved.commit,
          sourcePath
        });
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
            ? `Revision ${existing.source.commit.slice(0, 12)}... -> ${resolved.commit.slice(0, 12)}... with ${diff.added.length + diff.removed.length + diff.modified.length} file change(s).`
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
            licenseDetection: snapshot.licenseDetection,
            securitySummary: scan.summary,
            scanScopeCount: scan.scope.length,
            dependencyFiles
          },
          blockers,
          reasons,
          createdAt: date,
          updatedAt: date,
          approvedAt: null,
          reviewNotes: null
        });
        nextStateSkills[sourcePath] = { quickHash, contentId: snapshot.integrity.contentId };
        sourceCandidates += 1;
        if (status === "blocked") sourceBlocked += 1;
        if (candidates.length >= candidateLimit) {
          sourceTruncated = true;
          break;
        }
      } catch (error) {
        const code = error instanceof UpstreamError ? error.code : "error";
        errors.push({ sourceId: source.id, sourcePath, code, message: error instanceof Error ? error.message : String(error) });
      }
    }

    // Existing cataloged skills that disappeared from a successfully fetched tree become review candidates.
    for (const skill of catalog.skills.filter((entry) => identityKey(entry).startsWith(`${sourceId}:`))) {
      if (allSkillPaths.includes(skill.source.path)) continue;
      if (candidates.length >= candidateLimit) break;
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
        evidence: { reason: "Path missing from repository tree; no network failure occurred." },
        blockers: [],
        reasons: ["Review whether the skill moved or was removed. Do not deprecate automatically."],
        createdAt: date,
        updatedAt: date,
        approvedAt: null,
        reviewNotes: null
      });
    }

    if (sourceTruncated) {
      reports.push({ sourceId: source.id, status: "truncated", reason: "Candidate limit reached." });
      continue;
    }
    nextState.sources[source.id] = { commit: resolved.commit, skills: nextStateSkills };
    reports.push({
      sourceId: source.id,
      status: "checked",
      commit: resolved.commit,
      skills: skills.length,
      candidates: sourceCandidates,
      blocked: sourceBlocked
    });
  }

  const report = renderReport({ date, reports, candidates, errors, candidateLimit });
  return { candidates, report, state: nextState, reports, errors };
}

function renderReport({ date, reports, candidates, errors, candidateLimit }) {
  const lines = [
    `# Discovery Report — ${date}`,
    "",
    `Candidate limit: ${candidateLimit}. Candidates are review artifacts and are not installable.`,
    "",
    "## Sources",
    "",
    "| Source | Status | Commit | Skills | Candidates | Blocked |",
    "| --- | --- | --- | ---: | ---: | ---: |"
  ];
  for (const report of reports) {
    lines.push(
      `| ${report.sourceId} | ${report.status} | ${report.commit?.slice(0, 12) || "—"} | ${report.skills ?? "—"} | ${report.candidates ?? "—"} | ${report.blocked ?? "—"} |`
    );
  }
  lines.push("", "## Candidates", "");
  if (candidates.length === 0) {
    lines.push("No candidates were generated.");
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
    "- Discovery never changes a published revision or deletes an installed skill."
  );
  return `${lines.join("\n")}\n`;
}
