# Cobertura editorial da Wiki

Inventário do checkout web de 18/12/2026. O comparativo de src com origin/main não apontou divergências. A versão implantada precisa de confirmação antes da publicação. As instruções sobre telas públicas, entrada e saída são consultadas dentro da Wiki autenticada. A ajuda de perfil começa pela troca de senha e inclui a correção do nome nos relacionados.

| Entrada | Guia | Permissão |
| --- | --- | --- |
| Wiki | [Primeiros passos](wiki/primeiros-passos/conhecendo-o-sistema.md) | Geral |
| /admin/pontos | [Como consultar pontos?](wiki/pontos/consultar.md) | Geral |
| /admin/pontos/novo | [Como cadastrar um ponto?](wiki/pontos/cadastrar.md) | ponto:create |
| /admin/pontos/[id] | [Como editar um ponto?](wiki/pontos/editar.md) | ponto:update |
| /admin/pontos/[id]/excluir | [Como excluir um ponto?](wiki/pontos/excluir.md) | ponto:delete |
| /admin/linhas | [Como consultar linhas?](wiki/linhas/consultar.md) | Geral |
| /admin/linhas/nova | [Como cadastrar uma linha?](wiki/linhas/cadastrar.md) | linha:create |
| /admin/linhas/[id] | [Como editar uma linha?](wiki/linhas/editar.md) | linha:update |
| /admin/linhas/[id]/excluir | [Como excluir uma linha?](wiki/linhas/excluir.md) | linha:delete |
| /admin/ritmos | [Como consultar ritmos?](wiki/ritmos/consultar.md) | Geral |
| /admin/ritmos/novo | [Como cadastrar um ritmo?](wiki/ritmos/cadastrar.md) | ritmo:create |
| /admin/ritmos/[id] | [Como editar um ritmo?](wiki/ritmos/editar.md) | ritmo:update |
| /admin/ritmos/[id]/excluir | [Como excluir um ritmo?](wiki/ritmos/excluir.md) | ritmo:delete |
| Consulta pela Wiki | [Como entrar na administração?](wiki/primeiros-passos/entrar.md) | Geral |
| Consulta pela Wiki | [Como encerrar a sessão?](wiki/primeiros-passos/sair.md) | Geral |
| /admin/perfil | [Como trocar minha senha?](wiki/perfil/senha.md) | Geral |
| Consulta pela Wiki | [Como corrigir meu nome?](wiki/perfil/nome.md) | Geral |
| /admin/auditoria | [Como consultar a auditoria?](wiki/auditoria/consultar.md) | audit:read |
| /admin/xire | [Como organizar o Xirê da Casa?](wiki/xire/editar.md) | linha:update |
| Consulta pela Wiki | [Como encontrar a letra de um ponto?](wiki/catalogo/consultar.md) | Geral |
| Consulta pela Wiki | [Como ouvir um ponto?](wiki/catalogo/ouvir.md) | Geral |
| Consulta pela Wiki | [Como consultar o Xirê?](wiki/catalogo/xire.md) | Geral |
| Consulta pela Wiki | [Como consultar a ordem ritualística?](wiki/catalogo/ordem.md) | Geral |
| Consulta pela Wiki | [Como consultar a regência do ano?](wiki/catalogo/regencia.md) | Geral |
| /admin/regencias | [Como consultar a regência de cada ano?](wiki/regencias/consultar.md) | regencia:read |
| /admin/regencias?acao=cadastrar | [Como cadastrar a regência do ano?](wiki/regencias/cadastrar.md) | regencia:read e regencia:create |
| /admin/regencias?acao=editar | [Como corrigir a ordem dos regentes?](wiki/regencias/editar.md) | regencia:read e regencia:update |
| /admin/regencias?acao=excluir | [Como excluir uma regência?](wiki/regencias/excluir.md) | regencia:read e regencia:delete |
| /admin/membros e /admin/membros/[id] | [Como encontrar um filho e abrir a ficha?](wiki/membros/consultar.md) | member:read |
| /admin/membros/novo | [Como cadastrar um filho da Casa?](wiki/membros/cadastrar.md) | member:read e member:edit |
| /admin/membros/prazo | [Como mudar o prazo de retorno?](wiki/membros/prazo.md) | member:read e member:settings |
| /admin/membros/[id]/situacao | [Como registrar licença, afastamento ou suspensão?](wiki/membros/situacao.md) | member:read e member:status |
| Reativar em /admin/membros/[id] | [Como reativar um filho?](wiki/membros/reativar.md) | member:read e member:status |
| Acesso ao sistema em /admin/membros/[id] | [Como bloquear ou liberar o login de um filho?](wiki/membros/acesso.md) | member:read e member:access |
| /admin/membros/[id]/auditoria | [Como ver quem alterou a ficha de um filho?](wiki/membros/alteracoes.md) | member:read e member:edit |
| /admin/membros/[id]/editar | [Como corrigir ou completar a ficha de um filho?](wiki/membros/editar.md) | member:read e member:edit |

