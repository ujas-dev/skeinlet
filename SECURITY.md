# Security

skeinlet is a **localhost** MCP server by default. This document describes its threat
model and the controls built in.

## Default posture
- Binds `127.0.0.1` by default (`HOST` env to change).
- **CORS is same-origin only.** `Access-Control-Allow-Origin` is set only for the serving
  origin, or for an origin you name in `SKEINLET_ALLOW_ORIGINS`. Cross-origin preflight
  (`OPTIONS`) is rejected with `403`, an unlisted `Origin` header gets `403` on every route
  except `/health`, and requests carrying `Sec-Fetch-Site: cross-site` are rejected with `403`.
  This blocks drive-by CSRF from arbitrary websites against your local server.
- **`/health` stays open** from any origin on purpose, so liveness probes work. It returns
  only status, version, transport and port.
- **No secrets in the repo.** A built-in scanner (`catalog/scripts/scan-secrets.mjs`) runs in
  release checks.

## Allowing another origin
A browser page on a different origin cannot reach the API unless you name it:

```bash
SKEINLET_ALLOW_ORIGINS="https://demo.example" node server.mjs
```

Only list origins you control. An allowlisted origin still needs the token when
`SKEINLET_TOKEN` is set.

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

## Verified behaviour
These checks run in `node test.mjs`, so a regression fails CI:

| Case | Expected |
|---|---|
| Cross-origin preflight to `/mcp` | 403, no `Access-Control-Allow-Origin` |
| Same-origin preflight | 204, origin echoed |
| Cross-origin `GET /api/summary` | 403 |
| `POST /mcp` with `Sec-Fetch-Site: cross-site` | 403 |
| Foreign origin even with a valid token | 403, because the origin is not allowlisted |
| Allowlisted origin without a token | 401 when `SKEINLET_TOKEN` is set |
| Allowlisted origin with a token | 200 |
| `GET /health` from any origin | 200 |
| Wildcard `Access-Control-Allow-Origin: *` | never emitted |

## Threat model / non-goals
- Trusted: the local user, the same-origin UI served by this process, and loopback clients.
- Not trusted: cross-origin browser requests, remote network clients without a token.
- The server does not execute arbitrary shell from tool input; `pack_add kind=script` writes a
  file the user must run deliberately.

## Reporting
Please report vulnerabilities privately to the maintainers rather than opening a public issue
with exploit details. Do not include live secrets in reports.
