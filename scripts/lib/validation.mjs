import { channelErrors } from "./channels.mjs";
import { localIssue, reviewErrors } from "./local-mode.mjs";
import fs from "node:fs";
import path from "node:path";
import Ajv2020 from "ajv/dist/2020.js";
import addFormats from "ajv-formats";
import {
  ROOT,
  DATA_FILES,
  SCHEMA_FILES,
  JSON_FORMAT_FILES,
  loadDocuments,
  readJson,
  normalizeDocuments,
  canonicalJson
} from "./repository.mjs";
import { treeHash, sha256Hex } from "./manifest.mjs";
import { sourceIdFromRepository } from "./identity.mjs";
import { validateDiscoverySources } from "./discovery-sources.mjs";
import { validateCandidateFile } from "./candidates.mjs";

const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;
const SHA40_PATTERN = /^[a-f0-9]{40}$/;
const SHA256_PATTERN = /^sha256:[a-f0-9]{64}$/;
const SLUG_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const AGENT_STATUS = new Set(["compatible", "verified", "incompatible", "unknown"]);

export function issue(code, file, message, pointer = null, hint = null) {
  return {
    severity: "error",
    code,
    file,
    pointer,
    message,
    ...(hint ? { hint } : {})
  };
}

function isNonEmptyString(value) {
  return typeof value === "string" && value.trim().length > 0;
}

function isDate(value) {
  return typeof value === "string" && DATE_PATTERN.test(value);
}

function isHttps(value) {
  return typeof value === "string" && value.startsWith("https://");
}

function uniqueValues(values) {
  return new Set(values).size === values.length;
}

function byId(a, b) {
  return a.localeCompare(b, "en");
}

function byManifestPath(a, b) {
  return Buffer.compare(Buffer.from(a.path, "utf8"), Buffer.from(b.path, "utf8"));
}

export function loadSchemas(root = ROOT) {
  const schemas = {};
  const issues = [];
  for (const [key, relativePath] of Object.entries(SCHEMA_FILES)) {
    try {
      const { data } = readJson(root, relativePath);
      schemas[key] = data;
    } catch (error) {
      issues.push(issue("schema.invalid", relativePath, error instanceof Error ? error.message : String(error)));
    }
  }
  return { schemas, issues };
}

export function createAjv(schemas) {
  const ajv = new Ajv2020({
    allErrors: true,
    strict: true,
    strictTypes: false,
    allowUnionTypes: true,
    validateFormats: true
  });
  addFormats(ajv);
  for (const schema of Object.values(schemas)) {
    if (schema.$id && !ajv.getSchema(schema.$id)) ajv.addSchema(schema);
  }
  return ajv;
}

export function validateSchemaDocuments(schemas, documents) {
  const issues = [];
  let ajv;
  try {
    ajv = createAjv(schemas);
  } catch (error) {
    return [issue("schema.compile", "schemas", error instanceof Error ? error.message : String(error))];
  }

  for (const [key, file] of Object.entries(DATA_FILES)) {
    const data = documents[key];
    if (data === undefined) continue;
    const schema = schemas[key];
    if (!schema) continue;
    const validate = ajv.getSchema(schema.$id) || ajv.compile(schema);
    if (validate(data)) continue;
    for (const error of validate.errors || []) {
      issues.push(
        issue(
          "schema.validation",
          file,
          `${error.instancePath || "/"} ${error.message}`,
          error.instancePath || "/",
          error.keyword ? `schema keyword: ${error.keyword}` : null
        )
      );
    }
  }
  return issues;
}

