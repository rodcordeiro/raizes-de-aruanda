"use client";

import { usePathname } from "next/navigation";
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
  const current = currentHref(items, pathname);
  const link = ({ href, label }: AdminLink) => (
    <a className="admin-nav__link" href={href} aria-current={href === current ? "page" : undefined}>{label}</a>
  );

  // A chave devolve as categorias ao estado inicial a cada página.
  return (
    <nav className="admin-nav" aria-label="Administração" key={pathname}>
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
  );
}
