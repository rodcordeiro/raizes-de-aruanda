# Navegação administrativa por categorias

**SPEC-SIDEBAR-ADMIN-WEB** · Aprovada em 29/12/2026, pendente de implementação web · Proposta de 23/12/2026

Origem no draft `docs/drafts/2.sidebar-admin.md` do workspace, já removido do checkout. Aplicam-se as decisões sobre [integridade do RBAC](../adr/0001-rbac-integrity.md) e [Wiki em Markdown](../adr/0002-wiki-markdown.md).

**Preview:** página `Preview · SPEC-SIDEBAR-ADMIN` do [Pencil](../design/design.pen), aprovado pelo mantenedor em 29/12/2026. A página permanece até a implementação; depois dela, as telas vão para `Admin · atual` e o preview é apagado.

## Problema e solução

O painel apresenta catálogo, ritualística, controle de acesso, auditoria e ajuda em uma lista plana. Quem procura uma tarefa precisa percorrer destinos de áreas diferentes. Agrupar os links por assunto, mantendo Auditoria como acesso direto e expondo os módulos disponíveis da Wiki.

## Histórias de usuário

1. Como responsável pelo catálogo, quero encontrar Pontos e Ritmos juntos para alternar entre as duas tarefas.
2. Como responsável pela ritualística, quero localizar Linhas, Xirê e Regência do Ano para manter as informações da casa.
3. Como responsável pelos acessos, quero distinguir usuários, permissões e roles para abrir o cadastro correto quando disponível.
4. Como responsável pelos membros, quero encontrar Filhos e, quando disponível, o cadastro de cargos juntos para administrar a casa.
5. Como auditor, quero abrir Auditoria diretamente para consultar o histórico.
6. Como usuário do painel, quero pesquisar na Wiki ou abrir um assunto específico para encontrar orientações.
7. Como usuário com acesso parcial, quero ver apenas destinos permitidos para evitar opções inacessíveis.
8. Como usuário sem informação de acesso disponível, quero continuar encontrando a ajuda geral para saber como proceder.
9. Como editor, quero reconhecer minha seção ao abrir um formulário por link direto para manter a orientação.
10. Como usuário de teclado ou leitor de tela, quero identificar grupos e percorrer seus links em ordem para navegar com autonomia.
11. Como usuário em tela estreita, quero alcançar todos os destinos sem perder o conteúdo da página para trabalhar pelo celular.
12. Como usuário com sessão expirada, quero recuperar o acesso antes de ver o painel para continuar com segurança.

## Ordem e disponibilidade

Cada linha define a ordem final. Publicar cada filho somente quando existir uma página administrativa funcional e a regra de acesso correspondente. As dependências futuras não bloqueiam a reorganização dos links existentes.

| Posição | Destinos na ordem de leitura | Condição |
| --- | --- | --- |
| Pontos | Pontos (`/admin/pontos`), Ritmos (`/admin/ritmos`) | Preservar `canReadCatalog` para ambos. |
| Ritualística | Linhas (`/admin/linhas`), Xirê (`/admin/xire`), Regência do Ano (`/admin/regencias`) | Linhas segue o catálogo. Xirê exige `linha:update` independentemente de Linhas. Regência do Ano preserva a exigência atual de `regencia:read` com permissões disponíveis. Ver [spec de Regência](SPEC-REGENCIA-WEB.md). |
| Usuários | Usuários, Permissões (`/admin/permissoes`), Roles (`/admin/roles`) | Cadastro e vínculo de usuários aguardam tela própria. Ordenar os links retornados por `rbacLinks(session)` preservando suas restrições. Ver [SPEC-079](SPEC-079-WEB.md). |
| Membros | Filhos (`/admin/membros`), Cadastro de cargos | Filhos preserva `memberAllowed(session)`. Cadastro de cargos aguarda tela própria. Ver [SPEC-080](SPEC-080-WEB.md). |
| Auditoria | Auditoria (`/admin/auditoria`) | Link de primeiro nível com `audit:read`. |
| Wiki | Índice e pesquisa (`/admin/wiki`), módulos visíveis (`/admin/wiki/{modulo}`) | Manter o índice para toda sessão válida no painel. Seguir a [spec da Wiki](SPEC-WIKI-WEB.md). |

“Gerenciar acessos”, “Gerenciar membros da casa” e “Gerenciar sistema” são exemplos de assuntos do draft. Exibir somente módulos reais, com os nomes e a ordem do índice. Primeiros passos permanece acessível pelo índice e não entra no menu. O módulo Permissões aparece com acento no menu e no índice. Não criar destinos fictícios nem controles desabilitados.

## Decisões de implementação

