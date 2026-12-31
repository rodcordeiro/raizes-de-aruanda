"use client";

import { useState } from "react";
import { usePathname } from "next/navigation";
import { CloseIcon, MenuIcon } from "@/components/icons";
import type { AdminLink, AdminNavItem } from "@/lib/admin-navigation";

/** Destino mais específico que contém o caminho, comparado por segmento completo. */
function currentHref(items: AdminNavItem[], pathname: string) {
  return items
    .flatMap(item => ("links" in item ? item.links : [item]))
    .map(link => link.href)
    .filter(href => pathname === href || pathname.startsWith(`${href}/`))
    .sort((a, b) => b.length - a.length)[0];
}

/**
 * Menu do painel. Recebe só os destinos já filtrados pelo servidor.
 * O caminho vem do cliente porque o layout pode ser mantido quando uma ação redireciona.
 */
export function AdminNav({ items }: { items: AdminNavItem[] }) {
  const pathname = usePathname();
  // A chave devolve o menu e as categorias ao estado inicial a cada página.
  return <Menu key={pathname} items={items} pathname={pathname} />;
}

/** Até 768 px, o botão abre e fecha a navegação. No desktop, o CSS o esconde e mantém as categorias visíveis. */
function Menu({ items, pathname }: { items: AdminNavItem[]; pathname: string }) {
  const [open, setOpen] = useState(false);
  const current = currentHref(items, pathname);
  const link = ({ href, label }: AdminLink) => (
    <a className="admin-nav__link" href={href} aria-current={href === current ? "page" : undefined}>{label}</a>
  );

  return (
    <>
      <button
        className="admin-menu"
        type="button"
        aria-expanded={open}
        aria-controls="admin-nav"
        onClick={() => setOpen(!open)}
      >
        {open ? <CloseIcon /> : <MenuIcon />}
        Menu
      </button>
      <nav className="admin-nav" id="admin-nav" aria-label="Administração" data-open={open || undefined}>
        {items.map(item => {
          if (!("links" in item)) return <div key={item.href}>{link(item)}</div>;
          const active = item.links.some(({ href }) => href === current);
          return (
            <details className="admin-nav__group" key={item.label} open={active} data-current={active || undefined}>
              <summary className="admin-nav__title">{item.label}</summary>
              <ul className="admin-nav__list" aria-label={item.label}>
                {item.links.map(child => <li key={child.href}>{link(child)}</li>)}
              </ul>
            </details>
          );
        })}
      </nav>
    </>
  );
}
