# Navegação administrativa por categorias

**SPEC-SIDEBAR-ADMIN-WEB** · Proposta para implementação web · 23/12/2026

Origem no workspace em `docs/drafts/2.sidebar-admin.md`. Aplicam-se as decisões sobre [integridade do RBAC](../adr/0001-rbac-integrity.md) e [Wiki em Markdown](../adr/0002-wiki-markdown.md).

## Problema e solução

O painel apresenta catálogo, ritualística, controle de acesso, auditoria e ajuda em uma lista plana. Quem procura uma tarefa precisa percorrer destinos de áreas diferentes. Agrupar os links por assunto, mantendo Auditoria como acesso direto e expondo os módulos disponíveis da Wiki.

## Histórias de usuário

1. Como responsável pelo catálogo, quero encontrar Pontos e Ritmos juntos para alternar entre as duas tarefas.
2. Como responsável pela ritualística, quero localizar Linhas, Xirê e, quando disponível, Regência para manter as informações da casa.
3. Como responsável pelos acessos, quero distinguir usuários, permissões e roles para abrir o cadastro correto quando disponível.
4. Como responsável pelos membros, quero encontrar membros e cargos juntos quando esses cadastros estiverem disponíveis para administrar a casa.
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
| Ritualística | Linhas (`/admin/linhas`), Xirê (`/admin/xire`), Regência | Linhas segue o catálogo. Xirê exige `linha:update` independentemente de Linhas. Regência depende da [spec de Regência](SPEC-REGENCIA-WEB.md). |
| Usuários | Usuários, Permissões (`/admin/permissoes`), Roles (`/admin/roles`) | Cadastro e vínculo de usuários aguardam tela própria. Ordenar os links retornados por `rbacLinks(session)` preservando suas restrições. Ver [SPEC-079](SPEC-079-WEB.md). |
| Membros | Membros da casa, Cadastro de cargos | Aguardar as telas e regras correspondentes. Ver [SPEC-080](SPEC-080-WEB.md). |
| Auditoria | Auditoria (`/admin/auditoria`) | Link de primeiro nível com `audit:read`. |
| Wiki | Índice e pesquisa (`/admin/wiki`), módulos visíveis (`/admin/wiki/{modulo}`) | Manter o índice para toda sessão válida no painel. Seguir a [spec da Wiki](SPEC-WIKI-WEB.md). |

“Gerenciar acessos”, “Gerenciar membros da casa” e “Gerenciar sistema” são exemplos de assuntos do draft. Exibir somente módulos reais, com os nomes e a ordem do índice. Primeiros passos permanece acessível pelo índice. Não criar destinos fictícios nem controles desabilitados.

## Decisões de implementação

- No layout de `src/app/admin/(panel)`, manter a recuperação da sessão antes de construir a navegação. Resolver no servidor a lista ordenada de grupos e links, cada link com nome e endereço. Filtrar filhos antes de remover grupos vazios. Manter o título mesmo com um único filho. As páginas continuam responsáveis pela autorização de acesso direto.
- Para a Wiki, compartilhar com o índice a seleção de módulos a partir de `getVisibleGuides` e a apresentação de `moduleName`. Deduplicar por módulo. Reutilizar a leitura na mesma requisição, sem compartilhar resultados entre sessões. Em falha de visibilidade, preservar o índice e apenas conteúdo comprovadamente geral. O restante do painel deve continuar utilizável.
- Premissa de interface para a primeira entrega — títulos estáticos e listas abertas. Preservar a região “Administração”. Distinguir visual e semanticamente título e link homônimos. Usar links nativos, foco visível, ordem de leitura igual à visual e indicador ativo perceptível além da cor.
- Comparar o caminho atual por igualdade ou segmento completo descendente. Entre links visíveis correspondentes, marcar apenas o mais específico com `aria-current="page"`. Um guia marca seu módulo, a pesquisa marca o índice e o perfil não marca nenhum item. Sem caminho conhecido, deixar todos sem marcação.
- Ajustar `src/styles/admin.css` com os tokens do painel. Em telas estreitas, permitir quebra dos grupos e rótulos sem cortar texto, esconder foco ou provocar rolagem horizontal da página. Preservar cabeçalho, perfil, saída e conteúdo principal.
- Revisar guias, ajuda contextual e capturas afetadas junto da implementação. Registrar a cobertura e validar com `npm run wiki:check`.

## Aceite e validação

Validar pelo painel autenticado em navegador, usando sessões representativas e rotas reais. Observar nomes acessíveis, destinos, foco e conteúdo retornado pelo servidor, sem simular componentes internos.

| Cenário | Resultado verificável |
| --- | --- |
| Acesso amplo no checkout atual | Pontos, Ritualística, Usuários, Auditoria e Wiki seguem a ordem acima. Ausentes Regência, cadastro de usuários, Membros e cargos. Todos os links abrem páginas existentes. |
| Catálogo sem edição de linhas e caso inverso | Ritualística contém apenas Linhas no primeiro caso e apenas Xirê no segundo, considerando os destinos atuais. |
| Sem RBAC, sem auditoria ou sem filhos autorizados | Omitir respectivamente Usuários, Auditoria ou o grupo vazio, inclusive no HTML. Abrir URL diretamente preserva a proteção existente. |
| Troca de sessão, permissões indisponíveis ou nenhum módulo visível | Nenhum título restrito da sessão anterior aparece. O índice da Wiki continua acessível para sessão válida. Conferir pesquisa e ajuda contextual. |
| Edição aninhada, guia, pesquisa, retorno e recarga | O destaque acompanha o destino mais específico. Prefixos parciais e perfil não ativam links indevidos. |
| Teclado, leitor de tela, largura de 320 px e zoom de 200% | Grupos anunciados, links alcançáveis uma vez cada, foco e rótulos inteiros visíveis. |
| Sessão expirada | Acionar o fluxo de recuperação existente antes de renderizar os links protegidos. |

Executar também a suíte web existente e o build de produção na implementação. Repetir os cenários de acesso parcial quando uma página futura entrar no menu.

## Limites e reversão

Fora de escopo ficam novos cadastros, guias de funcionalidades futuras, mudanças no catálogo público, grupos recolhíveis, preferências persistidas, alterações de URLs, permissões, contratos HTTP, banco e infraestrutura. A entrega é independente da API. Para reverter, restaurar a navegação plana, os estilos e as orientações correspondentes sem migrar dados.
