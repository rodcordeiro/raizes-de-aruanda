"use client";

import { useRef, useState } from "react";
import { ConfirmDialog } from "@/components/admin/confirm-dialog";
import { issueInvitation } from "../actions";
import { MEMBERS_PATH } from "@/lib/members";

export function InviteActions({ id, revision: initial }: { id: number; revision: number }) {
  const [revision, setRevision] = useState(initial);
  const [username, setUsername] = useState("");
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [link, setLink] = useState<{ link: string; expiresAt: string } | null>(null);
  const [error, setError] = useState("");
  const [refreshRequired, setRefreshRequired] = useState(false);
  const running = useRef(false);
  async function issue() {
    if (link) { close(); return; }
    if (running.current || refreshRequired) return;
    running.current = true; setBusy(true); setError("");
    const result = await issueInvitation(id, revision, username).catch(() => ({ ok: false, kind: "uncertain", message: "Não foi possível confirmar a emissão." } as const));
    running.current = false; setBusy(false);
    if (result.ok) { setRevision(result.revision); setLink({ link: result.link, expiresAt: result.expiresAt }); setUsername(""); }
    else {
      const mustReload = result.kind === "uncertain" || result.kind === "conflict";
      setRefreshRequired(mustReload);
      setError(result.kind === "uncertain" ? "O convite pode ter sido emitido. Atualize a ficha e, se necessário, emita outro link. O anterior será invalidado." : result.message);
    }
  }
  function close() { setLink(null); setUsername(""); setError(""); setOpen(false); }
  return <><button type="button" className="admin-btn admin-btn--ghost" onClick={() => setOpen(true)}>Emitir convite</button>
    <ConfirmDialog open={open} title={link ? "Link emitido" : "Emitir convite de acesso"} confirmLabel={link ? "Concluir" : "Confirmar emissão"} pending={busy} onClose={close} onConfirm={issue}>
      {link ? <><p>Compartilhe este link manualmente com a pessoa. Ele vale por 24 horas e só pode ser utilizado uma vez.</p>
        <label className="admin-field"><span className="admin-label">Link do convite</span><input className="admin-input" readOnly value={link.link} onFocus={e => e.target.select()} autoComplete="off" /></label>
        <p className="admin-hint">Validade: {new Date(link.expiresAt).toLocaleString("pt-BR", { timeZone: "America/Sao_Paulo" })}. O link não será guardado nesta tela.</p></> : <>
        <p>Uma nova emissão invalida qualquer convite anterior. A pessoa deverá definir a primeira senha para entrar.</p>
        <label className="admin-field"><span className="admin-label">Nome de usuário</span><input className="admin-input" value={username} maxLength={255} autoComplete="off" disabled={busy || refreshRequired} onChange={e => setUsername(e.target.value)} /></label>
        <p className="admin-hint">Obrigatório na primeira emissão. Na reemissão, deixe vazio para manter o nome reservado.</p>
        {error && <p className="admin-alert admin-alert--error" role="alert">{error}</p>}
        {refreshRequired && <a className="admin-btn admin-btn--ghost" href={`${MEMBERS_PATH}/${id}`}>Atualizar ficha</a>}
      </>}
    </ConfirmDialog>
  </>;
}
