# Uploads

Reviewed 2026-12-28 from `upload.controller.ts`, `upload.services.ts`,
`upload.constraints.ts`. Method is **PATCH**.
Both routes require Bearer + `ponto:create` **or** `ponto:update`, checked
before the body is read. Files go from memory straight to FTP `/pontos/{name}`;
the response is sent only after the transfer finishes.

Returned `url` is built as `http://raizes.rodrigocordeiro.com.br/pontos/{name}`.

**File JSON:** `{ name, originalName, mime, size, url }`
`name` is `{timestamp}_{random}.{ext}`. `ext` and `mime` come from the detected
content, not from the client's file name or declared type.

**Limits:** 20 MB per file; audio only (mp3, m4a, ogg, wav, aac), identified by
content signature.

| Status | When |
| --- | --- |
| 400 | Missing or empty file (including a JSON body), wrong field name, too many files |
| 401 | Missing, invalid or expired token |
| 403 | Neither `ponto:create` nor `ponto:update` |
| 413 | File above 20 MB |
| 415 | Content is not supported audio |
| 502 | `File storage unavailable`: FTP failure, details only in the server log |

## PATCH /api/v1/uploads/ponto

- **Auth:** Bearer + `ponto:create` or `ponto:update`
- **Content-Type:** `multipart/form-data`
- **Body:**
  - `file` (binary): field name must be `file`, one file
- **200:** `File JSON`

## PATCH /api/v1/uploads/pontos

- **Auth:** Bearer + `ponto:create` or `ponto:update`
- **Content-Type:** `multipart/form-data`
- **Body:**
  - `files` (binary array, max 4): field name must be `files`
- **200:** `File JSON[]`, in request order

The batch is all or nothing. One invalid file rejects the request before any
transfer. If a transfer fails, files already sent are deleted (best effort)
and the response is 502; resend the whole batch.
