"use client";

import { useRef, useState } from "react";
import { ConfirmDialog } from "@/components/admin/confirm-dialog";
import { attemptKeys } from "@/lib/idempotency";
import type { MutationFailure } from "@/lib/member-api";
import { formatDate, MEMBERS_PATH, statusLabel, statusRestrictsLogin, transitionDateError, type Member } from "@/lib/members";
import { commandTransition } from "../actions";
import { CommandFailure } from "./command-failure";

type Props = {
  member: Pick<Member, "id" | "revision" | "name" | "status" | "access">;
  since: string | null;
  eligibleOn: string | null;
  earliestOn: string | null;
  today: string;
};

/** Retorno de licença, afastamento ou suspensão. Nada é enviado antes de confirmar no modal. */
export function Reactivate({ member: { id, revision, name, status, access }, since, eligibleOn, earliestOn, today }: Props) {
  const [open, setOpen] = useState(false);
  const [effectiveOn, setEffectiveOn] = useState(today);
  const [error, setError] = useState("");
  const [failure, setFailure] = useState<MutationFailure | null>(null);
  const [busy, setBusy] = useState(false);
  const [keyFor] = useState(attemptKeys);
  const running = useRef(false);
  const input = useRef<HTMLInputElement>(null);
  const path = `${MEMBERS_PATH}/${id}`;

  async function confirm() {
    if (running.current) return;
    setFailure(null);
    const invalid = transitionDateError(effectiveOn, today, earliestOn);
    setError(invalid ?? "");
    if (invalid) return input.current?.focus();
    running.current = true;
    setBusy(true);
    const result = await commandTransition(id, revision, { action: "reativar", effectiveOn }, keyFor([id, revision, effectiveOn]))
      .catch(() => ({ ok: false, kind: "uncertain", message: "A conexão falhou e não foi possível confirmar se a situação mudou." } as const));
    if (result.ok) return window.location.replace(`${path}?ok=reativar&aba=religiao`);
    running.current = false;
    setBusy(false);
    if (result.kind === "invalid") setError("Confira esta data.");
    else setFailure(result);
  }

  return <>
    <button type="button" className="admin-btn admin-btn--ghost" onClick={() => { setFailure(null); setError(""); setOpen(true); }}>Reativar</button>
    <ConfirmDialog open={open} title={`Reativar ${name || "esta pessoa"}?`} confirmLabel="Reativar filho" pending={busy} onClose={() => setOpen(false)} onConfirm={confirm}>
      {failure ? <CommandFailure failure={failure} path={path} /> : null}
      <p>Situação atual: {statusLabel(status)}{since ? ` desde ${formatDate(since)}` : ""}.</p>
      {eligibleOn ? <p>Retorno possível desde {formatDate(eligibleOn)}.</p> : null}
      <div className="admin-field">
        <label className="admin-label" htmlFor="reativar-data">Data efetiva da reativação</label>
        <input ref={input} className="admin-input" id="reativar-data" type="date" min={earliestOn ?? "1900-01-01"} max={today} disabled={busy}
          value={effectiveOn} onChange={event => { setEffectiveOn(event.target.value); setError(""); }}
          aria-invalid={error ? true : undefined} aria-describedby={error ? "reativar-data-erro reativar-data-dica" : "reativar-data-dica"} />
        {error ? <p className="admin-field__error" id="reativar-data-erro">{error}</p> : null}
        <p className="admin-hint" id="reativar-data-dica">Hoje ou uma data passada{earliestOn ? `, a partir de ${formatDate(earliestOn)}` : ""}.</p>
      </div>
      <p>{!statusRestrictsLogin(status) ? "O acesso não muda. Um bloqueio manual, se houver, continua."
        : `O bloqueio manual, se houver, será removido. ${access.disabled ? "O login continua indisponível, porque o cadastro está desabilitado."
          : access.hasCredentials ? "O login volta a ficar disponível. As sessões anteriores não voltam: será preciso entrar de novo."
            : "A pessoa ainda não tem credenciais, por isso continua sem login."}`}</p>
    </ConfirmDialog>
  </>;
}
