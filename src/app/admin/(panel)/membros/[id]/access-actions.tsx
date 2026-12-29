"use client";

import { useEffect, useRef, useState } from "react";
import { ConfirmDialog } from "@/components/admin/confirm-dialog";
import { attemptKeys } from "@/lib/idempotency";
import type { MutationFailure } from "@/lib/member-api";
import { MEMBERS_PATH, statusLabel, statusRestrictsLogin, type AccessAction, type Member } from "@/lib/members";
import { commandAccess } from "../actions";
import { CommandFailure } from "./command-failure";

type Props = { member: Pick<Member, "id" | "revision" | "name" | "status" | "access">; own: boolean };

/** Bloqueio e desabilitação. Independem da situação na Casa e só são enviados após a confirmação. */
export function AccessActions({ member: { id, revision, name, status, access }, own }: Props) {
  const [chosen, setChosen] = useState<AccessAction>(access.disabled ? "enable" : "disable");
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [failure, setFailure] = useState<MutationFailure | null>(null);
  const [keyFor] = useState(attemptKeys);
  const running = useRef(false);
  const message = useRef<HTMLDivElement>(null);
  const path = `${MEMBERS_PATH}/${id}`;

  // Depois que o modal fecha, o foco vai do botão para a explicação da falha.
  useEffect(() => { if (failure && !open) message.current?.focus(); }, [failure, open]);

  async function confirm() {
    if (running.current) return;
    running.current = true;
    setBusy(true);
    const result = await commandAccess(id, revision, chosen, keyFor([id, revision, chosen]))
      .catch(() => ({ ok: false, kind: "uncertain", message: "A conexão falhou e não foi possível confirmar se o acesso mudou." } as const));
    if (result.ok) return window.location.replace(`${path}?ok=${chosen}`);
    if (result.kind === "pending") return window.location.replace(`${path}?aviso=sessoes`);
    running.current = false;
    setBusy(false);
    setOpen(false);
    setFailure(result);
  }

  const person = name || "esta pessoa";
  const ends = <p>Todas as sessões abertas serão encerradas, em todos os dispositivos. A situação na Casa não muda: {statusLabel(status)}.</p>;
  /** O login só volta quando nenhuma outra restrição permanece. */
  const returns = (other: boolean, reason: string) => other ? <p>O login continua indisponível, porque {reason}.</p>
    : statusRestrictsLogin(status) ? <p>O login continua indisponível enquanto a situação for {statusLabel(status)}.</p>
      : access.hasCredentials ? <p>O login volta a ficar disponível. As sessões anteriores não voltam: será preciso entrar de novo.</p>
        : <p>A pessoa ainda não tem credenciais, por isso continua sem login.</p>;
  const actions: Record<AccessAction, { label: string; title: string; text: React.ReactNode }> = {
    block: { label: "Bloquear login", title: `Bloquear o login de ${person}?`, text: <>{ends}<p>O bloqueio pode ser retirado na ficha. Uma reativação confirmada também o remove.</p></> },
    unblock: { label: "Desbloquear login", title: `Desbloquear o login de ${person}?`, text: returns(access.disabled, "o cadastro está desabilitado") },
    disable: { label: "Desabilitar cadastro", title: `Desabilitar o cadastro de ${person}?`, text: <><p>O login ficará indisponível.</p>{ends}<p>A ficha e o histórico continuam disponíveis para consulta. Nenhum dado é apagado.</p></> },
    enable: { label: "Reabilitar cadastro", title: `Reabilitar o cadastro de ${person}?`, text: returns(access.blocked, "há um bloqueio manual") },
  };
  const available: AccessAction[] = [
    ...(access.blocked ? ["unblock" as const] : access.hasCredentials ? ["block" as const] : []),
    access.disabled ? "enable" : "disable",
  ];
  const { title, text, label } = actions[chosen];

  return <>
    <div ref={message} tabIndex={-1} className="membros-form__messages">{failure ? <CommandFailure failure={failure} path={path} /> : null}</div>
    <div className="admin-actions">
      {available.map(action => (
        <button type="button" className="admin-btn admin-btn--ghost" key={action}
          onClick={() => { setChosen(action); setFailure(null); setOpen(true); }}>{actions[action].label}</button>
      ))}
    </div>
    <ConfirmDialog open={open} title={title} confirmLabel={label} pending={busy} onClose={() => setOpen(false)} onConfirm={confirm}>
      {text}
      {own && (chosen === "block" || chosen === "disable") ? <p><strong>Este é o seu próprio acesso. Você sairá do sistema agora.</strong></p> : null}
    </ConfirmDialog>
  </>;
}
