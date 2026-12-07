---
name: minimal-diff
description: Make the smallest change that satisfies the approved task; no drive-by refactors, renames, or reformatting.
---

# Minimal Diff

## Procedure
1. Read the target files fully before editing.
2. Change only what the task requires; match surrounding style.
3. Do not rename/reformat unrelated code; do not "clean up" opportunistically.
4. If a larger refactor is genuinely needed, propose it separately — do not fold it into the task.
5. Diff-review your own change: is every hunk necessary?

## Rules
- Smallest diff wins ties.
- Preserve identifiers, commands, and public behavior unless the task changes them.

## Output
The diff plus a one-line justification per hunk if non-obvious.

## When NOT to use / Red flags
- Not an excuse to leave a known bug half-fixed; fix the class, separately if needed.
- Red flag: reformatting or renaming files outside the task.
- Red flag: bundling an unrelated "cleanup" into the change.
- Red flag: a large diff explained as "while I was here".
