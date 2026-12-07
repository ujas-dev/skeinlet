---
name: perf
description: Profile and optimize a slow path with measured before/after and no behavior change.
---

# /perf — Profile and optimize a slow path with measured before/after and no behavior change.

**What it does**
- Measures, locates the bottleneck, applies the smallest fix, re-measures.

**Steps**
1. Baseline: profile CPU/memory/network; record numbers + variance.
2. Identify the top limiter (N+1, unbounded loop, bundle, layout thrash).
3. Fix the smallest cause; one change at a time.
4. Re-measure; compare within variance.
5. Confirm tests still green.

**Rules**
- No optimization without measurement.
- No correctness/readability trade for micro-gains.
- Report the variance; a gap below it is not a win.

**Output**
baseline, bottleneck, change, after, variance, verdict.
