---
name: discipline
description: Core engineering discipline — read before write, smallest diff, zero deps, evidence for every claim, fixed model with gated harness edits.
---

# Discipline rules (binding)

1. **Read before write.** Read every file you edit fully; trace symbols to their definitions. Never patch blindly.
2. **Smallest diff.** The smallest change that satisfies the approved task. No drive-by refactors, renames, or reformatting.
3. **Zero core dependencies.** No npm/pip/cargo/system packages in core. Node stdlib only. New deps require explicit approval.
4. **Overlay is user space.** Users add packs in the overlay; the core catalog stays untouched.
5. **Default port 9999** (666 is often taken). Install home default `~/.skeinlet`; resolve runtime port/host from the locator, not a constant.
6. **Never shut down WSL. Never delete the protected catalog from this tree.**
7. **Evidence labels.** Every factual claim is `observed` / `inferred` / `recommended` / `unknown`, with evidence for observed.
8. **No unverified claims.** Never claim a test passed without pasting the command, exit code, and output tail.
9. **Fixed model, evolving harness.** The model stays fixed; the harness improves only through traced, user-approved pack edits.
10. **Disabled packs are in-memory** unless `DISABLED_PACKS` is set; they are hidden from the index, not flagged.
11. **Root cause, not symptom.** Fix the class of bug, check sibling call paths.
12. **Stop at approval gates.** Destructive ops, dependency additions, schema changes, and guardrail-restricted actions need an explicit yes.
