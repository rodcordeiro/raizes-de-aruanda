# Raízes de Aruanda — AGENTS

No workspace `projeto-raizes`, leia primeiro `../AGENTS.md`: ele define as regras comuns. Este arquivo acrescenta as convenções web. Em clone isolado, use os workflows locais em `docs/agents/`; não dependa da existência da pasta irmã `api/`.

Next.js (App Router, `src/`) cliente HTTP de raizes.api. Home pública: `/`. Foco atual: catálogo público de Pontos; **admin** em `/admin` — sessão em cookie httpOnly + **CRUD Pontos/Linhas/Ritmos** (+ **Auditoria** quando a API permitir); dashboard/giras/users e demais adiados. API: `API_BASE_URL` (padrão `http://localhost:3333`).

## Como usar este contexto

| Quando | Onde |
| --- | --- |
| Glossário (Linha, Ritmo, Ponto…) | `CONTEXT.md` |
| Design system (tokens, componentes, layout, estados e aceite) | `../docs/design-system/Guidelines.md` no workspace. Em clone isolado, consulte [docs/DESIGN.md](docs/DESIGN.md). |
| Visual / Pencil | `docs/design/design.pen` |
| Estrutura do checkout | `.agents/references/structure.md` |
| Boot, env, Docker | `.agents/references/runtime.md` |
| Domínio do produto | `.agents/references/domain.md` |
| Como mudar / validar | `.agents/references/conventions.md` |
| Padrões locais observados | `.agents/references/patterns.md` |
| Dívida vs guideline front | `.agents/references/tech-debt.md` |
| Índice das refs | `.agents/references/index.md` |
| Guideline domínio `front` | `$nero` → `references/guidelines/front-guidelines.md` |
| Knowledge / decisões | `$nero` MCP projeto `raizes-de-aruanda` |

## Regras rápidas

1. Mudanças na home: preferir `src/app/page.tsx`, `src/styles/*`, `src/components` — **não** expandir dashboard/giras/users sem pedido.
2. CSS: `src/app/globals.css` carrega `main.css` **antes** de `mobile.css`; tokens em `:root` / `docs/DESIGN.md` — sem hex solto de brand.
3. Validar: `npm run dev` → `http://localhost:3000`, ou `docker compose up --build` → `http://localhost:${APP_PORT:-8080}`; smoke mobile ~370px (sheet, chips sticky, embed YT; admin pontos/linhas/ritmos ~370px). Sem suite de testes automatizados no checkout.
4. API: carregue `.agents/skills/api-endpoints/SKILL.md` antes de consumir ou alterar o contrato. No workspace, consulte também o catálogo compartilhado em `../.agents/skills/api-endpoints/`. Em divergência, confira controllers, DTOs e serviços da API e corrija os catálogos afetados; documentação não substitui o comportamento implementado. Sem acesso à fonte, registre a divergência como não verificada.

## Skills reconhecidas

| Condição | Skill / pack |
| --- | --- |
| UI / tokens / layout | Guideline do design system indicada acima e Pencil MCP em `docs/design/design.pen` |
| Acionamento ou consulta da API (`/api/v1`, auth, erros Nest) | `.agents/skills/api-endpoints/` — obrigatória |
| Schema / SQL / tabelas `tb_*` | `.agents/skills/db-schema/` |
| Knowledge ops | `$nero` |
| Who-calls / imports / path | Pack `nero-code-graph` (`cg_*`) se instalado |

## Agent skills — engineering workflow

### Issue tracker
Issues web pertencem a `rodcordeiro/raizes-de-aruanda`; tarefas API vão para `rodcordeiro/raizes.api`. Ambos usam o Project #16 e o fluxo `ready` → `in progress` → `in review`. Consulte `docs/agents/issue-tracker.md` antes de publicar ou executar tickets.

### Domain docs
Adote contexto único em `CONTEXT.md` e decisões arquiteturais em `docs/adr/`; não crie `CONTEXT-MAP.md` sem sinais reais de monorepo. Consulte `docs/agents/domain.md` e as referências de domínio já existentes antes de alterar termos ou contratos.

### Preview da spec
Toda spec deste repositório que crie ou altere telas exige um preview validado pelo mantenedor antes da aprovação. Sem essa validação, a spec permanece como proposta e a implementação não começa.

1. Crie em `docs/design/design.pen` uma nova página (aba) `Preview · SPEC-<id>` com as telas criadas ou alteradas, agrupadas por feature, incluindo estados e mobile afetados, com dados fictícios.
2. Para telas alteradas, copie a versão atual e edite a cópia. Não mexa em `Público · atual` e `Admin · atual` antes da aprovação.
3. Cite o nome da página na spec. Se a proposta visual mudar, atualize o preview e valide de novo.
4. Após a aprovação, leve as telas para o grupo da feature na página atual correspondente, substituindo as versões antigas; apague o preview e atualize a referência na spec.

### Skills de planejamento
Use `to-spec` para requisitos aprovados e `to-tickets` para entregas com critérios e dependências. Configure triagem apenas se houver skill local de triage, após mapear labels existentes.

## Encerramento

- [ ] Spec WEB e tickets estão neste repositório; dependências API têm links completos.
- [ ] Se a spec cria ou altera telas, o preview `Preview · SPEC-<id>` foi validado antes da aprovação; depois dela, as telas foram para as páginas atuais e o preview foi apagado.
- [ ] Contrato consumido foi verificado e catálogos afetados estão coerentes.
- [ ] Mudanças de UI foram verificadas pelos critérios aplicáveis da guideline, incluindo desktop e mobile (~370 px). Registre resultados e impedimentos de validação visual e build.
- [ ] Status e associação ao Project foram confirmados, ou a operação pendente foi explicitada.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->
