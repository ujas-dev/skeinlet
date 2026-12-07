# Clean-room development policy

This project contains historical upstream-derived material and is not currently
represented as a wholly independent clean-room rewrite. This policy governs
future original work and any future clean-room edition.

## Allowed inputs

Implementers may use:

- abstract capability requirements;
- public standards and protocol specifications;
- independently written acceptance tests;
- documented compatibility contracts;
- public behavior observed without copying implementation expression.

Implementers must not use upstream source files, prompt text, distinctive
workflow wording, tests, or file layouts as an implementation template.

## Required records

Every clean-room feature must record:

1. an abstract design and acceptance criteria;
2. the sources consulted by the research phase;
3. the independent implementation decision;
4. copied/adapted/excluded material, if any;
5. similarity, license, and secret scans before release.

## skeinlet edition

The tree is an independent catalog and stdlib-only MCP server. Do not
copy ECC, Superpowers, or other upstream `SKILL.md` files into it. User packs
belong in the overlay directory, not in `catalog/`.


Do not ask an AI system to rewrite a named upstream file or reproduce a named
upstream prompt. Give the implementation system only the abstract contract.

## Release rule

An unresolved provenance or license item is a release blocker. This policy
reduces risk but is not legal advice and does not guarantee that a future claim
cannot arise. Obtain qualified legal review before distributing a clean-room
edition as an independent work.
