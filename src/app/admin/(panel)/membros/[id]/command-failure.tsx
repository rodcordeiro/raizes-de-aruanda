"use client";

import type { MutationFailure } from "@/lib/member-api";
import { MEMBERS_PATH } from "@/lib/members";

/** Falha de um comando sobre a ficha, com o próximo passo seguro. `draft`: a tela tem dados digitados que continuam nela. */
export function CommandFailure({ failure, path, draft = false }: { failure: MutationFailure; path: string; draft?: boolean }) {
  const changed = failure.kind === "conflict" && failure.code !== "LAST_ADMIN_PROTECTED";
  const stale = failure.kind === "conflict" && failure.code === "member_revision_conflict";
  return (
    <div className="admin-alert admin-alert--error" role="alert">
      <p>{stale ? `A ficha mudou desde que você abriu esta tela, e nada foi feito. ${draft ? "O que você digitou continua aqui. " : ""}Confira a versão atual antes de repetir.` : failure.message}</p>
      {failure.kind === "uncertain" ? <p>Repetir a mesma ação agora é seguro: ela não acontece duas vezes.</p> : null}
      {(changed && !draft) || failure.kind === "uncertain" ? <a className="admin-btn admin-btn--ghost" href={path}>{draft ? "Abrir a ficha" : "Atualizar ficha"}</a> : null}
      {failure.kind === "expired"
        ? <a className="admin-btn admin-btn--ghost" href={MEMBERS_PATH} target="_blank" rel="noopener">Renovar acesso em outra aba</a> : null}
    </div>
  );
}
