# Regências

Reviewed 2026-12-17 from API `src/modules/regencias/controllers/regencia.controller.ts`,
`services/regencia.service.ts` and `providers/regencia-clock.ts`.

## GET /api/v1/regencias/current

- **Auth:** public.
- **Params / body:** none.
- **200:** `{ ano: number, regencia: { orixas: { id: number, nome: string }[] } | null }`.
  Positive integer year as determined by API in America/Sao_Paulo; orixás in ritual order, unique by line ID, at least one if configured. Explicit null means not configured for that year.
- **Cache:** no-store; do not cache across the year change.
- **500:** `regencia_integrity_error` for corrupt records. Invalid response or request failure is unavailable, not unconfigured.