function validateCatalogDocument(catalog, documents, packageVersion) {
  const issues = [];
  const file = DATA_FILES.catalog;
  const skillIds = new Set();
  const sourceIdentities = new Set();
  const publishers = new Map();
  const categoryIds = new Set((documents.categories?.categories || []).map((category) => category.id));

  if (catalog.id !== "rtl-terminal-skills") {
    issues.push(issue("catalog.id", file, "Catalog id must remain rtl-terminal-skills."));
  }
  let featuredCount = 0;
  for (const skill of catalog.skills || []) {
    const pointer = `/skills/${skill.id}`;
    const localError = localIssue(skill, documents.localReviews, skill.status === "active");
    if (localError) issues.push(issue("skill.localMode", file, localError, pointer));
    if (skillIds.has(skill.id)) {
      issues.push(issue("skill.id.duplicate", file, `Duplicate skill id: ${skill.id}`, pointer));
    }
    skillIds.add(skill.id);

    const idParts = skill.id.split("/");
    if (idParts[0] !== skill.publisher.id) {
      issues.push(
        issue(
          "skill.id.publisher",
          file,
          `Skill id must start with publisher id "${skill.publisher.id}".`,
          pointer
        )
      );
    }
    if (!skill.id.endsWith(`/${skill.name}`)) {
      issues.push(issue("skill.id.name", file, "Skill id must end with the Agent Skills name.", pointer));
    }
    if (skill.source.path.split("/").at(-1) !== skill.name) {
      issues.push(
        issue(
          "skill.name.path",
          file,
          `Skill name "${skill.name}" must match the final source path segment.`,
          pointer
        )
      );
    }

    const existingPublisher = publishers.get(skill.publisher.id);
    if (existingPublisher) {
      if (existingPublisher.name !== skill.publisher.name || existingPublisher.url !== skill.publisher.url) {
        issues.push(
          issue("publisher.inconsistent", file, `Publisher ${skill.publisher.id} has inconsistent metadata.`, pointer)
        );
      }
    } else {
      publishers.set(skill.publisher.id, skill.publisher);
    }

    if (!categoryIds.has(skill.category)) {
      issues.push(issue("skill.category.missing", file, `Unknown category: ${skill.category}`, pointer));
    }

    if (!uniqueValues(skill.tags || [])) {
      issues.push(issue("skill.tags.duplicate", file, "Skill tags must be unique.", pointer));
    }
    if (!uniqueValues(skill.compatibility?.agents?.map((agent) => agent.id) || [])) {
      issues.push(issue("skill.agents.duplicate", file, "Compatibility agent ids must be unique.", pointer));
    }
    if (!uniqueValues(skill.compatibility?.environments?.map((env) => env.id) || [])) {
      issues.push(issue("skill.environments.duplicate", file, "Environment ids must be unique.", pointer));
    }

    const source = skill.source;
    if (source.type === "git" && (!source.ref || !source.commit)) {
      issues.push(issue("skill.source.unpinned", file, "Git sources must declare a ref and a commit.", pointer));
    }
    if (!source.commit || !SHA40_PATTERN.test(source.commit)) {
      issues.push(
        issue("skill.source.commit", file, "Published skills must pin a 40-character commit SHA.", pointer)
      );
    }
    if (!source.contentHash || !SHA256_PATTERN.test(source.contentHash)) {
      issues.push(issue("skill.source.hash", file, "Published skills must pin a sha256 content hash.", pointer));
    }
    if (source.contentHashScope !== "entryPoint") {
      issues.push(
        issue(
          "skill.source.hashScope",
          file,
          "contentHashScope must be entryPoint for the initial schema; tree hashing is not implemented.",
          pointer
        )
      );
    }
    if (source.provider === "github" && !source.repository.startsWith("https://github.com/")) {
      issues.push(issue("skill.source.provider", file, "GitHub providers require github.com URLs.", pointer));
    }

    const expectedDocumentation = `${source.repository}/tree/${source.commit}/${source.path}`;
    if (skill.documentationUrl !== expectedDocumentation) {
      issues.push(
        issue(
          "skill.documentation.url",
          file,
          `documentationUrl must be pinned to the resolved commit: ${expectedDocumentation}`,
          pointer
        )
      );
    }

    if (skill.license.status !== "declared") {
      issues.push(
        issue("skill.license.undeclared", file, "Published skills must declare an upstream license.", pointer)
      );
    }
    if (skill.license.status === "declared") {
      if (!skill.license.spdx || !skill.license.url || !skill.license.path || !isNonEmptyString(skill.license.notes)) {
        issues.push(
          issue("skill.license.incomplete", file, "Declared licenses require spdx, path, url and notes.", pointer)
        );
      }
    } else if (skill.license.spdx !== null) {
      issues.push(issue("skill.license.spdx", file, "Non-declared licenses must use spdx: null.", pointer));
    }
    if (source.licensePath !== skill.license.path) {
      issues.push(issue("skill.license.path", file, "source.licensePath and license.path must match.", pointer));
    }
    if (skill.license.status === "declared" && skill.license.path && source.commit) {
      const expectedLicense = `${source.repository}/blob/${source.commit}/${skill.license.path}`;
      if (skill.license.url !== expectedLicense) {
        issues.push(
          issue(
            "skill.license.url",
            file,
            `License URL must point at the resolved commit: ${expectedLicense}`,
            pointer
          )
        );
      }
    }
    if (skill.license.verificationStatus === "matched") {
      if (
        !skill.license.detectedSpdx ||
        !skill.license.evidenceHash ||
        !skill.license.verifiedAt ||
        skill.license.verifiedCommit !== source.commit
      ) {
        issues.push(
          issue(
            "skill.license.verification",
            file,
            "Matched license evidence requires detectedSpdx, evidenceHash, verifiedAt and the pinned commit.",
            pointer
          )
        );
      }
    }
    if (skill.license.verificationStatus === "mismatch") {
      if (skill.status === "active" && skill.security.reviewStatus !== "flagged") {
        issues.push(
          issue(
            "skill.license.mismatch",
            file,
            "A license mismatch must be flagged before an active skill can be published.",
            pointer
          )
        );
      }
      if (!(skill.security.knownConcerns || []).some((value) => /licen[cs]e/i.test(value))) {
        issues.push(
          issue("skill.license.concern", file, "License mismatches must be recorded in knownConcerns.", pointer)
        );
      }
    }
    if (skill.status === "active" && skill.license.status === "declared" && skill.license.verificationStatus !== "matched") {
      issues.push(
        issue(
          "skill.license.notVerified",
          file,
          "Active skills require license text verification against the pinned revision.",
          pointer
        )
      );
    }

    if (skill.identity) {
      const expectedSourceId = sourceIdFromRepository(source.repository);
      if (skill.identity.logicalId !== skill.id || skill.identity.catalogEntryId !== skill.id) {
        issues.push(
          issue("skill.identity.id", file, "identity logicalId and catalogEntryId must match the skill id.", pointer)
        );
      }
      if (skill.identity.sourceId !== expectedSourceId) {
        issues.push(
          issue("skill.identity.source", file, `identity.sourceId must be ${expectedSourceId}.`, pointer)
        );
      }
      if (skill.identity.sourcePath !== source.path) {
        issues.push(
          issue("skill.identity.path", file, "identity.sourcePath must match source.path.", pointer)
        );
      }
      if (!uniqueValues(skill.identity.aliases || [])) {
        issues.push(issue("skill.identity.aliases", file, "identity.aliases must be unique.", pointer));
      }
    }

    if (source.integrity) {
      const integrity = source.integrity;
      if (integrity.entryPointHash !== source.contentHash) {
        issues.push(
          issue(
            "skill.integrity.entryPoint",
            file,
            "integrity.entryPointHash must equal source.contentHash.",
            pointer
          )
        );
      }
      const manifest = integrity.manifest || [];
      const sorted = [...manifest].sort(byManifestPath);
      if (!manifest.every((entry, index) => entry.path === sorted[index]?.path)) {
        issues.push(issue("skill.integrity.order", file, "Integrity manifest must be sorted by path.", pointer));
      }
      try {
        const computed = treeHash(manifest);
        if (computed !== integrity.contentId) {
          issues.push(issue("skill.integrity.contentId", file, "integrity.contentId does not match the manifest.", pointer));
        }
      } catch (error) {
        issues.push(
          issue(
            "skill.integrity.manifest",
            file,
            `Integrity manifest is invalid: ${error instanceof Error ? error.message : String(error)}`,
            pointer
          )
        );
      }
      const fileCount = manifest.length;
      const totalBytes = manifest.reduce((sum, entry) => sum + entry.size, 0);
      const symlinkCount = manifest.filter((entry) => entry.type === "symlink").length;
      const submoduleCount = manifest.filter((entry) => entry.type === "submodule").length;
      if (integrity.fileCount !== fileCount) {
        issues.push(issue("skill.integrity.fileCount", file, "integrity.fileCount does not match the manifest.", pointer));
      }
      if (integrity.totalBytes !== totalBytes) {
        issues.push(issue("skill.integrity.totalBytes", file, "integrity.totalBytes does not match the manifest.", pointer));
      }
      if (integrity.symlinkCount !== symlinkCount || integrity.submoduleCount !== submoduleCount) {
        issues.push(issue("skill.integrity.counts", file, "Integrity symlink/submodule counts do not match.", pointer));
      }
      if (!manifest.some((entry) => entry.path === source.entryPoint)) {
        issues.push(issue("skill.integrity.entryPointPath", file, "Integrity manifest omits the entry point.", pointer));
      }
    }

    if (skill.status === "moved") {
      if (!skill.replacementUrl && (skill.previousLocations || []).length === 0) {
        issues.push(
          issue("skill.status.moved", file, "Moved skills need a replacementUrl or previousLocations.", pointer)
        );
      }
    }

    if (skill.status !== "active") {
      if (!isNonEmptyString(skill.statusNotes)) {
        issues.push(issue("skill.status.notes", file, "Non-active skills must explain their status.", pointer));
      }
      if (skill.featured) {
        issues.push(issue("skill.status.featured", file, "Only active skills may be featured.", pointer));
      }
    }
    if (skill.featured) featuredCount += 1;

    if (skill.addedAt > skill.updatedAt) {
      issues.push(issue("skill.dates", file, "addedAt must not be after updatedAt.", pointer));
    }
    if (skill.updatedAt > catalog.updatedAt) {
      issues.push(issue("skill.dates.catalog", file, "Skill updatedAt is after catalog.updatedAt.", pointer));
    }

    const identity = `${source.repository}#${source.commit}:${source.path}`;
    if (sourceIdentities.has(identity)) {
      issues.push(issue("skill.source.duplicate", file, `Duplicate source identity: ${identity}`, pointer));
    }
    sourceIdentities.add(identity);

    if (skill.compatibility.frontmatterValid === false) {
      const concernText = (skill.security.knownConcerns || []).join(" ") + " " + (skill.compatibility.notes || "");
      if (!/frontmatter/i.test(concernText)) {
        issues.push(
          issue(
            "skill.compatibility.frontmatter",
            file,
            "Invalid frontmatter must be explained in knownConcerns or compatibility.notes.",
            pointer
          )
        );
      }
    }

    for (const agent of skill.compatibility.agents || []) {
      if (!AGENT_STATUS.has(agent.status)) {
        issues.push(issue("skill.agent.status", file, `Unknown agent status: ${agent.status}`, pointer));
      }
      if (agent.status === "verified") {
        if (!agent.verifiedAt || !agent.environment || !agent.evidenceUrl) {
          issues.push(
            issue(
              "skill.agent.verified",
              file,
              "Verified agent compatibility requires verifiedAt, environment and evidenceUrl.",
              pointer
            )
          );
        }
      } else if (agent.verifiedAt) {
        issues.push(
          issue("skill.agent.unverified", file, "verifiedAt is only valid with status verified.", pointer)
        );
      }
      if (agent.status === "incompatible" && !isNonEmptyString(agent.notes)) {
        issues.push(issue("skill.agent.notes", file, "Incompatible agents require notes.", pointer));
      }
    }

    for (const env of skill.compatibility.environments || []) {
      if (env.status === "verified" && (!env.verifiedAt || !env.evidenceUrl)) {
        issues.push(
          issue(
            "skill.environment.verified",
            file,
            "Verified environment compatibility requires verifiedAt and evidenceUrl.",
            pointer
          )
        );
      }
    }

    const dependencies = skill.dependencies;
    if (dependencies.status === "audited" && dependencies.evidence.length === 0) {
      issues.push(issue("skill.dependencies.evidence", file, "Audited dependencies require evidence.", pointer));
    }
    if (dependencies.status === "unverified" && (dependencies.required.length || dependencies.optional.length)) {
      issues.push(
        issue(
          "skill.dependencies.unverified",
          file,
          "Unverified dependencies must not list partial dependency claims.",
          pointer
        )
      );
    }
    const dependencyIds = [...dependencies.required, ...dependencies.optional].map((dependency) => dependency.id);
    if (!uniqueValues(dependencyIds)) {
      issues.push(issue("skill.dependencies.duplicate", file, "Dependency ids must be unique.", pointer));
    }
    const requiredIds = new Set(dependencies.required.map((dependency) => dependency.id));
    for (const dependency of dependencies.optional) {
      if (requiredIds.has(dependency.id)) {
        issues.push(
          issue("skill.dependencies.overlap", file, `Dependency ${dependency.id} is both required and optional.`, pointer)
        );
      }
    }
    for (const dependency of [...dependencies.required, ...dependencies.optional]) {
      if (dependency.registryId !== null) {
        issues.push(
          issue(
            "skill.dependencies.registryId",
            file,
            "registryId must remain null until the RTL Terminal Tool Registry contract is verified.",
            pointer
          )
        );
      }
      if (dependency.id.startsWith("external-service/")) {
        const service = dependency.id.slice("external-service/".length);
        if (!skill.security.externalServices.includes(service)) {
          issues.push(
            issue(
              "skill.dependencies.service",
              file,
              `External service dependency ${service} must be listed in security.externalServices.`,
              pointer
            )
          );
        }
      }
    }
    if (dependencies.registryMapping === "mapped" && dependencyIds.length > 0) {
      if ([...dependencies.required, ...dependencies.optional].every((dependency) => dependency.registryId === null)) {
        issues.push(
          issue(
            "skill.dependencies.mapping",
            file,
            "registryMapping cannot be mapped while every registryId is null.",
            pointer
          )
        );
      }
    }

    const security = skill.security;
    if (security.reviewStatus === "not-reviewed") {
      if (security.reviewedCommit || security.reviewedAt) {
        issues.push(
          issue("skill.security.reviewed", file, "Not-reviewed skills must not claim a reviewed revision.", pointer)
        );
      }
      if (security.manualReview.status === "reviewed") {
        issues.push(
          issue("skill.security.manual", file, "Not-reviewed skills cannot claim a manual review.", pointer)
        );
      }
      if (security.automatedScan.status === "passed") {
        issues.push(
          issue("skill.security.scan", file, "Not-reviewed skills cannot claim a passed automated scan.", pointer)
        );
      }
    }
    if (security.reviewStatus === "reviewed") {
      if (security.reviewedCommit !== source.commit || !security.reviewedAt) {
        issues.push(
          issue(
            "skill.security.revision",
            file,
            "Reviewed status must be tied to the exact source commit and a review date.",
            pointer
          )
        );
      }
      if (security.manualReview.status !== "reviewed") {
        issues.push(issue("skill.security.manual", file, "Reviewed status requires a completed manual review.", pointer));
      }
    }
    if (security.reviewedCommit && security.reviewedCommit !== source.commit) {
      issues.push(
        issue("skill.security.stale", file, "reviewedCommit no longer matches the pinned source commit.", pointer)
      );
    }
    if (security.structuralValidation.status === "passed") {
      if (security.structuralValidation.commit !== source.commit || !security.structuralValidation.checkedAt) {
        issues.push(
          issue(
            "skill.security.structural",
            file,
            "Passed structural validation must reference the pinned commit and a check date.",
            pointer
          )
        );
      }
    }
    if (security.structuralValidation.status === "failed" && skill.status === "active") {
      issues.push(
        issue("skill.security.structuralFailed", file, "Structurally failed skills cannot be active.", pointer)
      );
    }
    if (security.containsScripts !== (security.scriptCount > 0)) {
      issues.push(
        issue("skill.security.scripts", file, "containsScripts must match scriptCount > 0.", pointer)
      );
    }
    if (security.containsScripts && !(security.knownConcerns || []).some((value) => /script/i.test(value))) {
      issues.push(
        issue(
          "skill.security.scriptsConcern",
          file,
          "Skills with scripts must record that scripts are unreviewed.",
          pointer
        )
      );
    }
    if (security.publisherVerification.status === "verified" && !security.publisherVerification.evidenceUrl) {
      issues.push(
        issue("skill.security.publisher", file, "Verified publishers require an evidence URL.", pointer)
      );
    }
    if (security.manualReview.status === "reviewed") {
      if (!security.manualReview.reviewer || !security.manualReview.reviewedAt || !security.manualReview.scope) {
        issues.push(
          issue("skill.security.manualFields", file, "Manual reviews require reviewer, date and scope.", pointer)
        );
      }
    }
    if (security.automatedScan.status === "passed") {
      if (!security.automatedScan.tool || !security.automatedScan.checkedAt || !security.automatedScan.reportUrl) {
        issues.push(
          issue("skill.security.scanFields", file, "Passed scans require tool, date and report URL.", pointer)
        );
      }
    }
    if (security.networkRequirements === "required" && security.externalServices.length === 0) {
      issues.push(
        issue(
          "skill.security.network",
          file,
          "Required network access must identify at least one external service or target.",
          pointer
        )
      );
    }
    if (security.elevatedPrivileges === "required" && security.knownConcerns.length === 0) {
      issues.push(
        issue("skill.security.privileges", file, "Required elevated permissions must be documented.", pointer)
      );
    }
    if (!uniqueValues(security.knownConcerns || [])) {
      issues.push(issue("skill.security.concerns", file, "knownConcerns must be unique.", pointer));
    }
    if (security.automatedScan.status === "completed" || security.automatedScan.status === "partial") {
      const scan = security.automatedScan;
      const partial = scan.status === "partial";
      if (scan.commit !== source.commit || !scan.checkedAt || !scan.tool) {
        issues.push(
          issue(
            "skill.security.scanRevision",
            file,
            "Automated scans require the pinned commit, tool and check date.",
            pointer
          )
        );
      }
      if (!Array.isArray(scan.scope) || scan.scope.length === 0 || !scan.summary) {
        issues.push(
          issue(
            "skill.security.scanScope",
            file,
            "Automated scans require a content scope and finding summary.",
            pointer
          )
        );
      } else {
        const expectedCounts = { info: 0, low: 0, medium: 0, high: 0, critical: 0 };
        for (const finding of scan.findings || []) {
          if (finding.severity in expectedCounts) expectedCounts[finding.severity] += 1;
        }
        for (const severity of Object.keys(expectedCounts)) {
          if (scan.summary[severity] !== expectedCounts[severity]) {
            issues.push(
              issue(
                "skill.security.scanSummary",
                file,
                `Scan summary ${severity} count does not match findings.`,
                pointer
              )
            );
            break;
          }
        }
        if ((scan.summary.high || 0) + (scan.summary.critical || 0) > 0) {
          if (security.reviewStatus !== "flagged") {
            issues.push(
              issue(
                "skill.security.scanFlagged",
                file,
                "High or critical automated findings require reviewStatus flagged.",
                pointer
              )
            );
          }
          if (security.knownConcerns.length === 0) {
            issues.push(
              issue(
                "skill.security.scanConcern",
                file,
                "High or critical automated findings require a known concern.",
                pointer
              )
            );
          }
        }
      }
      if (partial && security.reviewStatus !== "flagged") {
        issues.push(
          issue("skill.security.partialFlagged", file, "Incomplete automated scans must be flagged for review.", pointer)
        );
      }
      if (scan.coverage) {
        if (scan.coverage.complete === scan.coverage.incomplete) {
          issues.push(
            issue("skill.security.coverageFlags", file, "Scan coverage complete and incomplete flags are inconsistent.", pointer)
          );
        }
        if (partial !== Boolean(scan.coverage.incomplete)) {
          issues.push(
            issue("skill.security.coverageStatus", file, "Scan status must match coverage.incomplete.", pointer)
          );
        }
        if (scan.coverage.scannedFiles !== scan.scannedFiles) {
          issues.push(
            issue("skill.security.coverageCount", file, "Coverage scannedFiles must match scannedFiles.", pointer)
          );
        }
        if (scan.coverage.eligibleFiles < scan.coverage.scannedFiles) {
          issues.push(
            issue("skill.security.coverageEligible", file, "Coverage eligibleFiles cannot be smaller than scannedFiles.", pointer)
          );
        }
      } else if (partial) {
        issues.push(
          issue("skill.security.coverageMissing", file, "Incomplete automated scans require coverage metadata.", pointer)
        );
      }
    }
    if (security.reviewStatus === "metadata-checked" && security.structuralValidation.status !== "passed") {
      issues.push(
        issue(
          "skill.security.metadata",
          file,
          "metadata-checked requires passed structural validation.",
          pointer
        )
      );
    }
    if (security.reviewStatus === "flagged" && security.knownConcerns.length === 0) {
      issues.push(issue("skill.security.flagged", file, "Flagged skills require a known concern.", pointer));
    }
  }

  if (featuredCount > 8) {
    issues.push(issue("catalog.featured", file, "At most 8 skills may be featured in schema version 1."));
  }

  return issues;
}

