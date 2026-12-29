# Members (filhos da Casa)

Reviewed 2026-12-29 from `src/modules/members/controllers/members.controller.ts`,
`dtos/member.dto.ts`, `services/members.service.ts`, `services/member-mutation.service.ts`,
`services/member-assignments.service.ts`, `services/member-access.service.ts`,
`services/member-transitions.service.ts`, `member-transitions.ts`,
`services/member-exports.service.ts`, `member-csv.ts`, `member-pdf.ts`, `member-lines.ts`,
`member-registration.ts`, `member-audit.ts`, `member-errors.ts` and
`src/modules/idempotency/`. SPEC-080 API-06, API-07 and API-09 to API-12, implemented in a branch, not published.

The member is the `tb_user` row and keeps its ID. All routes need Bearer and send
`Cache-Control: no-store` on success. Permissions are cumulative.

| Method and path | Permissions | Input | Success |
| --- | --- | --- | --- |
| `GET /api/v1/members` | `member:read` | query `q`, `status`, `hierarchyId`, `page`, `pageSize` | 200 `{ items: Summary[], total, page, pageSize }` |
| `GET /api/v1/members/export.csv` | `member:read` + `member:export` | query `q`, `status`, `hierarchyId` | 200 CSV file, see [Export](#csv-export) |
| `GET /api/v1/members/:id/export.pdf` | `member:read` + `member:export` | id | 200 PDF file, see [PDF export](#pdf-export) |
| `POST /api/v1/members` | `member:read` + `member:edit` | header `Idempotency-Key`, `Registration` | 201 `{ id, revision }` |
| `GET /api/v1/members/assignment-options` | `member:read` | none | 200 `{ hierarchies: { id, name }[], functions: { id, kind, name }[] }` |
| `GET /api/v1/members/:id` | `member:read` | id | 200 `Member` |
| `PATCH /api/v1/members/:id` | `member:read` + `member:edit` | `{ revision, ...changed fields }` | 200 `{ id, revision }` |
| `POST /api/v1/members/:id/access` | `member:read` + `member:access` | header `Idempotency-Key`, `{ revision, action }` | 200 `{ id, revision, blocked, disabled }` |
| `POST /api/v1/members/:id/transitions` | `member:read` + `member:status` | header `Idempotency-Key`, `Transition` | 200 `{ id, revision, status, periodId }` |
| `POST /api/v1/members/:id/invitations` | `member:read` + `user:invite` | `{ revision, username? }` | 201 `{ id, revision, username, link, expiresAt }` |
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
`status` (`ativo`, `licenciado`, `afastado`, `suspenso`, `desligado` or null), `periods: { id, startedOn, endedOn }[]`, `transitions` and `possibleTransitions` (below), `returnEligibility`, `settingsRevision`, `access` (below),
`hierarchy: { id, name } | null`, `functions: { id, kind, name }[]` (`kind` is `ritual` or
`administrative`), `coroa` and `ajunto` as `{ id, name }[]`, `registrationIncomplete`, `createdAt`, `updatedAt`. `guardian.verifiedBy` is
`{ id, name }`, the operator who recorded the check; it is never accepted as input.
`guides: { name, line: { id, name } }[]` comes only with `member:guides`; otherwise the key is
absent. Names of lines are always the current ones.

`access` = `{ loginEnabled, hasCredentials, blocked, disabled }`, all boolean. `hasCredentials`:
username and password exist. `blocked`: manual block. `disabled`: administrative disabling.
`loginEnabled`: credentials, neither restriction and a `status` that is not `afastado`, `suspenso` or `desligado`. The username is never returned.
`returnEligibility` is `{ eligibleOn, eligible }` while the member is `afastado` or `suspenso` (always
six calendar months) or `desligado` (the current
[member settings](member-settings.md), whose revision is `settingsRevision`), otherwise null.
It is computed on each read. `eligibleOn` is null if it falls after 9999-12-31. `eligible` only means the
wait is over: nothing is reactivated.

`transitions`, oldest first: `{ id, periodId, action, status, effectiveOn, leaveCategory,
expectedReturnOn, firstGiraOn, acceptedOn, registeredAt, registeredBy: { id, name } }`. `status` is the one it led to,
`effectiveOn` the civil date it applies from and `registeredAt` the instant it was recorded.
The key `leaveCategory` comes only with `member:status`.
`firstGiraOn` and `acceptedOn` are filled only by `novo_ingresso`.
`possibleTransitions` = `{ action, earliestOn }[]`: what the situation allows today, with the smallest
`effectiveOn` (null: no known limit); the largest is today. Offer only these, and only with
`member:status`: the list does not depend on who reads.

`AuditItem` = `{ id: string, operation, actor: { id, username }, createdAt, changes }`, newest first.
A change is `{ field, before, after }`; creation has no `before`. A field the reader
may not see comes as `{ field, restricted: true }` (`guides` without `member:guides`,
`leaveCategory` without `member:status`, `username` without `user:invite`).
Assignments appear as `hierarchy`, `functions`, `coroa`, `ajunto` and `guides`, with the names
of that moment: a later rename does not change the trail. Access commands use the
action as `operation`, with `accessBlocked` or `accessDisabled` as the field. Every transition is
`transition`, with `status`, `effectiveOn` and, when they apply, `leaveCategory`,
`expectedReturnOn`, `firstGiraOn`, `acceptedOn` and `accessBlocked`; `novo_ingresso` also lists the `hierarchy` and
`functions` that changed.

## Rules

- "Today" and ages use the civil date in America/Sao_Paulo.
- Bodies and queries are strict: unknown fields fail with 400, including `status`,
  `username`, `password` and unsupported filters.
- List: `q` (max 100) searches full or social name literally; `status` accepts `ativo`, `licenciado`,
  `afastado`, `suspenso` or `desligado`;
  `pageSize` default 25, max 100; ordered by name, then ID.
- POST creates an `ativo` member without login and opens the link period, whose start is
  `joinedOn` or null.
- PATCH: omitted keeps, null clears an optional field, contacts and
  assignment lists are replaced whole, and an empty list clears. A save
  that changes nothing keeps the revision and is not audited.
- Legacy rows appear with `registrationIncomplete: true` and `status: null`. They accept partial
  updates; the flag clears when every required field is valid. The status stays null until
  `informar_ativo`.
- `birthDate` and `joinedOn` cannot move past the first transition.
- `Idempotency-Key`: 8–255 visible ASCII characters, no spaces, valid for 24 hours per author.
  An identical repetition returns the same 201 without a new member or log. A refused
  request leaves the key free, so the corrected form may reuse it.

## Transition command

`Transition` = `{ revision, action, effectiveOn }` plus the fields of the action. Any other field fails.

| `action` | From → to | Extra fields | Login |
| --- | --- | --- | --- |
| `informar_ativo` | null (legacy) → `ativo` | | unchanged; opens the period, starting at `joinedOn` or null |
| `licenciar` | `ativo` → `licenciado` | `leaveCategory` (`profissional` or `saude`), `expectedReturnOn?` | kept |
| `afastar` / `suspender` | `ativo` → `afastado` / `suspenso` | | ends every session, as `block` does |
| `reativar` | `licenciado`, `afastado`, `suspenso` → `ativo` | `confirmed: true` | after `afastado` or `suspenso`: allowed again, removing the manual block but not the disabling; old sessions stay ended |
| `desligar` | `ativo`, `licenciado`, `afastado`, `suspenso` → `desligado` | | ends every session, as `block` does; closes the period on `effectiveOn` |
| `novo_ingresso` | `desligado` → `ativo` | `confirmed: true`, `settingsRevision`, `threeGirasAttested: true`, `firstGiraOn`, `acceptedOn`, `hierarchyId`, `functionIds` | allowed again, removing the manual block but not the disabling; old sessions stay ended |

- Everything else is refused. Nothing changes on its own date.
- `desligar` does not wait for a suspension to end. A legacy member needs `informar_ativo` first.
- `novo_ingresso` opens another period on the same member, starting on `effectiveOn`; the previous one stays.
  Required order: `returnEligibility.eligibleOn` ≤ `firstGiraOn` ≤ `acceptedOn` ≤ `effectiveOn` ≤ today.
- `hierarchyId` (null for none) and `functionIds` (may be empty) are required and replace the previous ones: show the
  current values for the operator to confirm, never resend them silently. Coroa, ajuntó and guides do not change.
- `settingsRevision` is the one read with the member. If the wait changed since, 409: read the member again.
- A wait of zero does not dispense with `novo_ingresso`. Never ask for or send details of the game.
- `effectiveOn`: up to today, not before birth, joining, the last transition or, to return, the date in `returnEligibility.eligibleOn`. A leave may end on any day.
- `expectedReturnOn` may be in the future, not before `effectiveOn`, and has no effect.
- Ending a leave keeps a manual block.
- There is no free text and no correction: a recorded transition is never changed.

## Invitation

Issues the link with which the member creates the first password. Accepting it: `POST /auth/invitations/accept` in [auth.md](auth.md).

- Allowed for `ativo` or `licenciado`, neither blocked nor disabled, with no password.
- `username`: 1–255 characters, trimmed, no spaces, unique ignoring what the column collation ignores.
  Required on the first invitation; later, omitted keeps the reserved one and another value replaces it.
  Reserving it is not an account: login keeps failing and `GET /users` does not list the member.
- `link` = `WEB_BASE_URL` + `/convite?codigo=<uuid>`, valid until `expiresAt` (24 hours, ISO instant). It is a credential:
  show it once for manual sharing, and never store, log or send it to analytics.
- Every call issues another link and invalidates the previous one. There is no `Idempotency-Key`. If the answer is lost,
  read the member again and issue with the new `revision`.
- Blocking, disabling, `afastar`, `suspender`, `desligar` and a password set by recovery also invalidate the link.
- In the audit, `operation` is `invite`, with `username` (when it changes) and `invitationExpiresAt`.

## Access command

- `action`: `block`, `unblock`, `disable` or `enable`. Block and disabling are independent of each
  other and of `status`; the login needs both off. Nothing is deleted and the member stays readable.
- `block` and `disable` end every session: access and refresh tokens answer **401**
  `session_invalid` (in legacy mode the refresh may come without `code`), and login gives the same 401 as a wrong password.
- `unblock` and `enable` only allow a new login. Old tokens never work again.
- An action already in effect keeps the revision and is not audited. A member without
  credentials can be blocked in advance.
- An identical repetition within 24 hours returns the first result, even if the state changed
  since: read the member again to show the current state.

## CSV export

API-14, implemented in a branch, not published. Same filters, selection and order as the list, with
every page. `page`, `pageSize` and unknown filters fail with 400.

- UTF-8 with BOM, separator `;`, CRLF, every cell quoted. The first row is
  `Nome completo`, `Apelido/Nome social`, `Idade`, `Hierarquia`, `Situação`. Absent values are empty;
  `Situação` uses the API value (`ativo`). An empty selection returns only the header.
- A cell that a spreadsheet could evaluate gets a leading `'`.
- Headers: `Content-Type: text/csv; charset=utf-8`,
  `Content-Disposition: attachment; filename="filhos-YYYY-MM-DD.csv"`,
  `Cache-Control: no-store, private`, `X-Content-Type-Options: nosniff`.
- Above `MEMBER_EXPORT_MAX_ROWS` (default 10000) nothing is delivered: 400
  `member_export_too_large` with `max`. Ask the user to refine the filters.
- The delivery is audited before the first byte. If that fails, 500 `audit_write_failed` and no
  file; the user may try again. Errors are JSON, so check the status before saving the body.

## PDF export

API-15, not published. The registration of one member, assignments, situation, periods and
transitions. No audit trail, login state, username or authors of the transitions.

- Same projection as `GET /:id`: guides only with `member:guides`, leave category only with
  `member:status`. Without the permission the file does not mention them.
- Headers: `Content-Type: application/pdf`,
  `Content-Disposition: attachment; filename="ficha-YYYY-MM-DD.pdf"`,
  `Cache-Control: no-store, private`, `X-Content-Type-Options: nosniff`. Neither the file name nor
  its metadata has the member name.
- Audited before the first byte with `{ format: 'pdf', guides }`. If that fails, 500
  `audit_write_failed` and no file. 404 `member_not_found`. Errors are JSON: check the status first.

## Errors

- **400:** Zod failure; `idempotency_key_required`; `member_fields_required` and
  `member_dates_invalid`, both with `fields: string[]`; `member_assignments_invalid` with
  `fields` naming the inputs with an unknown option or a line of another category;
  `member_transition_date_invalid` with `fields` (`effectiveOn`, `expectedReturnOn`, `firstGiraOn`, `acceptedOn`);
  `member_export_too_large` with `max`; `member_username_required` with `fields`.
- **401 / 403:** missing session / missing any permission, also on repetitions;
  `member_guides_forbidden` when only `member:guides` is missing for `guides`.
- **404:** `member_not_found`.
- **409:** `member_revision_conflict` (keep the draft and offer to reload);
  `idempotency_key_conflict` (same key, different data);
  `member_invitation_not_allowed` (the member cannot be invited); `member_username_taken` with `fields`;
  `member_transition_not_allowed` (the situation does not admit the action);
  `member_return_not_eligible` with `eligibleOn` (the wait is not over);
  `member_settings_revision_conflict` on `novo_ingresso` (the wait changed since the member was read);
  `LAST_ADMIN_PROTECTED` when `block`, `disable`, `afastar`, `suspender` or `desligar` would leave nobody with a usable login and
  `role:assign` (body `{ code, message }`, as in RBAC). Nothing changes and the sessions stay.
- **503:** `invitation_not_configured` (no `WEB_BASE_URL`, or sessions in legacy mode: retrying does not help);
  `invitation_unavailable` (Redis failed: nothing was reserved, but the previous link may be invalid).
- **503:** `access_pending` on `block`, `disable`, `afastar`, `suspender` or `desligar`: the restriction **was saved**, the session
  revocation was not confirmed. The member stays without access until the reconciler finishes. Reload the member.
- **500:** `audit_write_failed`; nothing was saved. On the same five commands the member's access
  stays restricted (`access_pending`) until the reconciler releases it.

`GET /api/v1/audit-logs` shows only metadata for `resourceType` `member`: `before` and `after` are null.
