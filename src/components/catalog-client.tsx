"use client";

import { useEffect } from "react";

/** Minúsculas e sem acentos: "oya" encontra "Oyá". */
function searchKey(text: string) {
  return text.normalize("NFD").replace(/\p{Diacritic}/gu, "").toLocaleLowerCase("pt-BR");
}

/** Consultada a cada rolagem: a preferência pode mudar com a página aberta. */
function scrollBehavior(): ScrollBehavior {
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth";
}

export function CatalogClient({ activeKey }: { activeKey: string }) {
  useEffect(() => {
    const media = window.matchMedia("(max-width: 768px)");
    const sheet = document.getElementById("nav-sheet");
    const scrim = document.getElementById("nav-scrim");
    const openBtn = document.getElementById("menu-open");
    const closeBtn = document.getElementById("menu-close");
    const filter = document.getElementById("nav-filter") as HTMLInputElement | null;
    const empty = document.getElementById("nav-empty");
    if (!sheet || !openBtn) {
      return;
    }

    const covered = [document.getElementById("header"), document.getElementById("main")];
    const dialog = { role: "dialog", "aria-modal": "true", "aria-labelledby": "nav-sheet-title" };

    const setOpen = (open: boolean) => {
      // Até 768 px o menu aberto é um diálogo: o que ele cobre sai do teclado e do leitor de tela.
      const modal = open && media.matches;
      for (const element of covered) {
        element?.toggleAttribute("inert", modal);
      }
      for (const [name, value] of Object.entries(dialog)) {
        if (modal) {
          sheet.setAttribute(name, value);
        } else {
          sheet.removeAttribute(name);
        }
      }
      document.body.classList.toggle("nav-open", open);
      if (scrim) {
        scrim.hidden = !open;
      }
      openBtn.setAttribute("aria-expanded", open ? "true" : "false");
      if (open && media.matches) {
        filter?.focus();
      }
    };

    const onOpen = () => setOpen(true);
    // Só devolve o foco se o menu estava aberto; a passagem para desktop não passa por aqui.
    const onClose = () => {
      if (document.body.classList.contains("nav-open")) {
        // O botão fica no #header: setOpen retira o inert antes de o foco voltar.
        setOpen(false);
        openBtn.focus();
      }
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        onClose();
      }
    };
    const onMedia = () => {
      if (!media.matches) {
        setOpen(false);
      }
    };
    // Ao voltar pelo histórico o navegador pode restaurar a página como estava: sai com o menu fechado.
    const onPageHide = () => setOpen(false);
    const onFilter = () => {
      const query = searchKey(filter?.value ?? "").trim();
      let total = 0;
      document.querySelectorAll(".nav-category").forEach((category) => {
        const links = category.querySelectorAll(".nav-line");
        let visible = 0;
        links.forEach((link) => {
          const name = searchKey(link.getAttribute("data-linha") || link.textContent || "");
          const match = query === "" || name.includes(query);
          link.classList.toggle("is-hidden", !match);
          if (link.parentElement) {
            link.parentElement.hidden = !match;
          }
          if (match) {
            visible += 1;
          }
        });
        category.classList.toggle("is-hidden", visible === 0);
        total += visible;
      });
      if (empty) {
        empty.textContent = query !== "" && total === 0 ? "Nenhuma linha encontrada." : "";
      }
    };

    openBtn.addEventListener("click", onOpen);
    closeBtn?.addEventListener("click", onClose);
    scrim?.addEventListener("click", onClose);
    document.addEventListener("keydown", onKey);
    media.addEventListener("change", onMedia);
    window.addEventListener("pagehide", onPageHide);
    filter?.addEventListener("input", onFilter);

    const chips = Array.from(document.querySelectorAll<HTMLAnchorElement>(".ritmo-chip"));
    const pontos = Array.from(document.querySelectorAll<HTMLElement>(".ponto"));
    const chipHandlers: Array<[HTMLAnchorElement, (event: Event) => void]> = [];
    const bar = document.getElementById("ritmo-chips");
    let frame = 0;
    // Durante a rolagem pedida por um chip ou âncora, vale o ritmo escolhido.
    let jumping = false;
    const onJumpEnd = () => {
      if (jumping) {
        jumping = false;
        cancelAnimationFrame(frame);
        frame = 0;
      }
    };
    const jumpEnds = ["scrollend", "wheel", "touchmove", "keydown", "pointerdown"];
    let onScroll: (() => void) | undefined;

    if (chips.length > 0 && pontos.length > 0) {
      const setActive = (key: string) => {
        chips.forEach((chip) => {
          const active = (chip.getAttribute("data-ritmo") || "") === key;
          if (active && bar && !chip.classList.contains("is-active")) {
            // No celular a barra rola na horizontal: traz o ritmo marcado para a parte visível.
            bar.scrollTo({ left: chip.offsetLeft - (bar.clientWidth - chip.offsetWidth) / 2, behavior: scrollBehavior() });
          }
          chip.classList.toggle("is-active", active);
        });
      };
      const scrollToPoint = (id: string) => {
        const ponto = document.getElementById(id);
        if (!ponto) {
          return;
        }
        // Com o ponto já no lugar não há rolagem nem scrollend para encerrar a espera.
        const { scrollHeight, clientHeight } = document.documentElement;
        const top = window.scrollY + ponto.getBoundingClientRect().top - parseFloat(getComputedStyle(ponto).scrollMarginTop);
        const target = Math.max(0, Math.min(top, scrollHeight - clientHeight));
        jumping = Math.abs(target - window.scrollY) >= 1;
        ponto.scrollIntoView({ block: "start", behavior: scrollBehavior() });
      };

      chips.forEach((chip) => {
        const onChip = (event: Event) => {
          const id = chip.getAttribute("data-ponto-id") || "";
          const key = chip.getAttribute("data-ritmo") || "";
          if (!id || !document.getElementById(id)) {
            return;
          }
          event.preventDefault();
          if (key) {
            setActive(key);
          }
          scrollToPoint(id);
          history.replaceState(null, "", `#${id}`);
        };
        chip.addEventListener("click", onChip);
        chipHandlers.push([chip, onChip]);
      });

      if (location.hash) {
        const id = location.hash.slice(1);
        const ponto = document.getElementById(id);
        const key = ponto?.getAttribute("data-ritmo");
        if (key) {
          setActive(key);
        }
        if (ponto) {
          requestAnimationFrame(() => scrollToPoint(id));
        }
      }

      // Quem rola é a página. Vale o último ponto que já passou da posição de âncora (scroll-margin-top);
      // no fim da página, o último ponto, que pode não chegar até ela.
      const markCurrent = () => {
        frame = 0;
        if (jumping) {
          return;
        }
        const line = parseFloat(getComputedStyle(pontos[0]).scrollMarginTop) + 48;
        const atEnd = window.scrollY > 0 && window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - 2;
        const current = atEnd
          ? pontos[pontos.length - 1]
          : pontos.findLast((ponto) => ponto.getBoundingClientRect().top <= line) ?? pontos[0];
        setActive(current.getAttribute("data-ritmo") || "");
      };
      onScroll = () => {
        frame ||= requestAnimationFrame(markCurrent);
      };
      window.addEventListener("scroll", onScroll, { passive: true });
      jumpEnds.forEach((type) => window.addEventListener(type, onJumpEnd, { passive: true }));
    }

    return () => {
      openBtn.removeEventListener("click", onOpen);
      closeBtn?.removeEventListener("click", onClose);
      scrim?.removeEventListener("click", onClose);
      document.removeEventListener("keydown", onKey);
      media.removeEventListener("change", onMedia);
      window.removeEventListener("pagehide", onPageHide);
      filter?.removeEventListener("input", onFilter);
      chipHandlers.forEach(([chip, handler]) => chip.removeEventListener("click", handler));
      if (onScroll) {
        window.removeEventListener("scroll", onScroll);
        jumpEnds.forEach((type) => window.removeEventListener(type, onJumpEnd));
        cancelAnimationFrame(frame);
      }
      setOpen(false);
    };
  }, [activeKey]);

  return null;
}