function validateCategoriesDocument(categories, documents) {
  const issues = [];
  const file = DATA_FILES.categories;
  const ids = new Set();
  const orders = new Set();
  const names = new Set();
  const aliases = new Set();

  for (const category of categories.categories || []) {
    if (ids.has(category.id)) issues.push(issue("category.id.duplicate", file, `Duplicate category id: ${category.id}`));
    if (orders.has(category.order)) {
      issues.push(issue("category.order.duplicate", file, `Duplicate category order: ${category.order}`));
    }
    if (names.has(category.name)) {
      issues.push(issue("category.name.duplicate", file, `Duplicate category name: ${category.name}`));
    }
    ids.add(category.id);
    orders.add(category.order);
    names.add(category.name);
    for (const alias of category.aliases || []) {
      if (aliases.has(alias)) issues.push(issue("category.alias.duplicate", file, `Duplicate alias: ${alias}`));
      aliases.add(alias);
    }
  }

  for (const alias of aliases) {
    if (ids.has(alias)) {
      issues.push(issue("category.alias.collision", file, `Alias ${alias} collides with a category id.`));
    }
  }

  const ordered = [...(categories.categories || [])].sort((a, b) => a.order - b.order);
  if (!ordered.every((category, index) => category.id === categories.categories[index]?.id)) {
    issues.push(issue("category.order", file, "Categories must be sorted by order.", null, "Run npm run normalize."));
  }

  for (const category of categories.categories || []) {
    const used = (documents.catalog?.skills || []).some((skill) => skill.category === category.id);
    if (!used) {
      // Reserved categories are allowed; this is intentionally not an error.
    }
  }

  return issues;
}

