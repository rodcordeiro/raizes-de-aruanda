"use client";

import { useEffect, useRef, useState } from "react";
import { useDiscardGuard } from "@/components/admin/use-discard-guard";
import { attemptKeys } from "@/lib/idempotency";
import type { MutationFailure, MutationResult } from "@/lib/member-api";
import {
  addMonths, FORM_TRANSITIONS, formatDate, formatMonths, LEAVE_LABELS, MEMBERS_PATH, SUSPENSION_MONTHS, statusLabel, transitionDateError,
  type FormTransition, type Member,
} from "@/lib/members";
import { commandTransition, reloadMember } from "../../actions";
import { CommandFailure } from "../command-failure";

type Current = Pick<Member, "revision" | "status" | "possibleTransitions">;
type Errors = Partial<Record<"action" | "effectiveOn" | "leaveCategory" | "expectedReturnOn", string>>;

const TEXTS: Record<FormTransition, { option: string; submit: string }> = {
  licenciar: { option: "Licença", submit: "Registrar licença" },
  afastar: { option: "Afastamento", submit: "Registrar afastamento" },
  suspender: { option: "Suspensão", submit: "Registrar suspensão" },
  desligar: { option: "Desligamento", submit: "Confirmar desligamento" },
  informar_ativo: { option: "Ativo", submit: "Informar como ativo" },
};
const FIELDS = ["action", "effectiveOn", "leaveCategory", "expectedReturnOn"] as const;

