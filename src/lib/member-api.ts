import "server-only";
import { redirect } from "next/navigation";
import { apiFetch, getLines, readError } from "@/lib/api";
import { memberAllowed, type MemberPermission } from "@/lib/member-access";
import {
  MEMBERS_PAGE_SIZE, type Member, type MemberCatalog, type MemberContact, type MemberFilters, type MemberFunction, type MemberOption,
  type MemberSummary, type MemberTransition,
} from "@/lib/members";
import { getSession, sessionRecoveryPath } from "@/lib/session";

// Mesmo limite da renovação de sessão. Depois dele, uma gravação tem resultado incerto.
const API_LIMIT = 8_000;
const DENIED = "Acesso negado. Você não tem permissão para esta ação.";

export type ReadResult<T> =
  | { ok: true; data: T }
  | { ok: false; kind: "denied" | "expired" | "missing" | "unavailable"; message: string };

/**
 * `uncertain`: a API pode ter gravado sem a resposta chegar. `conflict`: revisão desatualizada ou
 * chave já usada com outros dados (`code` distingue). `pending`: a restrição foi gravada, mas o fim das
 * sessões ainda não foi confirmado. Nos demais casos nada foi gravado.
 */
export type MutationFailure = {
  ok: false;
  kind: "denied" | "expired" | "missing" | "conflict" | "invalid" | "unavailable" | "uncertain" | "refused" | "pending";
  message: string;
  code?: string;
  fields?: string[];
};
export type MutationResult = { ok: true; id: number; revision: number } | MutationFailure;

const UNCONFIRMED = "Não foi possível confirmar seu acesso, e nada foi enviado. Tente de novo em instantes.";
const UNREADABLE = "Não foi possível consultar os filhos agora. Tente de novo.";

/** Permissões da sessão atual para montar a tela. Cada ação confere de novo no servidor. */
export async function memberSession() {
  const session = await getSession();
  if (!session || session.expired) redirect(await sessionRecoveryPath());
  return session;
}

/** Para telas sem rascunho: sessão vencida segue para a recuperação e volta à mesma página. */
export async function orRecover<T>(result: ReadResult<T>) {
  if (!result.ok && result.kind === "expired") redirect(await sessionRecoveryPath());
  return result;
}

async function retryMessage(response: Response) {
  const seconds = Number(response.headers.get("retry-after"));
  return seconds > 0
    ? `Muitas tentativas. Aguarde ${seconds} ${seconds === 1 ? "segundo" : "segundos"} e tente de novo.`
    : readError(response);
}

type Allowed = (slug: MemberPermission) => boolean;

/** Leitura autorizada. `parse` escolhe os campos que podem chegar ao navegador, conforme as permissões. */
export function readMembersApi<T>(path: string, parse: (body: unknown, allowed: Allowed) => T, ...slugs: MemberPermission[]) {
  return read(`/members${path}`, parse, slugs);
}

async function read<T>(path: string, parse: (body: unknown, allowed: Allowed) => T, slugs: MemberPermission[]): Promise<ReadResult<T>> {
  const expired = { ok: false, kind: "expired", message: "Sua sessão terminou. Renove o acesso em outra aba e tente de novo aqui." } as const;
  const session = await getSession();
  if (session?.expired && session.unavailable) return { ok: false, kind: "unavailable", message: UNCONFIRMED };
  if (!session || session.expired) return expired;
  if (!memberAllowed(session, ...slugs)) return { ok: false, kind: "denied", message: DENIED };
  let response: Response;
  try {
    response = await apiFetch(`/api/v1${path}`, { token: session.token, redirect: "error", signal: AbortSignal.timeout(API_LIMIT) });
    if (response.ok) return { ok: true, data: parse(await response.json(), slug => memberAllowed(session, slug)) };
  } catch {
    return { ok: false, kind: "unavailable", message: UNREADABLE };
  }
  switch (response.status) {
    case 401: return expired;
    case 403: return { ok: false, kind: "denied", message: DENIED };
    case 404: return { ok: false, kind: "missing", message: "Filho não encontrado." };
    case 429: return { ok: false, kind: "unavailable", message: await retryMessage(response) };
    default: return { ok: false, kind: "unavailable", message: UNREADABLE };
  }
}

/**
 * Grava uma alteração de filho e nunca repete sozinha. Sessão vencida volta como resultado, sem
 * redirecionar, para a tela manter o que foi digitado.
 */
export function mutateMember({ path, ...command }: Command) {
  return mutate({ path: `/members${path}`, ...command }, saved => {
    if (!isId(saved?.id) || !isId(saved.revision)) throw new Error("Contrato da gravação inválido.");
    return { id: saved.id, revision: saved.revision };
  });
}

