# SPEC-XIRE-DYNAMIC-WEB — Xirê dinâmico
Status — Q1–Q30 aprovadas. Implementação integrada no [PR #103](https://github.com/rodcordeiro/raizes-de-aruanda/pull/103). Validação integrada pendente em [#102](https://github.com/rodcordeiro/raizes-de-aruanda/issues/102).
[Spec API](https://github.com/rodcordeiro/raizes.api/blob/develop/docs/specs/SPEC-XIRE-DYNAMIC-API.md) · [ADR](https://github.com/rodcordeiro/raizes.api/blob/develop/docs/adr/0002-xire-dinamico.md)
Substitui as regras de sequência fixa e fallback de SPEC-XIRE-WEB.md; preserva rota, acesso público e identidade visual.

## Problema e solução
Administrar a ordem dos orixás pelo catálogo e renderizar a sequência vigente da API, sem lista hardcoded.

## Histórias de usuário
1. Como visitante, quero ver a sequência vigente numerada para seguir a tradição.
2. Como visitante, quero consultar saudação e pontos de cada participante para aprender.
3. Como visitante, quero distinguir indisponibilidade de sequência vazia para não receber informação fictícia.
4. Como administrador, quero arrastar ou mover por botões os orixás para ordenar com facilidade.
5. Como administrador, quero incluir e retirar participantes para ajustar a sequência.
6. Como editor, quero alterar posição no cadastro da linha para fazer ajustes individuais.
7. Como administrador, quero preservar minha edição em conflito para decidir quando recarregar.
8. Como administrador, quero confirmação antes de sair com alterações pendentes para evitar perda.
9. Como usuário mobile ou de teclado, quero operar a tela sem depender de arrastar.
10. Como usuário sem autorização, quero que controles indisponíveis não induzam a operações proibidas.

## Implementação
- Atualizar Line em src/lib/types.ts com ordem_xire number|null e cliente HTTP em src/lib/api.ts conforme spec API; durante rollout não tratar campo ausente como sequência vazia válida. Preservar sessão cookie httpOnly, mecanismos admin e autorização existentes; não expor token.
- /xire (src/app/xire/page.tsx): remover constante XIRE; getLines(), filtrar categoria Orixá com posição não nula, ordenar numericamente ascendente; usar ID como key, nome real do catálogo, saudação abaixo quando não vazia. Manter PublicShell, doc-page, ordem-passos, acesso da home e link /?buscar= codificado; não gerar link ambíguo. Não incluir guias, não inventar saudação, não manter fallback estático. Erro de rede/contrato: aviso de indisponibilidade; resposta válida sem participantes: mensagem de sequência ainda não configurada. Manter Ordem Ritualística.
- /admin/xire: navegação visível com linha:update, acesso protegido; carregar catálogo e snapshot administrativo {version,lineIds}, reconciliar IDs; se incoerentes recarregar ou mostrar erro, não salvar dados incompletos. Lista participantes ordenada e orixás disponíveis; incluir em qualquer posição, remover, drag and drop e botões subir/descer acessíveis, numeração derivada do array. Salvar lote {version,lineIds}; desabilitar salvamento concorrente, manter rascunho em falhas, atualizar versão/estado pelo retorno. 409 preserva edição local e oferece recarregar com confirmação; sem retry automático que sobrescreva. Confirmar saída com alterações pendentes (navegação interna e saída do navegador conforme suporte).
- Cadastro de linhas: campo numérico opcional somente categoria Orixá e usuário autorizado; criação exige linha:create + linha:update para atribuir posição. Mostrar posição vigente e intervalo válido, permitir NULL explícito para retirar; omitir campo não alterado; enviar xireVersion quando posição explícita. Mudança de categoria oculta campo e informa remoção automática; não enviar posição não nula. Exclusão mantém permissões existentes e informa efeito de renumeração. Recarregar catálogo/versão após sucesso. 409 preserva formulário e oferece recarregar. Erros 400/403/500 exibidos sem perder edição.
- Usar design system e padrões admin existentes; evitar dependência nova sem justificativa. Atualizar catálogo de endpoints web no mesmo lote.

## Aceite e testes
Validar npm run build e smoke em desktop/mobile ~370px, teclado e foco, sem overflow; usar seams da página pública e fluxos admin, sem introduzir framework exclusivamente para entrega. Verificar ordem numérica com catálogo reordenado, filtro categoria, saudação vazia, links codificados/ambíguos, vazio versus erro, API antiga sem campo, navegação existente, inclusão/movimento/remoção, lote vazio, salvamento e refresh, conflito preservando rascunho, confirmação de saída, permissões e campo individual omitido/null, erros e recuperação. Validar integração contra API implementada e sequência migrada de 19 participantes. Não declarar validação executada nesta fase.

## Dependências e rollout
API deve disponibilizar contrato, migration validada e sequência inicial antes da publicação web. Desenvolvimento pode usar fixtures do contrato sem dados reais; validação final requer API de teste. Não publicar web dinâmica contra API antiga. Rollback web para versão estática é possível, mas não reflete edições posteriores; comunicar limitação e preservar dados da API.

## Fora de escopo
Múltiplos xirês, edição por gira, CRUD de categorias, alteração de pontos ou Ordem Ritualística, novos slugs, cache de sequência, redesign geral.

## Referências
CONTEXT.md, AGENTS.md, docs/DESIGN.md, docs/specs/SPEC-XIRE-WEB.md, src/app/xire/page.tsx, src/components/public-shell.tsx, src/components/line-view.tsx, src/lib/api.ts, src/lib/types.ts, .agents/skills/api-endpoints/references/lines.md.
