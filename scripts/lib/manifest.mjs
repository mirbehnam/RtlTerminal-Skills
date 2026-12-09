import crypto from "node:crypto";

const FILE_MODES = new Set(["100644", "100755"]);
const TREE_ALGORITHM = "sha256-tree-v1";

export function sha256Hex(input) {
  return crypto.createHash("sha256").update(input).digest("hex");
}

export function sha256(input) {
  return `sha256:${sha256Hex(input)}`;
}

function byteCompare(a, b) {
  return Buffer.compare(Buffer.from(a, "utf8"), Buffer.from(b, "utf8"));
}

export function assertSafeRelativePath(path) {
  if (typeof path !== "string" || path.length === 0 || path.length > 500) {
    throw new Error("Manifest path must be a non-empty string up to 500 characters.");
  }
  if (path.startsWith("/") || path.includes("\\") || path.includes("\0")) {
    throw new Error(`Unsafe manifest path: ${path}`);
  }
  if (path.split("/").some((part) => part === "" || part === "." || part === "..")) {
    throw new Error(`Unsafe manifest path segment: ${path}`);
  }
  if (/[\t\r\n]/.test(path)) throw new Error(`Control characters in manifest path: ${path}`);
  return path;
}

export function fileEntry(path, mode, buffer) {
  assertSafeRelativePath(path);
  if (!FILE_MODES.has(mode)) throw new Error(`Unsupported file mode: ${mode}`);
  const content = Buffer.isBuffer(buffer) ? buffer : Buffer.from(buffer);
  return {
    path,
    type: "file",
    mode,
    size: content.byteLength,
    sha256: sha256(content),
    target: null
  };
}

export function symlinkEntry(path, target) {
  assertSafeRelativePath(path);
  if (typeof target !== "string" || target.length === 0 || /[\t\r\n\0]/.test(target)) {
    throw new Error(`Unsafe symlink target for ${path}`);
  }
  if (target.startsWith("/") || target.includes("\\") || target.split("/").some((part) => part === "..")) {
    throw new Error(`Symlink target escapes the skill root: ${path} -> ${target}`);
  }
  return {
    path,
    type: "symlink",
    mode: "120000",
    size: Buffer.byteLength(target, "utf8"),
    sha256: sha256(target),
    target
  };
}

export function submoduleEntry(path, commit) {
  assertSafeRelativePath(path);
  if (!/^[a-f0-9]{40}$/.test(commit)) throw new Error(`Invalid submodule commit: ${commit}`);
  return {
    path,
    type: "submodule",
    mode: "160000",
    size: 0,
    sha256: sha256(commit),
    target: commit
  };
}

export function sortEntries(entries) {
  return [...entries].sort((a, b) => byteCompare(a.path, b.path));
}

export function validateEntries(entries) {
  const errors = [];
  const paths = new Set();
  for (const entry of entries) {
    try {
      assertSafeRelativePath(entry.path);
    } catch (error) {
      errors.push(error.message);
      continue;
    }
    if (paths.has(entry.path)) errors.push(`Duplicate manifest path: ${entry.path}`);
    paths.add(entry.path);
    if (!["file", "symlink", "submodule"].includes(entry.type)) {
      errors.push(`Unknown manifest entry type: ${entry.type}`);
    }
    if (entry.type === "file" && !FILE_MODES.has(entry.mode)) {
      errors.push(`Invalid file mode for ${entry.path}: ${entry.mode}`);
    }
    if (entry.type === "symlink" && entry.mode !== "120000") {
      errors.push(`Invalid symlink mode for ${entry.path}`);
    }
    if (entry.type === "submodule" && entry.mode !== "160000") {
      errors.push(`Invalid submodule mode for ${entry.path}`);
    }
    if (!Number.isInteger(entry.size) || entry.size < 0) {
      errors.push(`Invalid size for ${entry.path}`);
    }
    if (typeof entry.sha256 !== "string" || !/^sha256:[a-f0-9]{64}$/.test(entry.sha256)) {
      errors.push(`Invalid SHA-256 for ${entry.path}`);
    }
    if ((entry.type === "symlink" || entry.type === "submodule") && typeof entry.target !== "string") {
      errors.push(`Missing target for ${entry.path}`);
    }
    if (entry.type === "symlink" && entry.target.split("/").includes("..")) {
      errors.push(`Symlink target escapes the skill root: ${entry.path} -> ${entry.target}`);
    }
  }
  return errors;
}

export function serializeManifest(entries) {
  const sorted = sortEntries(entries);
  const lines = [TREE_ALGORITHM];
  for (const entry of sorted) {
    const target = entry.type === "file" ? "" : entry.target;
    lines.push(
      [entry.type, entry.mode, String(entry.size), entry.sha256, entry.path, target].join("\t")
    );
  }
  return `${lines.join("\n")}\n`;
}

export function treeHash(entries) {
  const errors = validateEntries(entries);
  if (errors.length > 0) throw new Error(errors.join("; "));
  return sha256(serializeManifest(entries));
}

export function manifestSummary(entries) {
  return {
    fileCount: entries.length,
    totalBytes: entries.reduce((sum, entry) => sum + entry.size, 0),
    symlinkCount: entries.filter((entry) => entry.type === "symlink").length,
    submoduleCount: entries.filter((entry) => entry.type === "submodule").length
  };
}

export function compareManifests(previousEntries, nextEntries) {
  const previous = new Map(previousEntries.map((entry) => [entry.path, entry]));
  const next = new Map(nextEntries.map((entry) => [entry.path, entry]));
  const added = [];
  const removed = [];
  const modified = [];
  for (const [path, entry] of next) {
    const old = previous.get(path);
    if (!old) added.push(entry);
    else if (old.sha256 !== entry.sha256 || old.mode !== entry.mode || old.type !== entry.type) {
      modified.push({ path, before: old, after: entry });
    }
  }
  for (const [path, entry] of previous) {
    if (!next.has(path)) removed.push(entry);
  }
  return { added, removed, modified };
}

export function findExternalPathReferences(text) {
  const references = new Set();
  const patterns = [
    /\]\(([^)\s]+)\)/g,
    /(?:^|[\s`"'])(\.\.\/[^\s`"')]+)/gm,
    /(?:^|[\s`"'])(\/[^\s`"')]+)/gm
  ];
  for (const pattern of patterns) {
    for (const match of text.matchAll(pattern)) {
      const value = match[1];
      if (!value || value.startsWith("http://") || value.startsWith("https://") || value.startsWith("#")) continue;
      if (value.startsWith("../") || value.startsWith("/")) references.add(value);
    }
  }
  return [...references].sort();
}

export { TREE_ALGORITHM };