/** O link é uma credencial: só devolver ao operador autorizado, sem persistir. */
export function issueMemberInvitation(id: number, revision: number, username: string) {
  return mutate({ path: `/members/${id}/invitations`, method: "POST", permissions: ["user:invite"], body: { revision, ...(username && { username }) } }, saved => {
    if (!isId(saved.id) || saved.id !== id || !isId(saved.revision) || typeof saved.link !== "string" || typeof saved.expiresAt !== "string" || !Number.isFinite(Date.parse(saved.expiresAt))) throw new Error("Contrato de convite inválido.");
    const url = new URL(saved.link);
    const code = url.searchParams.get("codigo");
    if ((url.protocol !== "https:" && !(url.protocol === "http:" && ["localhost", "127.0.0.1"].includes(url.hostname))) || url.username || url.password || url.pathname !== "/convite" || url.hash || [...url.searchParams.keys()].length !== 1 || !code || !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(code)) throw new Error("Contrato de convite inválido.");
    return { id, revision: saved.revision, link: saved.link, expiresAt: saved.expiresAt };
  });
}

/** Recusas que não vêm de edição simultânea: comparar versões não resolveria. */
const REFUSALS: Record<string, string> = {
  member_invitation_not_allowed: "O cadastro não está elegível para receber convite. Atualize a ficha.",
  member_username_taken: "Esse nome de usuário já está reservado. Escolha outro.",
  LAST_ADMIN_PROTECTED: "Esta mudança deixaria a Casa sem administrador com acesso, por isso nada foi feito. Habilite outro administrador e tente de novo.",
  member_transition_not_allowed: "A situação atual não permite esta mudança, e nada foi feito. Ela pode ter mudado desde que você abriu a tela.",
  member_settings_revision_conflict: "O prazo de retorno da Casa mudou desde que você abriu esta tela, e nada foi feito. O que você digitou continua aqui.",
  member_return_not_eligible: "O prazo de retorno ainda não terminou, e nada foi feito. Confira a data na ficha.",
};

type Command = {
  path: string;
  method: "POST" | "PUT" | "PATCH" | "DELETE";
  body: unknown;
  idempotencyKey?: string;
  permissions: MemberPermission[];
};

/** Resposta de sucesso fora do contrato também é resultado incerto: a gravação pode ter ocorrido. */
async function mutate<T extends object>(
  { path, method, body, idempotencyKey, permissions }: Command, parse: (saved: Record<string, unknown>) => T,
): Promise<({ ok: true } & T) | MutationFailure> {
  const fail = (kind: MutationFailure["kind"], message: string, extra?: Pick<MutationFailure, "code" | "fields">): MutationFailure =>
    ({ ok: false, kind, message, ...extra });
  const expired = () => fail("expired", "Sua sessão terminou e nada foi salvo. Renove o acesso em outra aba e salve de novo aqui.");

  const session = await getSession();
  if (session?.expired && session.unavailable) {
    return fail("unavailable", UNCONFIRMED);
  }
  if (!session || session.expired) return expired();
  if (!memberAllowed(session, ...permissions)) return fail("denied", DENIED);

  try {
    const response = await apiFetch(`/api/v1${path}`, {
      method,
      token: session.token,
      redirect: "error",
      body: JSON.stringify(body),
      headers: idempotencyKey ? { "Idempotency-Key": idempotencyKey } : undefined,
      signal: AbortSignal.timeout(API_LIMIT),
    });
    if (response.ok) {
      return { ok: true, ...parse(await response.json()) };
    } else {
      const problem = await response.clone().json().catch(() => null);
      const code = typeof problem?.code === "string" ? problem.code : undefined;
      switch (response.status) {
        case 400: return fail("invalid", code === "member_wait_out_of_range" && Number.isSafeInteger(problem.max)
          ? `O prazo vai além das datas suportadas. Informe até ${problem.max} meses.` : "Confira os dados informados. Nada foi salvo.", {
          code, fields: Array.isArray(problem?.fields) ? problem.fields.filter((field: unknown) => typeof field === "string") : [],
        });
        case 401: return expired();
        case 403: return fail("denied", DENIED);
        case 404: return fail("missing", "Este cadastro não foi encontrado. Volte à lista para conferir.");
        case 409: return fail("conflict", REFUSALS[code ?? ""] ?? "Outra pessoa alterou esta ficha enquanto você editava. Nada foi salvo, e o que você digitou continua aqui.", { code });
        case 429: return fail("refused", await retryMessage(response));
      }
      if (code === "audit_write_failed") return fail("refused", "Não foi possível registrar a alteração na auditoria, por isso nada foi salvo. Tente de novo.");
      // A sessão de quem opera já foi conferida acima: aqui a pendência é a da ficha.
      if (code === "access_pending" && /\/(access|transitions)$/.test(path)) {
        return fail("pending", "A restrição foi salva, mas o encerramento das sessões ainda não foi confirmado.", { code });
      }
      if (code === "session_unavailable" || code === "access_pending") return fail("unavailable", await readError(response), { code });
    }
  } catch {
    // Cai no resultado incerto: a gravação pode ter ocorrido antes da falha.
  }
  return fail("uncertain", "A conexão falhou e não foi possível confirmar se a alteração foi salva.");
}

