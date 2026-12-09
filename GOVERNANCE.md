# Governance

## Roles

- **Maintainer** — has write access, reviews and merges PRs, cuts releases, moderates issues and discussions.
- **Contributor** — anyone who opens an issue, PR, or discussion. There is no formal process to become one.
- **Becoming a maintainer** — by invitation of an existing maintainer, after a track record of reviewed, merged contributions.

## Decision making

- Maintainers review PRs by rough consensus. A PR needs at least one maintainer approval to merge.
- Design decisions that change the CLI, the MCP tool surface, or the pack layout are discussed in an issue first.
- Disagreements are resolved by the maintainer team; the project lead (Ujas Dev) has the final say.

## Release process

- Releases are cut from `main` as GitHub releases with a `skeinlet-x.y.z.tgz` tarball.
- Version bumps follow conventional commits on `main`.
- A release is a blocker if any provenance or license item is unresolved (see `CLEAN-ROOM-POLICY.md`).

## Communication

- Issues and pull requests: GitHub.
- Usage questions: GitHub Discussions.
- Security: private report per `SECURITY.md`.

Real-time chat strategy is in `COMMUNITY.md`.