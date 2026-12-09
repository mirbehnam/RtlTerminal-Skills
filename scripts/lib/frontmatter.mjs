import { parseAllDocuments, visit } from "yaml";

const NAME_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const MAX_FRONTMATTER_BYTES = 64 * 1024;
const MAX_SKILL_BYTES = 2 * 1024 * 1024;
const MAX_DESCRIPTION_CHARS = 1024;
const MAX_COMPATIBILITY_CHARS = 500;
const KNOWN_FIELDS = new Set([
  "name",
  "description",
  "license",
  "compatibility",
  "metadata",
  "allowed-tools"
]);

function characterLength(value) {
  return Array.from(value).length;
}

function isPlainObject(value) {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}

/**
 * Parse Agent Skills YAML frontmatter with the standard `yaml` parser.
 * The parser is not allowed to resolve custom tags or aliases, and input is bounded.
 */
export function extractFrontmatter(input, options = {}) {
  const {
    maxFrontmatterBytes = MAX_FRONTMATTER_BYTES,
    maxSkillBytes = MAX_SKILL_BYTES,
    maxDescriptionChars = MAX_DESCRIPTION_CHARS,
    maxCompatibilityChars = MAX_COMPATIBILITY_CHARS
  } = options;

  const buffer = Buffer.isBuffer(input) ? input : Buffer.from(String(input), "utf8");
  const errors = [];
  if (buffer.byteLength > maxSkillBytes) {
    return { ok: false, errors: [`Skill entry point exceeds ${maxSkillBytes} bytes.`] };
  }

  let text = buffer.toString("utf8");
  if (text.charCodeAt(0) === 0xfeff) text = text.slice(1);
  if (text.includes("\u0000")) {
    return { ok: false, errors: ["NUL bytes are not allowed in SKILL.md."] };
  }

  const match = text.match(/^---[ \t]*\r?\n([\s\S]*?)\r?\n---[ \t]*(?:\r?\n|$)/);
  if (!match) {
    return { ok: false, errors: ["SKILL.md must begin with YAML frontmatter delimited by ---."] };
  }
  const frontmatterText = match[1];
  const frontmatterBytes = Buffer.byteLength(frontmatterText, "utf8");
  if (frontmatterBytes > maxFrontmatterBytes) {
    return { ok: false, errors: [`YAML frontmatter exceeds ${maxFrontmatterBytes} bytes.`] };
  }

  let documents;
  try {
    documents = parseAllDocuments(frontmatterText, {
      schema: "core",
      strict: true,
      uniqueKeys: true,
      prettyErrors: true,
      logLevel: "silent"
    });
  } catch (error) {
    return { ok: false, errors: [error instanceof Error ? error.message : String(error)] };
  }

  if (documents.length !== 1) {
    return { ok: false, errors: ["YAML frontmatter must contain exactly one document."] };
  }
  const document = documents[0];
  if (document.errors.length > 0) {
    return { ok: false, errors: document.errors.map((error) => error.message) };
  }
  if (document.warnings.length > 0) {
    return {
      ok: false,
      errors: document.warnings.map((warning) => `Unsupported YAML: ${warning.message}`)
    };
  }

  let aliasCount = 0;
  visit(document, {
    Alias() {
      aliasCount += 1;
      return visit.BREAK;
    }
  });
  if (aliasCount > 0) {
    return { ok: false, errors: ["YAML aliases are not allowed in skill frontmatter."] };
  }

  let data;
  try {
    data = document.toJS({ maxAliasCount: 10 });
  } catch (error) {
    return { ok: false, errors: [`Unable to decode YAML: ${error instanceof Error ? error.message : String(error)}`] };
  }
  if (!isPlainObject(data)) {
    return { ok: false, errors: ["YAML frontmatter must be a mapping."] };
  }

  try {
    JSON.stringify(data);
  } catch {
    return { ok: false, errors: ["YAML frontmatter contains a cyclic or non-serializable value."] };
  }

  if (typeof data.name !== "string" || !NAME_PATTERN.test(data.name) || data.name.length > 64) {
    errors.push("name must be 1-64 lowercase alphanumeric characters or single hyphens.");
  }
  if (typeof data.description !== "string" || data.description.trim().length === 0) {
    errors.push("description is required.");
  } else if (characterLength(data.description) > maxDescriptionChars) {
    errors.push(`description exceeds ${maxDescriptionChars} characters.`);
  }
  if (data.license !== undefined && typeof data.license !== "string") {
    errors.push("license must be a string when provided.");
  }
  if (data.compatibility !== undefined) {
    if (typeof data.compatibility !== "string") {
      errors.push("compatibility must be a string when provided.");
    } else if (characterLength(data.compatibility) > maxCompatibilityChars) {
      errors.push(`compatibility exceeds ${maxCompatibilityChars} characters.`);
    }
  }
  if (data["allowed-tools"] !== undefined && typeof data["allowed-tools"] !== "string") {
    errors.push("allowed-tools must be a space-separated string when provided.");
  }
  if (data.metadata !== undefined) {
    if (!isPlainObject(data.metadata)) {
      errors.push("metadata must be a mapping of string keys to string values.");
    } else {
      for (const [key, value] of Object.entries(data.metadata)) {
        if (typeof value !== "string") {
          errors.push(`metadata.${key} must be a string.`);
        }
      }
    }
  }

  if (errors.length > 0) {
    return { ok: false, errors, frontmatter: data };
  }

  const body = text.slice(match[0].length);
  return {
    ok: true,
    errors: [],
    frontmatter: data,
    name: data.name,
    description: data.description,
    license: data.license ?? null,
    compatibility: data.compatibility ?? null,
    metadata: data.metadata ?? null,
    allowedTools: data["allowed-tools"] ?? null,
    body,
    bodyBytes: Buffer.byteLength(body, "utf8"),
    frontmatterBytes,
    unknownFields: Object.keys(data).filter((key) => !KNOWN_FIELDS.has(key))
  };
}

export function validateNameMatchesDirectory(name, sourcePath) {
  const directory = String(sourcePath).split("/").filter(Boolean).at(-1);
  return Boolean(directory) && name === directory;
}

export { NAME_PATTERN, MAX_DESCRIPTION_CHARS };
