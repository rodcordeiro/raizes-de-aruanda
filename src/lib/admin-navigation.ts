import { memberAllowed } from "@/lib/member-access";
import { can, canReadCatalog } from "@/lib/permissions";
import { rbacLinks } from "@/lib/rbac-access";

export type AdminLink = { href: string; label: string };
export type AdminGroup = { label: string; links: AdminLink[] };
/** Categoria que abre e fecha ou, sem `links`, acesso direto. */
export type AdminNavItem = AdminLink | AdminGroup;

type Session = { expired: boolean; permissions: string[]; permissionsAvailable?: boolean };

/**
 * Menu do painel na ordem de leitura, só com os destinos permitidos à sessão.
 * Resolver no servidor: o que fica de fora não pode chegar ao navegador.
 */
export function adminNavigation(session: Session): AdminNavItem[] {
  const available = session.permissionsAvailable !== false;
  // Sem permissões disponíveis, catálogo, Xirê e Auditoria continuam no menu e a API barra o acesso.
  const permissions = available ? session.permissions : [];
  const catalog = canReadCatalog(permissions);
  const when = (allowed: boolean, href: string, label: string): AdminLink[] => (allowed ? [{ href, label }] : []);

  const items: AdminNavItem[] = [
    { label: "Pontos", links: [
      ...when(catalog, "/admin/pontos", "Pontos"),
      ...when(catalog, "/admin/ritmos", "Ritmos"),
    ] },
    { label: "Ritualística", links: [
      ...when(catalog, "/admin/linhas", "Linhas"),
      ...when(can(permissions, "linha:update"), "/admin/xire", "Xirê"),
      ...when(available && permissions.includes("regencia:read"), "/admin/regencias", "Regência do Ano"),
    ] },
    // Permissões antes de Roles.
    { label: "Usuários", links: rbacLinks(session).sort((a, b) => a.label.localeCompare(b.label, "pt-BR")) },
    { label: "Membros", links: when(memberAllowed(session), "/admin/membros", "Filhos") },
    ...when(can(permissions, "audit:read"), "/admin/auditoria", "Auditoria"),
    { label: "Wiki", links: [{ href: "/admin/wiki", label: "Índice e pesquisa" }] },
  ];
  return items.filter(item => !("links" in item) || item.links.length > 0);
}
