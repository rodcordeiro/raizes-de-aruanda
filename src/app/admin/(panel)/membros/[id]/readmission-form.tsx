"use client";

import { useEffect, useRef, useState } from "react";
import { attemptKeys } from "@/lib/idempotency";
import { formatDate, MEMBERS_PATH, type MemberFunction, type MemberOption, type TransitionCommand } from "@/lib/members";
import type { MutationFailure } from "@/lib/member-api";
import { commandTransition, reloadMember } from "../actions";
import { CommandFailure } from "./command-failure";
import { ConfirmDialog } from "@/components/admin/confirm-dialog";

type Props = { name: string; id: number; revision: number; settingsRevision: number; eligibleOn: string; earliestOn: string; today: string; hierarchy: number | null; assigned: number[]; hierarchies: MemberOption[]; functions: MemberFunction[] };
/** O que a API disse por último sobre o retorno. `eligible` falso: o novo ingresso deixou de ser possível. */
type Current = { revision: number; settingsRevision: number; eligibleOn: string; earliestOn: string; eligible: boolean; hierarchy: number | null; assigned: number[] };

const sameIds = (a: number[], b: number[]) => a.length === b.length && a.every(id => b.includes(id));

export function ReadmissionForm({ name, id, today, hierarchies, functions, ...initial }: Props) {
  const [{ revision, settingsRevision, eligibleOn, earliestOn, eligible, hierarchy, assigned }, setCurrent] = useState<Current>({ ...initial, eligible: true });
  const [firstGiraOn, setFirst] = useState("");
  const [acceptedOn, setAccepted] = useState("");
  const [effectiveOn, setEffective] = useState(today);
  const [hierarchyId, setHierarchy] = useState(initial.hierarchy);
  const [functionIds, setFunctions] = useState(initial.assigned);
  const [attested, setAttested] = useState(false);
  const [confirmed, setConfirmed] = useState(false);
  const [open, setOpen] = useState(false);
  const [formError, setFormError] = useState("");
  const [busy, setBusy] = useState(false);
  const [failure, setFailure] = useState<MutationFailure | null>(null);
  const [notice, setNotice] = useState("");
  const [keys] = useState(attemptKeys);
  const running = useRef(false);
  const message = useRef<HTMLDivElement>(null);
  const focusMessage = useRef(false);
  const path = `${MEMBERS_PATH}/${id}`;
  const available = (hierarchyId === null || hierarchies.some(x => x.id === hierarchyId)) && functionIds.every(id => functions.some(x => x.id === id));
  const valid = firstGiraOn >= eligibleOn && acceptedOn >= firstGiraOn && effectiveOn >= acceptedOn && effectiveOn >= earliestOn && effectiveOn <= today && attested && confirmed && available;
  const changed = failure?.kind === "conflict" && failure.code !== "LAST_ADMIN_PROTECTED";

  // O modal rola: sem o foco, a mensagem do topo ficaria fora da área visível de quem está nos botões.
  useEffect(() => {
    if (busy || !focusMessage.current) return;
    focusMessage.current = false;
    message.current?.focus();
  });

  async function save() {
    if (running.current) return;
    if (!eligible) return message.current?.focus();
    if (!valid) { setFormError("Confira as datas, o catálogo e as duas confirmações."); return; }
    setFormError("");
    running.current = true; setBusy(true); setFailure(null); setNotice("");
    const command: TransitionCommand = { action: "novo_ingresso", settingsRevision, effectiveOn, firstGiraOn, acceptedOn, hierarchyId, functionIds, confirmed: true, threeGirasAttested: true };
    const result = await commandTransition(id, revision, command, keys([id, revision, command])).catch(() => ({ ok: false, kind: "uncertain", message: "Não foi possível confirmar o novo ingresso." } as const));
    if (result.ok) return window.location.replace(`${path}?ok=novo_ingresso&aba=religiao`);
    focusMessage.current = true;
    setFailure(result); setBusy(false); running.current = false;
  }

  /**
   * Relê a ficha sem fechar o modal. As duas confirmações se referiam à versão anterior e precisam ser refeitas.
   * A revisão nova libera a gravação: hierarquia ou funções mudadas na ficha substituem a escolha da tela, com aviso, para não serem apagadas.
   */
  async function refresh() {
    if (running.current) return;
    running.current = true; setBusy(true); setFormError("");
    const result = await reloadMember(id).catch(() => null);
    focusMessage.current = true;
    if (!result?.ok) {
      setFailure(last => last && { ...last, code: undefined, message: `${result?.message ?? "A conexão falhou."} O que você digitou continua aqui.` });
    } else {
      const { revision, settingsRevision, possibleTransitions, returnEligibility, hierarchy: savedHierarchy, functions: savedFunctions } = result.data;
      const transition = possibleTransitions.find(({ action }) => action === "novo_ingresso");
      const date = returnEligibility?.eligibleOn;
      setFailure(null); setAttested(false); setConfirmed(false);
      if (transition && returnEligibility?.eligible && date && settingsRevision) {
        const savedId = savedHierarchy?.id ?? null, savedIds = savedFunctions.map(({ id }) => id);
        const updated: string[] = [];
        if (savedId !== hierarchy) {
          setHierarchy(savedId);
          updated.push(`Hierarquia: ${savedHierarchy?.name ?? "não informada"}.`);
        }
        if (!sameIds(savedIds, assigned)) {
          setFunctions(savedIds);
          updated.push(`Funções e cargos: ${savedFunctions.map(({ name }) => name).join(", ") || "nenhum"}.`);
        }
        setCurrent({ revision, settingsRevision, eligibleOn: date, earliestOn: transition.earliestOn ?? date, eligible: true, hierarchy: savedId, assigned: savedIds });
        setNotice(updated.length
          ? `As atribuições mudaram na ficha e foram atualizadas aqui, no lugar do que estava selecionado. ${updated.join(" ")} O restante foi mantido: confira tudo e marque de novo as duas confirmações.`
          : "A ficha foi conferida. O que você digitou foi mantido: confira as datas e as atribuições e marque de novo as duas confirmações.");
      } else {
        setCurrent(last => ({ ...last, eligible: false }));
        setNotice(date && !returnEligibility?.eligible ? `O prazo atual de retorno só termina em ${formatDate(date)}. Até lá, o novo ingresso não está disponível.`
          : "O novo ingresso não está mais disponível para esta pessoa. Abra a ficha para conferir a situação atual.");
      }
    }
    setBusy(false); running.current = false;
  }
  return <>
    <button type="button" className="admin-btn admin-btn--ghost" onClick={() => setOpen(true)}>Registrar novo ingresso</button>
    <ConfirmDialog open={open} title={`Reativar ${name || "esta pessoa"}?`} confirmLabel="Confirmar novo ingresso" pending={busy} error={formError} onClose={() => { setOpen(false); setFormError(""); }} onConfirm={save}>
    {/* Só recebe foco quando há mensagem: vazio, ficaria com o foco inicial do modal. */}
    <div ref={message} tabIndex={failure || notice ? -1 : undefined} className="membros-form__messages">
      {failure && <CommandFailure failure={failure} path={path} draft />}
      {changed && <button type="button" className="admin-btn admin-btn--ghost" disabled={busy} onClick={refresh}>Conferir a situação atual</button>}
      <div role="status">{notice && <p className="admin-alert">{notice}</p>}</div>
      {!eligible && <a className="admin-btn admin-btn--ghost" href={path}>Abrir a ficha</a>}
    </div>
    {eligible && <p className="admin-alert">Prazo cumprido desde {formatDate(eligibleOn)}. Confirme três giras após esse prazo e as atribuições para o novo período. As sessões antigas não voltam.</p>}
    <fieldset className="membros-form__fields membros-form__stack" disabled={busy}>
      {([["Primeira gira", firstGiraOn, setFirst, eligibleOn], ["Data de aceitação", acceptedOn, setAccepted, firstGiraOn || eligibleOn], ["Data efetiva", effectiveOn, setEffective, acceptedOn > earliestOn ? acceptedOn : earliestOn]] as const).map(([label, value, change, min]) => <label className="admin-field" key={label}><span className="admin-label">{label}</span><input className="admin-input" type="date" required min={min} max={today} value={value} onChange={e => change(e.target.value)} /></label>)}
      <label className="membros-form__check"><input type="checkbox" checked={attested} onChange={e => setAttested(e.target.checked)} /> Realizou pelo menos três giras após o prazo mínimo.</label>
      <label className="admin-field"><span className="admin-label">Hierarquia</span><select className="admin-select" value={hierarchyId ?? ""} onChange={e => {setHierarchy(e.target.value ? Number(e.target.value) : null); setConfirmed(false);}}><option value="">Não informada</option>{hierarchies.map(x => <option key={x.id} value={x.id}>{x.name}</option>)}</select></label>
      <fieldset className="membros-form__group"><legend className="admin-label">Funções e cargos</legend>{functions.map(x => <label className="membros-form__check" key={x.id}><input type="checkbox" checked={functionIds.includes(x.id)} onChange={e => {setFunctions(ids => e.target.checked ? [...ids, x.id] : ids.filter(i => i !== x.id)); setConfirmed(false);}} />{x.name}</label>)}</fieldset>
      {!available && <p role="alert">Uma atribuição atual não está no catálogo. Atualize a ficha antes de continuar.</p>}
      <label className="membros-form__check"><input type="checkbox" checked={confirmed} onChange={e => setConfirmed(e.target.checked)} /> Conferi e confirmo a hierarquia, funções e cargos selecionados.</label>
    </fieldset>
    <p>O cadastro existente será preservado e será aberto um novo período. O bloqueio manual será retirado; credenciais e desabilitação continuam como estão.</p>
    </ConfirmDialog>
  </>;
}
