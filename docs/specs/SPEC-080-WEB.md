# SPEC-080-WEB — Gestão de filhos no painel administrativo

[Regras, histórias e aceite](../../../docs/specs/004.SPEC-080.md) · [Contrato da API](../../../api/docs/specs/SPEC-080-API.md) · [SPEC-079-WEB](SPEC-079-WEB.md) · [ADR de RBAC](../adr/0001-rbac-integrity.md) · [ADR de sessões](../../../api/docs/adr/0001-cadastro-unificado-sessoes-redis.md) · [Design system](../../../docs/design-system/Guidelines.md)

**Estado** — Q1–Q53 das rodadas 1–3 aprovadas. Tickets WEB-01 a WEB-11 publicados (#115–#125). WEB-01 (#116) e WEB-03 (#117) integrados em `develop`, validados só com API simulada. [Layout em abas e etapas](#layout-aprovado--abas-e-etapas-web-12) aprovado em 29/12/2026 e entregue na WEB-12. Demais implementações e validação integrada pendentes.

## Grilling SPEC-080 — rodada 1 aprovada (2026-12-17)

Q1–Q22 confirmadas pelo mantenedor. As decisões abaixo prevalecem sobre propostas e pendências anteriores conflitantes. Não representam código entregue nem autorização para tratar dados reais.

- **Acesso (Q1–Q4; P02/P20):** permissões exatas `member:read`, `member:edit`, `member:status`, `member:guides`, `member:export`, `member:settings`, `member:access`. Toda operação exige consulta mais a permissão específica; guias exigem também `member:guides`; convite exige `user:invite`. Conceder inicialmente somente à role admin; demais grants via RBAC, nunca pelo cargo religioso. Bloquear suspensão, desligamento, desabilitação ou bloqueio do último administrador com login utilizável e `role:assign` efetivo, até haver outro habilitado.
- **Identidade (Q5):** ID único permanente; username único somente quando preenchido; nomes e contatos não são únicos. Cadastro sem credenciais permanece aprovado.
- **Catálogos (Q6–Q10; P04/P21):** hierarquia inicial Abiã, Yawo, Egbomi, Babalorixá e Yalorixá (cinco opções); funções ritualísticas Ogã e Axogun; cargos administrativos Presidente, Vice-presidente, Secretário e Tesoureiro. Guia individual referencia somente linha de categoria Guia. Coroa/ajuntó referenciam Orixás. Bloquear exclusão e reclassificação incompatível de linhas/categorias vinculadas; renomeação reflete nome atual, com identidade por ID e sem apagar histórico. CRUD de cargos continua fora do escopo.
- **Datas e retorno (Q11–Q14; P05/P06/P22):** datas efetivas até hoje, sem anteceder nascimento, ingresso ou última transição efetiva aplicável, considerando a data civil da Casa. Novo ingresso atesta as três giras e registra data da primeira gira e data da aceitação no jogo; não registrar detalhes do jogo. Prazo inteiro não negativo sem teto de negócio, limitado ao intervalo de datas suportado. Recalcular processos em andamento após alteração do prazo; as três giras devem respeitar o novo mínimo; preservar reativações concluídas.
- **Privacidade (Q15–Q19; P10–P14):** documentar cada tratamento e obter validação do responsável pela privacidade antes de dados reais. Canal: e-mail institucional dedicado divulgado em página pública de privacidade (endereço ainda não definido). Conferência administrativa do responsável legal, registrando data e conferente; não armazenar cópias de documentos por padrão. Política específica de retenção/descarte de cadastro, histórico, auditoria, exportações e backups deve ser validada antes da produção. Inventariar fornecedores, restringir acesso, proteger backups e impedir dados sensíveis, tokens e convites em logs e telemetria. Não declarar conformidade nem inventar bases legais, prazos ou endereço.
- **Sessões (Q20–Q22; P15/P17):** identificador aleatório exclusivo por sessão nos tokens e no Redis, associado ao usuário. Instância dedicada e efêmera para sessões e convites, sem restaurar snapshots antigos. Incluir serviço Redis no Docker Compose da API (implementação futura), versão estável fixada, rede privada Docker, autenticação, limite de memória, política noeviction e healthcheck. Protocolo de concorrência, versão/cliente/configuração exatos e recuperação ainda pendentes.

## Grilling SPEC-080 — rodada 2 aprovada (2026-12-17)

Q23–Q40 confirmadas pelo mantenedor. Esta seção prevalece sobre propostas anteriores conflitantes; não representa implementação.

- **HTTP (Q23–Q26; P07):** endpoints administrativos da SPEC-080-API aprovados, com permissões cumulativas de Q1–Q4. Preservar `statusCode`, `message`, `error` do NestJS, acrescentando `code` estável. Versão individual por filho e por parâmetro, conferida na mutação; conflito HTTP 409 preserva edição local. Chave de idempotência obrigatória para criação e mutações de vínculo, acesso e parâmetros; validade de 24h, sem persistir segredos ou payloads sensíveis.
- **Listagem e exportação (Q27–Q28; P08):** 25 registros por página, máximo 100, ordenação por nome completo e ID. CSV: limite configurável inicial de 10.000 registros; acima do limite rejeitar integralmente e solicitar refinamento dos filtros, nunca truncar.
- **Auditoria e projeção (Q29–Q30; P09):** tabela exclusiva de auditoria dos filhos com diferenças autorizadas. Auditoria geral registra apenas metadados sem replicar dados sensíveis; parâmetros e exportações usam `tb_audit_logs`. `member:read` permite ficha autorizada e situação de acesso; guias exigem `member:guides`; auditoria detalhada exige `member:read` e `member:edit`. Nunca expor tokens, senhas ou hashes. Retenção depende da validação P13.
- **Vínculo e habilitação (Q31–Q32):** matriz de transições proposta na SPEC-080-API aprovada. Desabilitação cadastral é independente do vínculo religioso; reabilitação por `member:read` + `member:access`, sem restaurar sessões anteriores.
- **Rotação (Q33–Q34; P15):** identificador único por refresh token, armazenar apenas hash; validar e rotacionar atomicamente no Redis por sessão. Reconhecer o hash imediatamente anterior por 15 segundos; durante a janela retornar 409 sem emitir tokens. Reutilização posterior invalida somente a sessão afetada. Perda irrecuperável da resposta vencedora exige novo login nessa sessão.
- **Web (Q35–Q36; P15):** Web Locks quando disponível, comunicar entre abas apenas o resultado da renovação, nunca tokens. Proteção atômica no servidor independe de suporte do navegador. Preservar `/admin/session/refresh` como página de recuperação; executar renovação por POST no servidor, cookies HttpOnly e verificação de origem; conflito não apaga cookies vencedores.
- **Redis (Q37; P17):** versão estável e cliente suportado fixados na implementação, limite de memória configurável e nenhum fallback MySQL para sessões. Mantidas as determinações Q20–Q22, inclusive Redis no Docker Compose da API.
- **Barreira e reconciliação (Q38–Q40; P16/P17):** registrar operação pendente durável no MySQL antes da alteração sensível; verificar pendências nas operações protegidas e bloquear acesso enquanto houver incerteza. Reconciliador adquire posse exclusiva com lease, heartbeat e identificador de execução (fencing) que impede executor antigo de finalizar. Após cinco tentativas falhas emitir evento operacional estruturado na observabilidade existente, sem dados sensíveis. Ver [ADR 0005 da API](../../../api/docs/adr/0005-revogacao-coordenada-sessoes.md).

Na rodada 2 ainda estavam abertos os detalhes de consumo do convite (P18), migração/recuperação (P19) e semântica fina de recuperação e idempotência; consulte a rodada 3 abaixo para as decisões posteriores. Validações humanas/operacionais P10–P14 continuam pendentes. Não autoriza implantação nem dados reais.

## Grilling SPEC-080 — rodada 3 aprovada (2026-12-17)

Q41–Q53 confirmadas pelo mantenedor. Esta seção prevalece sobre propostas anteriores conflitantes; não representa código entregue.

- **Convite (Q41–Q46; P03/P18):** UUID aleatório de uso único armazenado diretamente no Redis (não hash do convite), transportado como parâmetro da URL. Validade de 24h, compartilhamento manual e reemissão invalida o anterior. Somente primeiras credenciais, nunca recuperação de senha de filho nesta entrega. Reservar username único na linha do cadastro MySQL ao emitir convite. Somente filho habilitado, ativo ou em licença, sem bloqueio manual; revalidar na aceitação. Reservar consumo atomicamente no Redis, revalidar o cadastro em transação MySQL e consumir definitivamente após confirmação da gravação. A abertura do link não consome. Em perda de resposta da emissão, permitir reemissão; na aceitação, orientar login se concluída ou nova emissão quando necessária, sem repetir consumo automaticamente. Permissões existentes de consulta + user:invite mantidas. Ver [ADR 0006 da API](../../../api/docs/adr/0006-convites-primeiras-credenciais.md).
- **Risco da escolha Q41:** o UUID bruto é segredo temporário e pode aparecer em histórico, proxies, logs de URL e referer. Mantida Q19: não permitir o segredo em logs, auditoria, telemetria ou cache. Como critérios técnicos de mitigação derivados da Q19 (não mudança de Q41), usar HTTPS, omitir/redigir parâmetros sensíveis em todos os canais de logs, evitar analytics e recursos externos na página, política Referrer-Policy: no-referrer e Cache-Control: no-store, e limpar o parâmetro da URL após leitura mantendo apenas estado temporário; validar ausência de vazamentos. A limpeza não garante remoção de cópias já divulgadas. Segurança deve ser verificada antes da produção.
- **Migração (Q47–Q50; P19):** expansão incremental compatível; preservar IDs e roles, invalidar sessões antigas no corte e remover refreshToken somente após validação. Cadastros legados incompletos ficam sinalizados, complementados posteriormente sem inventar dados; campos obrigatórios valem para novos filhos. Recuperar administrador por comando privado no servidor, identificando cadastro existente e recebendo senha sem exibi-la, mantendo ID/roles, revogando sessões e auditando; sem contornar bloqueios administrativos. Rollback somente com versão compatível, nunca restaurar sessões anteriores; suspender operações se não for possível garantir segurança.
- **Coordenação web (Q51; P15):** aguardar até dez segundos pela renovação concorrente, verificar sessão novamente, solicitar login se não houver recuperação, distinguir indisponibilidade temporária e manter as proteções Q33–Q36.
- **Idempotência (Q52; P07):** chave vinculada ao autor, recurso e operação, fingerprint protegido; repetir entrada idêntica sem nova mutação nem nova auditoria da mudança, entrada divergente retorna 409, revalidar permissões sempre. Mantida validade de 24h Q26 e ausência de segredos/payloads sensíveis.
- **Reconciliação (Q53; P16/P17):** verificar estado persistido, garantir revogação de sessões antigas e liberar barreira somente com consistência comprovada; preservar as decisões administrativas, nunca reverter automaticamente o vínculo. Mantidos lease, heartbeat, fencing e alertas Q38–Q40.

Os contratos de produto dessas pendências estão definidos; detalhes de implementação e ensaios (incluindo concorrência, reemissão/aceitação e falha entre bancos, configuração Redis e rollback) devem integrar tickets técnicos e critérios de aceite, não se presumem já validados. P10–P14 seguem como condições de privacidade/operação antes de dados reais e produção. Não autoriza publicação em produção.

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
7. Como responsável legal ou filho, quero encontrar o canal de atendimento sem depender de login, para exercer meus direitos (H28, canal institucional e endereço ainda a definir).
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
| Nova ficha | Dividir em duas etapas, Cadastro e Religião. Abrir sem conta, com situação inicial ativa. Solicitar nome completo, nascimento, telefone ou WhatsApp e emergência com nome, parentesco e contato. Aceitar um número por canal, inclusive iguais, e um e-mail opcional. Mostrar idade derivada e exigir responsável de menor com os mesmos campos da emergência. Permitir usar a mesma pessoa nos dois papéis. |
| Edição | Usar as mesmas abas da ficha e um único salvamento. Apelido/nome social e ingresso opcionais. Seleções múltiplas independentes de coroa e ajuntó em linhas de Orixá. Hierarquia única opcional e funções múltiplas já cadastradas. Em falha do catálogo preservar os vínculos atuais, explicar a indisponibilidade e permitir recarregar. |
| Guias | Para quem pode visualizar, exibir nome e linha de cada guia. Adicionar, editar e remover somente com edição cumulativa. Sem visualização, omitir controles, valores e campo do envio, inclusive em dados serializados ao navegador. |
| Detalhe | Usar as abas Cadastro e Religião, conforme o [layout aprovado](#layout-aprovado--abas-e-etapas-web-12). Separar ficha, períodos, situação e acesso. Distinguir ausência de credenciais, bloqueio manual, cadastro desabilitado e restrição pelo vínculo. Permitir consulta histórica de desabilitados. Não oferecer exclusão. |
| Auditoria | Exibir para editores o autor, instante, operação e diferenças permitidas, inclusive criação sem valor anterior. Sem acesso aos guias mostrar apenas “lista de guias alterada”. Aplicar também na auditoria geral. |

Usar validação próxima ao campo e resumo de erros com foco no primeiro campo inválido. Identificar obrigatoriedade por texto e estado por rótulo além da cor. Suportar teclado, leitor de tela, zoom e largura móvel. Em modais, anunciar título e consequência, conter foco, oferecer cancelamento por teclado antes do envio e devolver foco ao acionador. Impedir duplo envio e anunciar progresso e resultado.

## Layout aprovado — abas e etapas (WEB-12)

**Estado:** layout aprovado pelo mantenedor em 29/12/2026. A WEB-12 entregou abas e etapas, validadas com API simulada; o conteúdo restante segue a divisão abaixo. As telas estão na página `Admin · atual` do [Pencil](../design/design.pen), nos quadros `Filhos / …`.

O layout organiza a apresentação. Não muda permissões, contratos nem regras das rodadas 1–3.

### Onde fica cada informação

| Lugar | Conteúdo |
| --- | --- |
| Cabeçalho, comum às duas abas | Nome, situação, hierarquia e idade. Exportar PDF, Ver alterações, Alterar situação ou Reativar, Editar ficha e Ajuda, cada ação conforme a permissão |
| Aba **Cadastro** | Dados pessoais, contatos, contato de emergência, responsável legal e acesso |
| Aba **Religião** | Coroa, ajuntó, hierarquia, funções ritualísticas, cargos administrativos, data de ingresso, guias, situação e períodos |

As ações de acesso (bloqueio, desabilitação e convite) ficam no bloco Acesso, na aba Cadastro. Avisos sobre a ficha inteira, como cadastro incompleto e prazo de retorno, ficam acima das abas.

### Comportamento

- **Ficha:** abre em Cadastro. Sem `member:guides`, a aba Religião aparece sem o bloco Guias, e os dados não chegam ao navegador.
- **Edição:** usa as mesmas abas, com um só rascunho. Trocar de aba não perde o que foi digitado, e **Salvar ficha** grava as duas. A situação não é editada aqui.
- **Erros:** o resumo diz em qual aba está cada campo, e o rótulo mostra a quantidade, como “Cadastro · 2 erros”. Ao salvar, a tela abre a aba do primeiro campo inválido e põe o foco nele.
- **Conflito:** a comparação com a versão atual cobre as duas abas e fica acima delas.
- **Cadastro novo:** tem duas etapas, Cadastro e Religião. **Continuar** e **Voltar** mantêm o que foi digitado. A etapa 2 é toda opcional, e nada é gravado antes de **Cadastrar filho**, que faz um único envio com a mesma chave de idempotência.
- **Celular:** as duas abas ficam lado a lado, abaixo das ações.
- **Acessibilidade:** abas com `tablist`, `tab` e `tabpanel`, setas do teclado e foco visível. A seleção não depende só da cor. A etapa atual é anunciada por texto.

### Divisão entre os tickets

| Ticket | O que entrega neste layout |
| --- | --- |
| WEB-12 | Abas, etapas e distribuição do que já existe: ingresso, situação e períodos passam para Religião |
| WEB-04 | Coroa, ajuntó, hierarquia, funções, cargos e guias na aba e na etapa Religião; hierarquia no cabeçalho; Ver alterações |
| WEB-05 | Bloco Acesso completo, na aba Cadastro |
| WEB-06 | Prazo de retorno, aberto pela lista |
| WEB-07 e WEB-08 | Alterar situação e Reativar no cabeçalho; histórico na aba Religião |
| WEB-09 | Emitir convite no bloco Acesso |
| WEB-10 | Exportar PDF no cabeçalho e Exportar CSV na lista |

### Hipóteses

- **Continuar** valida a etapa 1 antes de abrir a etapa 2.
- A aba escolhida fica na URL da ficha, para manter o lugar ao recarregar. Ela não contém dado pessoal.

## Situação e parâmetros

1. Apresentar data efetiva distinta do instante de registro. Aceitar hoje ou passado segundo a data civil de São Paulo. Para licença, escolher atividade profissional ou saúde e permitir previsão futura opcional. Não solicitar diagnóstico. Explicar manutenção de acesso e retorno antecipado.
2. Para suspensão ou afastamento, informar impedimento de seis meses. Para desligamento, exibir prazo geral atual e novo ingresso obrigatório. Mostrar efeito sobre todas as sessões. Apresentar elegibilidade calculada pela API, inclusive para lançamentos retroativos. Não agendar mudança.
3. Ao reativar, abrir modal com identificação, vínculo, elegibilidade e efeito sobre bloqueio manual. Cancelar não envia requisição. Após desligamento, exigir confirmação das três giras após a espera e da aceitação no jogo, data da primeira gira, data da aceitação e reconfirmação explícita da hierarquia e das funções. Não registrar detalhes do jogo. Confirmar uma vez e atualizar período e acesso somente com sucesso.
4. Na parametrização, exibir valor vigente, inicialmente seis meses. Aceitar inteiros não negativos, esclarecer o alcance retroativo e que zero mantém o novo ingresso. Em conflito, recarregar a decisão vigente antes de nova confirmação. Não impor teto arbitrário. Recalcular processos em andamento conforme Q14 pela API, preservando retornos concluídos.

## Credenciais e sessão

- Exigir consulta e user:invite para emitir link manual com username único. Explicar uso único, validade de 24 horas e invalidação do anterior. Exibir o link apenas no resultado autorizado. Evitar histórico persistente, analytics, logs, referer e pré-visualizações externas. A abertura do link não o consome.
- Na definição de senha, enviar somente após confirmação do usuário. Em sucesso orientar login normal. Para convite vencido, usado ou substituído orientar nova emissão sem revelar identidade. Em falha incerta não repetir consumo automaticamente. Aplicar Q41–Q46, incluindo URL com parâmetro e proteção do segredo.
- No perfil, disponibilizar troca de senha sem exigir nome. Alterar nome somente pela edição de filho. Após troca ou recuperação exigir nova autenticação. Logout deve encerrar a sessão atual na API. Não anunciar revogação remota enquanto não confirmada.
- Adaptar src/lib/session.ts e src/app/admin/session/refresh/route.ts. Manter tokens em cookies HttpOnly e chamadas autenticadas no servidor. Alinhar expiração às validades da API, inclusive redução após renovação. Não compartilhar tokens em armazenamento do navegador ou mensagens entre abas.
- Coordenar uma renovação por sessão e sinalizar às abas apenas o resultado. Em conflito recuperável aguardar o vencedor e repetir a leitura com cookies atuais. Uma resposta atrasada não pode apagar ou sobrescrever os cookies vencedores. Sem resultado recuperável, pedir novo login apenas no dispositivo afetado. Q35 aprova Web Locks quando disponível e comunicação apenas do resultado; Q51 define limite de espera de dez segundos.
- Em revogação confirmada ou sessão perdida após reinício, interromper acesso e retornar ao login. Durante indisponibilidade ou reconciliação pendente, preservar cookies e oferecer nova tentativa sem revelar a ficha. Reativação não restaura sessão anterior.

## Exportação e falhas

Usar a seleção e as projeções da [API](../../../api/docs/specs/SPEC-080-API.md). Indicar que CSV abrange todas as páginas filtradas. PDF inclui ficha autorizada e histórico, sem auditoria. Omitir guias sem permissão específica. Só iniciar download após resposta válida de arquivo. Em erro do log, explicar que o download foi impedido e permitir nova tentativa. Não armazenar cópias em cache compartilhado.

Tratar erros de campo na ficha, recusa de acesso sem expor valores, registro ausente com retorno à lista e conflito de versão com releitura antes de salvar. Em limitação de requisições respeitar o prazo de nova tentativa. Em falha transacional não indicar sucesso. Em perda de resposta de escrita conferir estado antes de reenviar. Preservar apenas entradas autorizadas em memória durante correção.

## WEB-03 — Menu, lista e ficha de filhos (#117)

**Estado:** integrado em `develop`. Validado com API **simulada** conforme o catálogo `members.md`; falta repetir com a API real.

### Telas

| Rota | Permissão | Papel |
| --- | --- | --- |
| `/admin/membros` | `member:read` | Busca, situação, hierarquia e páginas de 25 |
| `/admin/membros/novo` | mais `member:edit` | Cadastro em duas etapas |
| `/admin/membros/[id]` | `member:read` | Ficha em abas; `?aba=religiao` abre a segunda |
| `/admin/membros/[id]/editar` | mais `member:edit` | Edição |
| `/admin/membros/[id]/situacao` | mais `member:status` | Licença, afastamento, suspensão e situação do legado (WEB-07) |
| `/admin/membros/[id]/auditoria` | mais `member:edit` | Alterações do cadastro (WEB-04) |

A permissão é literal: curinga, lista vazia e permissões indisponíveis não liberam nada. Página e ação conferem no servidor.

### Peças para os próximos tickets

| Peça | Uso |
| --- | --- |
| `membros/[id]/sections/` | Uma seção por arquivo, com `Section` e `Facts`. `page.tsx` só as compõe: acrescentar um import e uma linha na aba certa |
| `Tabs` | Abas acessíveis. Os painéis ficam na página, e o inativo é só ocultado |
| `fieldTab(field)` | Aba ou etapa de cada campo. Campo novo de Religião precisa entrar aqui, para o erro abrir a aba certa |
| `memberAllowed(session, ...slugs)` | Exige `member:read` e os slugs informados |
| `mutateMember({ path, method, body, idempotencyKey?, permissions })` | Toda gravação em `/members`. Nunca repete nem redireciona. `path` é relativo a `/api/v1/members`; `body` leva a `revision` |
| `MutationFailure.kind` | `conflict` (409, com `code`), `uncertain` (pode ter gravado), `unavailable`, `expired`, `denied`, `missing`, `invalid` (com `fields`), `refused` e `pending` (restrição gravada, sessões ainda sem confirmação) |
| `readMembersApi(path, parse, ...slugs)` e `orRecover` | Leitura com seleção de campos. `orRecover` só em telas sem rascunho |
| `parseMember` | Descarta o que não está listado. Campo novo da API precisa entrar nele e em `Member` |
| `reloadMember(id)` | Relê a ficha após 409 ou resultado incerto, sem sair da página |
| `ConfirmDialog` | Modal com foco contido, Esc antes do envio e retorno ao acionador |
| `useDiscardGuard(dirty)` | Aviso de alterações não salvas, extraído da Regência |
| `MEMBER_STATUS_LABELS` | Rótulos das cinco situações e opções do filtro |
| `tests/support/members.cjs` | API de filhos com estado para testes: `add`, `edit` (outra pessoa), `sent` |

### Comportamento

- **Seleção:** busca, situação e página ficam no `sessionStorage`, associadas ao ID de quem buscou. Nunca vão para a URL. Sair da conta as apaga.
- **Conflito:** o 409 mantém o rascunho. “Comparar com a versão atual” relê a ficha, atualiza os campos não tocados e mostra os que mudaram nos dois lados. Salvar continua sendo uma ação da pessoa. O PATCH leva só o que mudou.
- **Criação:** a chave nasce com a página e vale por toda a tentativa. Repetir os mesmos dados devolve o mesmo cadastro; dados diferentes após uma criação já gravada geram aviso, nunca outra pessoa.
- **Sessão vencida ao salvar:** a tela mantém o rascunho e oferece renovar em outra aba.
- **Legado:** mostra “Situação não informada” e o que falta. Aceita complementação parcial.
- **`GET /users`** só lista quem tem usuário de login. A busca de roles continua correta e agora explica isso.

### Hipóteses

- No legado, o que já estava preenchido pode ser corrigido, mas não apagado.
- A ficha mostra quem conferiu o responsável, pois a API o devolve a quem tem `member:read`.

### Diferenças em relação ao desenho do Pencil

Nestes pontos, prevalecem o contrato e o código:

- Responsável e emergência têm telefone e WhatsApp separados, e o responsável tem a data de conferência, como no contrato.
- “Copiar dados do responsável” substitui a caixa “Usar a mesma pessoa”: assim, mudar um contato depois não altera o outro sem aviso.
- O desenho mostra o nome de usuário no bloco Acesso, mas a API não o devolve. Exibir só o estado do login.
- As demais ações do desenho pertencem a outros tickets.

### Limites

- A busca segue no endereço da chamada interna da web para a API, como define o contrato. Os logs de acesso da API e de proxies internos não devem registrar a query.
- O limite geral da API, 10 requisições em 30 segundos, pode ser atingido ao navegar rápido. A tela informa a espera.

### Testes

`node --test tests/membros.test.cjs`, com o Next real, a API simulada e Edge ou Chrome instalado.

## WEB-04 — Atribuições, guias e alterações (#119)

**Estado:** integrado em `develop`. Validado com API **simulada** conforme `members.md`; falta repetir com a API real.

- **Catálogo:** `getMemberCatalog()` junta `GET /members/assignment-options` e `GET /lines`. Cada parte pode faltar: a tela mostra os vínculos atuais só para leitura, salva o resto e oferece **Carregar de novo** sem perder o rascunho.
- **Rascunho:** listas continuam em texto (`readIds`, `readGuides`), para comparação, conflito e envio parcial funcionarem como nos outros campos.
- **Guias sem permissão:** `parseMember` os descarta mesmo que a API os envie. No rascunho o campo fica vazio e nunca é enviado. A ação exige `member:guides` sempre que o envio tem guias. Quem perde a permissão durante a edição perde também os guias da tela ao comparar versões.
- **Alterações:** `src/lib/member-audit.ts` monta os textos no servidor. Guias, motivo da licença e nome de usuário viram só o aviso de mudança para quem não tem a permissão. Campo desconhecido aparece como “Outro dado alterado”, sem valor.
- **Filtro:** a hierarquia entra na seleção guardada na aba.

### Diferenças em relação ao desenho

- Incluir um Orixá pede **Adicionar** depois da escolha: sem o botão, navegar pela lista com as setas do teclado já incluiria opções.
- Todos os rótulos de situação entraram aqui, pois as alterações os exibem.

### Limite

- Abrir a edição faz quatro chamadas à API, que aceita 10 a cada 30 segundos.

## WEB-05 — Acesso ao sistema (#120)

**Estado:** integrado em `develop`. Validado com API **simulada** conforme `members.md`; falta repetir com a API real.

- **Estados:** credenciais, bloqueio manual, cadastro e restrição pela situação aparecem em linhas próprias, pois podem se somar. O nome de usuário não é exibido.
- **Comandos:** `commandAccess` chama `POST /members/:id/access` com `member:access`, a revisão e uma chave por tentativa. As quatro ações pedem confirmação e dizem o efeito real, inclusive quando outra restrição mantém o login indisponível.
- **Sessões pendentes:** 503 `access_pending` volta à ficha com aviso próprio, pois a restrição foi gravada. Não é tratado como falha.
- **`CommandFailure`:** mensagem e próximo passo dos comandos sobre a ficha, para WEB-07 a WEB-09.

### Hipóteses

- Quem não tem credenciais não vê **Bloquear login**, como no desenho, embora a API aceite o bloqueio antecipado.
- Ao restringir o próprio acesso, o modal avisa que a pessoa sairá do sistema.

### Limite

- A lista não mostra “cadastro desabilitado”, como no desenho, porque a API não devolve esse estado no resumo.

## WEB-07 — Licença, suspensão e afastamento (#122)

**Estado:** integrado em `develop`. Validado com API **simulada** conforme `members.md`; falta repetir com a API real.

- **Oferta:** só o que a API devolve em `possibleTransitions`, para quem tem `member:status`. Antes do prazo, a API não lista `reativar`; a ficha mostra a data calculada por ela e nenhuma ação.
- **Alterar situação:** `TransitionForm` cobre licença, afastamento, suspensão e `informar_ativo` do legado. O formulário já descreve o efeito, por isso não há segundo modal.
- **Reativar:** modal no cabeçalho com situação, elegibilidade, data efetiva e efeito sobre o login. `confirmed` só segue depois do botão do modal.
- **Datas:** a data efetiva vai de `earliestOn` a hoje. Só a licença aceita previsão futura. A data de retorno mostrada antes do registro repete o cálculo de seis meses da API; quem decide é ela.
- **Conflito:** o digitado permanece, e **Conferir a situação atual** relê a ficha e as mudanças possíveis.
- **Histórico:** seção própria na aba Religião, com data efetiva e registro separados. O motivo da licença só chega ao navegador com `member:status`.
- **`ConfirmDialog`:** reabrir logo após cancelar podia fechar o modal, por causa do evento `close` atrasado. Corrigido.

### Para a WEB-08

- `commandTransition` recusa `desligar` e `novo_ingresso`. Acrescentar as ações, seus campos e os textos; `transitions`, `returnEligibility` e `detail()` do histórico já as preveem.
- Enquanto isso, quem está em licença só vê **Reativar**, sem **Alterar situação**.

### Diferença em relação ao desenho

- O desenho junta situação e períodos em uma tabela com “Ingresso na casa”. A tela mantém **Períodos na Casa** à parte, porque o ingresso não é uma transição na API e não tem data de registro.

## WEB-06 — Prazo de retorno (#121)

**Estado:** integrado em `develop`. Validado com API **simulada** conforme `member-settings.md`; falta repetir com a API real.

- **Tela:** `/admin/membros/prazo`, aberta pela lista, com `member:read` e `member:settings` para ler e gravar.
- **Valor:** meses inteiros a partir de 0. O único teto é o do calendário, informado pela API em `max`.
- **Confirmação:** todo salvamento passa por um modal com o valor anterior, o novo e o alcance. Com 0, o modal repete que o novo ingresso continua obrigatório.
- **Conflito e resultado incerto:** o valor digitado permanece. “Conferir o prazo atual” relê o valor vigente, e salvar exige nova confirmação.
- **Idempotência:** a chave acompanha o conteúdo. Repetir o mesmo envio usa a mesma chave; mudar o valor ou a revisão gera outra.
- **`putMemberSettings` e `getMemberSettings`** usam o mesmo núcleo de `mutateMember` e `readMembersApi`.

## WEB-08 — Desligamento e novo ingresso (#123)

Implementação proposta em branch. Desligamento usa o formulário de situação; novo ingresso abre confirmação na ficha somente se a API retornar a transição e o prazo elegível. Exige três giras, datas e confirmação explícita das atribuições e envia `settingsRevision`. Não altera ficha/período antes do sucesso. Falta validação integrada com API real e revisão de testes legados.

- **Conflito no modal:** o foco vai para a mensagem. “Conferir a situação atual” relê a ficha e atualiza `revision`, `settingsRevision` e a elegibilidade; as duas confirmações são refeitas. Hierarquia ou funções que mudaram na ficha substituem a escolha da tela, com aviso; o restante do digitado permanece. `member_settings_revision_conflict` cita a mudança do prazo, não outra pessoa.
- **Antes do prazo:** a ficha avisa acima das abas, com o `eligibleOn` da API.
- **Prazo no desligamento:** o formulário mostra os meses de `GET /member-settings` a quem tem `member:settings`. A data prevista e os meses para quem só tem `member:status` dependem de a API expor esses dados antes do registro; a web não calcula.

## WEB-09 — Convites (#124)

Implementação proposta em branch: emissão autorizada na ficha com confirmação de reemissão, link em memória somente durante o modal; página pública sem consulta automática, sem login automático, query removida após leitura, página gerada no build para o código não chegar ao HTML, no-store/no-referrer e HTTPS fora do local. A entrega depende do modo Redis e da configuração de logs de proxy/servidor para excluir queries de convite e corpos. Validar essa infraestrutura e casos de resposta perdida com a API real antes do merge.

## WEB-10 — Exportações (#125)

Implementação proposta em branch: POST interno de mesma origem mantém filtros pessoais fora da URL e valida permissões no servidor. A API recebe os filtros sem paginação, audita a entrega e projeta os campos autorizados. O navegador recebe arquivo apenas com status, tipo e nome válidos; falhas exibem aviso sem download. Sem cache compartilhado. Falta validação integrada com API real e arquivos gerados.

## WEB-02 — Perfil e troca de senha (#118)

**Estado:** integrado em `develop`. Validado com API **simulada** conforme `users.md`; falta repetir com a API real.

- **Perfil:** Usuário e Nome são somente leitura para todos. O nome muda só na edição da ficha, com `member:edit`.
- **Troca:** `changePassword` envia apenas `currentPassword` e `newPassword`. Campos vazios, só com espaços ou divergentes são recusados antes do envio.
- **Sucesso:** a API encerra todas as sessões. A web apaga os cookies e abre o login com “Senha trocada. Entre com a senha nova.”
- **Resultado incerto:** 503 `access_pending`, 500 ou resposta perdida orientam a não repetir a troca e preservam os cookies.
- **Outras abas:** a troca espera uma renovação em curso, como o login.

## Verificação e entrega

Testar pela interface com API integrada e dados sintéticos. Cobrir A01–15 e A33–46 com perfis distintos, menor e responsável, catálogo indisponível, cancelamento sem escrita, data de fim de mês, retorno com prazo zero, CSV multipágina e PDF sem guias. Conferir DOM, respostas, histórico e arquivos quanto a valores ocultos. Simular falha do log e conflito durante o modal. Repetir com teclado e viewport móvel.

Cobrir os efeitos de A16–32 com duas abas e dois dispositivos, convite reemitido, resposta perdida e interrupção do Redis. Validar catálogo público, perfil e administração RBAC após o corte. Coordenar a mudança de cookies com a API antes da ativação das telas. Para reversão, retirar entradas e ações novas e manter cliente compatível com a sessão vigente. Nunca reativar credenciais ou cookies antigos.

## WEB-11 — Página pública de privacidade (#115)

**Estado:** estrutura implementada em branch, sem publicação. Texto, canal, procedimento, responsável e data seguem pendentes da aprovação humana de P10 e P11 (API-19, `docs/privacidade/SPEC-080-tratamento-e-decisoes.md` no repositório da API). Enquanto isso, `/privacidade` responde 404 e nenhuma página exibe o link. O projeto não tem sitemap; se um for criado, incluir a rota somente quando `getPrivacyNotice()` retornar o aviso.

- **Fonte única:** `src/content/aviso-privacidade.json`. `src/lib/privacy-notice.ts` valida o conteúdo; página, link do `PublicShell` e middleware consultam só `getPrivacyNotice()`.
- **404 real:** o `loading.tsx` da raiz inicia o streaming com status 200, por isso o middleware responde 404 antes da renderização. A página também chama `notFound()`.
- **Disponibilidade:** o aviso abre sem login e mesmo com a API fora; nesse caso, só a navegação por linhas fica vazia.

### Como publicar após a aprovação

1. Obter o registro de aprovação de P10 e P11 e confirmar que o canal recebe mensagens e tem quem responda.
2. Preencher `src/content/aviso-privacidade.json` com o texto aprovado, sem alterar a redação. Todos os campos são obrigatórios:

   | Campo | Conteúdo |
   | --- | --- |
   | `situacao` | `"aprovado"` (qualquer outro valor bloqueia) |
   | `aprovacao.responsavel` | Quem aprovou. Fica no repositório e não aparece na página |
   | `aprovacao.data` | `AAAA-MM-DD`, até hoje em São Paulo. Aparece na página |
   | `canal.email` | E-mail institucional validado |
   | `secoes` | Lista de `{ "titulo": "...", "paragrafos": ["..."] }`, em texto simples |
   | `procedimento` | Lista ordenada de passos para o titular |

3. Executar `node --test tests/privacidade.test.cjs`. O teste falha se o arquivo estiver aprovado e incompleto, ou pendente com conteúdo parcial.
4. Incrementar a versão, gerar o build e publicar pelo fluxo normal. Nenhuma outra mudança de código é necessária.
5. Em janela anônima, localizar o link em uma página pública e comparar texto, canal e passos com a versão aprovada.
6. Criar o guia da Wiki conforme a pendência em [cobertura da Wiki](../cobertura-wiki.md).

Para retirar o aviso, restaurar o arquivo pendente e publicar novamente.

### Hipóteses

- O nome de quem aprovou não é exibido. Se a divulgação do encarregado for exigida, ela deve constar no texto aprovado.
- O título da página, a descrição para buscadores e os subtítulos “Canal de atendimento” e “Como fazer um pedido” são rótulos de interface. Conferir na aprovação.
- O link fica ao fim das páginas do catálogo público. Login, administração e definição de senha não o exibem; avaliar no ticket do convite.

## WEB-01 — Sessão e coordenação entre abas (#116)

**Estado:** integrado em `develop`. Funciona com a API nos modos `legacy` e `redis`. Validado com API **simulada**, sem Redis nem API real.

### Contratos

| Peça | Papel |
| --- | --- |
| `GET /admin/session/refresh?next=` | Página de recuperação. Não renova nem apaga cookies |
| `GET /admin/session/state` | `{ state }`: `active`, `expired`, `missing` ou `unavailable`. Só leitura |
| `POST /admin/session/state` | Renova. `{ state }`: `renewed` 200, `conflict` 409, `refused` 401, `unavailable` 503. Outra origem: 403 |
| `src/lib/session-recovery.ts` | Coordenação no navegador: `recoverSession()`, `exclusive()` e `adminTarget()` |
| `getSession()` | `null` sem access; `{ expired: true, unavailable }` quando não utilizável; senão, a sessão |
| `readErrorCode(response)` | Lê o `code` da API sem consumir a resposta. `readError` já traduz os códigos de sessão |

- **Sessão inválida e indisponibilidade:** somente 401 significa sessão perdida. 503, 429, 5xx, falha de rede e resposta malformada preservam os cookies e oferecem nova tentativa.
- **Cookies:** o access vale 1 hora; o refresh, 15 dias no login e 10 na renovação. Só o sucesso da renovação grava cookies e só a saída os apaga. Uma recusa nunca os apaga, pois pode chegar depois de outra aba renovar ou entrar; o próximo login os substitui.
- **Coordenação:** login, saída e renovação usam a mesma trava (Web Locks). O `BroadcastChannel` transmite só `"renewed"`. Em conflito, a aba relê a sessão por até 10 s e pede login se não houver recuperação.
- **Sem Web Locks:** a rotação atômica da API decide. No modo legado, a aba perdedora recebe 401 sem `code`; por isso ainda relê a sessão por 3 s antes de pedir login.
- **Resposta atrasada:** o servidor desiste da API em 8 s e a aba, em 10 s. A resposta de uma requisição abandonada não grava cookies.
- **Origem:** o host de `Origin` precisa ser o de `X-Forwarded-Host` ou `Host`, a mesma exigência das Server Actions. O proxy precisa preservar um deles.
- **Saída:** chama `POST /auth/logout`. Com o access vencido, renova antes para poder encerrar a sessão. Os cookies saem sempre; sem confirmação da API, o login avisa que o encerramento não foi confirmado.
- **Troca de senha:** 503 `access_pending` orienta a não repetir a troca. Ver WEB-02.

### Testes

`node --test tests/session-refresh.test.cjs` gera o build, sobe o Next de produção com a API simulada e usa Edge ou Chrome instalado (`BROWSER_PATH` para outro caminho). Sem navegador, o grupo das abas é pulado. `tests/support/app.cjs` traz `startApp()` para os próximos tickets: API com estado, falhas, atrasos e rotas extras (`api.routes`).

### Hipóteses

- Com a API fora, sair prioriza limpar o aparelho. A sessão pode continuar aberta no servidor até expirar.
- Após a recuperação, a aba volta à página em que estava, sem os filtros da URL.
- O refresh legado vale 10 dias, e o cookie do login, 15. Depois do décimo dia, a renovação é recusada e pede login.

### Limites

- A recuperação, o login e a saída agora dependem de JavaScript.
- Sem Web Locks, um login simultâneo a uma renovação ainda pode ser sobrescrito dentro dos 10 s.
- Uma Server Action enviada com a sessão vencida leva à recuperação, e o formulário precisa ser refeito, como antes.
- Repetir com a API real e Redis antes do corte (API-17).

## Fora do escopo

Sem painel de operações do cron, recuperação pública do administrador, manutenção de catálogos de cargos, gestão de candidatos, aprovação pelo próprio filho ou aplicativo móvel. Não publicar aviso ou canal fictício. As exclusões da SPEC-080 também se aplicam.
