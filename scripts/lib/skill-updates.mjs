// Read-only reference contract. Callers must validate the catalog/Snapshot first.
// `verification` is a fresh disk check result, never an inventory's display label.
export function planSkillUpdates(installed, catalog) {
  return installed.map(record => {
    const entry = catalog.skills.find(skill => skill.id === record.skillId);
    const sourceIdentity = entry && (entry.identity
      ? `${entry.identity.sourceId}:${entry.identity.sourcePath}`
      : `${entry.source.repository}:${entry.source.path}`);
    let status;
    if (!entry || sourceIdentity !== record.sourceIdentity) status = "unresolved";
    else if (entry.status !== "active" || !entry.localMode?.localOnly) status = "blocked";
    else if (record.verification !== "verified") status = "local-conflict";
    else if (entry.source.integrity.contentId !== record.contentId) status = "available";
    else if (entry.source.commit !== record.revision) status = "metadata-only";
    else status = "current";
    return {
      installationId: record.installationId, skillId: record.skillId, status,
      fromRevision: record.revision, fromContentId: record.contentId,
      toRevision: entry?.source.commit ?? null,
      toContentId: entry?.source.integrity.contentId ?? null,
      requiresConfirmation: status === "available" || status === "metadata-only",
      canReplaceFiles: status === "available"
    };
  });
}
