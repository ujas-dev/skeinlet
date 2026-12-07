---
name: security
description: Security rules — secrets never in git/logs/chat, validate at boundaries, deny destructive paths by default, no ToS scraping, no unattended posting.
---

# Security rules (binding)

1. **Secrets.** Never write tokens/keys/passwords to git, logs, or chat. Redact before writing. Do not read `.env`/credential files unless explicitly asked; never commit them.
2. **Input boundaries.** Validate untrusted input with allowlists at the boundary before it reaches a sink (exec, SQL, path, HTML, network).
3. **Destructive paths denied by default.** Recursive delete of `/`/`$HOME`/repo root, force-push to a protected branch, `DROP`/`TRUNCATE`, production deploy, writes outside repo/overlay — require an explicit, specific yes.
4. **Injection.** No string-built shell/SQL; use argument arrays and parameterized queries. Guard path traversal and zip-slip.
5. **SSRF/egress.** User input must not choose arbitrary hosts/schemes; allowlist.
6. **Output encoding.** Escape HTML; never render untrusted text as markup.
7. **Dependencies.** Pin and vet; no vulnerable or untrusted sources. No vendored runtimes.
8. **No ToS scraping, no unattended social posting, paper-trading default.**
9. **Least privilege.** Request only the scopes/timeouts you need; fail closed.
10. **Report vulnerabilities privately**; do not publish exploit detail before a fix.
