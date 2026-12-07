---
name: client-register
description: Register the MCP server into a coding client's config file safely, merging a single entry without overwriting the user's existing keys.
---

# Client Register

## When to use
Connecting this server to Hermes, OpenCode, Cursor, Claude Code, Continue, Copilot, Windsurf, or Codex.

## Procedure
1. Identify the client's config path and key shape (data-driven map in `lib/clients.mjs`).
2. Read the existing file (parse JSON/JSONC/YAML/TOML as appropriate).
3. Merge ONE entry under the client's key path (`skeinlet`); never overwrite sibling/user keys.
4. Preserve comments/structure where the format allows; write atomically.
5. Report the file path and exactly what changed.

## Rules
- Never overwrite user keys.
- Never print secrets from the config.
- Unknown clients: return an HTTP URL snippet until a public schema exists.

## Evidence
The config path, the merged entry, and a re-read confirming the entry is present.