export const isId = (value: unknown): value is number => Number.isSafeInteger(value) && Number(value) > 0;

const option = ({ id, name }: MemberOption): MemberOption => ({ id, name });
const parseFunction = ({ id, name, kind }: MemberFunction): MemberFunction => ({ id, name, kind });
const optional = (value: unknown) => typeof value === "string" ? value : null;

function parseContact(value: unknown): MemberContact | null {
  if (!value) return null;
  const { name, relationship, phone, whatsapp } = value as Record<string, unknown>;
  return { name: optional(name) ?? "", relationship: optional(relationship) ?? "", phone: optional(phone), whatsapp: optional(whatsapp) };
}

/** Só os campos usados pela ficha seguem para o navegador; resposta fora do contrato vira falha. */
function parseMember(body: unknown, allowed: Allowed): Member {
  const data = body as Member;
  if (!isId(data?.id) || !isId(data.revision) || ![data.periods, data.transitions, data.possibleTransitions, data.functions, data.coroa, data.ajunto].every(Array.isArray)) throw new Error("Contrato da ficha inválido.");
  const guardian = parseContact(data.guardian);
  return {
    id: data.id,
    revision: data.revision,
    name: data.name ?? "",
    socialName: optional(data.socialName),
    birthDate: optional(data.birthDate),
    phone: optional(data.phone),
    whatsapp: optional(data.whatsapp),
    email: optional(data.email),
    joinedOn: optional(data.joinedOn),
    emergencyContact: parseContact(data.emergencyContact),
    guardian: guardian && data.guardian && {
      ...guardian,
      verifiedOn: data.guardian.verifiedOn,
      verifiedBy: { id: data.guardian.verifiedBy.id, name: optional(data.guardian.verifiedBy.name) },
    },
    age: typeof data.age === "number" ? data.age : null,
    status: optional(data.status),
    periods: data.periods.map(({ id, startedOn, endedOn }) => ({ id, startedOn: optional(startedOn), endedOn: optional(endedOn) })),
    // `registeredBy` chega como objeto; a ficha só mostra o nome.
    transitions: (data.transitions as unknown as (Omit<MemberTransition, "registeredBy"> & { registeredBy: { name: string | null } | null })[])
      .map(({ id, periodId, action, status, effectiveOn, leaveCategory, expectedReturnOn, firstGiraOn, acceptedOn, registeredAt, registeredBy }) => ({
        id, periodId, action, status, effectiveOn, registeredAt, registeredBy: optional(registeredBy?.name),
        expectedReturnOn: optional(expectedReturnOn), firstGiraOn: optional(firstGiraOn), acceptedOn: optional(acceptedOn),
        ...(allowed("member:status") && { leaveCategory: optional(leaveCategory) }),
      })),
    possibleTransitions: allowed("member:status")
      ? data.possibleTransitions.map(({ action, earliestOn }) => ({ action, earliestOn: optional(earliestOn) })) : [],
    ...(allowed("member:status") && isId(data.settingsRevision) && { settingsRevision: data.settingsRevision }),
    returnEligibility: data.returnEligibility && {
      eligibleOn: optional(data.returnEligibility.eligibleOn), eligible: data.returnEligibility.eligible === true,
    },
    hierarchy: data.hierarchy && option(data.hierarchy),
    functions: data.functions.map(parseFunction),
    coroa: data.coroa.map(option),
    ajunto: data.ajunto.map(option),
    ...(allowed("member:guides") && Array.isArray(data.guides) && {
      guides: data.guides.map(({ name, line }) => ({ name, line: option(line) })),
    }),
    access: {
      loginEnabled: data.access.loginEnabled === true, hasCredentials: data.access.hasCredentials === true,
      blocked: data.access.blocked === true, disabled: data.access.disabled === true,
    },
    registrationIncomplete: data.registrationIncomplete === true,
  };
}

export type MemberPage = { items: MemberSummary[]; total: number; page: number };

