---
name: Raízes de Aruanda
description: >
  Catálogo público de pontos da Curimba do terreiro Raízes de Aruanda.
  Light, flat, leitura de letra em gira — sem dashboard.
colors:
  brand: "#77927B"
  brandStrong: "#56705A"
  brandContrast: "#FFFFFF"
  bg: "#FFFFFF"
  text: "#111111"
  muted: "#4A4A4A"
  border: "#DDE2DE"
  surfaceMuted: "#F5F7F6"
  activeTint: "#EEF2EF"
  chipInactive: "#EEF1EF"
  chipLabel: "#333333"
  handle: "#CDD2CD"
  scrim: "#00000073"          # rgba(0,0,0,0.45)
  videoBg: "#1A1A1A"
  youtube: "#E53935"          # exceção marca externa
  shadow: "#00000033"         # Pencil; CSS sheet ≈ rgba(0,0,0,0.2)
typography:
  fontFamily: "Source Sans 3"
  weights: [400, 600, 700]
rounded:
  sm: 8                       # filter, video
  sheet: 16                   # nav sheet top corners mobile
  pill: 999                   # ritmo chips
  full: 50%                   # logo
spacing:
  headerMobile: 60
  headerWeb: 64
  touch: 44
  chipBarMobile: 68           # 12+44+12; Pencil note cita 69 c/ border 1
components:
  header:
    backgroundColor: "{colors.brand}"
    textColor: "{colors.brandContrast}"
  navLineActive:
    backgroundColor: "{colors.activeTint}"
    textColor: "{colors.brandStrong}"
    accent: "{colors.brand}"
  ritmoChipActive:
    backgroundColor: "{colors.brandStrong}"
    textColor: "{colors.brandContrast}"
  ritmoChipInactiveMobile:
    backgroundColor: "{colors.chipInactive}"
    textColor: "{colors.chipLabel}"
  pontoDivider:
    borderColor: "{colors.border}"
  ytPlay:
    backgroundColor: "{colors.youtube}"
---

# Design System: Raízes de Aruanda

Este arquivo reúne as convenções locais e as Named Rules. No workspace `projeto-raizes`, consulte também `docs/design-system/Guidelines.md` a partir da raiz para composição, estados, acessibilidade e critérios de aceite. Use `src/styles/main.css` (`:root`) e `src/styles/mobile.css` para conferir os valores implementados e o [Pencil](design/design.pen) para conferir a intenção visual. Antes de adicionar um token ou componente, confira a tabela CSS↔Pencil, as Named Rules e a implementação atual.

## Overview

**Creative North Star:** *A letra respira; o sage só marca o caminho da Curimba.*

Catálogo público **Linha → Ritmo → Ponto (letra)** para a Curimba achar o ponto na gira. Superfície light/flat; sage marca identidade e estado ativo; tipografia Source Sans 3 carrega a letra.

**Key Characteristics:**

- Um shell de catálogo (header + nav + conteúdo), não dashboard.
- Sage (`--brand` / `$color.brand`) = identidade + ativo; nunca accent paralelo.
- Letra é o conteúdo dominante; chrome fica quieto.
- Mobile: hero Linha rola; chips sticky. Desktop: sidebar 240.
- Glossário do terreiro (The Glossário Rule → `CONTEXT.md`).

## Colors

Paleta light: fundo `bg`, tinta `text`/`muted`, sage `brand` para chrome e estado.

### Primary

- **Brand / sage** (`brand`): header fill, barra do item ativo, bordas, foco e hero Linha (mobile).
- **Brand strong** (`brandStrong`): o mesmo sage, mais escuro, para texto normal em verde (links, categorias, linha ativa, playlist) e para fundo sob texto branco normal (chip ativo e botões).
- **Brand contrast** (`brandContrast`): texto/ícone sobre fill brand.

### Neutral

- **bg**, **text**, **muted**, **border**, **surfaceMuted**, **activeTint**, **chipInactive**, **chipLabel**, **handle**, **scrim**, **videoBg**.
- **shadow**: só overlay sheet (Pencil); CSS sheet ≈ `rgba(0,0,0,0.2)` hardcoded.

### Exception

- **youtube**: só play button (The YouTube Exception Rule).

### Token map (CSS ↔ Pencil ↔ hex)

