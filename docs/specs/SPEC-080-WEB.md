# SPEC-080-WEB — Gestão de filhos no painel administrativo

[Regras, histórias e aceite](../../../docs/specs/SPEC-080.md) · [Contrato da API](../../../api/docs/specs/SPEC-080-API.md) · [SPEC-079-WEB](SPEC-079-WEB.md) · [ADR de RBAC](../adr/0001-rbac-integrity.md) · [ADR de sessões](../../../api/docs/adr/0001-cadastro-unificado-sessoes-redis.md) · [Design system](../../../docs/design-system/Guidelines.md)

**Estado** — Planejamento sem issue vinculada. Os fluxos aprovados dependem dos contratos propostos pela API. Caminhos de navegação e organização de telas são propostas. Consultar P02–P22 antes de liberar os fluxos afetados.

## Problema e solução

Quem administra a casa precisa localizar um filho, atualizar a ficha e entender o efeito de uma mudança sobre o acesso. No App Router, integrar a área de filhos ao admin existente, mantendo perfil, credenciais e vínculo como ações distintas. O catálogo público continua independente.

## Histórias de usuário

H remete às histórias integrais da SPEC-080. Os itens abaixo agrupam os percursos verificáveis pelo navegador.

1. Como operador, quero localizar filhos ativos ou desabilitados e ver a idade atual, para conferir a ficha correta (H01–04, H20, H53, H57).
2. Como editor, quero atribuir funções e consultar somente os dados permitidos, para atualizar a ficha sem apagar campos ocultos (H05–08, H48, H58–60).
3. Como gestor, quero conferir prazos e cancelar ou confirmar uma reativação, para evitar mudanças indevidas no vínculo (H09–18, H50–52, H54–55).
4. Como administrador, quero distinguir login bloqueado de vínculo alterado, para explicar a disponibilidade de acesso (H19, H26–27, H38).
5. Como editor, quero conferir autor, data e diferenças permitidas e reconhecer falhas de gravação, para verificar o resultado da operação (H21–22, H56).
6. Como operador autorizado, quero baixar uma seleção ou ficha e repetir uma tentativa que falhou, para obter uma exportação rastreável (H23–25, H49, H57).
7. Como responsável legal ou filho, quero encontrar o canal de atendimento sem depender de login, para exercer meus direitos (H28, condicionado a P11).
8. Como administrador, quero emitir ou substituir um convite, para habilitar acesso no cadastro já existente (H29, H39, H41, H61).
9. Como convidado, quero definir a senha e reconhecer um link inválido, para saber quando pedir outro convite (H40).
10. Como usuário, quero alterar minha senha sem editar o nome e sair de um dispositivo, para controlar meu acesso (H30–32, H35, H42).
11. Como usuário, quero distinguir uma falha temporária de uma sessão encerrada, para recuperar o acesso sem prejudicar outra aba ou dispositivo (H33–34, H37–38).

H36 e H43–47 são operações do servidor. A web só apresenta seus efeitos sobre a disponibilidade.

## Navegação e interação

Propor entrada **Filhos** em /admin/membros. Usar componentes, tokens, formulários, modais e estados do admin. Respeitar a matriz da API inclusive em acesso direto, ações do servidor e downloads. Não inferir autorização pelo nome da role. Após perda de permissão descartar dados restritos e recarregar a projeção autorizada.

| Superfície | Comportamento esperado |
| --- | --- |
| Lista | Buscar por nome ou apelido, combinar situação e hierarquia, limpar filtros, paginar e preservar a seleção ao voltar. Reiniciar na primeira página ao filtrar. Diferenciar carga inicial, lista vazia, nenhum resultado e falha recuperável. Evitar colocar busca pessoal em URLs compartilháveis. |
| Nova ficha | Abrir sem conta, com situação inicial ativa. Solicitar nome completo, nascimento, telefone ou WhatsApp e emergência com nome, parentesco e contato. Aceitar um número por canal, inclusive iguais, e um e-mail opcional. Mostrar idade derivada e exigir responsável de menor com os mesmos campos da emergência. Permitir usar a mesma pessoa nos dois papéis. |
| Edição | Apelido/nome social e ingresso opcionais. Seleções múltiplas independentes de coroa e ajuntó em linhas de Orixá. Hierarquia única opcional e funções múltiplas já cadastradas. Em falha do catálogo preservar os vínculos atuais, explicar a indisponibilidade e permitir recarregar. |
| Guias | Para quem pode visualizar, exibir nome e linha de cada guia. Adicionar, editar e remover somente com edição cumulativa. Sem visualização, omitir controles, valores e campo do envio, inclusive em dados serializados ao navegador. |
| Detalhe | Separar ficha, períodos, situação e acesso. Distinguir ausência de credenciais, bloqueio manual, cadastro desabilitado e restrição pelo vínculo. Permitir consulta histórica de desabilitados. Não oferecer exclusão. |
| Auditoria | Exibir para editores o autor, instante, operação e diferenças permitidas, inclusive criação sem valor anterior. Sem acesso aos guias mostrar apenas “lista de guias alterada”. Aplicar também na auditoria geral. |

