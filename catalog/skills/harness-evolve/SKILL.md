---
name: harness-evolve
description: Evolve the harness from its own traces: evaluate → analyze → propose pack edits → gate on approval → re-measure.
---

# Harness Evolve

## Procedure
1. Evaluate: gather traces of tool calls, modes, errors, outcomes.
2. Analyze: cluster failures (routing miss, missing skill, guardrail block, tool error).
3. Propose: smallest pack edit addressing the top cluster, with predicted effect.
4. Gate: user approves before any change.
5. Apply: overlay/pack_add only after approval.
6. Re-measure: `node test.mjs` + `GET /metrics`; compare; roll back on regression.

## Rules
- The model stays fixed; only file-level harness parts change.
- Never auto-merge.

## Output
`clusters`, `proposal`, `before/after`, `verdict`.
