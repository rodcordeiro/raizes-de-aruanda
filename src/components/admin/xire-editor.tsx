"use client";

import { useEffect, useState } from "react";
import { loadXire, saveXire } from "@/app/admin/(panel)/xire/actions";
import { isOrixa } from "@/lib/xire";
import type { Line, XireSnapshot } from "@/lib/types";

function XireIcon({ kind }: { kind: "grip" | "up" | "down" | "remove" | "plus" }) {
  return (
    <svg aria-hidden="true" focusable="false" viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
      {kind === "grip" ? (
        <path d="M9 5h.01M15 5h.01M9 12h.01M15 12h.01M9 19h.01M15 19h.01" strokeWidth="3" />
      ) : kind === "up" ? (
        <path d="m6 15 6-6 6 6" />
      ) : kind === "down" ? (
        <path d="m6 9 6 6 6-6" />
      ) : kind === "remove" ? (
        <path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 11v5M14 11v5" />
      ) : (
        <path d="M12 5v14M5 12h14" />
      )}
    </svg>
  );
}

export function XireEditor({ lines: initialLines, snapshot: initial }: { lines: Line[]; snapshot: XireSnapshot }) {
  const [lines, setLines] = useState(initialLines);
  const [saved, setSaved] = useState(initial);
  const [ids, setIds] = useState(initial.lineIds);
  const [selected, setSelected] = useState("");
  const [position, setPosition] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [drag, setDrag] = useState<number | null>(null);
  const [dropTarget, setDropTarget] = useState<number | null>(null);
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

  function move(id: number, to: number) {
    setIds(old => {
      const next = old.filter(x => x !== id);
      next.splice(to, 0, id);
      return next;
    });
  }

  function endDrag() {
    setDrag(null);
    setDropTarget(null);
  }

  async function reload() {
    if (dirty && !window.confirm("Descartar alterações locais?")) return;
    setBusy(true);
    try {
      const data = await loadXire();
      setLines(data.lines);
      setSaved(data.snapshot);
      setIds(data.snapshot.lineIds);
      setSelected("");
      setPosition("");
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

  const available = lines.filter(line => isOrixa(line) && !ids.includes(line.id));
  const canInclude = available.some(l => l.id === Number(selected)) &&
    (position === "" || (Number.isInteger(Number(position)) && Number(position) >= 1 && Number(position) <= ids.length + 1));

  return (
    <div className="admin-xire">
      <p className="admin-hint">Arraste pela alça ou use as setas para alterar a ordem.</p>
      <fieldset className="admin-xire__controls" disabled={busy} aria-label="Editar sequência do Xirê">
        <div className="admin-xire__heading">
          <h2>Sequência do Xirê</h2>
          <span>{ids.length} {ids.length === 1 ? "orixá" : "orixás"}</span>
        </div>
        {ids.length ? (
          <ol className="admin-xire__list" role="list">
            {ids.map((id, i) => {
              const name = lines.find(l => l.id === id)?.nome;
              return (
                <li
                  key={id}
                  className="admin-xire__row"
                  data-dragging={drag === id || undefined}
                  data-drop-target={dropTarget === id && drag !== id || undefined}
                  onDragOver={e => {
                    if (busy || drag === null) return;
                    e.preventDefault();
                    e.dataTransfer.dropEffect = "move";
                    setDropTarget(id);
                  }}
                  onDrop={e => {
                    e.preventDefault();
                    if (!busy && drag !== null) move(drag, i);
                    endDrag();
                  }}
                >
                  <span
                    className="admin-xire__grip"
                    aria-hidden="true"
                    draggable={!busy}
                    title="Arrastar para reordenar"
                    onDragStart={e => {
                      e.dataTransfer.effectAllowed = "move";
                      e.dataTransfer.setData("text/plain", String(id));
                      setDrag(id);
                    }}
                    onDragEnd={endDrag}
                  >
                    <XireIcon kind="grip" />
                  </span>
                  <span className="admin-xire__position">{i + 1}.</span>
                  <strong className="admin-xire__name">{name}</strong>
                  <div className="admin-xire__row-actions">
                    <button type="button" className="admin-xire__icon" disabled={i === 0} onClick={() => move(id, i - 1)} aria-label={`Subir ${name}`} title="Subir">
                      <XireIcon kind="up" />
                    </button>
                    <button type="button" className="admin-xire__icon" disabled={i === ids.length - 1} onClick={() => move(id, i + 1)} aria-label={`Descer ${name}`} title="Descer">
                      <XireIcon kind="down" />
                    </button>
                    <button type="button" className="admin-xire__icon" onClick={() => setIds(old => old.filter(x => x !== id))} aria-label={`Remover ${name}`} title="Remover">
                      <XireIcon kind="remove" />
                    </button>
                  </div>
                </li>
              );
            })}
          </ol>
        ) : (
          <p className="admin-empty">Nenhum participante.</p>
        )}

        {available.length ? (
          <details className="admin-xire__add">
            <summary><XireIcon kind="plus" /> Adicionar orixá à sequência</summary>
            <div className="admin-xire__add-fields">
              <div className="admin-field">
                <label className="admin-label" htmlFor="xire-add">Orixá disponível</label>
                <select className="admin-select" id="xire-add" value={selected} onChange={e => setSelected(e.target.value)}>
                  <option value="">Selecione…</option>
                  {available.map(l => <option key={l.id} value={l.id}>{l.nome}</option>)}
                </select>
              </div>
              <div className="admin-field">
                <label className="admin-label" htmlFor="xire-position">Posição (1 a {ids.length + 1})</label>
                <input className="admin-input" id="xire-position" type="number" min={1} max={ids.length + 1} value={position} onChange={e => setPosition(e.target.value)} placeholder={String(ids.length + 1)} />
              </div>
              <button type="button" className="admin-btn admin-btn--ghost" disabled={!canInclude} onClick={() => {
                move(Number(selected), position ? Number(position) - 1 : ids.length);
                setSelected("");
                setPosition("");
              }}>Incluir</button>
            </div>
          </details>
        ) : (
          <p className="admin-hint">Nenhum orixá disponível para inclusão.</p>
        )}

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
