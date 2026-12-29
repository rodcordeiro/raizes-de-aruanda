"use client";

import { useEffect, useRef, useState } from "react";
import { ConfirmDialog } from "@/components/admin/confirm-dialog";
import { Tabs } from "@/components/admin/tabs";
import { useDiscardGuard } from "@/components/admin/use-discard-guard";
import type { MutationFailure } from "@/lib/member-api";
import {
  ageOn, describeDraft, DRAFT_FIELDS, fieldLabel, fieldTab, formatAge, isMinor, MEMBER_TABS, MEMBERS_PATH, missingLabels, namesFrom,
  needsGuardian, rebaseDraft, sameDraft, toDraft, validateDraft, type Draft, type DraftDifference, type DraftErrors, type DraftField,
  type Member, type MemberCatalog, type MemberTab, type Names,
} from "@/lib/members";
import { createMember, reloadCatalog, reloadMember, updateMember } from "./actions";
import { AssignmentFields } from "./assignment-fields";

type Props = { today: string; catalog: MemberCatalog } & (
  | { member: Member; idempotencyKey?: undefined; guides?: undefined }
  | { member?: undefined; idempotencyKey: string; guides: boolean }
);
/** Resultado da releitura: a versão atual já é a base do rascunho. */
type Reread = { member: Member; differences: DraftDifference[] };

const TABS = Object.keys(MEMBER_TABS) as MemberTab[];
const inputId = (field: DraftField) => `campo-${field.replace(".", "-")}`;

/** Converte os nomes que a API devolve em `fields` para os campos da tela. */
function apiErrors(fields: string[]): DraftErrors {
  const errors: DraftErrors = {};
  for (const name of fields) {
    const field = [name, `${name}.name`].find(key => DRAFT_FIELDS.includes(key as DraftField)) as DraftField | undefined;
    if (field) errors[field] = "Confira este campo.";
  }
  return errors;
}

