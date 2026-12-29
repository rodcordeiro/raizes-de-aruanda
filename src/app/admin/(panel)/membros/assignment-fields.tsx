"use client";

import { useRef, useState } from "react";
import {
  describeDraft, fieldLabel, readGuides, readIds, writeFunctionIds, writeGuides, writeIds,
  type Draft, type DraftErrors, type DraftField, type GuideDraft, type MemberCatalog, type MemberFunction, type MemberOption, type Names,
} from "@/lib/members";

const GUIDE_LIMIT = 100;

type Props = {
  draft: Draft;
  errors: DraftErrors;
  catalog: MemberCatalog;
  names: Names;
  guides: boolean;
  editing: boolean;
  joinedOn: React.ReactNode;
  onChange: (field: DraftField, value: string) => void;
  onReload: () => void;
};

/**
 * Atribuições religiosas da edição e da etapa 2. Sem o catálogo, mostra os vínculos atuais só para
 * leitura: eles continuam no rascunho e não são enviados como alteração.
 */
export function AssignmentFields({ draft, errors, catalog, names, guides, editing, joinedOn, onChange, onReload }: Props) {
  const { hierarchies, functions, orixas, guideLines } = catalog;
  const kept = editing ? "atuais serão mantidos" : "podem ser preenchidos depois, na ficha";
  const failures = [
    orixas === null && `Não foi possível carregar as linhas. Coroa${guides ? ", ajuntó e guias" : " e ajuntó"} ${kept}.`,
    hierarchies === null && `Não foi possível carregar os cargos. Hierarquia, funções e cargos ${kept}.`,
  ].filter(Boolean);
  const current = (field: DraftField) => describeDraft(field, draft[field], names);
  const error = (field: DraftField) => errors[field]
    ? <p className="admin-field__error" id={`campo-${field}-erro`}>{errors[field]}</p> : null;
  const readOnly = (field: DraftField) => (
    <div className="membros-facts"><div><strong>{fieldLabel(field)}</strong><p>{current(field)}</p></div></div>
  );

  return <>
    <section className="membros-section">
      <h2>Religião e funções</h2>
      {failures.length ? (
        <div className="admin-alert admin-alert--error" role="alert">
          {failures.map(text => <p key={String(text)}>{text}</p>)}
          <button type="button" className="admin-btn admin-btn--ghost" onClick={onReload}>Carregar de novo</button>
        </div>
      ) : null}
      {([["coroaLineIds", "à coroa", "da coroa"], ["ajuntoLineIds", "ao ajuntó", "do ajuntó"]] as const).map(([field, to, from]) => orixas
        ? <OrixaField key={field} field={field} to={to} from={from} ids={readIds(draft[field])} orixas={orixas} names={names}
            error={error(field)} onChange={ids => onChange(field, writeIds(ids))} />
        : <div key={field}>{readOnly(field)}</div>)}
      {hierarchies ? (
        <div className="admin-field">
          <label className="admin-label" htmlFor="campo-hierarchyId">Hierarquia (opcional)</label>
          <select className="admin-select" id="campo-hierarchyId" value={draft.hierarchyId} onChange={event => onChange("hierarchyId", event.target.value)}
            aria-invalid={errors.hierarchyId ? true : undefined} aria-describedby={errors.hierarchyId && "campo-hierarchyId-erro"}>
            <option value="">Não informada</option>
            {hierarchies.map(({ id, name }) => <option value={id} key={id}>{name}</option>)}
          </select>
          {error("hierarchyId")}
        </div>
      ) : readOnly("hierarchyId")}
      {joinedOn}
      {functions ? (
        <div id="campo-functionIds" tabIndex={-1} className="membros-form__stack">
          <Checks title="Funções ritualísticas (opcional)" items={functions.filter(({ kind }) => kind === "ritual")}
            chosen={readIds(draft.functionIds)} onChange={ids => onChange("functionIds", writeFunctionIds(ids))} />
          <Checks title="Cargos administrativos (opcional)" items={functions.filter(({ kind }) => kind === "administrative")}
            chosen={readIds(draft.functionIds)} onChange={ids => onChange("functionIds", writeFunctionIds(ids))} />
          {error("functionIds")}
        </div>
      ) : readOnly("functionIds")}
    </section>
    {guides ? (
      <section className="membros-section">
        <h2>Guias (opcional)</h2>
        {guideLines
          ? <GuideFields guides={readGuides(draft.guides)} lines={guideLines} error={error("guides")} onChange={next => onChange("guides", writeGuides(next))} />
          : <p>{current("guides")}</p>}
      </section>
    ) : null}
  </>;
}