/** Licença, afastamento, suspensão e situação do cadastro legado. Só oferece o que a API permite agora. */
export function TransitionForm({ id, today, own, returnWaitMonths, initial }: { id: number; today: string; own: boolean; returnWaitMonths: number | null; initial: Current }) {
  const [current, setCurrent] = useState(initial);
  const [draft, setDraft] = useState({ action: "", effectiveOn: today, leaveCategory: "", expectedReturnOn: "" });
  const [errors, setErrors] = useState<Errors>({});
  const [failure, setFailure] = useState<MutationFailure | null>(null);
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState(false);
  const [keyFor] = useState(attemptKeys);
  const running = useRef(false);
  const message = useRef<HTMLDivElement>(null);
  const focus = useRef<string | null>(null);

  const path = `${MEMBERS_PATH}/${id}`;
  const options = current.possibleTransitions.filter(({ action }) => FORM_TRANSITIONS.includes(action as FormTransition));
  const chosen = options.find(({ action }) => action === draft.action);
  const action = chosen?.action as FormTransition | undefined;
  const leave = action === "licenciar";
  const restricts = action === "afastar" || action === "suspender" || action === "desligar";
  const leaving = useDiscardGuard(draft.action !== "" || draft.effectiveOn !== today);

  useEffect(() => {
    if (busy || !focus.current) return;
    if (focus.current === "message") message.current?.focus();
    else document.getElementById(`situacao-${focus.current}`)?.focus();
    focus.current = null;
  });

  const set = (field: keyof typeof draft, value: string) => {
    setDraft(values => ({ ...values, [field]: value }));
    setErrors(({ [field]: _fixed, ...rest }) => rest);
  };
  const showErrors = (found: Errors) => {
    setErrors(found);
    focus.current = FIELDS.find(field => found[field]) ?? "message";
  };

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

  const submit = () => run(async () => {
    setFailure(null);
    setNotice("");
    const found: Errors = {};
    if (!chosen) found.action = "Escolha a nova situação.";
    const date = transitionDateError(draft.effectiveOn, today, chosen?.earliestOn);
    if (date) found.effectiveOn = date;
    if (leave && !draft.leaveCategory) found.leaveCategory = "Escolha o motivo.";
    if (leave && draft.expectedReturnOn && draft.expectedReturnOn < draft.effectiveOn) found.expectedReturnOn = "A previsão não pode ser anterior ao início.";
    if (Object.keys(found).length) return showErrors(found);
    setErrors({});
    const command = {
      action: action!, effectiveOn: draft.effectiveOn,
      ...(leave && { leaveCategory: draft.leaveCategory, expectedReturnOn: draft.expectedReturnOn }),
    };
    const result: MutationResult = await commandTransition(id, current.revision, command, keyFor([id, current.revision, command]))
      .catch(() => ({ ok: false, kind: "uncertain", message: "A conexão falhou e não foi possível confirmar se a situação mudou." } as const));
    if (result.ok || result.kind === "pending") {
      leaving.current = true;
      window.location.replace(`${path}?${result.ok ? `ok=${action}` : "aviso=sessoes"}&aba=religiao`);
      return new Promise<void>(() => {}); // A tela continua bloqueada até a ficha abrir.
    }
    setFailure(result);
    showErrors(Object.fromEntries((result.fields ?? []).filter(field => (FIELDS as readonly string[]).includes(field)).map(field => [field, "Confira esta data."])));
  });

  const refresh = () => run(async () => {
    const result = await reloadMember(id).catch(() => null);
    focus.current = "message";
    if (!result?.ok) return setFailure({ ...failure!, message: `${result?.message ?? "A conexão falhou."} O que você digitou continua aqui.`, code: undefined });
    const { revision, status, possibleTransitions } = result.data;
    setCurrent({ revision, status, possibleTransitions });
    setFailure(null);
    setNotice(`A situação atual é ${statusLabel(status)}. O que você digitou foi mantido: confira antes de registrar.`);
  });

  const described = (field: keyof Errors, hint = false) => ({
    "aria-invalid": errors[field] ? true : undefined,
    "aria-describedby": [errors[field] && `situacao-${field}-erro`, hint && `situacao-${field}-dica`].filter(Boolean).join(" ") || undefined,
  });
  const error = (field: keyof Errors) => errors[field] ? <p className="admin-field__error" id={`situacao-${field}-erro`}>{errors[field]}</p> : null;
  const until = (action === "afastar" || action === "suspender") && draft.effectiveOn ? addMonths(draft.effectiveOn, SUSPENSION_MONTHS) : null;

  return (
    <form className="membros-form" noValidate onSubmit={event => { event.preventDefault(); void submit(); }}>
      <div ref={message} tabIndex={-1} className="membros-form__messages">
        {failure ? <CommandFailure failure={failure} path={path} draft /> : null}
        {failure?.kind === "conflict" && failure.code !== "LAST_ADMIN_PROTECTED"
          ? <button type="button" className="admin-btn admin-btn--ghost" disabled={busy} onClick={refresh}>Conferir a situação atual</button> : null}
        <div role="status">{notice ? <p className="admin-alert">{notice}</p> : null}</div>
      </div>
      {options.length ? (
        <fieldset className="membros-form__fields membros-form__stack" disabled={busy}>
          <div className="admin-field">
            <label className="admin-label" htmlFor="situacao-action">Nova situação</label>
            <select className="admin-select" id="situacao-action" value={action ?? ""} onChange={event => set("action", event.target.value)} {...described("action")}>
              <option value="">Selecione…</option>
              {options.map(option => <option value={option.action} key={option.action}>{TEXTS[option.action as FormTransition].option}</option>)}
            </select>
            {error("action")}
          </div>
          <div className="admin-field">
            <label className="admin-label" htmlFor="situacao-effectiveOn">{leave ? "Data de início" : "Data efetiva"}</label>
            <input className="admin-input" id="situacao-effectiveOn" type="date" min={chosen?.earliestOn ?? "1900-01-01"} max={today} value={draft.effectiveOn}
              onChange={event => set("effectiveOn", event.target.value)} {...described("effectiveOn", true)} />
            {error("effectiveOn")}
            <p className="admin-hint" id="situacao-effectiveOn-dica">
              Hoje ou uma data passada{chosen?.earliestOn ? `, a partir de ${formatDate(chosen.earliestOn)}` : ""}. A data do registro fica guardada à parte.
            </p>
          </div>
          {leave ? <>
            <div className="admin-field">
              <label className="admin-label" htmlFor="situacao-expectedReturnOn">Previsão de retorno (opcional)</label>
              <input className="admin-input" id="situacao-expectedReturnOn" type="date" min={draft.effectiveOn} max="9999-12-31" value={draft.expectedReturnOn}
                onChange={event => set("expectedReturnOn", event.target.value)} {...described("expectedReturnOn", true)} />
              {error("expectedReturnOn")}
              <p className="admin-hint" id="situacao-expectedReturnOn-dica">Pode ser uma data futura.</p>
            </div>
            <div className="admin-field">
              <label className="admin-label" htmlFor="situacao-leaveCategory">Motivo</label>
              <select className="admin-select" id="situacao-leaveCategory" value={draft.leaveCategory}
                onChange={event => set("leaveCategory", event.target.value)} {...described("leaveCategory", true)}>
                <option value="">Selecione…</option>
                {Object.entries(LEAVE_LABELS).map(([value, label]) => <option value={value} key={value}>{label}</option>)}
              </select>
              {error("leaveCategory")}
              <p className="admin-hint" id="situacao-leaveCategory-dica">Escolha só a categoria. Não informe diagnóstico.</p>
            </div>
          </> : null}
          <div role="status" className="membros-form__stack">
            {leave ? <p className="admin-alert">O acesso continua disponível durante a licença. O retorno pode acontecer antes da data prevista.</p> : null}
            {until ? <p className="admin-alert">O retorno só será possível a partir de {formatDate(until)}, seis meses depois da data efetiva. Ele não é automático.</p> : null}
            {action === "desligar" ? <>
              <p className="admin-alert">
                {returnWaitMonths === null ? "O retorno depende do prazo definido pela Casa." : `Prazo atual de retorno: ${returnWaitMonths ? formatMonths(returnWaitMonths) : "sem espera"}.`} A
                data exata aparece na ficha depois do registro. Se o prazo geral mudar, ela também muda.
              </p>
              <p className="admin-alert">O período atual será encerrado. Para voltar, será preciso um novo ingresso: três giras depois do prazo e aceitação no jogo.</p>
            </> : null}
            {restricts ? <p className="admin-alert">
              O login ficará indisponível e todas as sessões abertas serão encerradas, em todos os dispositivos.
              {own ? " Este é o seu próprio cadastro: você sairá do sistema agora." : ""}
            </p> : null}
            {action === "informar_ativo" ? <p className="admin-alert">Use para um cadastro antigo de quem está na Casa. O acesso não muda.</p> : null}
          </div>
        </fieldset>
      ) : <p className="admin-alert">Nenhuma mudança por esta tela é possível na situação atual: {statusLabel(current.status)}. Confira as opções na ficha.</p>}
      <p className="admin-hint" role="status">{busy ? "Aguarde…" : ""}</p>
      <div className="admin-form__actions">
        {options.length ? <button className="admin-btn" type="submit" disabled={busy}>{action ? TEXTS[action].submit : "Registrar"}</button> : null}
        <a className="admin-btn admin-btn--ghost" href={path}>{options.length ? "Cancelar" : "Voltar à ficha"}</a>
      </div>
    </form>
  );
}
