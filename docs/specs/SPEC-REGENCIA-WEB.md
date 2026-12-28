# SPEC-REGENCIA-WEB — Regência anual da Casa

**Status — PUBLICADA E VALIDADA em 28/12/2026.** Validação em produção confirmada pelo responsável. Q1–Q35 permanecem aprovadas. O [PR #112](https://github.com/rodcordeiro/raizes-de-aruanda/pull/112) entregou a consulta pública. O [PR #139](https://github.com/rodcordeiro/raizes-de-aruanda/pull/139) entregou a administração.

[Spec API](https://github.com/rodcordeiro/raizes.api/blob/develop/docs/specs/SPEC-REGENCIA-API.md) · [ADR 0003](https://github.com/rodcordeiro/raizes.api/blob/develop/docs/adr/0003-regencia-anual.md) · [Project #16](https://github.com/users/rodcordeiro/projects/16).

## Situação em 28/12/2026

- [x] **WEB-01.** Consulta pública na home.
- [x] **WEB-02 a WEB-04.** Menu, histórico, cadastro, edição, exclusão, guias e ajuda contextual em `/admin/regencias`.
- [x] **WEB-05.** Fluxo integrado com a API e o MySQL isolados, em Edge a 370 px e com captura em 1280 px.
- [x] **Publicação.** Em produção. Em 28/12/2026, a home exibe “Regência de 2026: Omulu e Oxum”, com link para cada Orixá.

### Evidências

- Leitura isolada mostra o histórico sem ações. Sem leitura, a rota direta nega o acesso sem expor nomes. Sem a ação específica, `acao=cadastrar`, `editar` e `excluir` também negam.
- Cadastro de dois Orixás pelo teclado, com foco visível, alvos de pelo menos 44 px e nenhuma rolagem horizontal. O arraste também reordena.
- Em duas abas, a segunda recebeu o conflito, manteve o rascunho e pediu confirmação para recarregar ou sair. Permissão revogada antes de salvar resultou em recusa sem escrita.
- Exclusão cancelada sem efeito e confirmada com atualização do histórico. Linha vinculada mostra a mensagem de regência.
- Home igual a `/current`, sem o ano seguinte. Ausência e falha têm mensagens distintas na home e no painel.
- `npm run build` com `NODE_ENV=production` e 31 testes locais aprovados.

### Pendências

- Não há tela de categorias na web. O 409 de categoria foi conferido somente na API.
- Limite de requisições e queda de rede durante a gravação não foram exercitados no navegador. Falta conferência em aparelho físico.
- Consultar também as pendências da [Spec API](https://github.com/rodcordeiro/raizes.api/blob/develop/docs/specs/SPEC-REGENCIA-API.md).

## Problema e solução
A home (Presentation em src/components/line-view.tsx) consulta a regência vigente pela API. O gerenciamento anual fica no admin. Preservar a identidade do terreiro e a navegação do catálogo, sem alterar Xirê nem Ordem Ritualística.

## Histórias de usuário
1. Como visitante, quero ver na home a regência do ano vigente, para conhecer os regentes da Casa.
2. Como visitante, quero clicar nos nomes dos orixás inequívocos, para consultar seus pontos.
3. Como visitante, quero ver a regência correta na virada do ano, sem atualização manual.
4. Como visitante, quero saber quando a regência ainda não foi configurada ou está indisponível, sem perder o restante da home.
5. Como administrador autorizado, quero encontrar Regência do Ano no menu, para consultar e gerenciar registros.
6. Como administrador autorizado, quero ver a regência vigente destacada e o histórico mais recente primeiro, para localizar regências.
7. Como responsável com permissão de criação, quero cadastrar ano anterior, atual ou seguinte e escolher um ou mais orixás, para registrar o jogo.
8. Como responsável, quero selecionar apenas orixás, sem depender do Xirê, excluir repetições e reorganizar a lista, para preservar a ordem definida.
9. Como responsável com permissão de edição, quero corrigir regentes de qualquer ano sem alterar o ano, para corrigir erros.
10. Como responsável com permissão de exclusão, quero confirmar uma exclusão e poder cadastrar novamente o ano, para corrigir registros equivocados.
11. Como responsável, quero receber confirmação antes de perder alterações locais, para evitar trabalho perdido.
12. Como responsável, quero preservar minhas alterações em conflito e poder recarregar mediante confirmação, para decidir como resolver a divergência.
13. Como usuário com acesso somente de leitura, quero consultar histórico sem controles acionáveis de mutação, para respeitar minhas permissões.
14. Como usuário não autorizado, quero receber acesso negado sem exposição de histórico.
15. Como usuário mobile ou de teclado, quero operar a lista sem depender de arrastar, para editar com acessibilidade.
16. Como editor, quero distinguir erro de validação, indisponibilidade e falta de acesso, para recuperar o fluxo sem perder dados.

## Implementação prevista e comportamento público
- Fonte única: [SPEC-REGENCIA-API](https://github.com/rodcordeiro/raizes.api/blob/develop/docs/specs/SPEC-REGENCIA-API.md). Consumir via src/lib/api.ts no servidor (apiFetch cache no-store, Bearer apenas para rotas administrativas), tipos em src/lib/types.ts, server actions no segmento protegido; não expor tokens no client. Validar shape de resposta: regência tem ano, ID/version positivos na área admin, orixas únicos e não vazios em ordem; presença explícita de regencia:null é a única ausência válida na home. AnoVigente vem da API (America/Sao_Paulo), não do relógio/browser. Sem cache de dados/render que atravesse virada.
- Home src/app/page.tsx renderiza Presentation se não buscar; carregar GET /api/v1/regencias/current somente na apresentação. Tratar a consulta isoladamente (try/catch ou seam equivalente) sem afetar PublicShell, catálogo, links da ordem ritualística e Xirê. Em busca de linha/pontos, não exigir consulta de regência. Alterar Presentation para receber dados/estado em vez de hardcode de 2026; sem lista fictícia de fallback.
- Mostrar Regência de {ano}: nomes na ordem da API, com separação natural em português (um nome; dois com e; N com vírgula e e antes do último). Nome atual do catálogo, sem inventar nomes/saudações; confirmar correspondência inequívoca pelo ID e nome normalizado (sameName em src/lib/format.ts) contra o catálogo já carregado, só então link /?buscar= com encodeURIComponent do nome; homônimo/ausente/inconsistente aparece como texto, não link. Preservar layout e tokens de docs/DESIGN.md; contraste e foco acessível, sem novos tokens nem mudanças globais. Estado sem configuração: Regência de {ano} ainda não definida. Erro de rede, HTTP inesperado ou contrato inválido: Não foi possível carregar a regência do ano. Não confundir os estados; resto da home disponível.
- Menu administrativo Regência do Ano em src/app/admin/(panel)/layout.tsx; rota /admin/regencias, acesso regencia:read. Reutilizar sessão httpOnly, login/refresh, navegação e ações server existentes. No frontend verificar permissões concretas (não interpretar wildcard ou lista vazia como autorização para esta feature, pois o guard API exige slug exato). Leitura exige read; criação/edição/exclusão exigem read + a permissão da operação. Ocultar controles não permitidos e proteger acesso direto à rota/ações no servidor; API continua autoridade final. Mapear 401/403 segundo padrão existente, sem expor metadados.
- Lista admin GET /regencias retorna {anoVigente, regencias} em ordem decrescente, com destaque para registro correspondente a anoVigente; se ausente, mostrar ainda não definida. Regência seguinte identificada pelo ano, não publicada antecipadamente. Exibir histórico exclusivamente no admin, anos e nomes ordenados; botões criar/editar/excluir apenas quando autorizados; erro de leitura separado de vazio. Rota de detalhe/formulário pode ser subrota ou editor na tela, respeitando o design system e a seguinte semântica.
- Formulário criação: sugerir ano seguinte, se já existente orientar edição se autorizada; permitir ano positivo anterior, vigente e seguinte, max vindo da API; informar ano ocupado e rejeições da API. Formulário edição: ano somente leitura, GET /:id traz versão e ordem persistidas; erro se detalhe/catálogo incongruentes, não salvar lista incompleta. Selecionar somente linhas categoria Orixá (getLines), sem dependência de ordem_xire. Lista compacta ordenável no padrão do Xirê admin (src/components/admin/xire-editor.tsx, src/styles/admin.css): contador, ordem visível, alça de arraste, botões setas acessíveis, remover e incluir orixá em posição escolhida. Não duplicar ID, manter mínimo um selecionado para salvar; formulário de edição não pode esvaziar regência persistida, exclusão é ação separada. Sem limite artificial de orixás.
- Save: criação POST {ano,lineIds}; edição PUT /:id {version,lineIds}; ordem derivada do array. Não enviar nome/categoria/ordem_xire, não enviar ano na edição. Desabilitar gravações simultâneas/controles enquanto ação pendente; validar retorno canônico e atualizar versão e estado após sucesso; reconsultar lista/histórico. Sem retry automático de mutação. 400/401/403/409/404/429/500 ou falha de rede preservam rascunho quando aplicável; sinalizar erros; conflito de versão, ano ocupado ou registro excluído (404) mantém edição, oferece recarregar/retornar com confirmação e não sobrescreve registro concorrente. Se criação concorreu, usuário escolhe consulta/edição de registro existente com permissão.
- DELETE somente com confirmação explícita contendo ano e regentes; enviar ID + version via query conforme spec API, 204 atualiza lista; 409 mantém registro e oferece recarregar, 404 informa inexistência e permite refresh; não tratar como alteração do Xirê. Pode cadastrar novamente o ano se autorizado.
- Controlar dirty comparando ano/ordem com snapshot inicial (nova criação, edição, remoção, movimentos). Confirmar saída (links internos, logout/form submit de navegação se aplicável, reload/tab close/back conforme suporte do navegador) e recarregamento que descarte edição. Cancelar preserva estado; salvar com sucesso limpa dirty; cancelar mudança não deve gerar request. Mensagens compreensíveis e foco visível via padrões admin; barra de ações acessível durante rolagem; labels, aria, alvos mobile ≥ 44px, sem overflow em ~370px. Não depender só de drag. Não modificar funcionamento ou estilos de outras telas.
- Nas telas de linhas e categoria aplicáveis, apresentar mensagem de 409 de vínculo de regência sem alterar fluxo de edição/exclusão anterior; não fazer remoção automática. Catálogo já protege regras do Xirê, e regência adiciona bloqueios no backend. Atualizar o catálogo de endpoints WEB no lote de implementação (regência e erros de linhas/categorias); não alterar catálogo no doc-only lote.

## Testes e critérios de aceite
Usar seam de página/fluxo público e admin (componentes reais, respostas HTTP controladas em ambiente de teste); teste de integração final contra API implementada em MySQL de teste. Sem framework novo exclusivamente para esta entrega; usar build e smoke navegador desktop/mobile, teclado e testes manuais ou harness existente.
1. Home 2026 Omulu e Oxum em ordem, um/dois/N regentes com gramática e links codificados; nomes ambíguos/ausentes apenas texto. Navegação existente, ordem ritualística, Xirê e catálogo intactos.
2. Virada 31/12→01/01 em São Paulo com anoVigente da API; novo ano sem config exibe ausência e não ano anterior; consulta falha/retorno inválido exibe erro sem derrubar apresentação ou links; consulta não necessária na busca de pontos. Sem cache permanente.
3. Só read permite menu, rota e histórico DESC com destaque vigente; sem read nega/hide mesmo com outra ação ou permissões vazias. Testar combinações read+create/update/delete, ações escondidas e bloqueio de acesso direto, sessão expirada e API 403.
4. Cadastro ano passado, atual e seguinte; impedir mais distante, ano ocupado, vazio, repetição, seleção de não Orixá; orixás fora de Xirê elegíveis. Mover por alça e teclado/botões, incluir em qualquer posição, retirar, preservar ordem após save/refresh.
5. Edição com ano imutável, version e lista completa; preservar rascunho em 400/403/409/404/500/rede; sem retry de escrita. Recarregar com confirmação, cancelamento mantém edição, sucesso atualiza versão e limpa dirty.
6. Exclusão com confirmação e expected version; 204 atualiza histórico e permite recadastro novo ID; 409 não retira da lista; ausência de permissão impede ação. Remover todos participantes no formulário não habilita save; exclusão é explícita.
7. Confirmar saída/reload e recarregamento de edição suja; sair após sucesso não pede confirmação; estado ocupado impede operações repetidas.
8. Desktop e mobile ~370px, teclado, foco, labels, botões de toque ≥44px, nomes longos, lista de muitos participantes, sem overflow e sem alteração de outras telas.
9. npm run build, smoke integrado com a API de teste incluindo regência 2026 e histórico; confirmar tratamento dos 409 de vínculo de linha aplicáveis. Reportar testes executados/impedimentos; não declarar validações nesta fase.

## Dependências e rollout
Implementação API (schema, permissões, carga inicial Q30, endpoint público/admin, guardas, auditoria, versionamento e testes) é pré-requisito para habilitar publicação web. Desenvolvimento pode usar fixtures do contrato, mas não habilitar funcionalidade pública/admin em produção contra API antiga. Publicar backend validado antes do frontend; se falha de API, home avisa indisponibilidade sem hardcode. Em rollback da administração, preservar a consulta pública dinâmica e os dados da API. Não autoriza execução de migrations/deploy produção.

## Fora de escopo
Página pública de histórico, publicar futuras antecipadamente, transcrições/observações do jogo, alterações no Xirê ou ordem ritualística, CRUD de categorias, mudanças globais de design system, novos mecanismos de auth/auditoria, alterações em API fora de [SPEC-REGENCIA-API](https://github.com/rodcordeiro/raizes.api/blob/develop/docs/specs/SPEC-REGENCIA-API.md), app mobile separado.

## Referências de fonte
CONTEXT.md, AGENTS.md, docs/DESIGN.md, [ADR 0003](https://github.com/rodcordeiro/raizes.api/blob/develop/docs/adr/0003-regencia-anual.md), [SPEC-REGENCIA-API](https://github.com/rodcordeiro/raizes.api/blob/develop/docs/specs/SPEC-REGENCIA-API.md), src/app/page.tsx, src/components/line-view.tsx, src/components/public-shell.tsx, src/app/admin/(panel)/layout.tsx, src/components/admin/xire-editor.tsx, src/styles/admin.css, src/lib/api.ts, src/lib/format.ts, src/lib/permissions.ts, src/lib/session.ts, .agents/skills/api-endpoints. Não houve implementação ou execução de testes.
