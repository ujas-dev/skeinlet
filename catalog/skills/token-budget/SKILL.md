---
name: token-budget
description: Keep context lean: load only needed pack bodies, compress before bulk loads, and truncate tool output to what answers the question.
---

# Token Budget

## Procedure
1. Prefer `compress_context` (index only) over loading full bodies.
2. Load a pack body only when you will actually use it.
3. When a tool returns huge output, keep the head/tail that answers the question; drop the rest.
4. Avoid re-reading files you already have in context.
5. Summarize long logs/traces into counts + examples before reasoning over them.

## Rules
- Never paste megabytes into the model; distill first.
- If context is near a limit, drop the oldest completed-task detail first.

## Output
A note on what was compressed/truncated and why.
