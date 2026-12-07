---
name: browser-optional
description: Drive a browser only when the host provides one (Chromium/Edge); treat it as an optional capability, never vendored in core.
---

# Browser Optional

## Procedure
1. Detect a browser (`command -v chromium|google-chrome|microsoft-edge` or the client's own browser tool).
2. Prefer the client's browser tool for JS-heavy pages, logins, and flows.
3. For real-human testing, complete all test cases, then delete browser recordings/screenshots to save disk.
4. If no browser is available, report the capability as unavailable and what to install.

## Rules
- Optional capability; core holds only a flag + guidance.
- Never store credentials; use the vault, never type passwords/cards.

## Evidence
The detection result and the concrete actions/URLs exercised.
