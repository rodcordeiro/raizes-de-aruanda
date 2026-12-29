"use server";

import { getMember, getMemberCatalog, issueMemberInvitation, isId, listMembers, mutateMember, orRecover, type MutationResult } from "@/lib/member-api";
import type { MemberPermission } from "@/lib/member-access";
import {
  ACCESS_ACTIONS, FORM_TRANSITIONS, changedPayload, civilToday, createPayload, DRAFT_FIELDS, readGuides, readIds, writeGuides, writeIds, type AccessAction, type Draft, type DraftField, type MemberFilters, type TransitionCommand,
} from "@/lib/members";

const LISTS: DraftField[] = ["functionIds", "coroaLineIds", "ajuntoLineIds"];

/** Cortar uma lista apagaria vínculos sem aviso, por isso só texto comum tem limite. */
function clean(field: DraftField, value: string) {
  if (field === "guides") return value === "" ? "" : writeGuides(readGuides(value).map(({ name, lineId }) => ({ name: String(name), lineId: String(lineId) })));
  return LISTS.includes(field) ? writeIds(readIds(value)) : value.slice(0, 500);
}

/** A chamada pode vir de fora da tela: só campos conhecidos e em texto seguem adiante. */
function cleanDraft(value: Draft): Draft {
  return Object.fromEntries(DRAFT_FIELDS.map(field => [field, clean(field, String(value?.[field] ?? ""))])) as Draft;
}

/** Enviar guias, mesmo para esvaziar a lista, exige também a permissão de guias. */
const editing = (body: object): MemberPermission[] => "guides" in body ? ["member:edit", "member:guides"] : ["member:edit"];

/** Página da lista. A busca viaja no corpo da ação, nunca no endereço da página. */
export async function searchMembers({ q, status, hierarchyId, page }: MemberFilters) {
  return orRecover(await listMembers({
    q: String(q ?? "").trim().slice(0, 100), status: String(status ?? ""), hierarchyId: String(hierarchyId ?? ""),
    page: isId(page) ? page : 1,
  }));
}

/** Cria com a chave da tentativa. Repetir com os mesmos dados devolve o mesmo cadastro. */
export async function createMember(draft: Draft, idempotencyKey: string): Promise<MutationResult> {
  const body = createPayload(cleanDraft(draft), civilToday());
  return mutateMember({ path: "", method: "POST", permissions: editing(body), idempotencyKey: String(idempotencyKey), body });
}

/** Envia só o que mudou em relação à versão lida. */
export async function updateMember(id: number, revision: number, base: Draft, draft: Draft): Promise<MutationResult> {
  if (!isId(id) || !isId(revision)) return { ok: false, kind: "missing", message: "Cadastro inválido." };
  const changes = changedPayload(cleanDraft(base), cleanDraft(draft), civilToday());
  return mutateMember({ path: `/${id}`, method: "PATCH", permissions: editing(changes), body: { ...changes, revision } });
}

/** Bloqueio ou desabilitação do login. A chave identifica a tentativa sobre esta versão da ficha. */
export async function commandAccess(id: number, revision: number, action: AccessAction, idempotencyKey: string): Promise<MutationResult> {
  if (!isId(id) || !isId(revision) || !ACCESS_ACTIONS.includes(action)) return { ok: false, kind: "missing", message: "Ação inválida." };
  return mutateMember({
    path: `/${id}/access`, method: "POST", permissions: ["member:access"], idempotencyKey: String(idempotencyKey), body: { revision, action },
  });
}

/** Muda a situação. Só os campos da ação escolhida seguem, e o retorno leva a confirmação feita no modal. */
export async function commandTransition(id: number, revision: number, command: TransitionCommand, idempotencyKey: string): Promise<MutationResult> {
  const { action, effectiveOn, leaveCategory, expectedReturnOn } = command;
  if (!isId(id) || !isId(revision) || ![...FORM_TRANSITIONS, "reativar", "novo_ingresso"].includes(action)) return { ok: false, kind: "missing", message: "Ação inválida." };
  if (action === "novo_ingresso" && (!isId(command.settingsRevision) || command.confirmed !== true || command.threeGirasAttested !== true || !command.firstGiraOn || !command.acceptedOn || (command.hierarchyId !== null && !isId(command.hierarchyId)) || !Array.isArray(command.functionIds) || command.functionIds.some(value => !isId(value)))) return { ok: false, kind: "invalid", message: "Confirme os dados e as atribuições do novo ingresso." };
  return mutateMember({
    path: `/${id}/transitions`, method: "POST", permissions: ["member:status"], idempotencyKey: String(idempotencyKey),
    body: {
      revision, action, effectiveOn,
      ...(action === "licenciar" && { leaveCategory, ...(expectedReturnOn && { expectedReturnOn }) }),
      ...(action === "reativar" && { confirmed: true }),
      ...(action === "novo_ingresso" && { confirmed: true, settingsRevision: command.settingsRevision, threeGirasAttested: true, firstGiraOn: command.firstGiraOn, acceptedOn: command.acceptedOn, hierarchyId: command.hierarchyId, functionIds: command.functionIds }),
    },
  });
}

/** Repete a consulta das opções sem sair da página, para manter o rascunho. */
export async function reloadCatalog() {
  return getMemberCatalog();
}

/** Relê a ficha sem sair da página, inclusive com a sessão vencida, para preservar o rascunho. */
export async function reloadMember(id: number) {
  return isId(id) ? getMember(id) : { ok: false as const, kind: "missing" as const, message: "Cadastro inválido." };
}

/** A emissão não é idempotente: não repetir automaticamente após resposta perdida. */
export async function issueInvitation(id: number, revision: number, username: string) {
  if (!isId(id) || !isId(revision) || typeof username !== "string" || username.trim().length > 255 || /\s/.test(username.trim())) return { ok: false as const, kind: "invalid" as const, message: "Informe um nome de usuário sem espaços, até 255 caracteres." };
  return issueMemberInvitation(id, revision, username.trim());
}
