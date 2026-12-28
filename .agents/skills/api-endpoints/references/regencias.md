# Regência anual

Reviewed 2026-12-28 from API `src/modules/regencias/controllers/regencia.controller.ts`,
`controllers/regencia-admin.controller.ts`, `dtos/regencia.dto.ts`, `services/regencia.service.ts`,
`services/regencia-admin.service.ts` and `providers/regencia-clock.ts`.

`Regente` = `{ id: number, nome: string }`, in ritual order, with the current line name.
`Regencia` = `{ id, ano, version, orixas: Regente[] }`. Successful reads and writes with a body send `Cache-Control: no-store`.

| Method and path | Auth | Input | Success |
| --- | --- | --- | --- |
| `GET /api/v1/regencias/current` | Public | none | 200 `{ ano, regencia: { orixas } \| null }` |
| `GET /api/v1/regencias` | `regencia:read` | none | 200 `{ anoVigente, regencias: Regencia[] }`, year descending |
| `GET /api/v1/regencias/:id` | `regencia:read` | id | 200 `Regencia` |
| `POST /api/v1/regencias` | `regencia:read` + `regencia:create` | `{ ano, lineIds }` | 201 `Regencia`, version 1 |
| `PUT /api/v1/regencias/:id` | `regencia:read` + `regencia:update` | `{ version, lineIds }` | 200 `Regencia` |
| `DELETE /api/v1/regencias/:id?version=N` | `regencia:read` + `regencia:delete` | `version` required in the query | 204, no body |

## Rules

- `/current` picks the year in America/Sao_Paulo and ignores query parameters. Explicit `null` means not configured. It never exposes IDs of the regência, versions, history or future years.
- `ano`: positive integer up to the current year + 1. Immutable after creation.
- `lineIds`: non-empty, distinct, all in category Orixá. Xirê membership is irrelevant. Array order becomes positions 1..N.
- POST and PUT bodies are strict: unknown fields fail, including `ano` on PUT.
- PUT replaces the whole sequence. An identical sequence keeps the version; the operation is still audited.
- Deleting and registering the same year again yields a new ID.
- Do not send `Content-Type: application/json` on DELETE without a body: Fastify answers 400.

## Errors

- **400:** invalid DTO or ID, `regencia_invalid_year`, `regencia_invalid_line_ids`.
- **401 / 403:** missing JWT / missing any required slug. No wildcards.
- **404:** `regencia_not_found`.
- **409:** `regencia_year_conflict` (POST) or `regencia_version_conflict` (PUT, DELETE).
- **500:** `regencia_integrity_error` for corrupt records, `audit_write_failed` with full rollback.

Audit: resourceType `regencia`, actions `create`, `update`, `delete`, with ordered IDs and names before/after.
