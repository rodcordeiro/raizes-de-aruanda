import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { SessionRecovery } from "@/components/admin/session-recovery";
import { REFRESH_COOKIE } from "@/lib/session";
import { adminTarget } from "@/lib/session-recovery";
import "@/styles/login.css";

export const metadata = { title: "Recuperar acesso — Raízes de Aruanda" };

/** Abrir esta página não altera a sessão; a renovação é um POST feito pelo componente. */
export default async function SessionRefreshPage({ searchParams }: { searchParams: Promise<{ next?: string | string[] }> }) {
  if (!(await cookies()).get(REFRESH_COOKIE)?.value) redirect("/admin/login");

  return (
    <main className="login-page">
      <SessionRecovery target={adminTarget((await searchParams).next)} />
    </main>
  );
}