function validateSourcesDocument(sources) {
  const issues = [];
  const file = DATA_FILES.sources;
  const ids = new Set();
  const priorities = new Set();
  let defaultEnabled = 0;

  for (const source of sources.sources || []) {
    if (ids.has(source.id)) issues.push(issue("source.id.duplicate", file, `Duplicate source id: ${source.id}`));
    if (priorities.has(source.priority)) {
      issues.push(issue("source.priority.duplicate", file, `Duplicate source priority: ${source.priority}`));
    }
    ids.add(source.id);
    priorities.add(source.priority);

    if (source.defaultEnabled) {
      defaultEnabled += 1;
      if (source.id !== "rtl-terminal-skills") {
        issues.push(
          issue("source.default.external", file, "External sources must not be enabled by default.", `/sources/${source.id}`)
        );
      }
    }

    const mapping = {
      native: "rtl-terminal-catalog-v2",
      "json-adapter": "custom-json",
      "markdown-adapter": "markdown-awesome-list",
      "plugin-marketplace-adapter": "claude-plugin-marketplace"
    };
    if (mapping[source.providerType] && mapping[source.providerType] !== source.catalogFormat) {
      issues.push(
        issue(
          "source.format",
          file,
          `Provider type ${source.providerType} requires catalogFormat ${mapping[source.providerType]}.`,
          `/sources/${source.id}`
        )
      );
    }
    if (source.catalogFormat === "custom-json" && !source.catalogUrl) {
      issues.push(issue("source.catalogUrl", file, "JSON adapters require a verified catalogUrl.", `/sources/${source.id}`));
    }
    if (source.catalogFormat === "unknown" && source.catalogUrl !== null) {
      issues.push(
        issue("source.catalogUrl.unknown", file, "Unknown catalog formats must use catalogUrl: null.", `/sources/${source.id}`)
      );
    }
    if (source.license.status === "declared" && (!source.license.spdx || !source.license.url)) {
      issues.push(issue("source.license", file, "Declared source licenses require spdx and url.", `/sources/${source.id}`));
    }
    if (source.capabilities) {
      if (source.usableAs === "native" && (!source.capabilities.canResolveInstall || !source.capabilities.hasPinnedRevisions)) {
        issues.push(
          issue(
            "source.capabilities.native",
            file,
            "Native sources must support install resolution and pinned revisions.",
            `/sources/${source.id}`
          )
        );
      }
      if (["discovery-only", "reference-only", "unsupported"].includes(source.usableAs) && source.capabilities.canResolveInstall) {
        issues.push(
          issue(
            "source.capabilities.install",
            file,
            "Discovery/reference/unsupported sources cannot claim install resolution.",
            `/sources/${source.id}`
          )
        );
      }
    }
    if (source.catalogFormat === "unknown" && source.usableAs !== "unsupported") {
      issues.push(
        issue("source.usableAs", file, "Unknown catalog formats must be marked unsupported.", `/sources/${source.id}`)
      );
    }

    if (source.verification.status === "verified") {
      if (
        !source.catalogUrl ||
        source.verification.httpStatus !== 200 ||
        !source.verification.checkedAt ||
        !source.verification.commit
      ) {
        issues.push(
          issue(
            "source.verification",
            file,
            "Verified sources require catalogUrl, HTTP 200, checkedAt and a commit.",
            `/sources/${source.id}`
          )
        );
      }
    }
    if (source.verification.status === "self" && !source.catalogUrl) {
      issues.push(issue("source.self.url", file, "The self source requires a catalogUrl.", `/sources/${source.id}`));
    }
    if (source.verification.status === "unverified" && !isNonEmptyString(source.verification.notes)) {
      issues.push(
        issue("source.unverified.notes", file, "Unverified sources must explain why.", `/sources/${source.id}`)
      );
    }
  }

  if (defaultEnabled !== 1) {
    issues.push(issue("source.default.count", file, "Exactly one source must be enabled by default."));
  }
  if (!ids.has("rtl-terminal-skills")) {
    issues.push(issue("source.self.missing", file, "The native rtl-terminal-skills source is required."));
  }

  const sorted = [...(sources.sources || [])].sort((a, b) => a.priority - b.priority);
  if (!sorted.every((source, index) => source.id === sources.sources[index]?.id)) {
    issues.push(issue("source.order", file, "Sources must be sorted by priority.", null, "Run npm run normalize."));
  }

  return issues;
}

