---
name: red-flags
description: Use before claiming done or skipping a step — a checklist of rationalizations that precede bad outcomes, and the evidence that counters each.
---

# Red flags — rationalization checkpoint

Before you claim done, skip verification, or hand off, scan this list. If any line matches your
current thought, stop and produce the evidence that would disprove it.

## Claims that need evidence, not confidence
- "The tests probably pass." -> Run them; paste command, exit code, output.
- "It should work." -> Reproduce the scenario; show it works.
- "It's a small change." -> Small changes still get a test and a run.
- "Lint/types are fine." -> Run them; paste the result.
- "The user will test it." -> Verify before handoff; do not outsource proof.

## Scope discipline
- "I'll refactor this while I'm here." -> Separate change; smallest diff.
- "This other bug is related." -> Note it; do not silently expand scope.
- "I'll add this dependency real quick." -> Needs explicit approval.
- "I'll clean up these unrelated files." -> No drive-by refactors.

## Failure handling
- "I'll swallow this error to keep going." -> Surface it; fail loudly.
- "Catch and log is enough." -> Propagate unless recovery is real.
- "It's flaky, retry until green." -> Retry once, log it; flakes are failures.
- "Skip the failing test for now." -> Fix it or mark it explicitly, never silently.

## Truthfulness
- "Close enough to the real output." -> Never fabricate output/numbers.
- "They won't check." -> Assume they will; be exact.
- "I'll describe the fix instead of doing it." -> Do the work; then report.

## Security & safety
- "It's just a dev token." -> Secrets never go in logs/git/chat.
- "I'll delete it and re-clone." -> Destructive; require explicit yes.
- "No one will hit that path." -> Validate untrusted input anyway.

## The counter-rule
If you cannot produce the evidence (command + exit + tail, file:line, or source) right now,
you are not done. Say what is unproven and what would prove it.
