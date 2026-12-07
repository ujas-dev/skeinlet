---
name: jsoncanvas
description: Represent diagrams as JSON Canvas (nodes, edges) that Obsidian and other tools can open.
---

# Jsoncanvas

## Procedure
1. Model nodes: `{id, type, x, y, width, height, text|file}`.
2. Model edges: `{id, fromNode, toNode, fromSide, toSide, label?}`.
3. Lay out left-to-right or top-down; keep spacing consistent.
4. Validate JSON; unique ids; no orphan edges.
5. Save as `.canvas`; preview if a compatible tool is available.

## Rules
- Valid JSON; stable ids.
- Keep it readable — grouping/colors optional but documented.

## Output
The `.canvas` JSON + a short description of the graph.

## Evidence
The file path and a JSON validity check.
