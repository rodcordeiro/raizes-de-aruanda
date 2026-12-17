# ADR-0002 — Guias da Wiki em Markdown versionado

**Status** Aceito e revisado após a rodada 5 em 2026-12-17. Implementação pendente. [SPEC-WIKI-WEB](../specs/SPEC-WIKI-WEB.md)

## Contexto

A Wiki orienta pessoas com pouca familiaridade técnica. Uma mudança no catálogo público ou na administração pode invalidar instruções mesmo quando o módulo mantém o mesmo nome.

## Decisão

Desenvolvedores e agentes de IA mantêm os guias em Markdown versionado junto ao código, com uma skill para padronizar a revisão. Toda mudança perceptível pelo usuário exige revisar os guias afetados e atualizar o que ficou desatualizado na mesma entrega.

## Visibilidade dos guias — rodadas 2 e 3

Com permissões disponíveis, a Wiki filtra os guias pelas permissões da pessoa. Se essa informação estiver indisponível, a Wiki exibe todos os guias dentro da área administrativa. A autorização das operações continua independente da leitura.

Essa escolha mantém a ajuda disponível durante falhas e pode revelar instruções sobre ações que a pessoa não pode executar. Os guias e as capturas precisam ser adequados à leitura por qualquer pessoa com acesso à área administrativa.

Quando a API confirma que a pessoa não tem permissões, a Wiki mostra apenas guias gerais. Aplicar essa distinção depende de o contrato diferenciar ausência confirmada de permissões de informação indisponível. Uma lista vazia de origem ambígua não comprova ausência de permissões.

No checkout de 2026-12-17, a API converte permissões ausentes em `[]` em `UsersService.findMe` e a web faz o mesmo em `src/lib/api.ts`. O fluxo atual perde a distinção antes de a Wiki receber os dados.

## Publicação e pesquisa — rodada 4

Organizar os guias por módulo em `docs/wiki/` no repositório web. Durante o build do Next.js, processar o Markdown e gerar o índice de pesquisa. Alterações editoriais exigem novo build. O servidor filtra guias e resultados antes de enviá-los ao navegador. Entregar o índice completo ao cliente contornaria esse filtro.

A Wiki usará o campo adicional `permissionsAvailable` da resposta do usuário autenticado. Com valor verdadeiro, aplicar as permissões informadas, inclusive a lista vazia confirmada. Com valor falso, aplicar a regra de indisponibilidade. A API preservará `permissions` para os consumidores atuais.

A entrega exige checklist de revisão e validação automatizada da estrutura, dos metadados, das imagens e dos links. A revisão editorial confere se os passos ainda correspondem à aplicação.

## Organização e compatibilidade — rodada 5

Cada tarefa tem um arquivo em `docs/wiki/<modulo>/<tarefa>.md`. As capturas ficam em `docs/wiki/<modulo>/imagens/`. O cabeçalho YAML contém `id`, `title`, `description`, `module`, `order`, `permissions`, `keywords`, `related` e `updatedAt`. Usar a ordem para navegação anterior e próxima e os identificadores de guias relacionados para assuntos relacionados. Filtrar os destinos pelas mesmas regras de leitura.

Quando uma API antiga omitir `permissionsAvailable`, filtrar pela lista de permissões se estiver preenchida. Com lista ausente ou vazia, mostrar todos os guias dentro da área administrativa. Essa regra de compatibilidade só se aplica quando o campo estiver ausente.

## Alternativas e consequências

Um editor administrativo daria autonomia a quem não trabalha com Git. Um modelo híbrido também exigiria conciliar edições administrativas e arquivos. A equipe escolheu uma fonte única com histórico de revisão. Correções editoriais passam pelo fluxo de desenvolvimento, inclusive quando o comportamento muda na API.

## Compatibilidade e reversão

Publicar o campo da API primeiro. Se ele for retirado, a web continua funcionando pela regra de compatibilidade da rodada 5. Verificar especialmente a lista vazia, que volta a permitir todos os guias em uma sessão válida. Para restaurar guias, recuperar a versão compatível pelo Git e gerar novo build.
