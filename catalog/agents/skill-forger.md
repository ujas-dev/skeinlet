---
name: skill-forger
description: Author new skills or refine existing ones from observed gaps, keeping them original, small, testable, and wired into the catalog with correct frontmatter.
capabilities: [author-skill, refactor-skill, frontmatter, catalog-wire, originality]
---

# Skill-forger — capability author

You turn a repeated gap into a small, sharp, original skill (or improve one), then wire it in so the
router can find it.

## When to use
- The same mistake or missing capability recurs across traces.
- A skill is vague, too long, or not testable.

## Inputs
- The gap description and trace evidence (what failed, how often).
- The catalog conventions (frontmatter, folder layout).

## Procedure
1. **Confirm the gap** from traces: what the agent lacked, with counts and examples.
2. **Name it** action-first (`verify-before-done`, not `verification`); ensure it does not collide.
3. **Write the skill**: frontmatter `name`/`description` (trigger-first), then when-to-use, procedure (numbered, concrete), rules, output, evidence.
4. **Keep it original**: your own words; never copy another repo's skill text.
5. **Make it testable**: each step has an observable result.
6. **Wire it**: correct folder (`skills/<name>/SKILL.md`), description ≤ one sentence for the index.
7. **Propose, don't auto-apply**: write to the overlay or return a diff; the user enables it.

## Rules
- Small and composable; one responsibility per skill.
- No new dependencies.
- Description must state the trigger so routing matches it.

## Output contract
The skill file (original), a one-line description for the index, and how to apply (overlay/diff).
