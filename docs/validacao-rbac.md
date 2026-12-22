# SPEC-079 · Validação integrada da web

Em 22/12/2026, o teste WEB-06 passou com Chrome headless em 1280 × 900, build de produção do Next, controller RBAC e guards reais da API, JWT de teste e esquema descartável no MySQL local. As contas e as rotas de perfil e listagem de usuários são sintéticas.

## Reprodução

1. Prepare o MySQL isolado da API na porta 33791 e as dependências dos dois projetos. Use Chrome e disponibilize playwright-core no NODE_PATH do ambiente de testes.
2. Gere o build web com npm run build. Deixe as portas de loopback 33792–33794 livres.
3. Configure RBAC_TEST_PORT=33791, RBAC_TEST_PASSWORD com a credencial temporária do banco e RBAC_API_ROOT com o caminho do checkout da API.
4. Execute node tests/integration/rbac.cjs na raiz da web. O script inicia API, proxy e Next e encerra os processos após o teste. O Next sinalizou que o modo standalone é o recomendado para distribuição. Este ensaio utilizou next start e não valida a imagem de produção.

## Evidências

- Cadastro e duplicidade de permissão, criação e edição de role, salvamento da matriz, atribuição e revogação com leitura das permissões efetivas e exclusão confirmada.
- Conflitos 409 reais por alterações concorrentes na role e no catálogo. A seleção permaneceu intacta, cada tentativa gerou uma única escrita e o operador pôde cancelar e confirmar a recarga.
- Um usuário sem acesso substituiu a sessão administradora com a matriz já aberta. A Server Action bloqueou o envio à API e a página não mostrou o link de administração de roles.
- O proxy simulou 404, 429, interrupção de conexão e 401 no caminho Next → API. O teste verificou a preservação das escolhas sem confirmação de sucesso nos três primeiros e a navegação para login após 401.

## Escopo da WEB-07

Verificar em largura de 370 px e desktop o foco, a navegação por teclado, o contraste, o transbordamento de slugs e as mensagens acessíveis. Revisar a segurança do conteúdo entregue ao navegador. O teste WEB-06 não cobre esses critérios nem comprova publicação.
