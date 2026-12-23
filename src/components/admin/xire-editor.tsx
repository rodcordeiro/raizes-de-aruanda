"use client";

import { useEffect, useState } from "react";
import { loadXire, saveXire } from "@/app/admin/(panel)/xire/actions";
import { OrixaSequence } from "./orixa-sequence";
import { isOrixa } from "@/lib/xire";
import type { Line, XireSnapshot } from "@/lib/types";

export function XireEditor({ lines: initialLines, snapshot: initial }: { lines: Line[]; snapshot: XireSnapshot }) {
  const [lines, setLines] = useState(initialLines);
  const [saved, setSaved] = useState(initial);
  const [ids, setIds] = useState(initial.lineIds);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const dirty = JSON.stringify(ids) !== JSON.stringify(saved.lineIds);

  useEffect(() => {
    if (!dirty) return;
    const unload = (e: BeforeUnloadEvent) => { e.preventDefault(); e.returnValue = ""; };
    const click = (e: MouseEvent) => {
      const a = (e.target as Element)?.closest?.("a[href]");
      if (a && !window.confirm("Descartar alterações não salvas?")) { e.preventDefault(); e.stopPropagation(); }
    };
    window.addEventListener("beforeunload", unload);
    document.addEventListener("click", click, true);
    return () => {
      window.removeEventListener("beforeunload", unload);
      document.removeEventListener("click", click, true);
    };
  }, [dirty]);

  async function reload() {
    if (dirty && !window.confirm("Descartar alterações locais?")) return;
    setBusy(true);
    try {
      const data = await loadXire();
      setLines(data.lines);
      setSaved(data.snapshot);
      setIds(data.snapshot.lineIds);
      setMessage("Sequência recarregada.");
    } catch {
      setMessage("Não foi possível recarregar.");
    } finally {
      setBusy(false);
    }
  }

  async function save() {
    setBusy(true);
    try {
      const result = await saveXire({ version: saved.version, lineIds: ids });
      if (result.snapshot) {
        setSaved(result.snapshot);
        setIds(result.snapshot.lineIds);
        setMessage("Sequência salva.");
      } else {
        setMessage(result.error ?? "Falha ao salvar.");
      }
    } catch {
      setMessage("Falha ao salvar.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="admin-xire">
      <p className="admin-hint">Arraste pela alça ou use as setas para alterar a ordem.</p>
      <fieldset className="admin-xire__controls" disabled={busy} aria-label="Editar sequência do Xirê">
        <OrixaSequence title="Sequência do Xirê" lines={lines.filter(isOrixa)} ids={ids} setIds={setIds} busy={busy} />
        <div className="admin-xire__footer">
          <div className="admin-xire__status" role="status">
            <p>{busy ? "Aguarde…" : dirty ? "Alterações não salvas" : "Nenhuma alteração pendente"}</p>
            {message ? <p>{message}</p> : null}
          </div>
          <div className="admin-xire__footer-actions">
            <button type="button" className="admin-btn admin-btn--ghost" onClick={reload}>Recarregar</button>
            <button type="button" className="admin-btn" disabled={!dirty} onClick={save}>Salvar sequência</button>
          </div>
        </div>
      </fieldset>
    </div>
  );
}