/** Cadastro em duas etapas e edição em duas abas, com um só rascunho e um só envio. Ele vive só na memória desta tela. */
export function MemberForm({ today, member, idempotencyKey, catalog: initialCatalog, guides }: Props) {
  const [source, setSource] = useState(member);
  const [catalog, setCatalog] = useState(initialCatalog);
  const [draft, setDraft] = useState(() => toDraft(member));
  const [tab, setTab] = useState<MemberTab>("cadastro");
  const [errors, setErrors] = useState<DraftErrors>({});
  const [failure, setFailure] = useState<MutationFailure | null>(null);
  const [reread, setReread] = useState<Reread | null>(null);
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState(false);
  const [discarding, setDiscarding] = useState(false);
  const running = useRef(false);
  const alert = useRef<HTMLDivElement>(null);
  const focus = useRef<"field" | "alert" | "step" | null>(null);

  const base = toDraft(source);
  const dirty = !sameDraft(base, draft);
  const leaving = useDiscardGuard(dirty);
  const guardian = needsGuardian(draft, today);
  const minor = isMinor(draft, today);
  const listed = DRAFT_FIELDS.filter(field => errors[field]);
  const stale = !!source && (failure?.kind === "conflict" || failure?.kind === "uncertain");

  // Depois de cada resposta o foco vai para onde a pessoa precisa agir.
  useEffect(() => {
    if (busy || !focus.current) return;
    if (focus.current === "alert") alert.current?.focus();
    else if (focus.current === "step") document.getElementById("membros-etapa")?.focus();
    else document.getElementById(inputId(listed[0]))?.focus();
    focus.current = null;
  });

  const set = (field: DraftField, value: string) => {
    setDraft(current => ({ ...current, [field]: value }));
    if (errors[field]) setErrors(({ [field]: _fixed, ...rest }) => rest);
  };

  /** Uma operação por vez, mesmo com cliques repetidos antes de a tela desenhar. */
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

  function showErrors(found: DraftErrors) {
    setErrors(found);
    const first = DRAFT_FIELDS.find(field => found[field]);
    if (first) setTab(fieldTab(first));
    focus.current = first ? "field" : "alert";
  }

  function goTo(step: MemberTab) {
    focus.current = "step";
    setTab(step);
  }

  /** Só confere a primeira etapa. Nada é enviado antes da segunda. */
  function advance() {
    const found = Object.fromEntries(Object.entries(validateDraft(draft, today))
      .filter(([field]) => fieldTab(field as DraftField) === "cadastro"));
    if (Object.keys(found).length) return showErrors(found);
    setErrors({});
    goTo("religiao");
  }

  const submit = () => run(async () => {
    setFailure(null);
    setReread(null);
    setNotice("");
    const found = validateDraft(draft, today, base, source?.registrationIncomplete);
    if (Object.keys(found).length) return showErrors(found);
    setErrors({});
    if (source && !dirty) return setNotice("Nenhuma alteração para salvar.");
    let result;
    try {
      result = source ? await updateMember(source.id, source.revision, base, draft) : await createMember(draft, idempotencyKey!);
    } catch {
      result = { ok: false, kind: "uncertain", message: "A conexão falhou e não foi possível confirmar se a alteração foi salva." } as const;
    }
    if (result.ok) {
      leaving.current = true;
      window.location.replace(`${MEMBERS_PATH}/${result.id}?ok=${source ? "salvo" : "criado"}${source && tab !== "cadastro" ? `&aba=${tab}` : ""}`);
      return new Promise<void>(() => {}); // A tela continua bloqueada até a próxima página abrir.
    }
    setFailure(result);
    showErrors(result.kind === "invalid" ? apiErrors(result.fields ?? []) : {});
  });

  const compare = () => run(async () => {
    const result = await reloadMember(source!.id).catch(() => null);
    focus.current = "alert";
    if (!result?.ok) {
      return setFailure({ ...failure!, message: `${result?.message ?? "A conexão falhou."} O que você digitou continua aqui.` });
    }
    // Quem perdeu a permissão de guias também perde o que estava na tela.
    const visible = (values: Draft) => result.data.guides ? values : { ...values, guides: "" };
    const rebased = rebaseDraft(visible(base), toDraft(result.data), visible(draft));
    setSource(result.data);
    setDraft(rebased.draft);
    setFailure(null);
    setErrors({});
    setReread({ member: result.data, differences: rebased.differences });
  });

  const names = namesFrom(catalog, member, source);
  const loadOptions = () => run(async () => {
    const next = await reloadCatalog().catch(() => catalog);
    setCatalog(next);
    setNotice(next.hierarchies && next.orixas ? "Opções carregadas." : "As opções ainda não carregaram. Tente de novo em instantes.");
  });

  const field = (name: DraftField, { optional = false, hint, ...input }: { optional?: boolean; hint?: string } & React.ComponentProps<"input"> = {}) => {
    const id = inputId(name);
    const error = errors[name];
    return (
      <div className="admin-field">
        <label className="admin-label" htmlFor={id}>{fieldLabel(name)}{optional ? " (opcional)" : ""}</label>
        <input className={`admin-input${error ? " is-invalid" : ""}`} id={id} type="text" maxLength={255} autoComplete="off" {...input}
          value={draft[name]} onChange={event => set(name, event.target.value)}
          aria-invalid={error ? true : undefined}
          aria-describedby={[error && `${id}-erro`, hint && `${id}-dica`].filter(Boolean).join(" ") || undefined} />
        {error ? <p className="admin-field__error" id={`${id}-erro`}>{error}</p> : null}
        {hint ? <p className="admin-hint" id={`${id}-dica`}>{hint}</p> : null}
      </div>
    );
  };
  const tel = { type: "tel", inputMode: "tel", maxLength: 40 } as const;
  const date = { type: "date", min: "1900-01-01", max: today } as const;
  const validBirth = draft.birthDate !== "" && draft.birthDate >= "1900-01-01" && draft.birthDate <= today;
  const missing = source?.registrationIncomplete ? missingLabels(source) : [];

  const panels: Record<MemberTab, React.ReactNode> = {
    cadastro: <>
      <Group title="Dados pessoais">
        {field("name", { required: true })}
        {field("socialName", { optional: true })}
        {field("birthDate", { ...date, required: true, hint: !validBirth ? undefined
          : `${formatAge(ageOn(draft.birthDate, today))}.${minor ? " Informe também o responsável legal." : ""}` })}
      </Group>
      <Group title="Contatos" hint="Informe telefone, WhatsApp ou os dois. Pode ser o mesmo número.">
        <div className="membros-form__pair">
          {field("phone", tel)}
          {field("whatsapp", tel)}
        </div>
        {field("email", { type: "email", maxLength: 254, optional: true })}
      </Group>
      <Group title="Responsável legal" hint={minor ? "Obrigatório para menores de 18 anos." : undefined}>
        {minor ? null : (
          <label className="membros-form__check" htmlFor={inputId("hasGuardian")}>
            <input id={inputId("hasGuardian")} type="checkbox" checked={draft.hasGuardian !== ""}
              onChange={event => set("hasGuardian", event.target.checked ? "sim" : "")} />
            Registrar responsável legal (opcional para adultos)
          </label>
        )}
        {guardian ? <>
          {field("guardian.name", { required: true })}
          {field("guardian.relationship", { required: true, maxLength: 100 })}
          <p className="admin-hint">Informe telefone, WhatsApp ou os dois.</p>
          <div className="membros-form__pair">
            {field("guardian.phone", tel)}
            {field("guardian.whatsapp", tel)}
          </div>
          {field("guardian.verifiedOn", { ...date, required: true,
            hint: "Dia em que a Casa conferiu quem é o responsável. Seu nome fica registrado como conferente. Não guarde cópia de documentos." })}
        </> : null}
      </Group>
      <Group title="Contato de emergência" hint="Pode ser a mesma pessoa do responsável legal.">
        {guardian && draft["guardian.name"].trim() ? (
          <button type="button" className="admin-btn admin-btn--ghost membros-form__copy" onClick={() => {
            setDraft(current => ({
              ...current,
              "emergencyContact.name": current["guardian.name"],
              "emergencyContact.relationship": current["guardian.relationship"],
              "emergencyContact.phone": current["guardian.phone"],
              "emergencyContact.whatsapp": current["guardian.whatsapp"],
            }));
            setErrors(current => Object.fromEntries(Object.entries(current).filter(([key]) => !key.startsWith("emergencyContact."))));
            setNotice("Dados do responsável copiados para o contato de emergência.");
          }}>Copiar dados do responsável</button>
        ) : null}
        {field("emergencyContact.name", { required: true })}
        {field("emergencyContact.relationship", { required: true, maxLength: 100 })}
        <p className="admin-hint">Informe telefone, WhatsApp ou os dois.</p>
        <div className="membros-form__pair">
          {field("emergencyContact.phone", tel)}
          {field("emergencyContact.whatsapp", tel)}
        </div>
      </Group>
    </>,
    religiao: (
      <>
        <AssignmentFields draft={draft} errors={errors} catalog={catalog} names={names} editing={!!source}
          guides={source ? source.guides !== undefined : !!guides} onChange={set} onReload={loadOptions}
          joinedOn={field("joinedOn", { ...date, optional: true, hint: "Até hoje." })} />
        {source ? <p className="admin-hint">A situação não muda por esta tela.</p> : null}
      </>
    ),
  };

  return (
    <form className="membros-form" noValidate onSubmit={event => { event.preventDefault(); if (!source && tab === "cadastro") advance(); else void submit(); }}>
      <div ref={alert} tabIndex={-1} className="membros-form__messages">
        {failure ? (
          <div className="admin-alert admin-alert--error" role="alert">
            <Failure failure={failure} editing={!!source} />
            {stale ? <button type="button" className="admin-btn admin-btn--ghost" disabled={busy} onClick={compare}>Comparar com a versão atual</button> : null}
          </div>
        ) : null}
        {listed.length ? (
          <div className="admin-alert admin-alert--error" role="alert">
            {TABS.map(id => ({ id, fields: listed.filter(name => fieldTab(name) === id) })).filter(({ fields }) => fields.length).map(({ id, fields }) => (
              <div key={id}>
                <p>{fields.length === 1 ? "Corrija este campo" : "Corrija estes campos"} na {source ? "aba" : "etapa"} {MEMBER_TABS[id]}:</p>
                <ul>{fields.map(name => <li key={name}>{fieldLabel(name)}: {errors[name]}</li>)}</ul>
              </div>
            ))}
          </div>
        ) : null}
        {reread ? <Comparison reread={reread} saved={!dirty} names={names} /> : null}
        {reread && dirty ? (
          <button type="button" className="admin-btn admin-btn--ghost" disabled={busy} onClick={() => setDiscarding(true)}>Descartar o que digitei</button>
        ) : null}
      </div>
      {missing.length && !reread ? (
        <p className="admin-alert">Cadastro incompleto. Falta informar: {missing.join(", ")}. Você pode salvar uma parte agora e completar depois.</p>
      ) : null}
      {source ? <p className="admin-hint">Campos sem a palavra “opcional” são obrigatórios.</p> : <>
        <ol className="membros-steps">
          {TABS.map((id, index) => (
            <li key={id} aria-current={id === tab ? "step" : undefined}><span aria-hidden="true">{index + 1}</span> {MEMBER_TABS[id]}</li>
          ))}
        </ol>
        <p className="admin-hint" id="membros-etapa" tabIndex={-1}>
          {tab === "cadastro" ? "Etapa 1 de 2. Campos sem a palavra “opcional” são obrigatórios."
            : "Etapa 2 de 2. Tudo aqui é opcional e pode ser preenchido depois."}
        </p>
      </>}

      <fieldset className="membros-form__fields" disabled={busy}>
        {source ? (
          <Tabs label="Partes da ficha" active={tab} onChange={setTab} items={TABS.map(id => {
            const count = listed.filter(name => fieldTab(name) === id).length;
            return { id, panel: panels[id], label: MEMBER_TABS[id] + (count ? ` · ${count} ${count === 1 ? "erro" : "erros"}` : "") };
          })} />
        ) : TABS.map(id => <div key={id} hidden={id !== tab}>{panels[id]}</div>)}
      </fieldset>

      {source ? <p className="admin-hint">Salvar grava as duas abas.</p>
        : tab === "religiao" ? <p className="admin-hint">Nada foi gravado ainda. O cadastro só é salvo ao selecionar Cadastrar filho.</p> : null}
      <p className="admin-hint" role="status">{busy ? "Aguarde…" : notice || (dirty ? "Alterações não salvas." : "")}</p>
      <div className="admin-form__actions">
        <button className="admin-btn" type="submit" disabled={busy}>{source ? "Salvar ficha" : tab === "cadastro" ? "Continuar" : "Cadastrar filho"}</button>
        {!source && tab === "religiao" ? (
          <button className="admin-btn admin-btn--ghost" type="button" disabled={busy} onClick={() => goTo("cadastro")}>Voltar</button>
        ) : null}
        <a className="admin-btn admin-btn--ghost" href={source ? `${MEMBERS_PATH}/${source.id}` : MEMBERS_PATH}>Cancelar</a>
      </div>
      <ConfirmDialog open={discarding} title="Descartar o que você digitou?" confirmLabel="Descartar e usar a versão atual"
        onClose={() => setDiscarding(false)}
        onConfirm={() => { setDraft(base); setErrors({}); setReread(null); setDiscarding(false); setNotice("O formulário mostra a versão atual."); }}>
        A tela passa a mostrar a ficha como está salva agora. Suas alterações se perdem.
      </ConfirmDialog>
    </form>
  );
}

