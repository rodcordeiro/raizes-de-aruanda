"use client";

import { useEffect, useRef, useState } from "react";
import { acceptInvitation } from "./actions";

export function InvitationForm() {
  const [state, setState] = useState<"loading" | "ready" | "invalid" | "success" | "uncertain">("loading");
  const [password, setPassword] = useState("");
  const [confirmation, setConfirmation] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const code = useRef("");
  const initialized = useRef(false);
  const running = useRef(false);
  useEffect(() => {
    if (initialized.current) return;
    initialized.current = true;
    const url = new URL(window.location.href);
    const value = url.searchParams.get("codigo") ?? "";
    window.history.replaceState(null, "", url.pathname);
    if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(value)) { setState("invalid"); return; }
    code.current = value; setState("ready");
  }, []);
  async function save() {
    if (running.current || state !== "ready") return;
    if (!password.trim() || password !== confirmation) { setError("Informe uma senha e confirme a mesma senha."); return; }
    running.current = true; setBusy(true); setError("");
    const result = await acceptInvitation(code.current, password).catch(() => "uncertain" as const);
    running.current = false; setBusy(false);
    if (result === "password") { setError("Confira a senha e tente novamente."); return; }
    if (result === "retry") { setError("Não foi possível salvar a senha agora. Aguarde e tente novamente."); return; }
    code.current = ""; setPassword(""); setConfirmation(""); setState(result);
  }
  return <main className="login-page"><section className="login-form">
    <img className="login-logo" src="/logo-raizes.png" alt="Raízes de Aruanda" />
    <h1 className="login-title">{state === "success" ? "Senha definida" : state === "invalid" ? "Link sem validade" : "Definir senha"}</h1>
    {state === "loading" ? <p role="status">Aguarde…</p> : state === "ready" ? <form className="invitation-fields" onSubmit={e => { e.preventDefault(); void save(); }}>
      <label className="login-field"><span className="login-label">Nova senha</span><input className="login-input" type="password" autoComplete="new-password" maxLength={1024} required disabled={busy} value={password} onChange={e => setPassword(e.target.value)} /></label>
      <label className="login-field"><span className="login-label">Confirme a senha</span><input className="login-input" type="password" autoComplete="new-password" maxLength={1024} required disabled={busy} value={confirmation} onChange={e => setConfirmation(e.target.value)} /></label>
      {error && <p className="login-error" role="alert">{error}</p>}
      <button className="login-submit" disabled={busy} type="submit">{busy ? "Aguarde…" : "Definir senha"}</button>
    </form> : <><p role="status">{state === "success" ? "Sua senha foi definida. Entre com seu usuário e a nova senha." : state === "invalid" ? "Este convite não pode mais ser utilizado. Solicite outro à Casa." : "Não foi possível confirmar a definição da senha. Tente entrar com a senha informada; se não conseguir, solicite outro convite à Casa."}</p><a href="/admin/login" className="login-submit invitation-link">Ir para o login</a></>}
  </section></main>;
}