Usar validação próxima ao campo e resumo de erros com foco no primeiro campo inválido. Identificar obrigatoriedade por texto e estado por rótulo além da cor. Suportar teclado, leitor de tela, zoom e largura móvel. Em modais, anunciar título e consequência, conter foco, oferecer cancelamento por teclado antes do envio e devolver foco ao acionador. Impedir duplo envio e anunciar progresso e resultado.

## Situação e parâmetros

1. Apresentar data efetiva distinta do instante de registro. Aceitar hoje ou passado segundo a data civil de São Paulo. Para licença, escolher atividade profissional ou saúde e permitir previsão futura opcional. Não solicitar diagnóstico. Explicar manutenção de acesso e retorno antecipado.
2. Para suspensão ou afastamento, informar impedimento de seis meses. Para desligamento, exibir prazo geral atual e novo ingresso obrigatório. Mostrar efeito sobre todas as sessões. Apresentar elegibilidade calculada pela API, inclusive para lançamentos retroativos. Não agendar mudança.
3. Ao reativar, abrir modal com identificação, vínculo, elegibilidade e efeito sobre bloqueio manual. Cancelar não envia requisição. Após desligamento, exigir confirmação das três giras após a espera e da aceitação no jogo, data da aceitação e reconfirmação explícita da hierarquia e das funções. Não registrar detalhes do jogo. Confirmar uma vez e atualizar período e acesso somente com sucesso.
4. Na parametrização, exibir valor vigente, inicialmente seis meses. Aceitar inteiros não negativos, esclarecer o alcance retroativo e que zero mantém o novo ingresso. Em conflito, recarregar a decisão vigente antes de nova confirmação. Não impor teto arbitrário ou resolver P22 no cliente.

## Credenciais e sessão

- Exigir consulta e user:invite para emitir link manual com username único. Explicar uso único, validade de 24 horas e invalidação do anterior. Exibir o link apenas no resultado autorizado. Evitar histórico persistente, analytics, logs, referer e pré-visualizações externas. A abertura do link não o consome.
- Na definição de senha, enviar somente após confirmação do usuário. Em sucesso orientar login normal. Para convite vencido, usado ou substituído orientar nova emissão sem revelar identidade. Em falha incerta não repetir consumo automaticamente. P18 deve fechar o transporte do segredo e a recuperação.
- No perfil, disponibilizar troca de senha sem exigir nome. Alterar nome somente pela edição de filho. Após troca ou recuperação exigir nova autenticação. Logout deve encerrar a sessão atual na API. Não anunciar revogação remota enquanto não confirmada.
- Adaptar src/lib/session.ts e src/app/api/session/refresh/route.ts. Manter tokens em cookies HttpOnly e chamadas autenticadas no servidor. Alinhar expiração às validades da API, inclusive redução após renovação. Não compartilhar tokens em armazenamento do navegador ou mensagens entre abas.
- Coordenar uma renovação por sessão e sinalizar às abas apenas o resultado. Em conflito recuperável aguardar o vencedor e repetir a leitura com cookies atuais. Uma resposta atrasada não pode apagar ou sobrescrever os cookies vencedores. Sem resultado recuperável, pedir novo login apenas no dispositivo afetado. P15 precisa fechar coordenação e limite de espera.
- Em revogação confirmada ou sessão perdida após reinício, interromper acesso e retornar ao login. Durante indisponibilidade ou reconciliação pendente, preservar cookies e oferecer nova tentativa sem revelar a ficha. Reativação não restaura sessão anterior.

## Exportação e falhas

Usar a seleção e as projeções da [API](../../../api/docs/specs/SPEC-080-API.md). Indicar que CSV abrange todas as páginas filtradas. PDF inclui ficha autorizada e histórico, sem auditoria. Omitir guias sem permissão específica. Só iniciar download após resposta válida de arquivo. Em erro do log, explicar que o download foi impedido e permitir nova tentativa. Não armazenar cópias em cache compartilhado.

Tratar erros de campo na ficha, recusa de acesso sem expor valores, registro ausente com retorno à lista e conflito de versão com releitura antes de salvar. Em limitação de requisições respeitar o prazo de nova tentativa. Em falha transacional não indicar sucesso. Em perda de resposta de escrita conferir estado antes de reenviar. Preservar apenas entradas autorizadas em memória durante correção.

## Verificação e entrega

Testar pela interface com API integrada e dados sintéticos. Cobrir A01–15 e A33–46 com perfis distintos, menor e responsável, catálogo indisponível, cancelamento sem escrita, data de fim de mês, retorno com prazo zero, CSV multipágina e PDF sem guias. Conferir DOM, respostas, histórico e arquivos quanto a valores ocultos. Simular falha do log e conflito durante o modal. Repetir com teclado e viewport móvel.

Cobrir os efeitos de A16–32 com duas abas e dois dispositivos, convite reemitido, resposta perdida e interrupção do Redis. Validar catálogo público, perfil e administração RBAC após o corte. Coordenar a mudança de cookies com a API antes da ativação das telas. Para reversão, retirar entradas e ações novas e manter cliente compatível com a sessão vigente. Nunca reativar credenciais ou cookies antigos.

## Fora do escopo

Sem painel de operações do cron, recuperação pública do administrador, manutenção de catálogos de cargos, gestão de candidatos, aprovação pelo próprio filho ou aplicativo móvel. Não publicar aviso ou canal fictício. As exclusões da SPEC-080 também se aplicam.
