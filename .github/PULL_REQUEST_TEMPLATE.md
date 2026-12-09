## Summary

<!-- What does this pull request change, and why? -->

## Type of change

- [ ] Add a skill
- [ ] Update skill metadata
- [ ] Deprecate or archive a skill
- [ ] Add or update a category
- [ ] Add or update a pack
- [ ] Add or update an external source
- [ ] Validation, tests or tooling
- [ ] Documentation
- [ ] Security fix

## Catalog entries affected

<!-- List skill IDs, source IDs or pack IDs. Use "none" for tooling/docs. -->

## Evidence

<!-- Commit-pinned upstream links, license evidence, inventory notes, or validation output. -->

- Upstream revision:
- Entry-point hash:
- License:
- Files inspected:
- Scripts executed: **No**
- Review claims added or cleared:

## Validation

<!-- Paste the relevant result. Do not claim a check you did not run. -->

```text
npm run normalize
npm run validate
npm test
npm run check:upstream -- --strict
npm run check:sources -- --strict
```

- [ ] `npm run normalize` produced no unexpected changes
- [ ] `npm run check` passes
- [ ] Network checks pass for changed entries, when applicable
- [ ] I updated `CHANGELOG.md` for a notable change

## Security and licensing

- [ ] I did not vendor third-party skill content
- [ ] I preserved the upstream license and attribution
- [ ] I did not include executable install commands
- [ ] I did not include secrets, personal data or private repository content
- [ ] I did not execute upstream scripts
- [ ] I did not claim a security review or verified compatibility without evidence
- [ ] Unknown values remain explicitly unknown

## Notes for reviewers

<!-- Limitations, follow-ups, or decisions that need discussion. -->
