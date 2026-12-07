---
name: research-questions
description: Turn an unclear request into specific, answerable research questions and plan the client-side queries — the server does not scrape.
---

# Research Questions

## Procedure
1. Convert the request into concrete questions and the decision each unblocks.
2. For each, name the best source type (official docs, spec, changelog, source-of-truth code).
3. Produce exact search queries and URLs for the client's web tools to run.
4. Specify what finding would change the plan.
5. Separate `observed` findings from `inferred` conclusions.

## Rules
- Do not scrape sites against their ToS; prefer APIs and documented pages.
- The server plans; the client fetches.

## Output
`questions[]` (question, decision, source-type, query), `decision_hooks`.