function validatePacksDocument(packs, documents) {
  const issues = [];
  const file = DATA_FILES.packs;
  const ids = new Set();
  const orders = new Set();
  const categoryIds = new Set((documents.categories?.categories || []).map((category) => category.id));
  const skills = new Map((documents.catalog?.skills || []).map((skill) => [skill.id, skill]));

  for (const pack of packs.packs || []) {
    const pointer = `/packs/${pack.id}`;
    if (ids.has(pack.id)) issues.push(issue("pack.id.duplicate", file, `Duplicate pack id: ${pack.id}`, pointer));
    if (orders.has(pack.order)) issues.push(issue("pack.order.duplicate", file, `Duplicate pack order: ${pack.order}`, pointer));
    ids.add(pack.id);
    orders.add(pack.order);
    if (!categoryIds.has(pack.category)) {
      issues.push(issue("pack.category", file, `Unknown category: ${pack.category}`, pointer));
    }
    for (const skillId of pack.skills || []) {
      const skill = skills.get(skillId);
      if (!skill) {
        issues.push(issue("pack.skill.missing", file, `Pack references unknown skill: ${skillId}`, pointer));
        continue;
      }
      if (skill.status !== "active") {
        issues.push(issue("pack.skill.deprecated", file, `Pack includes non-active skill: ${skillId}`, pointer));
      }
      if (skill.compatibility.frontmatterValid === false) {
        issues.push(
          issue("pack.skill.frontmatter", file, `Pack includes a skill with invalid frontmatter: ${skillId}`, pointer)
        );
      }
    }
  }

  const sorted = [...(packs.packs || [])].sort((a, b) => a.order - b.order);
  if (!sorted.every((pack, index) => pack.id === packs.packs[index]?.id)) {
    issues.push(issue("pack.order", file, "Packs must be sorted by order.", null, "Run npm run normalize."));
  }

  return issues;
}

