"use client";

import { useActionState, useState } from "react";
import { submitRole } from "./actions";

export function RoleForm({ id = null, version = null, name = "", slug = "", remove = false }: {
  id?: number | null; version?: number | null; name?: string; slug?: string; remove?: boolean;
}) {
  const [state, action, pending] = useActionState(submitRole.bind(null, id, version, remove), { error: "" });
  const [label, setLabel] = useState(name);
  const [key, setKey] = useState(slug);
  return (
    <form className="admin-form" action={action}>
      {state.error && <p className="admin-alert admin-alert--error" role="alert">{state.error}</p>}
      {remove ? (
        <label><input type="checkbox" name="confirm" value="sim" required /> Confirmo a exclusão de {name} ({slug}).</label>
      ) : (
        <>
          <label className="admin-field">Nome
            <input name="name" required maxLength={100} value={label} onChange={event => setLabel(event.target.value)} />
          </label>
          <label className="admin-field">Slug
            <input name="slug" required maxLength={64} pattern="[a-z][a-z0-9_\-]*" value={key} onChange={event => setKey(event.target.value)} />
            <small>Comece com uma letra minúscula. Use letras minúsculas sem acento, números, hífen ou sublinhado.</small>
          </label>
        </>
      )}
      <div className="admin-actions">
        <button type="submit" disabled={pending} className={remove ? "admin-btn admin-btn--danger" : "admin-btn"}>
          {pending ? "Aguarde…" : remove ? "Excluir role" : "Salvar role"}
        </button>
        <a className="admin-btn admin-btn--ghost" href="/admin/roles">Cancelar</a>
      </div>
    </form>
  );
}