- No layout de `src/app/admin/(panel)`, manter a recuperação da sessão antes de construir a navegação. Resolver no servidor a lista ordenada de grupos e links, cada link com nome e endereço. Filtrar filhos antes de remover grupos vazios. Manter o título mesmo com um único filho. As páginas continuam responsáveis pela autorização de acesso direto.
- Para a Wiki, compartilhar com o índice a seleção de módulos a partir de `getVisibleGuides` e a apresentação de `moduleName`. Deduplicar por módulo. Reutilizar a leitura na mesma requisição, sem compartilhar resultados entre sessões. Se a leitura dos módulos falhar, manter somente “Índice e pesquisa” na categoria Wiki. O restante do painel deve continuar utilizável. Com as permissões indisponíveis, Pontos, Ritmos, Linhas, Xirê e Auditoria continuam no menu, como hoje, e a API barra o acesso. Os links administrativos de Regência do Ano, Filhos, Permissões e Roles ficam ocultos nesse caso. Os módulos da Wiki seguem a matriz da [spec da Wiki](SPEC-WIKI-WEB.md) e a [ADR 0002](../adr/0002-wiki-markdown.md), sem alteração nas regras de visibilidade dos guias. No checkout atual, só Roles e Permissões saem da lista.
- Categorias recolhíveis, por decisão do mantenedor em 29/12/2026. O título é um controle nativo que abre e fecha a lista, com estado exposto a tecnologias assistivas e seta indicativa. Comportamento aprovado no preview: várias podem ficar abertas; no carregamento, abrir só a categoria do destino atual; no perfil ou sem caminho conhecido, manter todas fechadas; não persistir a escolha entre páginas. Auditoria é link direto, sem controle. Links de categoria fechada ficam fora da ordem de foco.
- No celular (até 768 px), um botão “Menu” abre e fecha a navegação inteira, por decisão do mantenedor em 29/12/2026. Vem fechado em cada página, expõe o estado a tecnologias assistivas e, aberto, empurra o conteúdo sem cobri-lo. Links do menu fechado ficam fora da ordem de foco. Substitui a barra com rolagem horizontal. No desktop, o botão não aparece.
- Preservar a região “Administração”. Distinguir visual e semanticamente título e link homônimos. Usar links nativos, foco visível, ordem de leitura igual à visual e indicador ativo perceptível além da cor.
- Comparar o caminho atual por igualdade ou segmento completo descendente. Entre links visíveis correspondentes, marcar apenas o mais específico com `aria-current="page"`. Um guia marca seu módulo, os de Primeiros passos marcam o índice, a pesquisa marca o índice e o perfil não marca nenhum item. Sem caminho conhecido, deixar todos sem marcação. Se a categoria do destino atual for fechada, destacar visualmente o título, sem mover `aria-current` para ele.
- Ajustar `src/styles/admin.css` com os tokens do painel. Em telas estreitas, empilhar as categorias e permitir quebra dos links e rótulos sem cortar texto, esconder foco ou provocar rolagem horizontal da página. Preservar cabeçalho, perfil, saída e conteúdo principal.
- Revisar guias, ajuda contextual e capturas afetadas junto da implementação. Registrar a cobertura e validar com `npm run wiki:check`.

## Aceite e validação

Validar pelo painel autenticado em navegador, usando sessões representativas e rotas reais. Observar nomes acessíveis, destinos, foco e conteúdo retornado pelo servidor, sem simular componentes internos.

| Cenário | Resultado verificável |
| --- | --- |
| Acesso amplo no checkout atual | Pontos, Ritualística, Usuários, Membros, Auditoria e Wiki seguem a ordem acima, com Regência do Ano e Filhos. Ausentes os cadastros de usuários e de cargos. Todos os links abrem páginas existentes. |
| Catálogo sem edição de linhas e caso inverso | Ritualística contém apenas Linhas no primeiro caso e apenas Xirê no segundo, considerando os destinos atuais. |
| Sem RBAC, sem auditoria ou sem filhos autorizados | Omitir respectivamente Usuários, Auditoria ou o grupo vazio, inclusive no HTML. Abrir URL diretamente preserva a proteção existente. |
| Troca de sessão | Nenhum link ou módulo restrito da sessão anterior aparece. Conferir pesquisa e ajuda contextual. |
| Permissões indisponíveis | Links administrativos conforme as decisões acima. Menu e índice da Wiki listam os mesmos módulos. |
| Falha na leitura dos módulos ou nenhum módulo visível | “Índice e pesquisa” continua no menu e o restante do painel funciona. |
| Edição aninhada, guia, pesquisa, retorno e recarga | O destaque acompanha o destino mais específico. Prefixos parciais e perfil não ativam links indevidos. |
| Botão Menu no celular | Vem fechado, abre e fecha por toque e teclado, anuncia o estado e não aparece no desktop. |
| Abrir e fechar categorias | No carregamento, só a categoria atual está aberta. Abrir uma não fecha as outras. Fechar a atual destaca o título. Em outra página, vale de novo o estado inicial. |
| Teclado, leitor de tela, largura de 320 px e zoom de 200% | Categorias anunciadas com o estado aberto ou fechado e operáveis por teclado. Com o menu e a categoria abertos, links alcançáveis uma vez cada. Foco e rótulos inteiros visíveis. |
| Sessão expirada | Acionar o fluxo de recuperação existente antes de renderizar os links protegidos. |

Executar também a suíte web existente e o build de produção na implementação. Repetir os cenários de acesso parcial quando uma página futura entrar no menu.

## Limites e reversão

Fora de escopo ficam novos cadastros, guias de funcionalidades futuras, mudanças no catálogo público, persistência das categorias abertas, alterações de URLs, permissões, contratos HTTP, banco e infraestrutura. A entrega é independente da API. Para reverter, restaurar a navegação plana, os estilos e as orientações correspondentes sem migrar dados.
