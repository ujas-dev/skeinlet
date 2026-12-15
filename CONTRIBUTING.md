# Contributing to skeinlet

Thanks for helping improve skeinlet. This guide walks you from first clone to first merged PR.

## Before you start

- Read the [Code of Conduct](CODE_OF_CONDUCT.md). By participating you agree to it.
- skeinlet is **zero-dependency** (Node standard library only) and **clean-room**: implement capabilities in original words and code. Do not copy another repository's prompt text, skill wording, or source. See `CLEAN-ROOM-POLICY.md`.

## 1. Set up

```bash
git clone https://github.com/ujas-dev/skeinlet.git
cd skeinlet
node --version   # must be >=20
```

Run the validation gates. All must pass before a PR is reviewed:

```bash
node catalog/scripts/validate-packs.mjs   # all packs have frontmatter + descriptions
node catalog/scripts/scan-secrets.mjs .   # no secrets
node test.mjs                             # smoke tests (27 tools)
node benchmarks/run.mjs                   # routing accuracy + token savings
```

## 2. Find a good first issue

Look for issues labeled `good first issue`. Typical good first issues for skeinlet:

- Adding a new overlay pack (agent, skill, command, workflow, rule) in original words
- Improving documentation or README examples
- Adding a CLI flag or a small `server.mjs` tool
- Fixing a typo or broken link in docs

If you want to propose a new capability, open a [feature request](https://github.com/ujas-dev/skeinlet/issues/new?template=feature_request.yml) and get maintainer feedback before writing code.

Comment on the issue to claim it before you start, so no one duplicates the work.

## 3. Make your change

- Fork the repo, create a branch from `main`: `git checkout -b your-change`
- Keep the diff small and focused: one concern per PR.
- Write commits with conventional messages: `feat:`, `fix:`, `docs:`, `test:`, `chore:`.
- If you add or edit a pack, include frontmatter (`name`, `description`).
- If you change behaviour, update `CHANGELOG.md`.
- No em dashes in repo text (matching the rest of the repo).

## 4. Verify before you open a PR

```bash
node catalog/scripts/validate-packs.mjs
node catalog/scripts/scan-secrets.mjs .
node scripts/check-site.mjs      # if you touched docs
node test.mjs
node benchmarks/run.mjs
```

Paste the **real command output** (exit codes included) in your PR. Evidence over adjectives.

## 5. Open the PR

- Use the pull request template (`.github/pull_request_template.md`).
- State the problem, then the change. One concern per PR.
- Paste verification output.
- A maintainer will review; be prepared to address review comments.

## What happens after merge

Your PR is squash-merged into `main`. CI runs on every push and PR. Releases cut from `main` as tarballs and (eventually) npm.

## Naming and third-party marks

Keep the name as it is: `skeinlet`, lowercase, one word, never altered into a variant. Do not add a
logo or product name from another company, and do not imply that this project is endorsed by, or
affiliated with, any vendor whose product it integrates with. If you add a client integration, name
the client factually ("registers into the config file for Cursor") and stop there. The full policy is
in [TRADEMARK.md](TRADEMARK.md).

## Questions?

- Usage questions: [GitHub Discussions](https://github.com/ujas-dev/skeinlet/discussions).
- Bugs / features: open an issue (see templates in `.github/ISSUE_TEMPLATE/`).
- Security: report privately per `SECURITY.md`, never as a public issue.

See also `GOVERNANCE.md` (maintainer roles, decision making) and `COMMUNITY.md` (chat strategy, where to get help). Release targets and growth metrics are in [ROADMAP.md](ROADMAP.md).