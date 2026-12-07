---
name: api-design
description: Design HTTP/RPC APIs — resources, methods, status codes, pagination, errors, and versioning.
---

# Api Design

## Procedure
1. Model resources and relationships; choose nouns.
2. Methods/verbs and idempotency; safe vs unsafe.
3. Status codes: 2xx/3xx/4xx/5xx used precisely; error body shape consistent.
4. Pagination (cursor preferred), filtering, sorting.
5. Validation and limits; rate limiting.
6. Versioning strategy; deprecation policy.
7. Document with examples.

## Rules
- Consistent error schema; never leak internals.
- Backwards compatibility by default.
- Validate at the boundary.

## Output
Endpoint table, error schema, pagination, versioning note.

## Evidence
Example request/response per endpoint.