| Papel | CSS | Pencil | Hex |
|---|---|---|---|
| Brand | `--brand` | `$color.brand` | `#77927B` |
| Brand em texto e botões | `--brand-strong` | *(ainda sem variável)* | `#56705A` |
| Sobre brand | `--brand-contrast` | `$color.brandContrast` | `#FFFFFF` |
| Fundo | `--bg` | `$color.bg` | `#FFFFFF` |
| Texto | `--text` | `$color.text` | `#111111` |
| Secundário | `--text-muted` | `$color.muted` | `#4A4A4A` |
| Borda | `--border` | `$color.border` | `#DDE2DE` |
| Superfície | `--surface-muted` | `$color.surfaceMuted` | `#F5F7F6` |
| Tint ativo | `--active-tint` | `$color.activeTint` | `#EEF2EF` |
| Chip inativo | `--chip-inactive` | `$color.chipInactive` | `#EEF1EF` |
| Label chip | `--chip-label` | `$color.chipLabel` | `#333333` |
| Handle | `--handle` | `$color.handle` | `#CDD2CD` |
| Scrim | `--scrim` | `$color.scrim` | `rgba(0,0,0,0.45)` / `#00000073` |
| Vídeo | `--video-bg` | `$color.videoBg` | `#1A1A1A` |
| YouTube | `--youtube` | `$color.youtube` | `#E53935` |
| Sombra sheet | *(CSS hardcoded)* | `$color.shadow` | `#00000033` |
| Fonte | `--font` | `$font.family` | Source Sans 3 |
| Letra | `--letra-size` | `$font.size.letra` / `$font.size.letraMobile` | 19px / 18px |
| Entrelinha da letra | `--letra-lh` | `$font.lineHeight.letra` / `$font.lineHeight.letraMobile` | 1.5 / 1.55 |
| Título do cabeçalho | — | `$font.size.headerTitle` | 22px |
| Nome da Linha | — | `$font.size.linhaNome` / `$font.size.linhaNomeMobile` | 32px / 36px |
| Ritmo do Ponto | — | `$font.size.pontoRitmo` / `$font.size.pontoRitmoMobile` | 20px / 17px |
| Chip / categoria | — | `$font.size.chip` / `$font.size.category` | 14px / 13px |
| Pesos | — | `$font.weight.regular` / `semibold` / `bold` | 400 / 600 / 700 |
| Raios | — | `$radius.sm` / `$radius.sheet` / `$radius.pill` | 8 / 16 / 999 |
| Header H | `--header-height` | `$space.headerWeb` / `$space.headerMobile` | 64 / 60 |
| Touch | `--touch` | `$space.touch` | 44px |
| Barra de chips mobile | — | `$space.chipBarMobile` | 68px |

O pen.dev não aceita variáveis em largura e altura. Ao mudar uma medida `$space.*`, ajuste também os componentes que repetem o número. `$color.transparent` é técnico e só existe no Pencil.

### Named Rules (color)

**The Semantic Color Rule.** `--brand` / `$color.brand` = identidade e estado ativo; `--brand-strong` é a sua variante para texto normal e botões. Não criar `accent`/`primary` paralelo; não usar hex solto no código novo.

**The YouTube Exception Rule.** `--youtube` / `$color.youtube` só no botão play. Fora disso, paleta sage.

**The Contrast Caution Rule.** Texto normal precisa de 4,5:1. `--brand` com branco dá **3,40:1** (3,01:1 sobre `activeTint`): só serve para detalhes e texto grande (`linha-nome` mobile, título do header). Para texto normal em verde ou fundo sob texto branco normal, usar `--brand-strong`: **5,44:1** com branco e **4,81:1** sobre `activeTint`. Exceção em aberto: o cabeçalho do admin mantém `--brand` com texto branco normal (3,40:1), à espera de decisão do mantenedor.

## Typography

**Family:** Source Sans 3 (`--font` / `$font.family`). Weights: 400, 600, 700.

| Papel | Desktop | Mobile | Token / nota |
|---|---|---|---|
| Letra (corpo do ponto) | 19px / 1.5 / 400 | 18px / 1.55 / 400 | `--letra-size`, `--letra-lh` |
| Header title | 22/700 `brandContrast` | oculto | |
| Linha nome | 32/700 `text` (link brand) | **36/700 brand** | hero mobile |
| Ponto ritmo (`h2`) | 20/700 | 17/700 | |
| Chip label | 14/400 | 14/600 | |
| Category | 13/700 uppercase | idem | `brandStrong` |
| Empty | letra size + `muted` | idem | |

### Named Rules (type / domain)

