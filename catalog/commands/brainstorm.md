---
name: brainstorm
description: Run an explicit design dialogue before building — surface what the human actually wants, lay out approaches, and get approval.
---

# /brainstorm — Run an explicit design dialogue before building — surface what the human actually wants, lay out approaches, and get approval.

**What it does**
- Separates "do the obvious thing" from "something non-trivial is unsettled".
- Lays out 2-3 approaches with tradeoffs, gets a pick, writes a short design, gets approval.

**Steps**
1. Restate the request and why it matters; note what is already decided.
2. If one sensible path exists, state it with the design and ask to approve.
3. Otherwise lay out 2-3 approaches in a message of their own: what each trades off, which you would pick and why.
4. On a pick, write a short design doc (approach, data, interfaces, risks).
5. Get explicit approval; only then hand to `/plan`.

**Rules**
- Do not start building during brainstorming.
- One open question at a time; ask about the thing that most changes the build.
- A spike needs an explicit yes.

**Output**
Approaches + design doc + approval.
