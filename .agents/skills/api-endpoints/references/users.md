# Users

Reviewed 2026-12-28 from `users.controller.ts`, `users.service.ts`,
`users.entity.ts`, `update-profile.dto.ts`, `assign-role.dto.ts`,
`jwt.strategy.ts`.

Controller-wide `@Auth()`. `password` and `refreshToken` are `select: false`
and are omitted from user JSON. Token issue stays on `POST /auth/login` and
`POST /auth/refresh`.

**User JSON:** `{ id, name, username, createdAt, updatedAt }`. `username` is always a
string and is empty when the member has no login (`tb_user.username` NULL).

`GET /users/me` also returns `permissions: string[], permissionsAvailable: boolean`: the stored slug union for that user, the same set as `permissions` on `GET /rbac/users/:id/authorization`. Slugs are not expanded (`ponto:*` stays `ponto:*`). No new slug. An empty array with true confirms no permissions. False indicates unavailable information and an empty compatibility array. Older servers may omit the flag. List and profile updates omit both fields.

## GET /api/v1/users

- **Auth:** Bearer (any authenticated user; no permission slug)
- **Params / body:** none
- **200:** `User[]`, only rows with `username` and `password`. Members without an account, even with a
  username reserved by an invitation, are left out
  because this route does not require `member:read`; use `/members` for them.
- **401:** missing/invalid access token

## GET /api/v1/users/me

- **Auth:** Bearer (no `role:assign`)
- **Params / body:** none
- **200:** `{ id, name, username, createdAt, updatedAt, permissions: string[], permissionsAvailable: boolean }` (`findMe` on `req.user.id`; slugs already loaded by the JWT strategy via `RbacService.getAuthorization`)
- **401:** missing/invalid access token
- **404:** `User not found` (stale token / deleted user)

## PATCH /api/v1/users/me

Changes the password of the authenticated user (`req.user.id`). No extra permission
slug. Never changes `name`, `username`, roles or another user: the name is edited
only through the authorized member edit (`PATCH /members/:id`).

- **Auth:** Bearer
- **Body:**
  - `currentPassword` (string, required)
  - `newPassword` (string, optional) — omitted or empty changes nothing; only spaces is refused
  - `name` (string, trimmed, 1–255, optional, **deprecated**) — accepted only when equal to
    the current name, for clients that still send it. Do not send it in new code
- **200:** `User`. Without `newPassword` nothing is written or audited and sessions stay
- **400:** `Senha atual incorreta.` or Zod failure
- **403** `name_change_forbidden`: `name` differs from the current one. Nothing is saved,
  including the new password, and the sessions stay
- **401:** missing/invalid access token
- **500:** `audit_write_failed` (mutation rolled back)

Audit `action` `update`, `resourceType` `user`, `resourceId` the user id.
`before` is `{ id, name }`. `after` is `{ id, name, password_changed: true }`.
Hash, password and token are not stored in the audit row.

With `newPassword`, the password is stored with bcrypt and every session of the user is
closed: Redis mode ends them all; legacy mode replaces `tb_user.refreshToken`, so the
previous refresh JWT no longer matches `POST /auth/refresh`.

The change goes through the access barrier (see [auth.md](auth.md)). A 4xx refusal
changes nothing and keeps the sessions. **503** `access_pending` here means the new
password **was saved** but closing the sessions was not confirmed: access stays
restricted until reconciliation, so do not resend. A 500 also leaves access
restricted, with the change rolled back or unconfirmed.

Administrator password recovery has **no HTTP route**: it is a server command, see
`docs/recuperacao-administrador.md`.

Declared **before** `/:id/roles`; `/me` is not captured as an id.

## POST /api/v1/users/:id/roles

Slug-based assign. Id-based assign is in [rbac.md](rbac.md).

- **Auth:** Bearer + `role:assign`
- **Params:** `id` (int, `ParseIntPipe`) — target `tb_user.id`
- **Body:**
  - `role` (string, max 64) — existing role slug, `/^[a-z][a-z0-9_-]*$/`
- **201:** `{ roles: string[], permissions: string[] }` for that user
- **400:** invalid slug
- **401 / 403:** authz
- **404:** `User not found` or `Role not found`

Custom slugs are accepted, not only `admin` / `editor`.
