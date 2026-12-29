"use client";

import { useEffect, useRef, useState } from "react";
import { listMeta, pageStatus } from "@/lib/format";
import type { MemberPage } from "@/lib/member-api";
import { NO_FILTERS, readSelection, saveSelection } from "@/lib/member-selection";
import { MEMBERS_PAGE_SIZE, MEMBERS_PATH, MEMBER_STATUS_LABELS, statusLabel, type MemberFilters, type MemberOption } from "@/lib/members";
import { ExportButton } from "./export-button";
import { searchMembers } from "./actions";

type View = { state: "loading" } | { state: "failed"; message: string; denied: boolean } | { state: "ready"; page: MemberPage };

/** Consulta pelo servidor e guarda a seleção só nesta aba. */
export function MemberList({ userId, hierarchies, canExport }: { userId: number; hierarchies: MemberOption[] | null; canExport: boolean }) {
  const [filters, setFilters] = useState<MemberFilters>(NO_FILTERS);
  const [view, setView] = useState<View>({ state: "loading" });
  const [form, setForm] = useState(NO_FILTERS);
  const request = useRef(0);

  async function load(next: MemberFilters) {
    const current = ++request.current;
    setFilters(next);
    setForm(next);
    saveSelection(userId, next);
    setView({ state: "loading" });
    try {
      const result = await searchMembers(next);
      if (request.current !== current) return;
      if (!result.ok) return setView({ state: "failed", message: result.message, denied: result.kind === "denied" });
      // A página guardada pode não existir mais, por exemplo após um filtro com menos resultados.
      const last = Math.max(1, Math.ceil(result.data.total / MEMBERS_PAGE_SIZE));
      if (next.page > last) return load({ ...next, page: last });
      setView({ state: "ready", page: result.data });
    } catch {
      if (request.current === current) setView({ state: "failed", message: "A conexão falhou. Tente de novo.", denied: false });
    }
  }

  // A seleção só existe no navegador, por isso a primeira consulta parte daqui.
  useEffect(() => { void load(readSelection(userId)); }, [userId]);

  const filtered = filters.q !== "" || filters.status !== "" || filters.hierarchyId !== "";
  const loading = view.state === "loading";
  if (view.state === "failed" && view.denied) return <p className="admin-alert admin-alert--error" role="alert">{view.message}</p>;

  return (
    <>
      <form className="admin-toolbar membros-filters" role="search" onSubmit={event => {
        event.preventDefault();
        void load({ ...form, q: form.q.trim(), page: 1 });
      }}>
        <div className="admin-field membros-filters__search">
          <label className="admin-label" htmlFor="membros-busca">Buscar por nome ou apelido</label>
          <input className="admin-input" id="membros-busca" type="search" maxLength={100} autoComplete="off"
            value={form.q} onChange={event => setForm({ ...form, q: event.target.value })} />
        </div>
        <div className="admin-field">
          <label className="admin-label" htmlFor="membros-situacao">Situação</label>
          <select className="admin-select" id="membros-situacao" value={form.status}
            onChange={event => setForm({ ...form, status: event.target.value })}>
            <option value="">Todas</option>
            {Object.entries(MEMBER_STATUS_LABELS).map(([value, label]) => <option value={value} key={value}>{label}</option>)}
          </select>
        </div>
        <div className="admin-field">
          <label className="admin-label" htmlFor="membros-hierarquia">Hierarquia</label>
          <select className="admin-select" id="membros-hierarquia" value={form.hierarchyId}
            aria-describedby={hierarchies ? undefined : "membros-hierarquia-dica"}
            onChange={event => setForm({ ...form, hierarchyId: event.target.value })}>
            <option value="">Todas</option>
            {hierarchies?.map(({ id, name }) => <option value={id} key={id}>{name}</option>)}
            {!hierarchies && form.hierarchyId ? <option value={form.hierarchyId}>Escolhida antes</option> : null}
          </select>
          {hierarchies ? null : <p className="admin-hint" id="membros-hierarquia-dica">Não foi possível carregar as opções. Recarregue a página.</p>}
        </div>
        {filtered ? <button className="admin-btn admin-btn--ghost" type="button" onClick={() => load(NO_FILTERS)}>Limpar filtros</button> : null}
        <button className="admin-btn" type="submit">Filtrar</button>
      </form>
      {canExport && view.state === "ready" ? <ExportButton format="csv" filters={filters} /> : null}
      <div aria-busy={loading}>
        {loading ? <p className="admin-empty" role="status">Carregando filhos…</p> : null}
        {view.state === "failed" ? (
          <div className="admin-alert admin-alert--error" role="alert">
            <p>{view.message}</p>
            <button className="admin-btn admin-btn--ghost" type="button" onClick={() => load(filters)}>Tentar de novo</button>
          </div>
        ) : null}
        {view.state === "ready" && !view.page.total ? (
          <p className="admin-empty" role="status">
            {filtered ? "Nenhum filho corresponde aos filtros. Confira a busca ou limpe os filtros." : "Nenhum filho cadastrado ainda."}
          </p>
        ) : null}
        {view.state === "ready" && view.page.total ? (
          <Results page={view.page} onPage={page => load({ ...filters, page })} />
        ) : null}
      </div>
    </>
  );
}

/** Os papéis explícitos mantêm a tabela para leitores de tela quando ela vira blocos no celular. */
function Results({ page: { items, total, page }, onPage }: { page: MemberPage; onPage: (page: number) => void }) {
  const last = Math.ceil(total / MEMBERS_PAGE_SIZE);
  return (
    <>
      <p className="admin-list-meta" role="status">{listMeta("filho", "filhos", total, page, MEMBERS_PAGE_SIZE)}</p>
      <div className="admin-table-wrap membros-table-wrap">
        <table className="admin-table membros-table" role="table">
          <thead role="rowgroup">
            <tr role="row">
              {["Nome completo", "Apelido ou nome social", "Idade", "Hierarquia", "Situação", "Ações"].map(title =>
                <th scope="col" role="columnheader" key={title}>{title}</th>)}
            </tr>
          </thead>
          <tbody role="rowgroup">
            {items.map(item => (
              <tr role="row" key={item.id}>
                <td role="cell" className="membros-table__name">{item.name}</td>
                <td role="cell" data-label="Apelido ou nome social">{item.socialName ?? "—"}</td>
                <td role="cell" data-label="Idade">{item.age ?? "—"}</td>
                <td role="cell" data-label="Hierarquia">{item.hierarchy?.name ?? "—"}</td>
                <td role="cell" data-label="Situação">{statusLabel(item.status)}</td>
                <td role="cell">
                  <a className="admin-btn admin-btn--ghost" href={`${MEMBERS_PATH}/${item.id}`} aria-label={`Abrir ficha de ${item.name}`}>Abrir ficha</a>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {last > 1 ? (
        <nav className="admin-pagination" aria-label="Paginação de filhos">
          <button className="admin-btn admin-btn--ghost" type="button" disabled={page <= 1} onClick={() => onPage(page - 1)}>Anterior</button>
          <span className="admin-pagination__status">{pageStatus(total, page, MEMBERS_PAGE_SIZE)}</span>
          <button className="admin-btn admin-btn--ghost" type="button" disabled={page >= last} onClick={() => onPage(page + 1)}>Próxima</button>
        </nav>
      ) : null}
    </>
  );
}
