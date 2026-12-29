import { WikiHelp } from "@/components/WikiHelp";
import { PasswordForm } from "@/components/admin/password-form";
import { getSession } from "@/lib/session";
import { redirect } from "next/navigation";

export const metadata = { title: "Meu perfil — Raízes de Aruanda" };

export default async function PerfilPage() {
  const session = await getSession();
  if (!session || session.expired || !("user" in session)) {
    redirect("/admin/login");
  }

  return (
    <>
      <div className="admin-page-head">
        <div>
          <h1 className="admin-page-title">Meu perfil</h1>
          <WikiHelp module="perfil" guideId="perfil-senha" />
          <p className="admin-page-lead">Troque a senha usada para entrar.</p>
        </div>
      </div>
      <PasswordForm name={session.user.name} username={session.user.username} />
    </>
  );
}