function parsePage(body: unknown): MemberPage {
  const data = body as MemberPage;
  if (!Array.isArray(data?.items) || !Number.isSafeInteger(data.total) || !isId(data.page)) throw new Error("Contrato da lista inválido.");
  return {
    items: data.items.map(({ id, name, socialName, age, hierarchy, status }) => ({
      id, name, socialName, age, status, hierarchy: hierarchy && option(hierarchy),
    })),
    total: data.total,
    page: data.page,
  };
}

/** Parâmetro geral, com revisão própria. Exige `member:settings` para ler e para gravar. */
export type MemberSettings = { returnWaitMonths: number; revision: number };

function parseSettings(body: unknown): MemberSettings {
  const { returnWaitMonths, revision } = body as MemberSettings;
  if (!Number.isSafeInteger(returnWaitMonths) || returnWaitMonths < 0 || !isId(revision)) throw new Error("Contrato do prazo inválido.");
  return { returnWaitMonths, revision };
}

export async function getMemberSettings(): Promise<ReadResult<MemberSettings>> {
  const result = await read("/member-settings", parseSettings, ["member:settings"]);
  return result.ok || result.kind !== "unavailable" || result.message !== UNREADABLE ? result
    : { ...result, message: "Não foi possível consultar o prazo agora. Tente de novo." };
}

export async function putMemberSettings(settings: MemberSettings, idempotencyKey: string) {
  const result = await mutate({
    path: "/member-settings", method: "PUT", permissions: ["member:settings"], idempotencyKey, body: settings,
  }, parseSettings);
  return result.ok || result.kind !== "conflict" ? result
    : { ...result, message: "Outra pessoa alterou o prazo enquanto você editava. Nada foi salvo, e o que você digitou continua aqui." };
}

/** Hierarquias e funções. Nulos quando a consulta falha, para a tela manter o que já existe. */
export async function getAssignmentOptions(): Promise<Pick<MemberCatalog, "hierarchies" | "functions">> {
  const result = await readMembersApi("/assignment-options", body => {
    const { hierarchies, functions } = body as { hierarchies: MemberOption[]; functions: MemberFunction[] };
    return { hierarchies: hierarchies.map(option), functions: functions.map(parseFunction) };
  });
  return result.ok ? result.data : { hierarchies: null, functions: null };
}

/** Tudo o que a aba Religião oferece para escolher. Cada parte pode faltar sem impedir a edição do resto. */
export async function getMemberCatalog(): Promise<MemberCatalog> {
  const [options, lines] = await Promise.all([
    getAssignmentOptions(),
    getLines(AbortSignal.timeout(API_LIMIT)).then(all => (category: string) => all
      .filter(({ categoria }) => categoria.nome === category).map(({ id, nome }) => ({ id, name: nome }))
      .sort((a, b) => a.name.localeCompare(b.name, "pt-BR"))).catch(() => null),
  ]);
  return { ...options, orixas: lines && lines("Orixá"), guideLines: lines && lines("Guia") };
}

type AuditChange = { field: string; before?: unknown; after?: unknown; restricted?: true };
export type MemberAudit = {
  items: { id: string; operation: string; actor: string; createdAt: string; changes: AuditChange[] }[];
  total: number;
  page: number;
};

/** Auditoria do filho. O campo restrito perde os valores aqui também, mesmo que a API os envie. */
export function getMemberAudit(id: number, page: number) {
  return readMembersApi(`/${id}/audit?page=${page}&pageSize=${MEMBERS_PAGE_SIZE}`, (body, allowed): MemberAudit => {
    const data = body as { items: { id: string; operation: string; actor: { username: string }; createdAt: string; changes: AuditChange[] }[]; total: number; page: number };
    if (!Array.isArray(data?.items) || !Number.isSafeInteger(data.total) || !isId(data.page)) throw new Error("Contrato da auditoria inválido.");
    return {
      items: data.items.map(({ id, operation, actor, createdAt, changes }) => ({
        id, operation, actor: actor.username, createdAt,
        changes: changes.map(change => {
          const required = AUDIT_RESTRICTIONS[change.field];
          return change.restricted || (required && !allowed(required)) ? { field: change.field, restricted: true } : change;
        }),
      })),
      total: data.total,
      page: data.page,
    };
  }, "member:edit");
}

const AUDIT_RESTRICTIONS: Record<string, MemberPermission> = {
  guides: "member:guides", leaveCategory: "member:status", username: "user:invite",
};

export const getMember = (id: number) => readMembersApi(`/${id}`, parseMember);

export function listMembers({ q, status, hierarchyId, page }: MemberFilters) {
  const query = new URLSearchParams({ page: String(page), pageSize: String(MEMBERS_PAGE_SIZE) });
  if (q) query.set("q", q);
  if (status) query.set("status", status);
  if (hierarchyId) query.set("hierarchyId", hierarchyId);
  return readMembersApi(`?${query}`, parsePage);
}
