---
name: observability
description: Add metrics, structured logs, and traces so behavior is measurable and failures are diagnosable.
---

# Observability

## Procedure
1. Define SLOs and the signals that reflect them (latency, error rate, saturation).
2. Metrics: counters/gauges/histograms with clear names/labels (bounded cardinality).
3. Logs: structured JSON, correlation ids, no secrets/PII.
4. Traces: span the request across services; sample sensibly.
5. Alerts: symptom-based (SLO), actionable, with runbook links.
6. Dashboards: the four golden signals per service.

## Rules
- No secrets/PII in logs; redact.
- Bound label cardinality.
- Alert on symptoms, not every cause.

## Output
Signal list, log schema, alert rules, dashboard plan.

## Evidence
Sample metric/log/trace output (redacted).
