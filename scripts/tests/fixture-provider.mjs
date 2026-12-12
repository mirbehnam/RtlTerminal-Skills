import crypto from "node:crypto";
import { fileEntry, treeHash, sha256 } from "../lib/manifest.mjs";
import { detectLicense } from "../lib/license.mjs";

const DATE = "2026-12-09";

function treeEntry(path, content, mode = "100644") {
  const buffer = Buffer.from(content);
  const sha = crypto.createHash("sha1").update(`blob ${buffer.length}\0`).update(buffer).digest("hex");
  return { path, mode, type: "blob", size: buffer.length, sha };
}

function sourceConfig(overrides = {}) {
  return {
    id: "demo-official",
    name: "Demo Skills",
    publisher: { id: "demo", name: "Demo", url: "https://github.com/demo" },
    repository: "https://github.com/demo/skills",
    ref: "main",
    allowedPaths: ["skills"],
    excludePaths: [],
    catalog: { publisher: "demo", sourceSlug: "skills" },
    license: { scope: "skill-directory", path: "LICENSE.txt" },
    discovery: { enabled: true, includeNew: true, includeUpdates: true, maxSkills: 10 },
    limits: { timeoutMs: 5000, maxFiles: 20, maxFileBytes: 1024 * 1024, maxTotalBytes: 5 * 1024 * 1024, concurrency: 2 },
    priority: 10,
    ...overrides
  };
}

function sourcesDocument(source = sourceConfig()) {
  return {
    schemaVersion: 1,
    updatedAt: DATE,
    policy: {
      maxSourcesPerRun: 5,
      maxSkillsPerSource: 10,
      maxCandidatesPerRun: 10,
      maxFilesPerSource: 50,
      maxFileBytes: 1024 * 1024,
      maxTotalBytesPerSource: 5 * 1024 * 1024,
      timeoutMs: 5000,
      concurrency: 2,
      requireImmutableCommit: true,
      discoveryBranch: "automation/skill-discovery"
    },
    sources: [source]
  };
}

function makeSnapshot({ name = "demo-a", description = "A demo skill for discovery tests.", script = null, license = "Apache License\nVersion 2.0, January 2004", scanCoverage = null } = {}) {
  const skillText = `---\nname: ${name}\ndescription: ${description}\n---\n\nUse this skill carefully.\n`;
  const entries = [
    fileEntry("SKILL.md", "100644", Buffer.from(skillText)),
    fileEntry("LICENSE.txt", "100644", Buffer.from(license))
  ];
  if (script) entries.push(fileEntry("scripts/run.sh", "100755", Buffer.from(script)));
  const manifest = entries.sort((a, b) => a.path.localeCompare(b.path));
  const totalBytes = manifest.reduce((sum, entry) => sum + entry.size, 0);
  const textFiles = [
    { path: "SKILL.md", text: skillText },
    { path: "LICENSE.txt", text: license }
  ];
  if (script) textFiles.push({ path: "scripts/run.sh", text: script });
  return {
    entries: manifest,
    integrity: {
      algorithm: "sha256-tree-v1",
      scope: "skill-root",
      entryPointHash: sha256(Buffer.from(skillText)),
      contentId: treeHash(manifest),
      fileCount: manifest.length,
      totalBytes,
      symlinkCount: 0,
      submoduleCount: 0,
      manifest,
      externalPathReferences: []
    },
    entryPointText: skillText,
    entryPointBytes: Buffer.byteLength(skillText),
    textFiles,
    scanCoverage: scanCoverage || {
      totalFiles: manifest.length,
      eligibleFiles: textFiles.length,
      skippedFiles: 0,
      binaryFiles: 0,
      unsupportedFiles: 0,
      oversizedFiles: 0
    },
    license: { path: "skills/demo-a/LICENSE.txt", text: license },
    licenseDetection: detectLicense(license),
    totalBytes
  };
}

function makeProvider({ commit = "a".repeat(40), snapshot = makeSnapshot(), tree, name = "demo-a" } = {}) {
  const licenseText = snapshot.license.text;
  const licenseDetection = detectLicense(licenseText);
  const licenseFingerprint = {
    path: `skills/${name}/LICENSE.txt`,
    exists: true,
    evidenceHash: sha256(licenseText),
    detectedSpdx: licenseDetection.detectedSpdx,
    effectiveHash: sha256(
      JSON.stringify({
        path: `skills/${name}/LICENSE.txt`,
        evidenceHash: sha256(licenseText),
        detectedSpdx: licenseDetection.detectedSpdx
      })
    )
  };
  return {
    resolveRef: async () => ({ commit, date: "2026-12-09T00:00:00Z" }),
    getTree: async () => tree || [
      treeEntry(`skills/${name}/SKILL.md`, snapshot.entryPointText),
      treeEntry(`skills/${name}/LICENSE.txt`, licenseText)
    ],
    getLicenseFingerprint: async () => licenseFingerprint,
    compareRevisions: async () => ({ relation: "newer", ancestor: true, status: "ahead" }),
    readSnapshot: async () => snapshot
  };
}

export function demoReview(name, snapshot, commit = "a".repeat(40)) {
  return {
    id: "demo/skills/" + name, repository: "https://github.com/demo/skills",
    path: "skills/" + name, pins: { [commit]: snapshot.integrity.contentId },
    pricing: "free", localOnly: true, paidFallback: false, automaticTransmission: false,
    requiresAccount: false, requiresApiKey: false, capabilities: ["Edit local images"],
    dependencies: [], excluded: [], configuration: ["Use local files only."],
    files: ["skills/" + name + "/SKILL.md"], finding: "Reviewed the fixture instructions."
  };
}

export { DATE, treeEntry, sourceConfig, sourcesDocument, makeSnapshot, makeProvider };