function validateSharedDates(documents) {
  const issues = [];
  const catalogDate = documents.catalog?.updatedAt;
  if (!isDate(catalogDate)) {
    issues.push(issue("date.catalog", DATA_FILES.catalog, "catalog.updatedAt must be an ISO date."));
    return issues;
  }
  const dates = [
    [DATA_FILES.categories, documents.categories?.updatedAt],
    [DATA_FILES.sources, documents.sources?.updatedAt],
    [DATA_FILES.packs, documents.packs?.updatedAt]
  ];
  for (const [file, value] of dates) {
    if (!isDate(value)) {
      issues.push(issue("date.invalid", file, "updatedAt must be an ISO date."));
      continue;
    }
    if (value > catalogDate) {
      issues.push(issue("date.catalog", file, "updatedAt must not be after catalog.updatedAt."));
    }
  }
  return issues;
}

function validateDiscoveryDocument(discovery, documents) {
  const issues = [];
  const file = DATA_FILES.discoverySources;
  issues.push(...validateDiscoverySources(discovery).map((message) => issue("discovery.config", file, message)));
  const enabled = (discovery.sources || []).filter((source) => source.discovery?.enabled);
  if (enabled.length === 0) {
    issues.push(issue("discovery.enabled", file, "At least one discovery source must be enabled."));
  }
  const repositories = new Set();
  for (const source of discovery.sources || []) {
    if (repositories.has(source.repository)) {
      issues.push(issue("discovery.repository.duplicate", file, `Duplicate discovery repository: ${source.repository}`));
    }
    repositories.add(source.repository);
    if (source.discovery?.enabled && !documents.catalog) {
      issues.push(issue("discovery.catalog", file, "Discovery requires a catalog."));
    }
  }
  return issues;
}

