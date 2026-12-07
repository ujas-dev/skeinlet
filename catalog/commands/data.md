---
name: data
description: Build or change a data pipeline/dashboard with quality checks and a safe migration path.
---

# /data — Build or change a data pipeline/dashboard with quality checks and a safe migration path.

**What it does**
- Models schema, builds idempotent jobs, adds quality checks, and plans safe migrations.
- Produces a tested data layer for dashboards.

**Steps**
1. Model entities/keys/grain (`data-engineer`).
2. Ingest + transform deterministically; handle bad records.
3. Add quality checks (nulls/unique/referential/range).
4. Migration safety (`sql-migrations`).
5. Validate with row-count deltas + spot checks.

**Rules**
- No destructive change without backup + dry-run.
- PII per data-privacy rule.

**Output**
Schema, jobs, checks, migration plan.
