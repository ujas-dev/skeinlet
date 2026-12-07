---
name: sql-migrations
description: Write safe, reversible database migrations with backfills, and zero-downtime patterns.
---

# Sql Migrations

## Procedure
1. Change in steps: add → backfill → switch reads → drop old.
2. Make migrations reversible where possible; test up and down.
3. Backfill in batches; avoid long locks.
4. Add indexes concurrently where supported.
5. Guard data loss: backup + dry-run before destructive steps.

## Rules
- No destructive migration without approval + backup.
- Parameterize; never string-build SQL.
- Test on a copy first.

## Output
Migration plan + up/down scripts + backfill procedure.

## Evidence
Dry-run output and test results on a copy.