function OrixaField({ field, to, from, ids, orixas, names, error, onChange }: {
  field: DraftField; to: string; from: string; ids: number[]; orixas: MemberOption[]; names: Names; error: React.ReactNode; onChange: (ids: number[]) => void;
}) {
  const [picked, setPicked] = useState("");
  const select = useRef<HTMLSelectElement>(null);
  const id = `campo-${field}`;
  return (
    <fieldset className="membros-form__group">
      <legend className="admin-label">{fieldLabel(field)} (opcional)</legend>
      {ids.length ? (
        <ul className="membros-chosen">
          {ids.map(line => (
            <li key={line}>
              <span>{names("lines", line)}</span>
              <button type="button" className="admin-btn admin-btn--ghost" aria-label={`Remover ${names("lines", line)} ${from}`}
                onClick={() => { onChange(ids.filter(other => other !== line)); select.current?.focus(); }}>Remover</button>
            </li>
          ))}
        </ul>
      ) : null}
      <label className="admin-label" htmlFor={id}>Adicionar Orixá {to}</label>
      <div className="membros-form__add">
        <select ref={select} className="admin-select" id={id} value={picked} onChange={event => setPicked(event.target.value)}
          aria-invalid={error ? true : undefined} aria-describedby={error ? `${id}-erro` : undefined}>
          <option value="">Selecione…</option>
          {orixas.filter(line => !ids.includes(line.id)).map(line => <option value={line.id} key={line.id}>{line.name}</option>)}
        </select>
        <button type="button" className="admin-btn admin-btn--ghost" aria-label={`Adicionar ${to}`} disabled={!picked}
          onClick={() => { onChange([...ids, Number(picked)]); setPicked(""); select.current?.focus(); }}>Adicionar</button>
      </div>
      {error}
    </fieldset>
  );
}

function Checks({ title, items, chosen, onChange }: { title: string; items: MemberFunction[]; chosen: number[]; onChange: (ids: number[]) => void }) {
  return (
    <fieldset className="membros-form__group">
      <legend className="admin-label">{title}</legend>
      {items.map(({ id, name }) => (
        <label className="membros-form__check" key={id}>
          <input type="checkbox" checked={chosen.includes(id)}
            onChange={event => onChange(event.target.checked ? [...chosen, id] : chosen.filter(other => other !== id))} />
          {name}
        </label>
      ))}
    </fieldset>
  );
}

function GuideFields({ guides, lines, error, onChange }: { guides: GuideDraft[]; lines: MemberOption[]; error: React.ReactNode; onChange: (guides: GuideDraft[]) => void }) {
  const add = useRef<HTMLButtonElement>(null);
  const update = (index: number, change: Partial<GuideDraft>) => onChange(guides.map((guide, at) => at === index ? { ...guide, ...change } : guide));
  return (
    <div id="campo-guides" tabIndex={-1} className="membros-form__stack">
      {error}
      {guides.map(({ name, lineId }, index) => (
        <fieldset className="membros-form__group" key={index}>
          <legend className="admin-label">Guia {index + 1}</legend>
          <div className="membros-form__pair">
            <div className="admin-field">
              <label className="admin-label" htmlFor={`guia-${index}-nome`}>Nome do guia</label>
              <input className="admin-input" id={`guia-${index}-nome`} type="text" maxLength={255} autoComplete="off" value={name}
                onChange={event => update(index, { name: event.target.value })} />
            </div>
            <div className="admin-field">
              <label className="admin-label" htmlFor={`guia-${index}-linha`}>Linha do guia</label>
              <select className="admin-select" id={`guia-${index}-linha`} value={lineId} onChange={event => update(index, { lineId: event.target.value })}>
                <option value="">Selecione…</option>
                {lines.map(line => <option value={line.id} key={line.id}>{line.name}</option>)}
              </select>
            </div>
          </div>
          <button type="button" className="admin-btn admin-btn--ghost" aria-label={`Remover guia ${index + 1}`}
            onClick={() => { onChange(guides.filter((_, at) => at !== index)); add.current?.focus(); }}>Remover guia</button>
        </fieldset>
      ))}
      {guides.length < GUIDE_LIMIT ? (
        <button ref={add} type="button" className="admin-btn admin-btn--ghost" onClick={() => onChange([...guides, { name: "", lineId: "" }])}>
          {guides.length ? "Adicionar outro guia" : "Adicionar guia"}
        </button>
      ) : <p className="admin-hint">Limite de {GUIDE_LIMIT} guias por ficha.</p>}
    </div>
  );
}
