# API (base `/api`)

| Method | Path | Notes |
|---|---|---|
| GET | /health | Database check |
| GET | /locations?q= | 2 to 80 characters, up to 8 results |
| GET | /transit | Jeepney routes, current fare tariffs, tricycle zones and their sources |
| GET | /reports/recent | Confirmed or verified, unexpired; no author or coordinates |
| POST | /auth/register | `{email, displayName, password}` (password 10+) |
| POST | /auth/login | `{email, password}` |
| POST | /auth/logout | Needs `X-CSRF-Token` |
| GET | /auth/me | `{user, csrfToken}` or `{user: null}` |
| GET | /admin/audit-logs | ADMIN role only |

Unsafe methods require an `Origin` equal to `WEB_ORIGIN`. Errors are `{ "error": "..." }`.
