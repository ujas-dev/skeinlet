# Security

skeinlet is a **localhost** MCP server by default. This document describes its threat
model and the controls built in.

## Default posture
- Binds `127.0.0.1` by default (`HOST` env to change).
- **CORS is same-origin only.** Cross-origin preflight (`OPTIONS`) is denied, and responses
  carry `Access-Control-Allow-Origin` only for the serving origin. Requests with
  `Sec-Fetch-Site: cross-site` are rejected with `403`. This blocks drive-by CSRF from
  arbitrary websites against your local server.
- **No secrets in the repo.** A built-in scanner (`catalog/scripts/scan-secrets.mjs`) runs in
  release checks.

## Optional access token
Set `SKEINLET_TOKEN=<value>` to require authentication from **non-loopback** clients on
`/api/*`, `/mcp`, and `/action`:

```
Authorization: Bearer <value>
# or
X-Skeinlet-Token: <value>
```

Loopback requests and the same-origin desktop UI remain trusted, so the local experience is
unchanged. Use a token (plus TLS via a reverse proxy) before exposing the server beyond
`127.0.0.1`.

## Threat model / non-goals
- Trusted: the local user, the same-origin UI served by this process, and loopback clients.
- Not trusted: cross-origin browser requests, remote network clients without a token.
- The server does not execute arbitrary shell from tool input; `pack_add kind=script` writes a
  file the user must run deliberately.

## Reporting
Please report vulnerabilities privately to the maintainers rather than opening a public issue
with exploit details. Do not include live secrets in reports.
