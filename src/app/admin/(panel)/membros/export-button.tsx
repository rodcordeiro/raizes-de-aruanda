"use client";

import { useRef, useState } from "react";
import type { MemberFilters } from "@/lib/members";

type Props = { format: "csv"; filters: MemberFilters; disabled?: boolean } | { format: "pdf"; id: number; includesGuides: boolean; disabled?: boolean };

export function ExportButton(props: Props) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const running = useRef(false);
  async function download() {
    if (running.current || props.disabled) return;
    running.current = true; setBusy(true); setError("");
    try {
      const body = props.format === "csv" ? { format: "csv", q: props.filters.q, status: props.filters.status, hierarchyId: props.filters.hierarchyId } : { format: "pdf", id: props.id };
      const response = await fetch("/admin/membros/exportacao", { method: "POST", cache: "no-store", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
      if (!response.ok) {
        const problem = await response.json().catch(() => null);
        setError(typeof problem?.message === "string" ? problem.message : "Não foi possível exportar. Tente novamente.");
        return;
      }
      const mime = props.format === "csv" ? "text/csv" : "application/pdf";
      const match = /^attachment; filename="((?:filhos|ficha)-\d{4}-\d{2}-\d{2}\.(?:csv|pdf))"$/.exec(response.headers.get("content-disposition") ?? "");
      if (response.headers.get("content-type")?.split(";")[0] !== mime || !match || !match[1].endsWith(`.${props.format}`)) throw new Error("Formato inválido");
      const blob = await response.blob();
      if (!blob.size || (props.format === "pdf" && await blob.slice(0, 5).text() !== "%PDF-")) throw new Error("Arquivo inválido");
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a"); link.href = url; link.download = match[1]; document.body.append(link); link.click(); link.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch { setError("Não foi possível receber um arquivo válido. Tente novamente."); }
    finally { running.current = false; setBusy(false); }
  }
  return <div className="membros-form__stack"><button type="button" className="admin-btn admin-btn--ghost" disabled={busy || props.disabled} onClick={download}>{busy ? "Preparando arquivo…" : props.format === "csv" ? "Exportar CSV" : "Exportar PDF"}</button>
    <p className="admin-hint">{props.format === "csv" ? "Todas as páginas da seleção filtrada." : `Ficha e histórico, sem auditoria. ${props.includesGuides ? "Inclui guias autorizados." : "Sem guias."}`}</p>
    {error ? <p role="alert" className="admin-alert admin-alert--error">{error}</p> : null}
  </div>;
}
