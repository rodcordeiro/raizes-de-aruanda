import type { ReadResult } from "@/lib/member-api";
import { MEMBERS_PATH } from "@/lib/members";

type Failure = Pick<Extract<ReadResult<unknown>, { ok: false }>, "kind" | "message">;

/** Falha de uma página de filhos. Só a indisponibilidade oferece nova tentativa. */
export function MemberFailure({ failure, retry, back = true }: { failure: Failure; retry: string; back?: boolean }) {
  return (
    <div className="admin-alert admin-alert--error" role="alert">
      <p>{failure.message}</p>
      <div className="admin-actions">
        {failure.kind === "unavailable" ? <a className="admin-btn admin-btn--ghost" href={retry}>Tentar de novo</a> : null}
        {back && failure.kind !== "denied" ? <a className="admin-btn admin-btn--ghost" href={MEMBERS_PATH}>Voltar à lista</a> : null}
      </div>
    </div>
  );
}

export const DENIED = { kind: "denied", message: "Acesso negado. Você não tem permissão para esta página." } as const;
