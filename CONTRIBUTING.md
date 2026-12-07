# Contributing

Thanks for helping improve skeinlet.

## Ground rules
- **Clean-room.** Implement capabilities in original words and code. Do not copy another
  repository's prompt text, skill wording, or source. See `CLEAN-ROOM-POLICY.md`.
- **Zero dependencies in core.** Node stdlib only. New dependencies need explicit approval.
- **Evidence over adjectives.** Cite command + exit code + output for any claim.

## Add a pack
- User packs belong in the **overlay** (`~/.skeinlet/overlay`), not the core catalog.
- Core pack layout: `catalog/agents/<name>.md`, `catalog/skills/<name>/SKILL.md`,
  `catalog/commands/<name>.md`, `catalog/workflows/<name>.yaml`, `catalog/rules/<name>.md`.
- Frontmatter needs `name` and `description` (workflows need a top-level `description:`).

## Before you open a PR
```bash
node catalog/scripts/validate-packs.mjs   # all packs have frontmatter + descriptions
node catalog/scripts/scan-secrets.mjs .    # no secrets
node test.mjs                              # smoke tests
node benchmarks/run.mjs                    # routing accuracy + token savings
```
- Keep diffs small and focused; one concern per PR.
- Use conventional commits (`feat:`, `fix:`, `docs:`, `test:`).
- Describe the problem and paste the verification output.

## Code of conduct
By participating you agree to the `CODE_OF_CONDUCT.md`.
