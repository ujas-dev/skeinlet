---
name: self-improve-protocol
description: Run the trace-driven self-improvement protocol: distill traces, cluster, propose one gated pack edit, re-measure.
---

# Self Improve Protocol

## Procedure
1. Distill raw traces into counts + representative examples (do not feed raw megabytes to a model).
2. Cluster by failure type; rank by frequency × impact.
3. Propose one minimal edit with predicted effect.
4. Gate on explicit user approval; apply to overlay only after.
5. Re-measure (`node test.mjs`, `/metrics`); no regression or roll back.

## Rules
- Evidence before edit.
- One change at a time; never auto-merge.

## Output
`distilled`, `clusters`, `proposal`, `gate`, `remeasure`.