**The Letra Rule.** Corpo do ponto = `--text` + `--letra-size` (19 desktop / 18 mobile). Nunca brand no corpo da letra. `white-space: pre-wrap`.

**The Glossário Rule.** UI e docs de produto usam **Linha, Ritmo, Ponto, Letra, Curimba** — ver `CONTEXT.md`. Não: música, playlist, tag, lyric.

## Elevation

**The Flat Elevation Rule.** UI em rest = `bg` + borda 1px `--border` + tint. Sem cards, glass, multi-shadow. Elevação permitida só no nav sheet mobile (`shadow` / scrim).

## Layout

Breakpoint: `max-width: 768px` = mobile.

| | Desktop (>768) | Mobile (≤768) |
|---|---|---|
| Shell | header full-bleed + sidebar **240** | header + content; nav = bottom sheet |
| Linha | nome + chips inline | stacked: hero → chips sticky → pontos |
| Chips | wrap estático | sticky sob header; scroll-x; âncora = header + 68 |
| Pad conteúdo | ~32–40 | 16; pontos 20/16/32 |

### Named Rules (layout)

**The Linha Hero Rule.** Mobile: nome da Linha = hero (`brand`, 36/700); **não** sticky. Só os chips grudam.

**The Ritmo Chip Rule.** Chip = índice de Ritmo (contagem + nome). Active = fill `brandStrong` + `brandContrast`. Inactive mobile = `chipInactive`/`chipLabel`. Desktop inactive pode usar `surfaceMuted`+border (dualidade intencional).

**The Nav Rail Rule.** Linha ativa = `activeTint` + barra 3px `brand` à esquerda + texto `brandStrong` 600. Categoria (Orixá/Guia/Outros) = uppercase `brandStrong`. Sem card na nav.

**The Touch Rule.** Alvos interativos mobile ≥ `--touch` (44px): menu, close, nav-line, chips.

## Components

Só o que existe no produto. Specs densas; frames Pencil + CSS são a prova.

### Header
- Fill `brand`; H 64 web / 60 mobile; sticky z-40.
- Logo círculo 48→40; título “Pontos de Umbanda” 22/700 `brandContrast` (hidden ≤768).
- Hamburger 44×44 + ícone 24 — só mobile.

### Nav sheet / sidebar
- Desktop: fixed 240, `border-right`, pad 24/16, sob header.
- Mobile: bottom sheet max `min(80vh, 680)`, radius 16 16 0 0, slide `translateY`, shadow. Aberto, é um diálogo modal: `#header` e `#main` ficam `inert`. Ao fechar por Esc, botão ou fundo, o foco volta ao hamburger.

### Scrim / handle
- Scrim full-bleed `scrim`; handle 36×4 r2 `handle`.
- Sheet header “Linhas” 18/700 + close 44.

### Filter
- Search `nav-filter`: H ≥44, radius 8, border; placeholder `muted` “Buscar linha…”. A busca ignora acentos.
- Sem resultado: “Nenhuma linha encontrada.” — `.nav-empty` (`role="status"`), 16/400 `muted`, no lugar da lista.

### Category / Nav line
- Category: 13/700 uppercase letter-spacing, color `brandStrong`.
- Line: minH 36 web / 44 mobile; active = The Nav Rail Rule.

### Linha nome
- Desktop: 32/700 `text`; link canal YT em `brand`.
- Mobile: pad 20/16/12/16; The Linha Hero Rule.
- Hero stack (Opção B): nome → Saudação (`tb_linhas.saudacao`, `muted` 16/400) → playlist. Omitir o nó se `saudacao` for null (sem “—”).

### Ritmo chips
- Desktop: wrap, H32, border, `surfaceMuted`, 14/400.
- Mobile: sticky em `top: var(--header-height)`; quem rola é a página, `#main` não leva `overflow`. H44, gap 10, pad 12/16, scroll-x; The Ritmo Chip Rule; bar = 68px → `scroll-margin-top` dos pontos = header + 68.
- Marcado: o ritmo do ponto logo abaixo da barra; no fim da página, o do último ponto. A barra rola na horizontal para mostrar o chip marcado.
- Desktop: `scroll-margin-top` = header + 16.

### Ponto
- `h2.ponto-ritmo` “N| Ritmo”; letra `.ponto-letra` (The Letra Rule).
- Divisor 1px `border`; gap ~20–24.

### YT placeholder / embed
- 16:9, max 640, radius 8, bg `videoBg`.
- Play 56 circle `youtube` (The YouTube Exception Rule); label 14 `brandContrast`.

