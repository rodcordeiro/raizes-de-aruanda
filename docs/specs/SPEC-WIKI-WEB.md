# SPEC-WIKI-WEB — Guias e ajuda contextual

**Implementada.** [PR web #133](https://github.com/rodcordeiro/raizes-de-aruanda/pull/133) · [Spec central](../../../docs/specs/SPEC-WIKI.md) · [Subspec API](../../../api/docs/specs/SPEC-WIKI-API.md) · [ADR-0002](../adr/0002-wiki-markdown.md) · [Vocabulário](../../CONTEXT.md)

## Objetivo e histórias

Atender às histórias 1 a 12 da spec central. A interface oferece orientação por tarefa a quem já acessou a administração e preserva o trabalho em andamento.

1. Como leitora, quero abrir a Wiki pelo menu e pesquisar em termos familiares para encontrar um guia.
2. Como pessoa em uma tarefa, quero consultar a ajuda sem sair da tela para preservar meu progresso.
3. Como leitora com acesso limitado, quero encontrar apenas destinos disponíveis para navegar sem interrupções.
4. Como responsável pelo conteúdo, quero revisar guias e capturas antes da publicação para evitar orientações incorretas.

## Fluxo e aceite

- Exibir **Wiki** no menu administrativo. Destacar a pesquisa, os cartões de módulos e primeiros passos na página inicial. Cada módulo lista seus guias visíveis em ordem de leitura.
- Pesquisar título, palavras-chave e corpo do guia. Usar termos equivalentes das palavras-chave, normalizar acentos e aceitar pequenas variações de digitação. Verificar com um guia de cadastro de ponto que contenha “música” como sinônimo, usando “musica” e “músicca”. Sem resultados, permitir corrigir a consulta ou explorar módulos.
- Abrir o guia da tarefa em painel lateral no desktop e em tela cheia no celular. Fechar devolve o foco à tarefa e preserva os valores digitados. Se faltar o guia, abrir a página inicial do módulo e registrar a lacuna no checklist da entrega.
- Ao final, listar assuntos relacionados e oferecer anterior e próximo na ordem do módulo, pulando guias invisíveis. Omitir destinos inexistentes. Aplicar as diretrizes de design do workspace e verificar teclado e viewport de aproximadamente 370 px.

## Conteúdo e publicação

Manter um Markdown por tarefa em `docs/wiki/<modulo>/<tarefa>.md` e as capturas em `imagens/` no módulo. Seguir a [skill editorial](../../../.agents/skills/wiki-raizes/SKILL.md). Usar linguagem simples, acolhedora e direta, com os nomes da tela. Incluir objetivo, pré-requisitos, passos numerados, resultado esperado e problemas comuns quando aplicáveis. Automatizar capturas quando possível, com dados fictícios, destaques necessários e revisão humana.

| Campo YAML | Contrato editorial |
| --- | --- |
| `id` | Identificador textual único usado nas referências |
| `title`, `description` | Título da tarefa e resumo em texto |
| `module`, `order` | Identificador da pasta e posição numérica no módulo |
| `permissions` | Lista de permissões da tarefa. Lista vazia identifica um guia geral |
| `keywords` | Lista de termos de busca e sinônimos |
| `related` | Lista de IDs existentes |
| `updatedAt` | Data de revisão no formato AAAA-MM-DD |

Durante o build do Next.js, validar estrutura, campos, IDs duplicados, referências, imagens e links locais. Falhas devem identificar arquivo e motivo para correção antes de publicar. Processar Markdown e gerar o índice para uso no servidor. Não expor o índice integral, Markdown bruto ou capturas restritas em arquivos públicos.

## Visibilidade no servidor

Propagar o indicador da resposta do usuário autenticado por `src/lib/api.ts`, tipos e sessão até a leitura da Wiki. Preservar a diferença entre campo ausente e falso. A função atual em `src/lib/permissions.ts` permite listas vazias e sozinha não atende à matriz. Manter as decisões de autorização das demais telas.

| Sessão válida e permissionsAvailable | permissions | Guias |
| --- | --- | --- |
| true | Preenchida | Gerais e compatíveis com as permissões exigidas pela tarefa |
| true | Vazia | Gerais |
| false | Indisponíveis | Todos |
| Campo omitido | Preenchida | Gerais e compatíveis |
| Campo omitido | Ausente ou vazia | Todos |

Sem sessão válida, aplicar a proteção administrativa existente. Filtrar antes de enviar ao navegador, inclusive títulos, sugestões, pesquisa, imagens, navegação e URLs diretas. Não compartilhar respostas filtradas entre sessões. Os guias devem ser adequados a toda a audiência administrativa durante indisponibilidade.

## Verificação e limites

Usar o build real e o navegador com sessões representativas. Conferir a matriz nos resultados, respostas de rede e links diretos. Repetir após trocar de usuário. Exercitar guia ausente, pesquisa sem resultados, fechamento com formulário preenchido e referências inválidas em conteúdo de validação. Conferir cobertura contra produção e registrar a revisão a cada entrega.

Ficam fora feedback, edição pelo navegador, busca pública, armazenamento em banco e alterações no controle de acesso das operações. A API fornece o indicador, sem servir os guias.
