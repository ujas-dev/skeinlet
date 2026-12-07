---
name: improve
description: Run the self-improvement loop — distill traces, cluster failures, propose one gated harness edit, re-measure.
---

# /improve — harness evolution

**What it does**
- Distills traces, clusters failures, and proposes a minimal pack edit.
- Gates every change on user approval; never auto-applies.
- Re-measures after applying; rolls back on regression.

**CLI**
- `skeinlet improve` — analyze and propose.
- `skeinlet improve apply` — apply an approved proposal.

**Steps**
1. Distill `state/traces.jsonl` into counts + examples.
2. Cluster by failure type; rank by frequency × impact.
3. Propose one minimal edit with predicted effect (as a diff).
4. Gate on explicit approval.
5. Apply via overlay/`pack_add`; re-run `node test.mjs` + `/metrics`.
6. Keep only non-regressing changes.

**Rules**
- Evidence before edit; one change at a time.
- Model fixed; only file-level harness parts change.
- No auto-merge.

**Output**
`clusters`, `proposal`, `before/after`, `verdict`.
