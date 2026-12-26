# API (base `/api`)

| Method | Path | Who | Notes |
|---|---|---|---|
| GET | /health | anyone | |
| GET | /locations?q= | anyone | 2 to 80 characters |
| GET | /transit | anyone | Routes, tariffs, posted matrix, zones, sources |
| GET | /reports/recent | anyone | Confirmed or verified only |
| POST | /auth/register, /auth/login, /auth/logout | anyone | |
| GET | /auth/me | anyone | Returns the CSRF token when signed in |
| DELETE | /auth/me | signed in | `{password}` |
| GET | /community/reports | anyone | All unexpired, with vote counts |
| POST | /community/reports | signed in | 5 an hour; duplicates refused |
| POST | /community/reports/:id/vote | signed in | `{confirms}`, not your own |
| PATCH | /community/reports/:id | moderator, admin | `{status}` |
| GET | /community/me | signed in | Points and badges |
| POST, PUT | /manage/routes[/:id] | data manager, admin | `{color, hex, name, status, places[]}` |
| POST | /assistant | signed in | `{messages}`, 20 an hour; 503 without a key |
| GET | /admin/audit-logs | admin | |

Unsafe methods need `Origin` equal to `WEB_ORIGIN`, and `X-CSRF-Token` when signed in. Errors are `{ "error": "..." }`.