function validateCandidatesDocument(candidateFile, documents) {
  const issues = [];
  const file = DATA_FILES.candidates;
  issues.push(...validateCandidateFile(candidateFile).map((message) => issue("candidate.validation", file, message)));
  const catalogSkills = new Map((documents.catalog?.skills || []).map((skill) => [skill.id, skill]));
  for (const candidate of candidateFile.candidates || []) {
    const pointer = `/candidates/${candidate.candidateId}`;
    const proposed = candidate.proposedSkill;
    if (proposed) {
      const pending = candidate.status === "pending" && proposed.status === "active";
      const error = localIssue(proposed, documents.localReviews, pending);
      if (error) issues.push(issue("candidate.localMode", file, error, pointer));
    }
    if (candidate.sourceId !== sourceIdFromRepository(candidate.source?.repository)) {
      issues.push(issue("candidate.sourceId", file, "candidate.sourceId does not match the source repository.", pointer));
    }
    if (candidate.logicalId !== candidate.proposedSkill?.id) {
      issues.push(issue("candidate.logicalId", file, "candidate.logicalId must match proposedSkill.id.", pointer));
    }
    if (candidate.source?.commit !== candidate.toRevision) {
      issues.push(issue("candidate.revision", file, "candidate.source.commit must match toRevision.", pointer));
    }
    if (candidate.source?.path !== candidate.sourcePath) {
      issues.push(issue("candidate.path", file, "candidate.source.path must match sourcePath.", pointer));
    }
    const lifecycleCandidate =
      candidate.kind === "broken-source" ||
      candidate.kind === "deprecation" ||
      candidate.proposedSkill?.status !== "active";
    const proposedRevision = candidate.proposedSkill?.source?.commit;
    const allowedRevisions = lifecycleCandidate
      ? [candidate.fromRevision, candidate.toRevision]
      : [candidate.toRevision];
    if (!allowedRevisions.includes(proposedRevision)) {
      issues.push(
        issue(
          "candidate.proposedRevision",
          file,
          lifecycleCandidate
            ? "proposedSkill source commit must match the last valid or target revision."
            : "proposedSkill source commit must match toRevision.",
          pointer
        )
      );
    }
    if (candidate.status === "approved" && !catalogSkills.has(candidate.logicalId)) {
      // An approved candidate may be waiting for a promotion PR; it must not be treated as catalog data.
    }
  }
  return issues;
}

function validateSnapshotDocument(snapshot, documents, options = {}) {
  const issues = [];
  const file = DATA_FILES.snapshot;
  const catalog = documents.catalog;
  if (!catalog) return issues;

  if (snapshot.catalogId !== catalog.id) {
    issues.push(issue("snapshot.catalogId", file, "Snapshot catalogId does not match catalog.id."));
  }
  if (snapshot.catalogVersion !== catalog.catalogVersion || snapshot.snapshotVersion !== catalog.catalogVersion) {
    issues.push(issue("snapshot.version", file, "Snapshot version does not match catalogVersion."));
  }
  if (snapshot.catalogUpdatedAt !== catalog.updatedAt) {
    issues.push(issue("snapshot.date", file, "Snapshot catalogUpdatedAt does not match catalog.updatedAt."));
  }
  if (snapshot.base) {
    if (snapshot.base.repository !== catalog.repository) {
      issues.push(issue("snapshot.base.repository", file, "Snapshot base repository must match catalog.repository."));
    }
    if (snapshot.base.kind === "branch" && (snapshot.base.ref === null || snapshot.base.commit !== null)) {
      issues.push(issue("snapshot.base.branch", file, "Branch snapshots require a ref and a null commit."));
    }
    if (["commit", "release"].includes(snapshot.base.kind) && !snapshot.base.commit) {
      issues.push(issue("snapshot.base.commit", file, "Commit/release snapshots require a commit SHA."));
    }
  }

  const expectedPaths = [
    DATA_FILES.catalog,
    DATA_FILES.categories,
    DATA_FILES.sources,
    DATA_FILES.packs,
    ...Object.values(SCHEMA_FILES)
  ].sort((a, b) => a.localeCompare(b, "en"));
  const actualPaths = (snapshot.files || []).map((entry) => entry.path);
  const sortedActual = [...actualPaths].sort((a, b) => a.localeCompare(b, "en"));
  if (!actualPaths.every((value, index) => value === sortedActual[index])) {
    issues.push(issue("snapshot.order", file, "Snapshot files must be sorted by path."));
  }
  if (new Set(actualPaths).size !== actualPaths.length) {
    issues.push(issue("snapshot.duplicate", file, "Snapshot file paths must be unique."));
  }
  if (actualPaths.length !== expectedPaths.length || !expectedPaths.every((path) => actualPaths.includes(path))) {
    issues.push(
      issue(
        "snapshot.files",
        file,
        "Snapshot must contain exactly the catalog data files and schemas.",
        null,
        `Expected: ${expectedPaths.join(", ")}`
      )
    );
  }

  const computedContentId = `sha256:${sha256Hex(
    (snapshot.files || []).map((entry) => `${entry.path}\t${entry.sha256}\n`).join("")
  )}`;
  if (snapshot.contentId !== computedContentId) {
    issues.push(issue("snapshot.contentId", file, "Snapshot contentId does not match the file list."));
  }

  if (options.root) {
    for (const entry of snapshot.files || []) {
      try {
        const buffer = fs.readFileSync(path.join(options.root, entry.path));
        if (buffer.byteLength !== entry.bytes) {
          issues.push(issue("snapshot.bytes", file, `Snapshot byte count is stale for ${entry.path}.`));
        }
        const digest = `sha256:${sha256Hex(buffer)}`;
        if (digest !== entry.sha256) {
          issues.push(issue("snapshot.hash", file, `Snapshot hash is stale for ${entry.path}.`));
        }
      } catch {
        issues.push(issue("snapshot.missing", file, `Snapshot file is missing: ${entry.path}`));
      }
    }
  }

  return issues;
}

