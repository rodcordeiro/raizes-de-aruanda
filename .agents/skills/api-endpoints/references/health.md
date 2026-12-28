# Health

Reviewed 2026-12-28 from `src/modules/health/health.controller.ts`.
`VERSION_NEUTRAL` + global prefix → **`/api/health`**, not `/api/v1/health`.

## GET /api/health

- **Auth:** none
- **Params / body:** none
- **version:** API package version on success. Older deployments may omit it.
- **200:** Terminus payload when heap < 200MB and RSS < 3000MB:

```json
{
  "status": "ok",
  "version": "1.1.0",
  "info": {
    "memory_heap": { "status": "up" },
    "memory_rss": { "status": "up" }
  },
  "error": {},
  "details": {
    "memory_heap": { "status": "up" },
    "memory_rss": { "status": "up" }
  }
}
```

- **503:** Terminus response without the added version field, with `"status": "error"` when a memory check fails.