function Group({ title, hint, children }: { title: string; hint?: string; children: React.ReactNode }) {
  return (
    <section className="membros-section">
      <h2>{title}</h2>
      {hint ? <p className="admin-hint">{hint}</p> : null}
      {children}
    </section>
  );
}

/** Diz o que aconteceu e o próximo passo seguro. Na criação, repetir nesta tela nunca duplica. */
function Failure({ failure, editing }: { failure: MutationFailure; editing: boolean }) {
  if (!editing && failure.kind === "conflict") {
    return <p>
      Uma tentativa anterior já cadastrou esta pessoa, com os dados daquele momento. Nada mais foi salvo.
      Procure por ela na <a className="membros-link" href={MEMBERS_PATH}>lista de filhos</a> e edite a ficha, em vez de cadastrar de novo.
    </p>;
  }
  if (!editing && failure.kind === "uncertain") {
    return <p>{failure.message} Selecione “Cadastrar filho” de novo, sem mudar os dados: a pessoa não será cadastrada duas vezes.</p>;
  }
  return <>
    <p>{failure.message}</p>
    {failure.kind === "expired"
      ? <a className="admin-btn admin-btn--ghost" href={MEMBERS_PATH} target="_blank" rel="noopener">Renovar acesso em outra aba</a> : null}
  </>;
}

function Comparison({ reread: { differences }, saved, names }: { reread: Reread; saved: boolean; names: Names }) {
  if (saved) {
    return <p className="admin-alert admin-alert--ok" role="status">A versão atual da ficha já tem tudo o que você digitou. Não é preciso salvar de novo.</p>;
  }
  const show = (field: DraftField, value: string) => describeDraft(field, value, names);
  return (
    <div className="admin-alert" role="status">
      {differences.length ? <>
        <p>Veja o que mudou na versão atual. O que você digitou foi mantido, e os outros campos foram atualizados.</p>
        <ul>
          {differences.map(({ field, current, mine }) => (
            <li key={field}>
              <strong>{fieldLabel(field)}</strong>: agora está “{show(field, current)}”.
              {mine === null ? " Atualizado no formulário." : ` Você digitou “${show(field, mine)}”, que vai substituir esse valor.`}
            </li>
          ))}
        </ul>
      </> : <p>Os campos do cadastro não mudaram. O que você digitou foi mantido.</p>}
      <p>Confira e selecione <strong>Salvar ficha</strong>.</p>
    </div>
  );
}