function validateFormatting(root, documents) {
  const issues = [];
  for (const relativePath of JSON_FORMAT_FILES) {
    let text;
    try {
      text = fs.readFileSync(path.join(root, relativePath), "utf8");
    } catch {
      continue;
    }
    if (text.charCodeAt(0) === 0xfeff) {
      issues.push(issue("format.bom", relativePath, "JSON files must be UTF-8 without a BOM."));
    }
    if (text.includes("\r\n")) {
      issues.push(issue("format.crlf", relativePath, "JSON files must use LF line endings."));
    }
    if (!text.endsWith("\n")) {
      issues.push(issue("format.newline", relativePath, "JSON files must end with a newline."));
    }
  }

  for (const [key, relativePath] of Object.entries(DATA_FILES)) {
    const data = documents[key];
    if (!data) continue;
    let text;
    try {
      text = fs.readFileSync(path.join(root, relativePath), "utf8");
    } catch {
      continue;
    }
    const expected = canonicalJson(normalizeDocuments(documents)[key]);
    if (text !== expected) {
      issues.push(
        issue(
          "format.deterministic",
          relativePath,
          "File ordering or formatting is not deterministic.",
          null,
          "Run npm run normalize and commit the result."
        )
      );
    }
  }
  return issues;
}

export function validateDocuments(documents, schemas, options = {}) {
  const issues = [...validateSchemaDocuments(schemas, documents)];
  for (const message of reviewErrors(documents.localReviews)) {
    issues.push(issue("local.review", DATA_FILES.localReviews, message));
  }
  const catalog = documents.catalog;
  if (catalog) issues.push(...validateCatalogDocument(catalog, documents, options.packageVersion));
  if (documents.categories) issues.push(...validateCategoriesDocument(documents.categories, documents));
  if (documents.sources) issues.push(...validateSourcesDocument(documents.sources));
  if (documents.packs) issues.push(...validatePacksDocument(documents.packs, documents));
  if (documents.discoverySources) issues.push(...validateDiscoveryDocument(documents.discoverySources, documents));
  if (documents.candidates) issues.push(...validateCandidatesDocument(documents.candidates, documents));
  if (documents.snapshot) issues.push(...validateSnapshotDocument(documents.snapshot, documents, options));
  issues.push(...validateSharedDates(documents));
  return issues;
}

export function validateRepository(root = ROOT) {
  const issues = [];
  issues.push(...channelErrors(root).map((message) => ({ severity: "error", code: "channel.publication", file: "catalog-channel.json", message })));
  const { documents, issues: loadIssues } = loadDocuments(root);
  issues.push(...loadIssues);
  const { schemas, issues: schemaIssues } = loadSchemas(root);
  issues.push(...schemaIssues);

  let packageVersion = null;
  try {
    const pkg = readJson(root, "package.json").data;
    packageVersion = pkg.version;
    if (!/^\d+\.\d+\.\d+/.test(pkg.version || "")) {
      issues.push(issue("package.version", "package.json", "package.json version must be semver."));
    }
  } catch {
    issues.push(issue("package.invalid", "package.json", "package.json is missing or invalid."));
  }

  const hasAllDocuments = Object.keys(DATA_FILES).every((key) => documents[key] !== undefined);
  if (hasAllDocuments) {
    issues.push(...validateDocuments(documents, schemas, { packageVersion, root }));
    issues.push(...validateFormatting(root, documents));
  }

  const errors = issues.filter((entry) => entry.severity === "error");
  const skills = documents.catalog?.skills || [];
  const stats = {
    skills: skills.length,
    activeSkills: skills.filter((skill) => skill.status === "active").length,
    deprecatedSkills: skills.filter((skill) => skill.status === "deprecated").length,
    featuredSkills: skills.filter((skill) => skill.featured).length,
    skillScripts: skills.filter((skill) => skill.security?.containsScripts).length,
    categories: documents.categories?.categories?.length || 0,
    sources: documents.sources?.sources?.length || 0,
    packs: documents.packs?.packs?.length || 0,
    discoverySources: documents.discoverySources?.sources?.length || 0,
    enabledDiscoverySources:
      documents.discoverySources?.sources?.filter((source) => source.discovery?.enabled).length || 0,
    candidates: documents.candidates?.candidates?.length || 0,
    pendingCandidates:
      documents.candidates?.candidates?.filter((candidate) => candidate.status === "pending").length || 0,
    verifiedAgentCompatibility: skills.reduce(
      (count, skill) =>
        count + (skill.compatibility?.agents || []).filter((agent) => agent.status === "verified").length,
      0
    )
  };

  return { ok: errors.length === 0, errors, stats, documents };
}
