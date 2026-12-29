# Member settings (parâmetros dos filhos)

Reviewed 2026-12-28 from `src/modules/members/controllers/member-settings.controller.ts`,
`dtos/member-settings.dto.ts`, `services/member-settings.service.ts` and `member-eligibility.ts`.
SPEC-080 API-08, implemented in a branch, not published.

Both routes need Bearer with `member:read` + `member:settings` and send
`Cache-Control: no-store` on success.

| Method and path | Input | Success |
| --- | --- | --- |
| `GET /api/v1/member-settings` | none | 200 `{ returnWaitMonths, revision }` |
| `PUT /api/v1/member-settings` | header `Idempotency-Key`, `{ revision, returnWaitMonths }` | 200 `{ returnWaitMonths, revision }` |

## Rules

- `returnWaitMonths`: calendar months between a dismissal and the first day the return may
  start. Integer from 0, initially 6. The only ceiling is the calendar: counted from today, the
  wait must end by 9999-12-31.
- Zero removes only the wait, not the other return requirements.
- The value applies at once to every closed link, including earlier dismissals, and never to
  concluded returns. No member is changed; read the result in `returnEligibility` of
  [`GET /members/:id`](members.md).
- The body is strict. A save that changes nothing keeps the revision and is not audited.
- `Idempotency-Key` follows the rules in [members.md](members.md).
- Changes are in `GET /audit-logs` with `resourceType` `member_settings`, before and after.

## Errors

- **400:** Zod failure; `idempotency_key_required`; `member_wait_out_of_range` with
  `fields: ['returnWaitMonths']` and `max`, the largest value accepted today.
- **401 / 403:** missing session / missing either permission, also on repetitions.
- **409:** `member_settings_revision_conflict` (keep the draft and offer to reload);
  `idempotency_key_conflict`.
- **500:** `audit_write_failed`; nothing was saved.
