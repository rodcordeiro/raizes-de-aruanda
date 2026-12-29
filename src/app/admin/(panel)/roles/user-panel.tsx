"use client";

import { useState, useTransition } from "react";
import type { Role } from "@/lib/rbac";
import type { Authorization, UserOption } from "@/lib/rbac-users";
import { changeUserRole, lookupUsers, userAccess } from "./user-actions";

export function UserPanel({ roles, help }: { roles: Pick<Role,"id" | "slug" | "name">[]; help: React.ReactNode }) {
  const [pending, start] = useTransition();
  const [users, setUsers] = useState<UserOption[]>();
  const [selected, setSelected] = useState<UserOption>();
  const [access, setAccess] = useState<Authorization>();
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  function run(task: () => Promise<void>) {
    setError("");
    setNotice("");
    start(async () => {
      try { await task(); }
      catch {
        setAccess(undefined);
        setError("Conexão interrompida. Consulte novamente o usuário antes de continuar.");
      }
    });
  }

  return (
    <section aria-labelledby="role-users" style={{ overflowWrap: "anywhere" }}>
      <h2 id="role-users">Roles por usuário</h2>
      {help}
      <form className="admin-form" onSubmit={event => {
        event.preventDefault();
        const term = String(new FormData(event.currentTarget).get("term") ?? "");
        run(async () => {
          setUsers(undefined);
          setAccess(undefined);
          setSelected(undefined);
          const result = await lookupUsers(term);
          if (result.error) setError(result.error);
          else setUsers(result.users);
        });
      }}>
        <label className="admin-field">Nome ou usuário
          <input name="term" type="search" maxLength={100} required disabled={pending} />
        </label>
        <button type="submit" className="admin-btn" disabled={pending}>Buscar usuário</button>
      </form>
      <p role="status">{pending ? "Aguarde…" : notice}</p>
      {error && <p className="admin-alert admin-alert--error" role="alert">{error}</p>}
      {users?.length === 0 && <p role="status">Nenhum usuário encontrado. Só aparecem pessoas com usuário de login.</p>}
      {users?.length === 20 && <p>Mostrando até 20 resultados. Refine a pesquisa para encontrar outros usuários.</p>}
      {users?.map(user => (
        <button key={user.id} className="admin-btn admin-btn--ghost" type="button" disabled={pending}
          aria-pressed={selected?.id === user.id}
          onClick={() => run(async () => {
            setSelected(user);
            setAccess(undefined);
            const result = await userAccess(user.id);
            if (result.data) setAccess(result.data);
            else setError(result.error);
          })}>{user.name} ({user.username})</button>
      ))}
      {selected && access && (
        <>
          <h3>{selected.name} ({selected.username})</h3>
          <p>Roles atuais: {access.roles.join(", ") || "nenhuma"}</p>
          <p>Permissões efetivas: {access.permissions.join(", ") || "nenhuma"}</p>
          <p>Cada alteração é salva separadamente.</p>
          <ul>{roles.map(role => {
            const assigned = access.roles.includes(role.slug);
            return <li key={role.id}>
              <button type="button" className="admin-btn admin-btn--ghost" disabled={pending}
                onClick={() => run(async () => {
                  const result = await changeUserRole(selected.id, role.id, !assigned);
                  if (result.data) {
                    setAccess(result.data);
                    setNotice(role.name + (assigned ? " revogada." : " atribuída."));
                  } else {
                    if (result.stale) setAccess(undefined);
                    setError(result.error);
                  }
                })}>
                {assigned ? "Revogar" : "Atribuir"} {role.name} ({role.slug})
              </button>
            </li>;
          })}</ul>
        </>
      )}
    </section>
  );
}
