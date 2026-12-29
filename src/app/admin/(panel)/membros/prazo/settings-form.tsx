"use client";

import { useEffect, useRef, useState } from "react";
import { ConfirmDialog } from "@/components/admin/confirm-dialog";
import { useDiscardGuard } from "@/components/admin/use-discard-guard";
import { attemptKeys } from "@/lib/idempotency";
import type { MemberSettings, MutationFailure } from "@/lib/member-api";
import { MEMBERS_PATH } from "@/lib/members";
import { reloadSettings, saveSettings } from "./actions";

const months = (value: number) => `${value} ${value === 1 ? "mês" : "meses"}`;

/** Prazo geral de retorno. Nada é gravado sem a confirmação do alcance. */
export function SettingsForm({ settings }: { settings: MemberSettings }) {
  const [current, setCurrent] = useState(settings);
  const [draft, setDraft] = useState(String(settings.returnWaitMonths));
  const [error, setError] = useState("");
  const [failure, setFailure] = useState<Pick<MutationFailure, "kind" | "message"> | null>(null);
  const [notice, setNotice] = useState("");
  const [confirming, setConfirming] = useState(false);
  const [busy, setBusy] = useState(false);
  const [keyFor] = useState(attemptKeys);
  const running = useRef(false);
  const message = useRef<HTMLDivElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const focus = useRef<"message" | "input" | null>(null);

  const value = /^\d{1,9}$/.test(draft.trim()) ? Number(draft) : null;
  const dirty = draft.trim() !== String(current.returnWaitMonths);
  const leaving = useDiscardGuard(dirty);

  useEffect(() => {
    if (busy || confirming || !focus.current) return;
    (focus.current === "input" ? input : message).current?.focus();
    focus.current = null;
  });

  async function run(task: () => Promise<void>) {
    if (running.current) return;
    running.current = true;
    setBusy(true);
    try {
      await task();
    } finally {
      running.current = false;
      setBusy(false);
    }
  }

  function review() {
    setFailure(null);
    setNotice("");
    if (value === null) {
      focus.current = "input";
      return setError("Informe um número inteiro de meses, a partir de 0.");
    }
    setError("");
    if (!dirty) return setNotice("Nenhuma alteração para salvar.");
    setConfirming(true);
  }

  const save = () => run(async () => {
    const result = await saveSettings(value!, current.revision, keyFor([value, current.revision]))
      .catch(() => ({ ok: false, kind: "uncertain", message: "A conexão falhou e não foi possível confirmar se o prazo foi salvo." } as const));
    if (result.ok) {
      leaving.current = true;
      window.location.replace(`${MEMBERS_PATH}/prazo?ok=salvo`);
      return new Promise<void>(() => {}); // A tela continua bloqueada até a página recarregar.
    }
    setConfirming(false);
    if (result.kind === "invalid") {
      focus.current = "input";
      return setError(result.message);
    }
    focus.current = "message";
    setFailure(result);
  });

  const compare = () => run(async () => {
    const result = await reloadSettings().catch(() => null);
    focus.current = "message";
    if (!result?.ok) return setFailure({ kind: failure!.kind, message: `${result?.message ?? "A conexão falhou."} O que você digitou continua aqui.` });
    setFailure(null);
    setCurrent(result.data);
    setNotice(result.data.returnWaitMonths === value
      ? `O prazo atual já é de ${months(value)}. Não é preciso salvar de novo.`
      : `O prazo atual é de ${months(result.data.returnWaitMonths)}. O que você digitou foi mantido: confira e selecione Salvar prazo.`);
  });

  return (
    <form className="membros-form" noValidate onSubmit={event => { event.preventDefault(); review(); }}>
      <div ref={message} tabIndex={-1} className="membros-form__messages">
        {failure ? (
          <div className="admin-alert admin-alert--error" role="alert">
            <p>{failure.message}</p>
            {failure.kind === "conflict" || failure.kind === "uncertain"
              ? <button type="button" className="admin-btn admin-btn--ghost" disabled={busy} onClick={compare}>Conferir o prazo atual</button> : null}
            {failure.kind === "expired"
              ? <a className="admin-btn admin-btn--ghost" href={MEMBERS_PATH} target="_blank" rel="noopener">Renovar acesso em outra aba</a> : null}
          </div>
        ) : null}
        <div role="status">{notice ? <p className="admin-alert">{notice}</p> : null}</div>
      </div>
      <div className="admin-field membros-form__short">
        <label className="admin-label" htmlFor="prazo-meses">Prazo em meses</label>
        <input ref={input} className={`admin-input${error ? " is-invalid" : ""}`} id="prazo-meses" type="text" inputMode="numeric" maxLength={9}
          autoComplete="off" required disabled={busy} value={draft} onChange={event => { setDraft(event.target.value); setError(""); setNotice(""); }}
          aria-invalid={error ? true : undefined} aria-describedby={error ? "prazo-erro prazo-dica" : "prazo-dica"} />
        {error ? <p className="admin-field__error" id="prazo-erro">{error}</p> : null}
        <p className="admin-hint" id="prazo-dica">Número inteiro, a partir de 0.</p>
      </div>
      <p className="admin-alert">A mudança também vale para desligamentos anteriores. Retornos já concluídos não mudam.</p>
      <p className="admin-hint">Com 0, não há espera, mas o novo ingresso completo continua obrigatório.</p>
      <div className="admin-form__actions">
        <button className="admin-btn" type="submit" disabled={busy}>Salvar prazo</button>
        <a className="admin-btn admin-btn--ghost" href={MEMBERS_PATH}>Cancelar</a>
      </div>
      <ConfirmDialog open={confirming} title="Mudar o prazo de retorno?" confirmLabel="Mudar prazo" pending={busy}
        onClose={() => setConfirming(false)} onConfirm={save}>
        <p>De {months(current.returnWaitMonths)} para {months(value ?? 0)}. Vale para quem já foi desligado e ainda não voltou. Ninguém é reativado por isso.</p>
        {value === 0 ? <p>Sem espera, o novo ingresso continua obrigatório: três giras e aceitação no jogo.</p> : null}
      </ConfirmDialog>
    </form>
  );
}
