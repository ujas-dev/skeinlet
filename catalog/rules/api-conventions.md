---
name: api-conventions
description: HTTP API conventions — noun resources, correct status codes, consistent error envelope, cursor pagination, idempotency, and versioning.
---

# API conventions (binding)

1. **Resources are nouns**, plural, kebab-case: `/users`, `/team-members`. Verbs only for actions that aren't CRUD (`/orders/:id/cancel`).
2. **Methods**: GET safe/idempotent read; POST create/action; PUT full replace (idempotent); PATCH partial; DELETE idempotent.
3. **Status codes**: 200/201/204 success; 400 validation; 401 unauthenticated; 403 unauthorized; 404 missing; 409 conflict; 422 semantic; 429 rate-limited; 5xx never leak internals.
4. **Error envelope** is consistent: `{ error: { code, message, details? } }`. No stack traces to clients.
5. **Pagination**: cursor preferred over offset; stable ordering; bounded page size.
6. **Idempotency**: support idempotency keys for retryable writes.
7. **Versioning**: version in the path or header; deprecate with notice, never break silently.
8. **Validation**: schema-validate at the boundary; reject unknown fields; fail closed.
