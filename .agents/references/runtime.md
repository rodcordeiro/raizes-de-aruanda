# Runtime

## Stack

- Next.js 16 App Router, React 19, TypeScript (`package.json`; revisão estática 2026-11-16)
- Dados só via HTTP (`src/lib/api.ts`). Sem PDO neste checkout.
- CSS próprio (sem Tailwind). Fonte: `next/font` Source Sans 3.

## Boot

1. `src/app/layout.tsx` (`dynamic = "force-dynamic"`)
2. Home lê `searchParams.buscar` e chama a API
3. Admin: cookie de sessão → `src/lib/session.ts`; 401 tenta refresh em `/admin/session/refresh` (rota Next.js fora de `/api/*`, reservado ao backend no proxy público). Sem refresh válido, retorna a `/admin/login`.

## Env (nomes apenas)

| Variável | Uso |
| --- | --- |
| `APP_PORT` | Porta host do Compose (default 8080) |
| `API_BASE_URL` | Base da raizes.api |

Nunca documentar valores reais. Fonte de nomes: `.env.example`.

No Compose, o default de `API_BASE_URL` aponta para o host (`host.docker.internal`), não para um serviço no mesmo compose.

## Cabeçalhos de segurança

`next.config.ts` envia CSP, `nosniff` e `Referrer-Policy` em todas as rotas; `src/middleware.ts` mantém `no-referrer` em `/convite`. Um recurso de outro domínio (vídeo, imagem, script) precisa entrar na CSP. HSTS não é definido aqui.

## Local

```bash
npm run dev
# http://localhost:3000

docker compose up --build
# http://localhost:${APP_PORT:-8080}
```

Scripts em `package.json`: `dev`, `build`, `start`. Sem scripts `lint`, `typecheck` ou `test`; execute `node --test tests/*.test.cjs` para os testes existentes. A imagem usa `npm ci` com `package-lock.json`.