## Checklist de publicação

- [x] Conferir textos e controles no checkout, com dados fictícios na captura de Novo ponto.
- [ ] Confrontar inventário com a versão implantada.
- [ ] Registrar revisão humana da imagem antes da publicação.
- [x] Validar pesquisa, visibilidade e retorno à tarefa em desktop e celular na entrega integrada.
- [x] Registrar lacunas do checkout. Nenhuma tarefa do inventário acima ficou sem guia. O encaminhamento ao módulo não substitui sua criação.

## Evidências locais de 18/12/2026

- Build de produção do Next.js e validação de 24 guias concluídos. A captura do formulário de novo ponto foi gerada com dados fictícios.
- Chrome com API simulada em loopback. Conferidos acesso direto e pesquisa com permissões preenchidas, vazias, indisponíveis e respostas antigas com e sem lista. A troca de sessão retirou o conteúdo e a imagem do guia restrito. Sessão expirada levou ao login.
- Busca por música, musica e músicca, consulta sem resultados, painel do módulo sem guia visível, navegação entre os guias de perfil e imagem do cadastro conferidos.
- Em 1280 e 370 px, abertura por teclado, fechamento com Escape, retorno do foco, preservação da letra, validação de campo obrigatório e envio após correção passaram. A gravação foi simulada.
- API verificada separadamente em Nest/Fastify com JWT real e persistência simulada. A comparação de código com main f7fbd5a e o build remoto da imagem não comprovam a versão em produção.

## Revisão de 30/12/2026 — menu em categorias

Os guias que indicam por onde entrar em cada área passam a citar a categoria do menu: consulta de pontos, linhas, ritmos, regência e filhos, edição do Xirê, roles, permissões e “Como encontrar ajuda?”. Os guias de cadastro, edição e exclusão continuam válidos, porque partem da tela, cujo nome não mudou. Auditoria permanece como acesso direto. A ajuda contextual abre os mesmos guias. A única captura publicada mostra o formulário de ponto, sem o menu.

## Revisão de 30/12/2026 — catálogo público e Menu no celular

Atualizados: “Como encontrar a letra de um ponto?” (busca sem acentos e aviso de lista vazia), “Como encontrar ajuda?” (botão **Menu** no celular) e “Como consultar as versões do painel e da API?” (posição com o menu fechado). Os demais guias citam as categorias, que são as mesmas depois de tocar em **Menu**. Foco, barra de ritmos e contraste não mudam nenhum passo. A captura do formulário de ponto mostra o verde anterior no botão, sem efeito nas instruções.

## Revisão de 31/12/2026 — Ordem ritualística

O guia “Como consultar a ordem ritualística?” passa a citar os 15 passos, os regentes do ano vigente no passo 13 e o que continua disponível quando o menu de linhas não carrega. O guia da regência do ano continua válido, porque trata da página inicial.

## Revisão de 01/01/2027 — linha inexistente, links, menu e cabeçalhos

O guia “Como encontrar a letra de um ponto?” passa a distinguir linha inexistente de linha sem pontos. Sublinhado e área de toque dos links, foco dentro do menu no celular e cabeçalhos de segurança não mudam nenhum passo dos guias.

## Revisão de 02/01/2027 — acabamento do site público e do login

Nenhum guia muda. “Como entrar na administração?” continua válido: o botão mostra **Entrando…** só durante o envio. “Como consultar a ordem ritualística?” não cita números de ponto. Página não encontrada em português e menos movimento na rolagem e no menu não mudam nenhum passo dos guias.

## Publicação e reversão

Concluir os itens humanos acima e validar em ambiente integrado. Publicar a API antes da web. Conferir uma conta sem permissões e outra com acesso ao cadastro. Para reverter guias, recuperar a versão compatível no Git e gerar nova imagem. Se a API voltar ao contrato anterior, a web filtra listas preenchidas e exibe todos os guias em sessões válidas com lista vazia ou ausente. Conferir novamente a visibilidade.
- [ ] Criar o guia do aviso de privacidade quando `/privacidade` for publicada. Bloqueado pela aprovação de P10 e P11 ([SPEC-080-WEB](specs/SPEC-080-WEB.md), WEB-11).
