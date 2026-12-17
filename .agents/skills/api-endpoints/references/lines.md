# Lines

Reviewed 2026-10-02 from `lines.controller.ts`, `create.dto.ts`, `update.dto.ts`,
`lines.service.ts`, `lines.entity.ts`. Controller `@Auth()`.

Mutations require `linha:*` and write `tb_audit_logs` in the same transaction.
Line snapshots include `saudacao`.

**Line JSON:** `{ id, nome, saudacao, ordem_xire, canal_youtube?, categoria, createdAt, updatedAt }`
`saudacao` is `string | null` (null when empty). `categoria` is the eager
`Category` object (typed as number in the entity).

## GET /api/v1/lines

- **Auth:** public
- **Params / body:** none
- **200:** `Line[]`

`ordem_xire` is `number | null`; NULL means not participating. Bulk and individual mutations are supported.

## GET /api/v1/lines/xire

- **Auth:** Bearer + `linha:update`
- **Params / body:** none
- **200:** `{ version: number, lineIds: number[] }` — consistent snapshot, ordered by position; empty array allowed.
- **500:** `xire_state_missing` if singleton absent.

## PUT /api/v1/lines/xire

- **Auth:** Bearer + `linha:update`
- **Body:** `{ version: number, lineIds: number[] }`; ordered unique positive IDs of Orixá lines; omitted participants removed, empty array allowed.
- **200:** canonical `{ version, lineIds }`; version increments only for changed positions.
- **400:** invalid payload or IDs.
- **409:** `xire_version_conflict`, no writes.
- **500:** missing singleton or `audit_write_failed`.
- Singleton lock, two-phase renumbering and consolidated audit in one transaction. Do not enable production editing before API-04 and backfill.

## GET /api/v1/lines/:id

- **Auth:** Bearer (not `@Public()`)
- **Params:** `id`
- **Body:** none
- **200:** `Line`
- **400:** `Line not found`

## POST /api/v1/lines

- **Auth:** Bearer + `linha:create`
- **Body:**
  - `nome` (string) — unique
  - `categoria` (number) — `tb_categorias.id`
  - `canal_youtube` (string url, optional)
  - `saudacao` (string, optional, trimmed, max 100) — empty or null stores NULL
  - `ordem_xire` (optional positive integer or null); non-null requires `linha:update` in addition to `linha:create` and `xireVersion` (expected global version).
- **409:** `xire_version_conflict`
- **201:** `Line`
- **400:** `Line {nome} already exists` or Zod failure
- **500:** `audit_write_failed`

## PUT /api/v1/lines/:id

- **Auth:** Bearer + `linha:update`
- **Params:** `id`
- **Body:** any subset of `nome`, `categoria`, `canal_youtube`, `saudacao` (same types as create). Omitted `saudacao` keeps the current value.
- Optional `ordem_xire`: omitted preserves, null removes, integer inserts/moves; explicit value requires `xireVersion`. Changing to non-Orixá removes automatically.
- **409:** `xire_version_conflict`
- **200:** `Line`
- **400 / 500:** missing row or audit failure

## DELETE /api/v1/lines/:id

Delete only when no pontos reference the linha; the app checks that, not FK CASCADE.

- **Auth:** Bearer + `linha:delete`
- **Params:** `id`
- **Body:** none
- **204:** empty; participant removal renumbers and increments version atomically.
- **400:** linked points
- **500:** missing row or `audit_write_failed`
