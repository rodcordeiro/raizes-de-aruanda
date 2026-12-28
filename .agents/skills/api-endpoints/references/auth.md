# Auth

Reviewed 2026-12-28 from `auth.controller.ts`, `auth.service.ts`,
`local.strategy.ts`, `jwt.strategy.ts`, `refreshToken.strategy.ts`,
`src/modules/sessions/`, `src/modules/access/`.

**Token pair**

| Field | Meaning |
| --- | --- |
| `accessToken` | JWT signed with `JWT_SECRET`; expires per `JWT_EXPIRES`, or in 1 hour in Redis mode |
| `refreshToken` | JWT signed with `JWT_REFRESH_SECRET`; 10 days. Redis mode: 15 days on login, 10 days on renewal |
| `expires` | `Date#setHours(+1)` — epoch **milliseconds**, not JWT expiry |

Access-token validation decrypts the inner payload with `ENC_SECRET` and
reloads roles/permissions from the database on every request.

## Session storage modes

`SESSION_STORE_DRIVER` picks the store. `legacy` (default) keeps one refresh per
user in `tb_user.refreshToken` and does not check the session on protected
access. `redis` keeps independent sessions; tokens carry `sid`, and the refresh
also carries `jti`. Success bodies are identical in both modes. Redis mode is
implemented in a branch and stays off until the SPEC-080 cutover (API-17).

Redis mode adds `code` to the Nest envelope (`{ statusCode, message, error, code }`):

| Status | `code` | Where | Client action |
| --- | --- | --- | --- |
| 409 | `refresh_conflict` | refresh | Another renewal won less than 15 s ago. Session alive, no tokens issued: keep the winner's tokens |
| 401 | `refresh_obsolete` | refresh | Replaced token reused later. This session was closed: login |
| 401 | `session_invalid` | refresh, any Bearer route | Session missing, expired or closed: login |
| 503 | `session_unavailable` | login, register, refresh, logout, any Bearer route | Redis down. Keep the tokens and retry later |

A 401 **without** `code` comes from the JWT check. On a Bearer route the access
token is missing, malformed or expired, so try the refresh. On refresh the
refresh JWT itself is malformed or expired, so login.

## Access barrier (both modes)

Login, register, refresh and every Bearer route answer **503** with
`{ statusCode, message, error, code: "access_pending" }` while a sensitive change
to that user (today, the password) is running or could not be confirmed. The
state is in MySQL, so it survives a Redis restart. It is **not** an invalid
session: keep the tokens and retry later. Login reveals it only when the
credentials are right; otherwise it stays the usual 401. No `login_success` or
`login_failure` is recorded for that 503.

A login or refresh crossed by such a change also gets this 503 and no tokens,
even if the change has already finished; the retry then gets the definitive
answer. `session_unavailable` means Redis is down, `access_pending` means this
user is restricted. On Bearer routes and refresh the barrier is checked first.

## POST /api/v1/auth/login

- **Auth:** none (`LocalAuth`). Field is **`username`**, not Swagger's `login`.
- **Body:**
  - `username` (string) — `tb_user.username`
  - `password` (string) — compared with bcrypt; never logged
- **200:** `{ accessToken, refreshToken, expires, authenticated: true }`
- **401:** `username or password invalid`, also for a member without credentials
  or with a username and no password (same body as an unknown account)

Legacy mode replaces the user's stored refresh token; Redis mode opens a new session
and keeps the others. **503** `access_pending`, or `session_unavailable` in Redis mode. Best-effort audit:
`login_success` / `login_failure`.

## POST /api/v1/auth/register

- **Auth:** Bearer + `user:invite`
- **Body** (`CreateUserDTO`, **not** Zod-validated):
  - `name` (string)
  - `username` (string) — unique
  - `password` (string) — hashed on insert
- **201:** `{ accessToken, refreshToken, expires }` (no `authenticated`)
- **400:** `Username {username} already in use`, or `Username and password are required`
  when either is missing or blank. Other body fields are ignored
- **401 / 403:** missing token or permission

## POST /api/v1/auth/refresh

- **Auth:** refresh JWT in the body (`Reauth` / `jwt-refresh`). No access token.
- **Body:**
  - `refreshToken` (string) — the refresh JWT. Swagger `login` is unused.
- **201:** `{ accessToken, refreshToken, expires, authenticated: true }`
- **401:** invalid/expired refresh JWT, or a JWT that does not match the stored `tb_user.refreshToken`

- **503** `access_pending` in both modes; **409 / 401 / 503** with `code` in Redis mode, see above

Legacy mode issues a new pair and overwrites `tb_user.refreshToken`. Redis mode
rotates atomically inside the session and never writes to `tb_user`. A password change via
`PATCH /users/me` replaces that stored token, so the previous refresh JWT fails
here. Refresh-strategy claims are **not** re-read from RBAC; the following
access token is.

## POST /api/v1/auth/logout

- **Auth:** Bearer (no permission slug)
- **Params / body:** none
- **204:** empty body
- **401:** missing, invalid or expired access token; `session_invalid` in Redis mode
- **503:** `access_pending`, or `session_unavailable` in Redis mode

Redis mode closes only the session in the token; its access and refresh tokens stop
working and other devices stay signed in. Legacy mode has a single refresh per user,
so logout invalidates it, while the access token works until it expires.
