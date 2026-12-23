# RBAC

Reviewed 2026-12-22 from `rbac.controller.ts`, `role.dto.ts`,
`upsert-permission.dto.ts`, `rbac.service.ts`. Class-wide Bearer + `role:assign`.
Cascade semantics: `$db-schema` → `references/rbac.md`. Human notes: `docs/rbac-api.md`.

IDs: positive signed MySQL INT (`1..2147483647`). Link PUT/DELETE are
idempotent while the referenced rows exist.

**Errors:** 400 invalid input; 401; 403; 404 missing user/role/permission;
409 duplicate role slug or concurrent FK miss (`ER_DUP_ENTRY` /
`ER_NO_REFERENCED_ROW_2`).

## GET /api/v1/rbac/roles

- **Auth:** Bearer + `role:assign`
- **Params / body:** none
- **200:** `{ id, slug, name, version, userCount }[]` ordered by slug

## POST /api/v1/rbac/roles

Creates a role with **no** permissions and **no** users.

- **Auth:** Bearer + `role:assign`
- **Body:**
  - `slug` (string, max 64) — `/^[a-z][a-z0-9_-]*$/`
  - `name` (string, trimmed, 1..100)
- **201:** `{ id, slug, name, version }`
- **409:** `Role slug already exists`

## PATCH /api/v1/rbac/roles/:id

- **Auth:** Bearer + `role:assign`
- **Params:** `id` — role id
- **Body:** at least one of `slug`, `name` (same constraints as create); optional `version` (positive int from the role detail)
- **200:** `{ id, slug, name, version }`
- **404:** `Role not found`
- **409:** `Role slug already exists`, or `RBAC_VERSION_CONFLICT` with `currentVersion` when `version` is stale. Omitting `version` (legacy clients) skips the check

## DELETE /api/v1/rbac/roles/:id

- **Auth:** Bearer + `role:assign`
- **Params:** `id` — role id
- **Body:** none
- **204:** empty
- **404:** `Role not found`

A linked role returns 409 ROLE_IN_USE. Only grants cascade after the membership check.

## GET /api/v1/rbac/roles/:id/permissions

- **Auth:** Bearer + `role:assign`
- **Params:** `id` — role id
- **Body:** none
- **200:** `{ id, slug }[]` ordered by slug
- **404:** `Role not found`

## PUT /api/v1/rbac/roles/:id/permissions/:permissionId

- **Auth:** Bearer + `role:assign`
- **Params:** `id` role id; `permissionId` permission id
- **Body:** none
- **204:** empty
- **404:** role or permission missing

## DELETE /api/v1/rbac/roles/:id/permissions/:permissionId

Removes this role's grant only. Other roles may still grant the same slug.

- **Auth:** Bearer + `role:assign`
- **Params:** `id` role id; `permissionId` permission id
- **Body:** none
- **204:** empty
- **404:** role or permission missing

## GET /api/v1/rbac/users/:id/authorization

- **Auth:** Bearer + `role:assign`
- **Params:** `id` — user id
- **Body:** none
- **200:** `{ roles: string[], permissions: string[] }` (union of the user's roles)
- **404:** `User not found`

## PUT /api/v1/rbac/users/:id/roles/:roleId

Id-based assign. Slug-based assign: [users.md](users.md) `POST /users/:id/roles`.

- **Auth:** Bearer + `role:assign`
- **Params:** `id` user id; `roleId` role id
- **Body:** none
- **200:** `{ roles: string[], permissions: string[] }`
- **404:** user or role missing

## DELETE /api/v1/rbac/users/:id/roles/:roleId

- **Auth:** Bearer + `role:assign`
- **Params:** `id` user id; `roleId` role id
- **Body:** none
- **200:** `{ roles: string[], permissions: string[] }` after revoke
- **404:** user or role missing

## GET /api/v1/rbac/permissions

- **Auth:** Bearer + `role:assign`
- **Params / body:** none
- **200:** `{ id, slug }[]` ordered by slug

## PUT /api/v1/rbac/permissions

Upsert by unique slug; does not rename and does not grant the slug to any role.

- **Auth:** Bearer + `role:assign`
- **Body:**
  - `slug` (string, max 100) — `resource:action`,
    `/^[a-z][a-z0-9_-]*:[a-z][a-z0-9_-]*$/`
- **200:** `{ id, slug }`

## GET /api/v1/rbac/roles/:id

Requires Bearer JWT and exact `role:assign`. Returns 200 with
`{id,slug,name,version,userCount,catalogVersion,permissions:[{id,slug}]}`.
The count covers assigned users. Grants are stored slugs, including any
legacy wildcards. A missing role returns 404.

## PUT /api/v1/rbac/roles/:id/permissions

Requires Bearer JWT and exact `role:assign`. Send the complete desired set
as `{"version":1,"catalogVersion":1,"permissionIds":[1,2]}`. Use the
revisions from the detail response (positive unsigned INT) and unique,
positive signed INT IDs. An empty array clears grants subject to protection.
Returns 200 with `{id,version,permissions:[{id,slug}]}`. A changed set
increments the role version once. Identical sets retain the version.

Invalid bodies or wildcard targets return 400. Missing roles or permission
IDs return 404. Conflicts return 409 with `code` and `message`.

- `RBAC_VERSION_CONFLICT` includes `currentVersion`.
- `RBAC_CATALOG_CONFLICT` includes `currentCatalogVersion`.
- `RBAC_WILDCARD_UNRESOLVED` requires manual review of a legacy wildcard
  with no matching explicit actions.
- `LAST_ADMIN_PROTECTED` prevents losing the last effective administrator.

Reload the role and catalog before retrying a conflict. The client expands
legacy wildcards to explicit catalog entries for review. The guard uses
exact slugs, so conversion can increase effective access. Future actions
are never granted automatically.

## Compatibility and atomicity

The legacy grant and membership routes remain available. The last-user
protection also applies to individual revocations. A role with users cannot
be deleted (409 `ROLE_IN_USE` with `userCount`). Users retain permissions
from other roles. User assignments do not bump the role version. Effective
metadata or grant changes increment it. Creating a permission increments
the catalog revision. Repeating an unchanged upsert produces no event.
Changes and audit snapshots commit together. Audit failure rolls back
links and revisions and returns a server error.
