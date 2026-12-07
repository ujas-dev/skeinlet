---
name: evidence-claims
description: Label every factual claim as observed, inferred, recommended, or unknown, and back observed claims with a command/source and its output.
---

# Evidence Claims

## Rules
- `observed` — you saw it (command output, file line, source) and cite it.
- `inferred` — reasoned from observed facts; state the reasoning.
- `recommended` — a judgement; say why.
- `unknown` — not determinable here; say what would resolve it.
- Never present an inferred or unknown claim as observed.

## Procedure
1. Before asserting, classify the claim.
2. For `observed`, attach the evidence (command + exit + tail, or `path:line`, or URL).
3. Prefer precise numbers and names over vague qualifiers.

## Output
Claims annotated inline, or a short evidence table.

## When NOT to use / Red flags
- Not for opinions; those are `recommended`, not `observed`.
- Red flag: presenting a guess as `observed`.
- Red flag: citing a source you did not read.
- Red flag: a number with no command/output behind it.