### Empty
- Linha sem pontos: “Nenhum ponto encontrado para esta linha.” — `muted` + letra size.
- Linha inexistente: “Não encontramos a linha “{nome}”. Confira o nome ou escolha outra no menu.” — mesmo estilo.

### Loading
- Público: “Carregando os pontos…” — `.empty-state` (`role="status"`), letra size + `muted`.
- Admin: “Carregando…” — `.admin-empty` (`role="status"`), dentro do chrome do painel.

### Error
- Público: “Não foi possível carregar o catálogo.” — `.catalog-error` (`role="alert"`): borda 1px `border`, fundo `surfaceMuted`, texto `text`, radius 8. Botão “Tentar de novo” `.catalog-retry`: fill `brandStrong`, texto `brandContrast`, alvo ≥ `--touch`.
- Admin: “Não foi possível carregar esta página.” — `.admin-alert.admin-alert--error` + `.admin-btn`. Sem `error.message`, digest ou payload.

### Links no texto (home e Ordem ritualística)
- Sempre sublinhados: 1px em `muted`, 2px no hover e no foco; contorno de foco em `muted`.
- Mobile: link isolado ou item de lista com alvo ≥ `--touch`. Link dentro de frase só leva o sublinhado.

### Botões e links em verde (login e admin)
- `.login-submit` e `.admin-btn`: fill `brandStrong`, texto `brandContrast`. `.login-link` e `.admin-help__summary`: texto `brandStrong`. Contorno de foco em `brand`.

### Admin — Menu no celular
- Até 768 px, botão “Menu” de largura total abaixo do header: H48, pad 16, gap 12, ícone 20 à esquerda, 15/600 `text`. Aberto: fundo `surfaceMuted`, borda inferior e ícone de fechar.
- Header: o nome encurta com reticências; sem espaço (320 px com zoom ou fonte a 200%), perfil e “Sair” descem para uma segunda linha.
- Vem fechado a cada página e, aberto, empurra o conteúdo. As versões ficam visíveis nos dois estados. Desktop: sem botão.

### Print (`print.css`)
- Some nav/chips/vídeo/áudio; letra preta; header brand com `print-color-adjust: exact`.

## Do's and Don'ts

### Do

1. **Do** referenciar tokens `--brand` / `$color.brand` — não hex solto em CSS/pen novo.
2. **Do** manter chips sticky e título da Linha rolável no mobile (The Linha Hero Rule).
3. **Do** falar Linha, Ritmo, Ponto, Letra, Curimba (The Glossário Rule).
4. **Do** alvos ≥ 44px no mobile (The Touch Rule).
5. **Do** flat + border; elevação só no sheet overlay (The Flat Elevation Rule).
6. **Do** vermelho YouTube só no play (The YouTube Exception Rule).
7. **Do** nav active = tint + barra 3px (The Nav Rail Rule).
8. **Do** print = letra legível, sem chrome de navegação.

### Don't

1. **Don't** `--brand` em texto normal nem em fundo sob texto branco normal; usar `--brand-strong` (The Contrast Caution Rule).
2. **Don't** sticky título + chips juntos (~142px — rejeitado no Pencil).
3. **Don't** cards, purple gradients, dark-mode default.
4. **Don't** chamar Ponto de “música” / Linha de “playlist”.
5. **Don't** duplicar sage em tokens `accent`/`primary`.
6. **Don't** `--youtube` em chrome/nav.
7. **Don't** tipografia display/serif genérica na letra.
8. **Don't** estética dashboard/admin no catálogo público.

## Pointers

- Pencil: [`docs/design/design.pen`](design/design.pen)
  - `Público · atual`: início, linha, Xirê, ordem ritualística, estados e mobile. O Aviso de privacidade aguarda aprovação.
  - `Admin · atual`: catálogo, Xirê, Regência do Ano, Roles, Permissões, Auditoria, Perfil, Wiki, Ajuda, estados e mobile. Inclui o layout aprovado da gestão de filhos (SPEC-080), com dados fictícios e implementação em andamento.
  - `Design system`: componentes reutilizáveis e tokens.
  - `Histórico · v1, v2 e admin v1`: versões anteriores, só para consulta.
- CSS: [`src/styles/main.css`](../src/styles/main.css), [`mobile.css`](../src/styles/mobile.css), [`print.css`](../src/styles/print.css)
- Glossário: [`CONTEXT.md`](../CONTEXT.md)
- Markup: `src/app/page.tsx`, `src/components/`
