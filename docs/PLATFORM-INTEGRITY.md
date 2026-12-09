# Platform Integrity — Windows and WSL

RTL Terminal is a Windows application with WSL support. A skill manifest must be verifiable on both Windows and Linux without silently changing content.

## 1. What the manifest records

`sha256-tree-v1` records, for each entry:

- Git path;
- Git mode (`100644`, `100755`, `120000`, `160000`);
- size;
- SHA-256 of raw content bytes;
- symlink target or submodule commit when applicable.

The manifest is computed from repository content, not from the local filesystem's permission model.

## 2. Windows file modes

Windows does not represent POSIX executable bits. A checkout may report `100644` for a file that Git records as `100755`.

Rules:

- Do not replace Git mode with a Windows synthetic mode in the catalog.
- On Windows, use `npm run verify:skill -- --ignore-modes` only when Git did not preserve executable bits.
- Mode-insensitive verification checks path, type and content SHA-256, not the Git mode.
- A consumer that requires exact modes should verify in WSL/Linux or use a Git archive/checkout that preserves modes.
- `--ignore-modes` MUST be reported as a reduced verification level.

## 3. Line endings

The content hash covers raw bytes. `core.autocrlf` can convert LF to CRLF during checkout and change the hash.

Rules:

- Use `core.autocrlf=false` for verification checkouts.
- Do not normalize line endings before hashing.
- A CRLF-converted checkout is a content mismatch, not a catalog error.
- Release assets and raw downloads are hashed exactly as published.
- `.gitattributes` in this repository normalizes text files to LF for repository content; it does not guarantee a consumer's checkout settings.

## 4. Paths and Windows compatibility

Windows cannot safely materialize all Git paths. The verifier reports:

- `< > : " | ? *` characters;
- trailing dot or space in a segment;
- reserved names (`CON`, `PRN`, `AUX`, `NUL`, `COM1-9`, `LPT1-9`);
- case-insensitive collisions (for example `Folder/File` and `folder/file`);
- empty segments;
- absolute paths, traversal and backslashes.

On Windows/WSL, a skill with these issues is not installable without a safe path mapping. It may still be valid on Linux. Structural integrity and platform compatibility are separate.

## 5. Symlinks, junctions and submodules

- Symlinks are recorded as `120000` with the target.
- Symlink targets escaping the skill root are rejected.
- Windows junctions are treated as links by the verifier; do not silently copy their target.
- Submodules are recorded as `160000` with the commit, never fetched or executed.
- A downloaded directory containing submodule content cannot be fully verified without the submodule revision.
- A skill requiring symlinks/submodules/external files MUST NOT be presented as a standalone installable package without review.

## 6. External file references

Text pattern matching can suggest external references, but it is not proof. The catalog records `externalPathReferences` as possible references, not confirmed dependencies.

- A Markdown link to `../shared/file` is a possible external reference.
- A code block or documentation example may be a false positive.
- Confirmed external dependencies require manual review and a candidate blocker.
- Installability is separate from structural integrity.

## 7. Verification levels

| Level | Meaning |
| --- | --- |
| Structural integrity | File set, sizes, SHA-256 and tree hash match |
| Mode verification | Git modes match; may require Linux/WSL |
| Platform compatibility | Paths and links can be materialized on Windows |
| Installability | Source, license, security, dependencies and platform checks all pass |
| Authenticity | Publisher identity/provenance is trusted; not provided by a self-declared hash |

A successful hash verification proves only structural integrity.

## 8. Commands

```bash
# Strict verification (Linux/WSL or mode-preserving checkout)
npm run verify:skill -- --skill <id> --dir <directory>

# Windows checkout without executable bits
npm run verify:skill -- --skill <id> --dir <directory> --ignore-modes

# Explicit platform checks
npm run verify:skill -- --skill <id> --dir <directory> --platform windows
npm run verify:skill -- --skill <id> --dir <directory> --platform wsl
```

## 9. Consumer contract

A consumer should:

1. verify the full manifest where possible;
2. record whether modes were verified or ignored;
3. check platform path compatibility before extraction;
4. refuse extraction on traversal or unsafe links;
5. keep the last known good installed copy on mismatch;
6. show platform compatibility separately from security/trust;
7. never execute a skill to verify it.

No installer is implemented in this repository.
