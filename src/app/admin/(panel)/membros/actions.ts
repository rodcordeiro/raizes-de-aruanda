"use server";

import { getMember, isId, listMembers, mutateMember, orRecover, type MutationResult } from "@/lib/member-api";
import { changedPayload, civilToday, createPayload, DRAFT_FIELDS, type Draft, type MemberFilters } from "@/lib/members";

/** A chamada pode vir de fora da tela: só campos conhecidos e em texto seguem adiante. */
function cleanDraft(value: Draft): Draft {
  return Object.fromEntries(DRAFT_FIELDS.map(field => [field, String(value?.[field] ?? "").slice(0, 500)])) as Draft;
}

/** Página da lista. A busca viaja no corpo da ação, nunca no endereço da página. */
export async function searchMembers({ q, status, page }: MemberFilters) {
  return orRecover(await listMembers({
    q: String(q ?? "").trim().slice(0, 100), status: String(status ?? ""), page: isId(page) ? page : 1,
  }));
}

/** Cria com a chave da tentativa. Repetir com os mesmos dados devolve o mesmo cadastro. */
export async function createMember(draft: Draft, idempotencyKey: string): Promise<MutationResult> {
  return mutateMember({
    path: "", method: "POST", permissions: ["member:edit"], idempotencyKey: String(idempotencyKey),
    body: createPayload(cleanDraft(draft), civilToday()),
  });
}

/** Envia só o que mudou em relação à versão lida. */
export async function updateMember(id: number, revision: number, base: Draft, draft: Draft): Promise<MutationResult> {
  if (!isId(id) || !isId(revision)) return { ok: false, kind: "missing", message: "Cadastro inválido." };
  return mutateMember({
    path: `/${id}`, method: "PATCH", permissions: ["member:edit"],
    body: { ...changedPayload(cleanDraft(base), cleanDraft(draft), civilToday()), revision },
  });
}

/** Relê a ficha sem sair da página, inclusive com a sessão vencida, para preservar o rascunho. */
export async function reloadMember(id: number) {
  return isId(id) ? getMember(id) : { ok: false as const, kind: "missing" as const, message: "Cadastro inválido." };
}
