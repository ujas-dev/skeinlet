## What and why

<!-- One concern per PR. State the problem, then the change. -->

## How it was verified

<!-- Real output, not a description of output. Paste commands and results. -->

```
node catalog/scripts/validate-packs.mjs
node catalog/scripts/scan-secrets.mjs .
node scripts/check-site.mjs
node test.mjs
node benchmarks/run.mjs
```

## Checklist

- [ ] Clean-room: original words and code, nothing copied from another repository
- [ ] Zero new dependencies (Node standard library only)
- [ ] Packs touched by this change still pass `validate-packs.mjs`
- [ ] Text is free of em dashes, matching the rest of the repo
- [ ] Commits use conventional messages (`feat:`, `fix:`, `docs:`, `test:`, `chore:`)
- [ ] If this changes behaviour, `CHANGELOG.md` is updated

## Related issues

<!-- Closes #123 -->
