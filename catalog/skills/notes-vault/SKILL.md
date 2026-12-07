---
name: notes-vault
description: Follow Markdown vault conventions for notes/knowledge: stable filenames, YAML frontmatter, wikilinks, and non-destructive edits.
---

# Notes Vault

## Procedure
1. One note per concept; filename is the stable id (kebab-case).
2. Frontmatter: `title`, `tags`, `created`, `updated`, optional `aliases`.
3. Link with `[[wikilinks]]`; avoid duplicating content — link instead.
4. Preserve existing structure when editing; never reformat a whole vault.
5. Use canvas/JSON only when a diagram genuinely helps.

## Rules
- Non-destructive: append/extend rather than rewrite.
- No secrets in notes.

## Output
The note plus links added.
