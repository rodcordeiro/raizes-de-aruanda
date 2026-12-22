"use client";

import { useActionState, useState } from "react";
import type { Permission } from "@/lib/rbac";
import { filterPermissions } from "@/lib/permission-catalog";
import { registerPermission } from "./actions";

export function PermissionCatalog({ items }: { items: Permission[] }) {
  const [query, setQuery] = useState("");
  const groups = filterPermissions(items, query);
  const [result, action, pending] = useActionState(registerPermission, { error: "", notice: "" });

  return (
    <>
      <form action={action} className="admin-form">
        <label className="admin-field">Nova permissão
          <input name="slug" required maxLength={100} autoCapitalize="none" spellCheck={false}
            placeholder="recurso:acao" aria-describedby="slug-help" />
        </label>
        <small id="slug-help">Use letras minúsculas sem acentos. Cada parte começa com uma letra e aceita números, hífen ou sublinhado. O cadastro não concede acesso automaticamente.</small>
        <button className="admin-btn" disabled={pending} type="submit">{pending ? "Aguarde…" : "Cadastrar permissão"}</button>
        {result.error && <p className="admin-alert admin-alert--error" role="alert">{result.error}</p>}
        <p role="status" style={{ overflowWrap: "anywhere" }}>{result.notice}</p>
      </form>
      <label className="admin-field">Pesquisar permissões
        <input type="search" value={query} onChange={event => setQuery(event.target.value)} />
      </label>
      {!groups.size && <p className="admin-empty" role="status">{items.length ? "Nenhuma permissão encontrada." : "Nenhuma permissão cadastrada."}</p>}
      {Array.from(groups, ([resource, permissions]) => (
        <section key={resource} style={{ overflowWrap: "anywhere" }}>
          <h2>{resource}</h2>
          <ul>{permissions.map(item => <li key={item.id}>{item.slug}</li>)}</ul>
        </section>
      ))}
    </>
  );
}
