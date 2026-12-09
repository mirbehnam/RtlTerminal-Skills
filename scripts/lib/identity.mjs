const GITHUB_REPOSITORY = /^https:\/\/github\.com\/([A-Za-z0-9_.-]+)\/([A-Za-z0-9_.-]+?)(?:\.git)?\/?$/;

export function sourceIdFromRepository(repository) {
  const match = String(repository || "").match(GITHUB_REPOSITORY);
  if (match) return `github:${match[1].toLowerCase()}/${match[2].toLowerCase()}`;
  return `git:${String(repository || "").toLowerCase()}`;
}

export function repositorySlug(repository) {
  const match = String(repository || "").match(GITHUB_REPOSITORY);
  return match ? match[2].toLowerCase() : null;
}

export function buildCatalogEntryIdentity(skill) {
  const sourceId = sourceIdFromRepository(skill.source?.repository);
  return {
    logicalId: skill.id,
    catalogEntryId: skill.id,
    sourceId,
    sourcePath: skill.source?.path ?? null,
    aliases: []
  };
}

export function buildIdentity({ id, repository, sourcePath, commit = null, contentId = null, aliases = [] }) {
  return {
    logicalId: id,
    catalogEntryId: id,
    sourceId: sourceIdFromRepository(repository),
    sourcePath,
    revisionId: commit,
    contentId,
    aliases: [...aliases].sort()
  };
}

export function identityKey(skill) {
  const sourceId = skill.identity?.sourceId || sourceIdFromRepository(skill.source?.repository);
  const sourcePath = skill.identity?.sourcePath || skill.source?.path;
  return `${sourceId}:${sourcePath}`;
}

export function installedIdentity(skill) {
  return {
    sourceId: skill.identity?.sourceId || sourceIdFromRepository(skill.source?.repository),
    logicalId: skill.identity?.logicalId || skill.id,
    revisionId: skill.source?.commit ?? null,
    contentId: skill.source?.integrity?.contentId ?? null
  };
}

export function buildInstalledId({ sourceId, logicalId, revisionId }) {
  return `${sourceId}#${logicalId}@${revisionId}`;
}

export function validateIdentityShape(identity) {
  const errors = [];
  if (!identity || typeof identity !== "object") return ["identity must be an object."];
  for (const field of ["logicalId", "catalogEntryId", "sourceId", "sourcePath"]) {
    if (typeof identity[field] !== "string" || identity[field].length === 0) {
      errors.push(`identity.${field} must be a non-empty string.`);
    }
  }
  if (!identity.sourceId?.startsWith("github:") && !identity.sourceId?.startsWith("git:")) {
    errors.push("identity.sourceId must use a github: or git: prefix.");
  }
  if (identity.aliases !== undefined && !Array.isArray(identity.aliases)) {
    errors.push("identity.aliases must be an array.");
  }
  return errors;
}

export function dedupeCatalog(skills) {
  const byKey = new Map();
  const duplicates = [];
  for (const skill of skills) {
    const key = identityKey(skill);
    if (byKey.has(key)) duplicates.push({ key, first: byKey.get(key).id, second: skill.id });
    else byKey.set(key, skill);
  }
  return { byKey, duplicates };
}

export { GITHUB_REPOSITORY };
