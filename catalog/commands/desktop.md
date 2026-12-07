---
name: desktop
description: Open the desktop control surface (single HTML page served at /ui) and use its live views.
---

# /desktop — control surface

**What it does**
- Opens the single-file control deck served at `http://<host>:<port>/ui`.
- Provides live Overview, Metrics, Playground, Evolve, Catalog, Create, Tools, Clients, Guardrails, Traces, Doctor, Logs, Update, Config, Settings.

**CLI**
- `skeinlet desktop` / `skeinlet ui` — opens `/ui` in a windowed browser (Chromium `--app`, fallbacks xdg-open/open).

**Steps**
1. Ensure the server is running (`skeinlet start`).
2. Open the UI; confirm the status badge is live.
3. Use views; buttons act server-side via `POST /api/action`.
4. Use the Router Playground and Evolve panels to exercise real routing/proposal.

**Rules**
- It is a windowed browser page, not an Electron app.
- Never instruct the user to run a terminal command as the outcome of a button.

**Output**
The opened URL and a note on what each view does.
