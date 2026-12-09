const RESERVED = /^(CON|PRN|AUX|NUL|COM[1-9]|LPT[1-9])(\..*)?$/i;

export function windowsPathIssues(entries) {
  const issues = [];
  const seen = new Map();
  for (const entry of entries) {
    const segments = entry.path.split("/");
    for (const segment of segments) {
      if (/[<>:"|?*]/.test(segment)) {
        issues.push(`${entry.path}: contains a Windows-reserved character.`);
      }
      if (/[. ]$/.test(segment)) {
        issues.push(`${entry.path}: segment ends with a dot or space (invalid on Windows).`);
      }
      if (RESERVED.test(segment)) {
        issues.push(`${entry.path}: uses reserved Windows name "${segment}".`);
      }
      if (segment.length === 0) issues.push(`${entry.path}: empty path segment.`);
    }
    const key = entry.path.toLowerCase();
    if (seen.has(key)) {
      issues.push(`${entry.path}: case-insensitive collision with ${seen.get(key)}.`);
    } else {
      seen.set(key, entry.path);
    }
  }
  return [...new Set(issues)];
}
