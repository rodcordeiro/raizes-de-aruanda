"use client";

import { useActionState } from "react";
import { changePassword } from "@/app/admin/actions";
import { exclusive } from "@/lib/session-recovery";

/** Usuário e nome são só consulta; o único dado que esta tela altera é a senha. */
export function PasswordForm({ name, username }: { name: string; username: string }) {
  // Espera uma renovação em curso em outra aba, para que ela não devolva cookies já encerrados.
  const [state, action, pending] = useActionState(
    (previous: { error: string }, data: FormData) => exclusive(() => changePassword(previous, data)),
    { error: "" },
  );

  return (
    <form className="admin-form" action={action}>
      {state.error ? (
        <div className="admin-alert admin-alert--error" role="alert">
          <p>{state.error}</p>
        </div>
      ) : null}
      <div className="admin-field">
        <label className="admin-label" htmlFor="username">
          Usuário
        </label>
        <input className="admin-input" id="username" value={username} autoComplete="username" readOnly />
      </div>
      <div className="admin-field">
        <label className="admin-label" htmlFor="name">
          Nome
        </label>
        <input className="admin-input" id="name" value={name} readOnly aria-describedby="name-hint" />
        <p className="admin-hint" id="name-hint">Para corrigir o nome, fale com a administração.</p>
      </div>
      <div className="admin-field">
        <label className="admin-label" htmlFor="currentPassword">
          Senha atual
        </label>
        <input className="admin-input" id="currentPassword" name="currentPassword" type="password" required autoComplete="current-password" />
      </div>
      <div className="admin-field">
        <label className="admin-label" htmlFor="newPassword">
          Nova senha
        </label>
        <input className="admin-input" id="newPassword" name="newPassword" type="password" required autoComplete="new-password" />
      </div>
      <div className="admin-field">
        <label className="admin-label" htmlFor="newPasswordConfirm">
          Confirmar nova senha
        </label>
        <input className="admin-input" id="newPasswordConfirm" name="newPasswordConfirm" type="password" required autoComplete="new-password" />
      </div>
      <p className="admin-alert">Ao trocar a senha, todas as suas sessões serão encerradas. Entre de novo com a senha nova.</p>
      <div className="admin-form__actions">
        <button className="admin-btn" type="submit" disabled={pending}>
          Trocar senha
        </button>
      </div>
    </form>
  );
}
