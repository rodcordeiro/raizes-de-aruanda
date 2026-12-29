"use client";

import { useRef, useState } from "react";
import { attemptKeys } from "@/lib/idempotency";
import { formatDate, MEMBERS_PATH, type MemberFunction, type MemberOption, type TransitionCommand } from "@/lib/members";
import type { MutationFailure } from "@/lib/member-api";
import { commandTransition } from "../actions";
import { CommandFailure } from "./command-failure";
import { ConfirmDialog } from "@/components/admin/confirm-dialog";

type Props = { name: string; id: number; revision: number; settingsRevision: number; eligibleOn: string; earliestOn: string; today: string; hierarchy: number | null; assigned: number[]; hierarchies: MemberOption[]; functions: MemberFunction[] };
export function ReadmissionForm({ name, id, revision, settingsRevision, eligibleOn, earliestOn, today, hierarchy, assigned, hierarchies, functions }: Props) {
  const [firstGiraOn, setFirst] = useState("");
  const [acceptedOn, setAccepted] = useState("");
  const [effectiveOn, setEffective] = useState(today);
  const [hierarchyId, setHierarchy] = useState(hierarchy);
  const [functionIds, setFunctions] = useState(assigned);
  const [attested, setAttested] = useState(false);
  const [confirmed, setConfirmed] = useState(false);
  const [open, setOpen] = useState(false);
  const [formError, setFormError] = useState("");
  const [busy, setBusy] = useState(false);
  const [failure, setFailure] = useState<MutationFailure | null>(null);
  const [keys] = useState(attemptKeys);
  const running = useRef(false);
  const path = `${MEMBERS_PATH}/${id}`;
  const available = (hierarchyId === null || hierarchies.some(x => x.id === hierarchyId)) && functionIds.every(id => functions.some(x => x.id === id));
  const valid = firstGiraOn >= eligibleOn && acceptedOn >= firstGiraOn && effectiveOn >= acceptedOn && effectiveOn >= earliestOn && effectiveOn <= today && attested && confirmed && available;
  async function save() {
    if (running.current) return;
    if (!valid) { setFormError("Confira as datas, o catálogo e as duas confirmações."); return; }
    setFormError("");
    running.current = true; setBusy(true); setFailure(null);
    const command: TransitionCommand = { action: "novo_ingresso", settingsRevision, effectiveOn, firstGiraOn, acceptedOn, hierarchyId, functionIds, confirmed: true, threeGirasAttested: true };
    const result = await commandTransition(id, revision, command, keys([id, revision, command])).catch(() => ({ ok: false, kind: "uncertain", message: "Não foi possível confirmar o novo ingresso." } as const));
    if (result.ok) return window.location.replace(`${path}?ok=novo_ingresso&aba=religiao`);
    setFailure(result); setBusy(false); running.current = false;
  }
  return <>
    <button type="button" className="admin-btn admin-btn--ghost" onClick={() => setOpen(true)}>Registrar novo ingresso</button>
    <ConfirmDialog open={open} title={`Reativar ${name || "esta pessoa"}?`} confirmLabel="Confirmar novo ingresso" pending={busy} error={formError} onClose={() => { setOpen(false); setFormError(""); }} onConfirm={save}>
    {failure && <CommandFailure failure={failure} path={path} draft />}
    <p className="admin-alert">Prazo cumprido desde {formatDate(eligibleOn)}. Confirme três giras após esse prazo e as atribuições para o novo período. As sessões antigas não voltam.</p>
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
