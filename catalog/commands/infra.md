---
name: infra
description: Design and change infrastructure and CI/CD safely — IaC, rollout, observability, rollback.
---

# /infra — Design and change infrastructure and CI/CD safely — IaC, rollout, observability, rollback.

**What it does**
- Proposes IaC/CI changes with plan-before-apply and rollback.
- Adds SLO-based observability.

**Steps**
1. State environment, SLOs, current pipeline.
2. Design CI (tests gate merges) and IaC (reviewed, plan-before-apply).
3. Choose rollout (canary/blue-green) + health checks + rollback.
4. Add metrics/logs/traces/alerts (`observability`).
5. Verify with `plan`/dry-run before apply.

**Rules**
- No prod mutation without approval + backup.
- Never print secrets.
- Least privilege.

**Output**
Pipeline/infra plan + runbook + alerts.
