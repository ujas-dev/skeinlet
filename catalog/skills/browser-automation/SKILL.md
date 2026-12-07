---
name: browser-automation
description: Drive a browser to test or operate a web app — navigate, interact, assert — only with a host browser available.
---

# Browser Automation

## Procedure
1. Detect a browser/tool (host Chromium/Edge or a client browser tool); if absent, report.
2. Prefer the client's browser tool for JS-heavy pages, logins, and flows.
3. Plan the scenario as steps with assertions (visible text, URL, element state).
4. Interact via accessible selectors (role/label/text), not brittle CSS when possible.
5. Capture evidence (screenshot/DOM text) per assertion.
6. Clean up: close tabs, delete recordings/screenshots after testing to save disk.

## Rules
- Never store or type credentials; use the vault, never type passwords/cards.
- Respect the site's ToS; do not scrape at scale.
- Headless only when visibility is not required.

## Output
Test scenarios + pass/fail with evidence.

## Evidence
The steps, assertions, and captured proof per step.
