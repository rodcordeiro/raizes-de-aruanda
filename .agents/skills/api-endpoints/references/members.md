# Members (filhos da Casa)

Reviewed 2026-12-28 from `src/modules/members/controllers/members.controller.ts`,
`dtos/member.dto.ts`, `services/members.service.ts`, `services/member-mutation.service.ts`,
`services/member-assignments.service.ts`, `member-lines.ts`,
`member-registration.ts`, `member-audit.ts`, `member-errors.ts` and
`src/modules/idempotency/`. SPEC-080 API-06 and API-07, implemented in a branch, not published.

The member is the `tb_user` row and keeps its ID. All routes need Bearer and send
`Cache-Control: no-store` on success. Permissions are cumulative.

| Method and path | Permissions | Input | Success |
| --- | --- | --- | --- |
| `GET /api/v1/members` | `member:read` | query `q`, `status`, `hierarchyId`, `page`, `pageSize` | 200 `{ items: Summary[], total, page, pageSize }` |
| `POST /api/v1/members` | `member:read` + `member:edit` | header `Idempotency-Key`, `Registration` | 201 `{ id, revision }` |
| `GET /api/v1/members/assignment-options` | `member:read` | none | 200 `{ hierarchies: { id, name }[], functions: { id, kind, name }[] }` |
| `GET /api/v1/members/:id` | `member:read` | id | 200 `Member` |
| `PATCH /api/v1/members/:id` | `member:read` + `member:edit` | `{ revision, ...changed fields }` | 200 `{ id, revision }` |
| `GET /api/v1/members/:id/audit` | `member:read` + `member:edit` | query `page`, `pageSize` | 200 `{ items: AuditItem[], total, page, pageSize }` |

## Shapes

`Summary` = `{ id, name, socialName, age, hierarchy, status }`. `hierarchy` is
`{ id, name }` or null. Never add contacts here.

`Registration`:

| Field | Rule |
| --- | --- |
| `name` | required, 1–255 |
| `birthDate` | required, `YYYY-MM-DD`, from 1900-01-01 to today |
| `phone`, `whatsapp` | at least one; 8–15 digits, optional leading `+`; spaces, `.`, `-` and parentheses are removed |
| `emergencyContact` | required `{ name, relationship, phone?, whatsapp? }`, at least one number |
| `guardian` | required under 18, optional otherwise: contact fields + `verifiedOn` (date of the check, up to today) |
| `socialName`, `email`, `joinedOn` | optional; `joinedOn` from `birthDate` to today |
| `hierarchyId` | optional, one ID from `assignment-options`; null clears |
| `functionIds` | optional, distinct IDs from `assignment-options`; returned in catalog order |
| `coroaLineIds`, `ajuntoLineIds` | optional, independent, distinct `tb_linhas` IDs of category `Orixá`; the sent order is kept |
| `guides` | optional `{ name (1–255), lineId }[]`, line of category `Guia`, no identical pair; sending the field, even `[]`, needs `member:guides` too |

Assignment lists hold up to 100 items. Take the lines from the public `GET /lines`,
filtering by `categoria.nome` (`Orixá` or `Guia`).

`Member` = the registration fields (null when absent) plus `id`, `revision`, `age`,
`status` (`ativo` or null), `periods: { id, startedOn, endedOn }[]`, `access: { loginEnabled }`,
`hierarchy: { id, name } | null`, `functions: { id, kind, name }[]` (`kind` is `ritual` or
`administrative`), `coroa` and `ajunto` as `{ id, name }[]`, `registrationIncomplete`, `createdAt`, `updatedAt`. `guardian.verifiedBy` is
`{ id, name }`, the operator who recorded the check; it is never accepted as input.
`guides: { name, line: { id, name } }[]` comes only with `member:guides`; otherwise the key is
absent. Names of lines are always the current ones.

`AuditItem` = `{ id: string, operation, actor: { id, username }, createdAt, changes }`, newest first.
A change is `{ field, before, after }`; creation has no `before`. A field the reader
may not see comes as `{ field, restricted: true }` (`guides` without `member:guides`).
Assignments appear as `hierarchy`, `functions`, `coroa`, `ajunto` and `guides`, with the names
of that moment: a later rename does not change the trail.

## Rules

- "Today" and ages use the civil date in America/Sao_Paulo.
- Bodies and queries are strict: unknown fields fail with 400, including `status`,
  `username`, `password` and unsupported filters.
- List: `q` (max 100) searches full or social name literally; `status` accepts `ativo`;
  `pageSize` default 25, max 100; ordered by name, then ID.
- POST creates an `ativo` member without login and opens the link period, whose start is
  `joinedOn` or null.
- PATCH: omitted keeps, null clears an optional field, contacts and
  assignment lists are replaced whole, and an empty list clears. A save
  that changes nothing keeps the revision and is not audited.
- Legacy rows appear with `registrationIncomplete: true` and `status: null`. They accept partial
  updates; the flag clears when every required field is valid. The status stays null.
- `Idempotency-Key`: 8–255 visible ASCII characters, no spaces, valid for 24 hours per author.
  An identical repetition returns the same 201 without a new member or log. A refused
  request leaves the key free, so the corrected form may reuse it.

## Errors

- **400:** Zod failure; `idempotency_key_required`; `member_fields_required` and
  `member_dates_invalid`, both with `fields: string[]`; `member_assignments_invalid` with
  `fields` naming the inputs with an unknown option or a line of another category.
- **401 / 403:** missing session / missing any permission, also on repetitions;
  `member_guides_forbidden` when only `member:guides` is missing for `guides`.
- **404:** `member_not_found`.
- **409:** `member_revision_conflict` (keep the draft and offer to reload);
  `idempotency_key_conflict` (same key, different data).
- **500:** `audit_write_failed`; nothing was saved.

`GET /api/v1/audit-logs` shows only metadata for `resourceType` `member`: `before` and `after` are null.
