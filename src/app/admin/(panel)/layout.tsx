import { Suspense } from "react";
import { version as webVersion } from "../../../../package.json";
import { apiFetch } from "@/lib/api";
import { memberAllowed } from "@/lib/member-access";
import { rbacLinks } from "@/lib/rbac-access";
import { LogoutForm } from "@/components/admin/logout-form";
import { can, canReadCatalog } from "@/lib/permissions";
import { getSession, sessionRecoveryPath } from "@/lib/session";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import "@/styles/admin.css";

/** Reads the running API version without blocking the rest of the panel. */
async function ApiVersion() {
  try {
    const response = await apiFetch("/api/health", { signal: AbortSignal.timeout(2000) });
    if (response.ok) {
      const { version } = await response.json();
      if (typeof version === "string" && /^\d+\.\d+\.\d+(?:[-+][\w.+-]+)?$/.test(version)) {
        return <>v{version}</>;
      }
    }
  } catch {
    // The panel remains usable if the health check times out or returns invalid JSON.
  }
  return <>indisponível</>;
}

const LINKS = [
  { href: "/admin/pontos", label: "Pontos", key: "pontos" },
  { href: "/admin/linhas", label: "Linhas", key: "linhas" },
  { href: "/admin/ritmos", label: "Ritmos", key: "ritmos" },
] as const;

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const session = await getSession();
  if (!session || session.expired || !("user" in session)) {
    redirect(await sessionRecoveryPath());
  }

  const name = session.user.name.trim() || session.user.username;
  const showCatalog = canReadCatalog(session.permissions);
  const showAudit = can(session.permissions, "audit:read");
  const pathname = (await headers()).get("x-pathname") ?? "";

  return (
    <div className="admin-body">
      <header className="admin-header">
        <div className="admin-header__inner">
          <a className="admin-brand" href="/admin/pontos">
            <span className="admin-brand__full">Raízes de Aruanda · Admin</span>
            <span className="admin-brand__short">Admin</span>
          </a>
          <div className="admin-header__user">
            <a className="admin-header__name" href="/admin/perfil" title="Meu perfil" aria-label="Meu perfil">
              {name}
            </a>
            <LogoutForm />
          </div>
        </div>
      </header>
      <div className="admin-layout">
        <aside className="admin-sidebar">
          <nav className="admin-nav" aria-label="Administração">
            {showCatalog
              ? LINKS.map((link) => (
                  <a className="admin-nav__link" href={link.href} key={link.key} aria-current={pathname.startsWith(link.href) ? "page" : undefined}>
                    {link.label}
                  </a>
                ))
              : null}
            {can(session.permissions, "linha:update") ? (
              <a className="admin-nav__link" href="/admin/xire" aria-current={pathname.startsWith("/admin/xire") ? "page" : undefined}>Xirê</a>
            ) : null}
            {session.permissionsAvailable !== false && session.permissions.includes("regencia:read") ? (
              <a className="admin-nav__link" href="/admin/regencias" aria-current={pathname === "/admin/regencias" ? "page" : undefined}>Regência do Ano</a>
            ) : null}
            {memberAllowed(session) ? (
              <a className="admin-nav__link" href="/admin/membros" aria-current={pathname === "/admin/membros" || pathname.startsWith("/admin/membros/") ? "page" : undefined}>Filhos</a>
            ) : null}
            {rbacLinks(session).map(({ href, label }) => (
              <a className="admin-nav__link" href={href} key={href} aria-current={pathname === href || pathname.startsWith(href + "/") ? "page" : undefined}>
                {label}
              </a>
            ))}
            {showAudit ? (
              <a className="admin-nav__link" href="/admin/auditoria" aria-current={pathname.startsWith("/admin/auditoria") ? "page" : undefined}>
                Auditoria
              </a>
            ) : null}
            <a className="admin-nav__link" href="/admin/wiki" aria-current={pathname.startsWith("/admin/wiki") ? "page" : undefined}>Wiki</a>
          </nav>
          <footer className="admin-versions">
            <span>Web v{webVersion}</span>
            <span aria-hidden="true">|</span>
            <span>API <Suspense fallback="…"><ApiVersion /></Suspense></span>
          </footer>
        </aside>
        <main className="admin-main">{children}</main>
      </div>
    </div>
  );
}
