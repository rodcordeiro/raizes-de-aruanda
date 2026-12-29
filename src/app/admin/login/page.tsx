import { LoginForm } from "@/components/admin/login-form";
import { getSession } from "@/lib/session";
import { redirect } from "next/navigation";
import "@/styles/login.css";

export const metadata = { title: "Entrar no admin — Raízes de Aruanda" };

const NOTICES = new Map([
  ["sessao", "Sua sessão terminou. Entre novamente."],
  ["senha", "Senha trocada. Entre com a senha nova."],
  ["saida", "Você saiu deste aparelho, mas não foi possível confirmar o encerramento da sessão no servidor."],
]);

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ aviso?: string }> }) {
  const session = await getSession();
  if (session && !session.expired) {
    redirect("/admin/pontos");
  }

  return (
    <main className="login-page">
      <LoginForm notice={NOTICES.get((await searchParams).aviso ?? "")} />
    </main>
  );
}
