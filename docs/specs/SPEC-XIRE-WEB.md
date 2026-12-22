# SPEC-XIRE-WEB — Xirê da Casa

Status — Implementada no [PR #97](https://github.com/rodcordeiro/raizes-de-aruanda/pull/97). A [versão dinâmica](SPEC-XIRE-DYNAMIC-WEB.md) substituiu a sequência estática. Validação de resiliência em #96.
Branch base: develop.

## Problema e solução
Disponibilizar uma referência pública da ordem de saudação dos orixás conforme os fundamentos do terreiro Raízes de Aruanda, independente da Ordem Ritualística. Não contempla guias.

## Histórias de usuário
1. Como visitante, quero acessar o Xirê pela home sem autenticação para conhecer a tradição da casa.
2. Como integrante da Curimba, quero consultar a sequência fixa numerada para respeitar os fundamentos.
3. Como visitante, quero consultar a saudação cadastrada de cada orixá e acessar seus pontos pelo nome.
4. Como integrante da casa, quero visualizar todos os orixás mesmo quando não cadastrados no catálogo.
5. Como visitante, quero distinguir Orixá Exu de Exu guia para evitar conteúdo incorreto.
6. Como usuário mobile, quero consultar a lista sem rolagem horizontal.
7. Como visitante, quero consultar a sequência mesmo quando o catálogo estiver indisponível.

## Sequência normativa
1. Orixá Exu
2. Ogun
3. Oxóssi
4. Obaluayê
5. Ossain
6. Oxumarê
7. Nanã
8. Irôko
9. Iyá Legbara
10. Oxum
11. Obá
12. Ewá
13. Oyá
14. Logun Edé
15. Orixá Ibeji
16. Ayrá
17. Yemanjá
18. Xangô
19. Oxalá

## Implementação
- Rota pública /xire, src/app/xire/page.tsx, título Xirê da Casa — Raízes de Aruanda.
- Reutilizar PublicShell, doc-page e ordem-passos da Ordem Ritualística; lista semântica numerada, nome e saudação abaixo.
- Adicionar link e descrição em Presentation (src/components/line-view.tsx), junto à Ordem Ritualística.
- Sequência estática, independente da ordem da API. Reutilizar getLines() (GET /api/v1/lines público, sem parâmetros, 200 Line[]) e Line.nome, Line.saudacao, Line.categoria.
- Correspondência somente na categoria Orixá; reutilizar sameName quando adequado. Divergências de grafia exigem mapeamento explícito verificado no catálogo; ausência ou ambiguidade não gera associação.
- Nome exibido preserva grafia normativa; link /?buscar= usa nome real do catálogo codificado. Verificar que a busca resolve o registro correto, inclusive em caso de homônimos; não publicar link incorreto.
- Saudação nula/vazia: omitir saudação. Orixá ausente: nome sem link ou saudação. Não inventar saudações.
- Default técnico proposto: em falha de getLines, preservar sequência estática, PublicShell com lista vazia e aviso de indisponibilidade, sem links não verificados.
- Sem alterações de API, banco ou RBAC; sem ADR novo por ser decisão local reversível.

## Aceite e validação
- Home oferece acesso funcional e rota direta pública.
- Exatamente 19 itens na ordem e grafia normativa, inclusive com catálogo vazio ou reordenado.
- Saudações correspondem ao registro correto; vazios não geram conteúdo fictício.
- Links resolvem para pontos corretos, com codificação de caracteres especiais.
- Guias homônimos não são selecionados; ausência ou ambiguidade preserva item.
- Falha de rede/API preserva sequência com aviso.
- Ordem Ritualística e navegação existentes continuam funcionais.
- Validar npm run build, smoke desktop/mobile ~370px, teclado, semântica e ausência de overflow. Testar pelo seam da página pública, sem introduzir framework exclusivamente para esta entrega.
- Verificar nomes e categorias reais do catálogo durante implementação; dados de produção não foram consultados na especificação.

## Fora do escopo
CRUD administrativo, múltiplos xirês, edição por gira, pontos específicos por etapa, alterações de API/banco, mudanças na Ordem Ritualística e inclusão de guias.

## Referências
CONTEXT.md; AGENTS.md; src/app/ordem-ritualistica/page.tsx; src/app/page.tsx; src/components/public-shell.tsx; src/components/line-view.tsx; src/lib/api.ts; src/lib/types.ts; .agents/skills/api-endpoints/references/lines.md.
