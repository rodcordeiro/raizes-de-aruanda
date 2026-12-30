import { Suspense } from "react";
import { version as webVersion } from "../../../../package.json";
import { apiFetch } from "@/lib/api";
import { adminNavigation } from "@/lib/admin-navigation";
import { AdminNav } from "@/components/admin/admin-nav";
import { LogoutForm } from "@/components/admin/logout-form";
import { getSession, sessionRecoveryPath } from "@/lib/session";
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

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const session = await getSession();
  if (!session || session.expired || !("user" in session)) {
    redirect(await sessionRecoveryPath());
  }

  const name = session.user.name.trim() || session.user.username;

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
          <AdminNav items={adminNavigation(session)} />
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
