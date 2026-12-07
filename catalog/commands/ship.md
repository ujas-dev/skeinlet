---
name: ship
description: Release gate — run tests and security checks, update changelog, commit with a conventional message, push, and verify.
---

# /ship — Release gate — run tests and security checks, update changelog, commit with a conventional message, push, and verify.

**What it does**
- Blocks release unless tests and scans pass.
- Commits with a clear message and verifies the push landed.

**Steps**
1. Run the full test suite; paste command/exit/tail.
2. Run secret/security scan (`catalog/scripts/scan-secrets.mjs`) and fix hits.
3. Update changelog/version if applicable.
4. Conventional commit: `type(scope): summary` + body (what/why/tests/risk).
5. Push; verify `git ls-remote` shows the commit.
6. Confirm working tree clean.

**Rules**
- Never ship with failing tests or unresolved secrets.
- Report actual pass/fail counts; a subset is not acceptance.
- Never force-push a protected branch.

**Output**
Release report: tests, scans, commit, remote verification.
