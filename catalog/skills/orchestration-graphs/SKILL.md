---
name: orchestration-graphs
description: Model multi-agent orchestration as explicit graphs — sequential, concurrent, handoff — with gates and failure paths.
---

# Orchestration Graphs

## Procedure
1. Decompose into nodes (agents/tools) and edges (data/control flow).
2. Choose pattern: sequential, fan-out/fan-in (concurrent), or handoff (router→specialist).
3. Define per-node inputs/outputs and the contract between nodes.
4. Insert gates (approval) and failure paths (retry/rollback/escalate).
5. Bound concurrency and token/step budgets.
6. Make the graph observable (trace each node).

## Rules
- No unbounded loops; cap retries/steps.
- Every node has a done-check.
- Human gates for destructive/irreversible steps.

## Output
Graph (nodes/edges/contracts/gates) + budget + failure policy.

## Evidence
A trace of one run through the graph.
