"use client";

import { useState, useTransition } from "react";
import type { Permission, RoleDetail } from "@/lib/rbac";
import { difference, expand } from "@/lib/grants";
import { filterPermissions } from "@/lib/permission-catalog";
import { replaceGrants } from "./grant-actions";

type Snapshot = { role: RoleDetail; catalog: Permission[] };

function Comparison({ base, remote, selected }: { base: Snapshot; remote: Snapshot; selected: Set<number> }) {
  const latest = expand(remote.catalog, remote.role.permissions);
  const all = new Map([...base.catalog, ...remote.catalog].map(p => [p.id, p]));
  const delta = difference([...all.values()], selected, latest.ids);
  const catalog = difference([...all.values()], new Set(base.catalog.map(p => p.id)), new Set(remote.catalog.map(p => p.id)));
  return (
    <div>
      <p>Role: {base.role.name} ({base.role.slug}), versão {base.role.version} → {remote.role.name} ({remote.role.slug}), versão {remote.role.version}.</p>
      <p>Catálogo: versão {base.role.catalogVersion} → {remote.role.catalogVersion}.</p>
      <p>Somente na sua seleção: {delta.local.join(", ") || "nenhuma"}.</p>
      <p>Somente na seleção do servidor: {delta.remote.join(", ") || "nenhuma"}.</p>
      <p>Adicionadas ao catálogo: {catalog.remote.join(", ") || "nenhuma"}. Removidas: {catalog.local.join(", ") || "nenhuma"}.</p>
      <p>Curingas no servidor: {latest.wildcards.join(", ") || "nenhum"}.</p>
    </div>
  );
}

export function GrantMatrix({ role, catalog }: Snapshot) {
  const [base, setBase] = useState({ role, catalog });
  const initial = expand(base.catalog, base.role.permissions);
  const [selected, setSelected] = useState(initial.ids);
  const [confirmed, setConfirmed] = useState(false);
  const [pending, start] = useTransition();
  const [result, setResult] = useState<Awaited<ReturnType<typeof replaceGrants>>>();
  const delta = difference(initial.options, selected, initial.ids);
  const converting = initial.wildcards.length > 0;
  const dirty = converting || delta.local.length > 0 || delta.remote.length > 0;
  const blocked = pending || !!result?.conflict || !!initial.unresolved.length;

  function save() {
    setResult(undefined);
    start(async () => {
      try {
        const response = await replaceGrants(base.role.id, base.role.version, base.role.catalogVersion, [...selected]);
        setResult(response);
        if (response.saved) {
          setBase({ ...base, role: { ...base.role, ...response.saved } });
          setSelected(new Set(response.saved.permissions.map(p => p.id)));
          setConfirmed(false);
        }
      } catch {
        setResult({ error: "Conexão interrompida. Confira o estado da role antes de tentar novamente." });
      }
    });
  }

  return (
    <section aria-labelledby="matrix-heading" style={{ overflowWrap: "anywhere" }}>
      <h2 id="matrix-heading">Permissões da role</h2>
      <p>Confira as ações por recurso. Salvar substitui todas as permissões desta role.</p>
      {converting && <p>Curingas antigos: {initial.wildcards.join(", ")}. A seleção inclui as ações existentes, mesmo que o curinga não concedesse acesso. Salvar pode ampliar o acesso. Ações futuras não serão incluídas.</p>}
      {!!initial.unresolved.length && <p role="alert">Conversão bloqueada. Não há ações correspondentes para {initial.unresolved.join(", ")}. Solicite revisão manual.</p>}
      {!initial.options.length && <p className="admin-empty">Nenhuma ação disponível.</p>}
      {Array.from(filterPermissions(initial.options, ""), ([resource, options]) => (
        <fieldset key={resource} disabled={blocked}>
          <legend>{resource}</legend>
          {options.map(item => (
            <div key={item.id}>
              <label>
                <input type="checkbox" checked={selected.has(item.id)} onChange={event => {
                  const next = new Set(selected);
                  if (event.target.checked) next.add(item.id);
                  else next.delete(item.id);
                  setSelected(next);
                  setConfirmed(false);
                  setResult(undefined);
                }} /> {item.slug}
              </label>
            </div>
          ))}
        </fieldset>
      ))}
      {converting && <label>
        <input type="checkbox" checked={confirmed} disabled={blocked} onChange={event => setConfirmed(event.target.checked)} />
        Confirmo a substituição dos curingas pelas ações selecionadas.
      </label>}
      <p role="status">{pending ? "Salvando…" : result?.saved ? "Permissões salvas." : dirty ? "Alterações pendentes." : "Sem alterações pendentes."}</p>
      {result?.error && <p className="admin-alert admin-alert--error" role="alert">{result.error}</p>}
      {result?.remote && <Comparison base={base} remote={result.remote} selected={selected} />}
      {result?.conflict && !result.remote && <p>Não foi possível consultar as diferenças no servidor.</p>}
      <div className="admin-actions">
        <button type="button" className="admin-btn" disabled={blocked || !dirty || (converting && !confirmed)} onClick={save}>Salvar permissões</button>
        {result?.conflict ? (
          <button type="button" className="admin-btn admin-btn--ghost" onClick={() => {
            if (window.confirm("Descartar as alterações locais da página e recarregar os dados do servidor?")) window.location.reload();
          }}>Recarregar</button>
        ) : (
          <button type="button" className="admin-btn admin-btn--ghost" disabled={pending || !dirty} onClick={() => {
            setSelected(initial.ids);
            setConfirmed(false);
            setResult(undefined);
          }}>Cancelar alterações</button>
        )}
      </div>
    </section>
  );
}
