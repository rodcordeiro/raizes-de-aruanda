"use client";

import { useEffect, useRef, useState } from "react";
import { OrixaSequence } from "@/components/admin/orixa-sequence";
import type { Regencia, Regente } from "@/lib/types";
import { changeRegencia } from "./actions";

type Props = {
  record?: Regencia;
  removing: boolean;
  lines: Regente[];
  maxYear?: number;
  occupied?: Pick<Regencia, "id" | "ano">[];
  canEdit: boolean;
};

const discard = "Descartar as alterações não salvas?";

/** Links normais usam a confirmação nativa. A saída por Server Action exige confirmação própria. */
function useDiscardGuard(dirty: boolean) {
  const leaving = useRef(false);
  useEffect(() => {
    if (!dirty) return;
    function beforeUnload(event: BeforeUnloadEvent) {
      if (leaving.current) return;
      event.preventDefault();
      event.returnValue = "";
    }
    function logout(event: SubmitEvent) {
      if (!(event.target instanceof HTMLFormElement) || !event.target.closest(".admin-header")) return;
      if (window.confirm(discard)) leaving.current = true;
      else {
        event.preventDefault();
        event.stopPropagation();
      }
    }
    window.addEventListener("beforeunload", beforeUnload);
    document.addEventListener("submit", logout, true);
    return () => {
      window.removeEventListener("beforeunload", beforeUnload);
      document.removeEventListener("submit", logout, true);
    };
  }, [dirty]);
  return leaving;
}

/** A sequência pertence somente à regência. O catálogo fornece os nomes atuais. */
export function RegenciaEditor({ record, removing, lines, maxYear, occupied, canEdit }: Props) {
  const [saved, setSaved] = useState(record);
  const initialYear = String(saved?.ano ?? maxYear);
  const [year, setYear] = useState(initialYear);
  const [ids, setIds] = useState(() => saved?.orixas.map(o => o.id) ?? []);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const dirty = year !== initialYear || ids.length !== (saved?.orixas.length ?? 0) ||
    ids.some((id, index) => id !== saved?.orixas[index]?.id);
  const leaving = useDiscardGuard(dirty);
  const duplicate = !saved && occupied?.find(r => r.ano === Number(year));
  const invalid = !Number.isSafeInteger(Number(year)) || Number(year) <= 0 ||
    (maxYear !== undefined && Number(year) > maxYear);

  async function submit() {
    if (busy) return;
    setBusy(true);
    setError("");
    try {
      const result = await changeRegencia(saved
        ? removing ? { action: "delete", id: saved.id, version: saved.version }
          : { action: "update", id: saved.id, version: saved.version, lineIds: ids }
        : { action: "create", ano: Number(year), lineIds: ids });
      if ("error" in result) {
        setError(result.error);
        setBusy(false);
        return;
      }
      if (result.saved) {
        setSaved(result.saved);
        setYear(String(result.saved.ano));
        setIds(result.saved.orixas.map(o => o.id));
      }
      leaving.current = true;
      window.location.replace(`/admin/regencias?ok=${result.saved ? "salva" : "excluida"}`);
    } catch {
      setBusy(false);
      setError("Não foi possível confirmar a operação. Consulte o histórico antes de tentar novamente.");
    }
  }

  return <div className="admin-xire">
    <a href="/admin/regencias" className="admin-btn admin-btn--ghost">Voltar ao histórico</a>
    <fieldset className="admin-xire__controls" disabled={busy} aria-label="Regência do Ano">
      {removing && saved ? <>
        <h2>Excluir a regência de {saved.ano}?</h2>
        <ol>{saved.orixas.map(o => <li key={o.id}>{o.nome}</li>)}</ol>
        <p>Esta ação remove a sequência desse ano. O cadastro dos Orixás permanece.</p>
      </> : <>
        <div className="admin-field">
          <label className="admin-label" htmlFor="regencia-year">Ano</label>
          <input id="regencia-year" className="admin-input" type="number" min={1} max={maxYear}
            required readOnly={!!saved} value={year} onChange={event => setYear(event.target.value)} />
          {invalid && <p role="alert">Informe um ano inteiro de 1 a {maxYear}.</p>}
          {duplicate && <p role="status">Já existe uma regência para {year}. Escolha outro ano.
            {canEdit && <> <a className="admin-btn admin-btn--ghost" href={`?acao=editar&id=${duplicate.id}`}>Editar regência de {year}</a></>}
          </p>}
        </div>
        <p className="admin-hint">Escolha ao menos um Orixá. Arraste pela alça ou use as setas para alterar a ordem.</p>
        <OrixaSequence title="Ordem dos regentes" lines={lines} ids={ids} setIds={setIds} busy={busy} />
      </>}
      <div className="admin-xire__footer">
        <div className="admin-xire__status">
          <p role="status">{busy ? "Aguarde…" : dirty ? "Alterações não salvas" : ""}</p>
          {error && <p role="alert">{error}</p>}
        </div>
        <div className="admin-xire__footer-actions">
          <button type="button" className="admin-btn admin-btn--ghost" onClick={() => {
            if (dirty && !window.confirm(discard)) return;
            leaving.current = true;
            window.location.reload();
          }}>Recarregar</button>
          {removing ? <button type="button" className="admin-btn admin-btn--danger" onClick={submit}>Confirmar exclusão</button>
            : <button type="button" className="admin-btn" disabled={!dirty || !!duplicate || invalid || !ids.length}
              onClick={submit}>Salvar regência</button>}
        </div>
      </div>
    </fieldset>
  </div>;
}
