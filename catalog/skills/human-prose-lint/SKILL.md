---
name: human-prose-lint
description: Strip AI tells from prose: filler, rule-of-three padding, em-dash overuse, hedging, and vague quantifiers.
---

# Human Prose Lint

## Checks (original heuristics)
1. **Banned filler**: "delve", "leverage", "seamless", "robust", "in today's world", "it's important to note", "tapestry", "landscape".
2. **Rule-of-three padding**: three adjectives where one precise one does.
3. **Em-dash overuse**: more than one per paragraph → rewrite with periods/commas.
4. **Hedging**: "perhaps", "arguably", "it seems" — cut unless genuine uncertainty.
5. **Vague quantifiers**: "various", "several", "many" → give the number or name.
6. **Empty intensifiers**: "very", "really", "extremely".
7. **Sentence monotony**: vary length; no wall of identical clauses.

## Procedure
1. Scan for the patterns above.
2. Rewrite each hit to be specific and direct.
3. Read aloud; if it's hard to say, simplify.

## Output
The revised text plus a list of categories removed with counts.
