/** Regras e textos da ficha usados no servidor e no navegador. Sem acesso à rede. */

export type MemberContact = { name: string; relationship: string; phone: string | null; whatsapp: string | null };
export type MemberGuardian = MemberContact & { verifiedOn: string; verifiedBy: { id: number; name: string | null } };

export type MemberSummary = {
  id: number;
  name: string;
  socialName: string | null;
  age: number | null;
  hierarchy: MemberOption | null;
  status: string | null;
};

export type MemberOption = { id: number; name: string };
export type MemberFunction = MemberOption & { kind: string };
export type MemberGuide = { name: string; line: MemberOption };

/** Opções para escolher atribuições. Nulo significa que o catálogo não respondeu, não que esteja vazio. */
export type MemberCatalog = {
  hierarchies: MemberOption[] | null;
  functions: MemberFunction[] | null;
  orixas: MemberOption[] | null;
  guideLines: MemberOption[] | null;
};

export type MemberPeriod = { id: number; startedOn: string | null; endedOn: string | null };

export type MemberTransition = {
  id: number;
  periodId: number;
  action: string;
  status: string;
  effectiveOn: string;
  /** Ausente para quem não tem `member:status`. */
  leaveCategory?: string | null;
  expectedReturnOn: string | null;
  firstGiraOn: string | null;
  acceptedOn: string | null;
  registeredAt: string;
  registeredBy: string | null;
};

export type Member = {
  id: number;
  revision: number;
  name: string;
  socialName: string | null;
  birthDate: string | null;
  phone: string | null;
  whatsapp: string | null;
  email: string | null;
  joinedOn: string | null;
  emergencyContact: MemberContact | null;
  guardian: MemberGuardian | null;
  age: number | null;
  status: string | null;
  periods: MemberPeriod[];
  /** Da mais antiga para a mais recente. */
  transitions: MemberTransition[];
  /** O que a API permite hoje. Vazio para quem não tem `member:status`. */
  possibleTransitions: { action: string; earliestOn: string | null }[];
  settingsRevision?: number;
  returnEligibility: { eligibleOn: string | null; eligible: boolean } | null;
  hierarchy: MemberOption | null;
  functions: MemberFunction[];
  coroa: MemberOption[];
  ajunto: MemberOption[];
  /** Ausente para quem não tem `member:guides`. */
  guides?: MemberGuide[];
  access: { loginEnabled: boolean; hasCredentials: boolean; blocked: boolean; disabled: boolean };
  registrationIncomplete: boolean;
};

export type MemberFilters = { q: string; status: string; hierarchyId: string; page: number };

export const MEMBERS_PATH = "/admin/membros";
export const MEMBERS_PAGE_SIZE = 25;

/** Abas da ficha e da edição, e etapas do cadastro novo. */
export const MEMBER_TABS = { cadastro: "Cadastro", religiao: "Religião" } as const;
export type MemberTab = keyof typeof MEMBER_TABS;
export const memberTab = (value: unknown): MemberTab => value === "religiao" ? "religiao" : "cadastro";

export const MEMBER_STATUS_LABELS: Record<string, string> = {
  ativo: "Ativo", licenciado: "Em licença", afastado: "Afastado", suspenso: "Suspenso", desligado: "Desligado",
};

/** Situações que impedem o login, como na API. */
export const statusRestrictsLogin = (status: string | null) => ["afastado", "suspenso", "desligado"].includes(status ?? "");

/** Motivos de licença, sem diagnóstico. */
export const LEAVE_LABELS: Record<string, string> = { profissional: "Atividade profissional", saude: "Tratamento de saúde" };

/** Mudanças feitas em Alterar situação. `reativar` e `novo_ingresso` têm fluxos próprios. */
export const FORM_TRANSITIONS = ["licenciar", "afastar", "suspender", "informar_ativo", "desligar"] as const;
export type FormTransition = typeof FORM_TRANSITIONS[number];
export type TransitionCommand = {
  action: FormTransition | "reativar" | "novo_ingresso"; effectiveOn: string; leaveCategory?: string; expectedReturnOn?: string;
  settingsRevision?: number; threeGirasAttested?: boolean; firstGiraOn?: string; acceptedOn?: string; hierarchyId?: number | null; functionIds?: number[]; confirmed?: boolean;
};

/** Espera de afastamento e suspensão. Só para avisar antes do registro: quem decide é a API. */
export const SUSPENSION_MONTHS = 6;

/** Soma meses de calendário como a API: 31/08 + 6 = 28/02. */
export function addMonths(date: string, months: number) {
  const [year, month, day] = date.split("-").map(Number);
  const lastDay = new Date(Date.UTC(year, month + months, 0)).getUTCDate();
  return new Date(Date.UTC(year, month - 1 + months, Math.min(day, lastDay))).toISOString().slice(0, 10);
}

export function transitionDateError(date: string, today: string, earliestOn?: string | null) {
  if (!date) return "Informe a data.";
  if (date > today) return "A data não pode ser futura.";
  if (date < (earliestOn ?? "1900-01-01")) return `Informe uma data a partir de ${formatDate(earliestOn ?? "1900-01-01")}.`;
}

export const ACCESS_ACTIONS = ["block", "unblock", "disable", "enable"] as const;
export type AccessAction = typeof ACCESS_ACTIONS[number];

/** Cadastro anterior ao módulo tem situação nula, que não significa ativo nem inativo. */
export function statusLabel(status: string | null) {
  return status === null ? "Situação não informada" : MEMBER_STATUS_LABELS[status] ?? status;
}

/** Data civil da Casa, em São Paulo. */
export function civilToday() {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "America/Sao_Paulo", year: "numeric", month: "2-digit", day: "2-digit" })
    .format(new Date());
}

/** Quem nasceu em 29/02 completa a idade em 01/03 nos anos comuns, como na API. */
export function ageOn(birthDate: string, today: string) {
  return Number(today.slice(0, 4)) - Number(birthDate.slice(0, 4)) - (today.slice(5) < birthDate.slice(5) ? 1 : 0);
}

export function formatAge(age: number) {
  return `${age} ${age === 1 ? "ano" : "anos"}`;
}

/** Formata a data civil sem conversão de fuso. */
export const formatMonths = (value: number) => `${value} ${value === 1 ? "mês" : "meses"}`;

export function formatDate(date: string) {
  return date.split("-").reverse().join("/");
}

/** A API guarda só dígitos. Números fora do padrão brasileiro permanecem como estão. */
export function formatPhone(phone: string) {
  return phone.replace(/^(\d{2})(\d{4,5})(\d{4})$/, "($1) $2-$3");
}

const FIELDS = {
  name: "Nome completo",
  socialName: "Apelido ou nome social",
  birthDate: "Data de nascimento",
  phone: "Telefone",
  whatsapp: "WhatsApp",
  email: "E-mail",
  hasGuardian: "Registro de responsável legal",
  "guardian.name": "Nome do responsável",
  "guardian.relationship": "Parentesco do responsável",
  "guardian.phone": "Telefone do responsável",
  "guardian.whatsapp": "WhatsApp do responsável",
  "guardian.verifiedOn": "Data da conferência do responsável",
  "emergencyContact.name": "Nome do contato de emergência",
  "emergencyContact.relationship": "Parentesco do contato de emergência",
  "emergencyContact.phone": "Telefone de emergência",
  "emergencyContact.whatsapp": "WhatsApp de emergência",
  coroaLineIds: "Coroa",
  ajuntoLineIds: "Ajuntó",
  hierarchyId: "Hierarquia",
  joinedOn: "Data de ingresso",
  functionIds: "Funções e cargos",
  guides: "Guias",
} as const;

export type DraftField = keyof typeof FIELDS;
/**
 * Valores digitados, sempre texto: listas usam `readIds` e `readGuides`. As chaves seguem os
 * nomes que a API usa nos erros.
 */
export type Draft = Record<DraftField, string>;
export type DraftErrors = Partial<Record<DraftField, string>>;

/** Na ordem em que aparecem na tela, para o foco ir ao primeiro erro. */
export const DRAFT_FIELDS = Object.keys(FIELDS) as DraftField[];
export const fieldLabel = (field: DraftField) => FIELDS[field];
const RELIGION: DraftField[] = ["coroaLineIds", "ajuntoLineIds", "hierarchyId", "joinedOn", "functionIds", "guides"];
export const fieldTab = (field: DraftField): MemberTab => RELIGION.includes(field) ? "religiao" : "cadastro";

export const readIds = (value: string) => value === "" ? [] : value.split(",").map(Number);
export const writeIds = (ids: number[]) => ids.join(",");
export type GuideDraft = { name: string; lineId: string };
export const readGuides = (value: string): GuideDraft[] => value === "" ? [] : JSON.parse(value);
export const writeGuides = (guides: GuideDraft[]) => JSON.stringify(guides);
/** A ordem das funções não tem significado; ordenar evita diferença falsa. */
export const writeFunctionIds = (ids: number[]) => writeIds([...ids].sort((a, b) => a - b));

const GUARDIAN = DRAFT_FIELDS.filter(field => field.startsWith("guardian."));
const EMERGENCY = DRAFT_FIELDS.filter(field => field.startsWith("emergencyContact."));

export function toDraft(member?: Member): Draft {
  const contact = (value: MemberContact | null | undefined) => ({
    name: value?.name ?? "",
    relationship: value?.relationship ?? "",
    phone: formatPhone(value?.phone ?? ""),
    whatsapp: formatPhone(value?.whatsapp ?? ""),
  });
  const guardian = contact(member?.guardian);
  const emergency = contact(member?.emergencyContact);
  return {
    name: member?.name ?? "",
    socialName: member?.socialName ?? "",
    birthDate: member?.birthDate ?? "",
    joinedOn: member?.joinedOn ?? "",
    hierarchyId: String(member?.hierarchy?.id ?? ""),
    functionIds: writeFunctionIds(member?.functions.map(({ id }) => id) ?? []),
    coroaLineIds: writeIds(member?.coroa.map(({ id }) => id) ?? []),
    ajuntoLineIds: writeIds(member?.ajunto.map(({ id }) => id) ?? []),
    // Vazio, e não lista vazia, quando a pessoa não pode ver: assim o campo nunca é enviado.
    guides: member?.guides ? writeGuides(member.guides.map(({ name, line }) => ({ name, lineId: String(line.id) }))) : "",
    phone: formatPhone(member?.phone ?? ""),
    whatsapp: formatPhone(member?.whatsapp ?? ""),
    email: member?.email ?? "",
    hasGuardian: member?.guardian ? "sim" : "",
    "guardian.name": guardian.name,
    "guardian.relationship": guardian.relationship,
    "guardian.phone": guardian.phone,
    "guardian.whatsapp": guardian.whatsapp,
    "guardian.verifiedOn": member?.guardian?.verifiedOn ?? "",
    "emergencyContact.name": emergency.name,
    "emergencyContact.relationship": emergency.relationship,
    "emergencyContact.phone": emergency.phone,
    "emergencyContact.whatsapp": emergency.whatsapp,
  };
}

export function isMinor(draft: Draft, today: string) {
  return draft.birthDate !== "" && draft.birthDate <= today && ageOn(draft.birthDate, today) < 18;
}

/** Menor sempre pede responsável. Para adulto, ele é opcional e fica até ser retirado. */
export function needsGuardian(draft: Draft, today: string) {
  return isMinor(draft, today) || draft.hasGuardian !== "";
}

const PHONE = /^\+?\d{8,15}$/;
const MISSING_PHONE = "Informe telefone, WhatsApp ou os dois.";

/**
 * Confere o rascunho antes do envio. Com `base` de cadastro incompleto, o que já faltava pode
 * continuar faltando, mas nada que estava preenchido pode ser apagado.
 */
export function validateDraft(draft: Draft, today: string, base?: Draft, incomplete = false): DraftErrors {
  const errors: DraftErrors = {};
  const filled = (values: Draft, fields: DraftField[]) => fields.some(field => values[field].trim() !== "");
  const mayStayEmpty = (fields: DraftField[]) => incomplete && !!base && !filled(base, fields) && !filled(draft, fields);
  const require = (field: DraftField, message: string) => {
    if (draft[field].trim() === "") errors[field] = message;
  };
  const date = (field: DraftField) => {
    const value = draft[field];
    if (value === "") return;
    if (value > today) errors[field] = "A data não pode ser futura.";
    else if (value < "1900-01-01") errors[field] = "Informe uma data a partir de 1900.";
  };
  const contact = (prefix: "guardian" | "emergencyContact") => {
    require(`${prefix}.name`, "Informe o nome.");
    require(`${prefix}.relationship`, "Informe o parentesco.");
    if (!filled(draft, [`${prefix}.phone`, `${prefix}.whatsapp`])) errors[`${prefix}.phone`] = MISSING_PHONE;
  };

  if (!mayStayEmpty(["name"])) require("name", "Informe o nome completo.");
  if (!mayStayEmpty(["birthDate"])) require("birthDate", "Informe a data de nascimento.");
  if (!mayStayEmpty(["phone", "whatsapp"]) && !filled(draft, ["phone", "whatsapp"])) errors.phone = MISSING_PHONE;
  if (!mayStayEmpty(EMERGENCY)) contact("emergencyContact");
  const guardian = needsGuardian(draft, today);
  if (guardian && (draft.hasGuardian !== "" || !mayStayEmpty(GUARDIAN))) {
    contact("guardian");
    require("guardian.verifiedOn", "Informe a data em que a Casa conferiu o responsável.");
  }

  date("birthDate");
  date("joinedOn");
  if (guardian) date("guardian.verifiedOn");
  if (!errors.joinedOn && draft.joinedOn !== "" && draft.joinedOn < draft.birthDate) {
    errors.joinedOn = "O ingresso não pode ser anterior ao nascimento.";
  }
  if (draft.email.trim() !== "" && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(draft.email.trim())) {
    errors.email = "Confira o e-mail. Exemplo: nome@exemplo.org.";
  }
  const guides = readGuides(draft.guides).map(({ name, lineId }) => ({ name: name.trim(), lineId }));
  const incompleteGuide = guides.findIndex(({ name, lineId }) => name === "" || lineId === "");
  if (incompleteGuide >= 0) errors.guides = `Guia ${incompleteGuide + 1}: informe o nome e a linha, ou remova o guia.`;
  else if (new Set(guides.map(guide => JSON.stringify(guide))).size < guides.length) errors.guides = "Há dois guias com o mesmo nome e a mesma linha. Remova um deles.";
  for (const field of DRAFT_FIELDS) {
    if (!/(phone|whatsapp)$/.test(field) || (field.startsWith("guardian.") && !guardian)) continue;
    const digits = draft[field].replace(/[\s().-]/g, "");
    if (digits !== "" && !PHONE.test(digits)) errors[field] = "Use de 8 a 15 números, com DDD.";
  }
  return errors;
}

/** Corpo completo para a API. Vazio vira nulo; responsável só vai quando se aplica. */
function toRegistration(draft: Draft, today: string) {
  const text = (field: DraftField) => draft[field].trim() || null;
  const contact = (prefix: "guardian" | "emergencyContact") => ({
    name: text(`${prefix}.name`), relationship: text(`${prefix}.relationship`),
    phone: text(`${prefix}.phone`), whatsapp: text(`${prefix}.whatsapp`),
  });
  const filled = (fields: DraftField[]) => fields.some(field => text(field) !== null);
  return {
    name: text("name"),
    socialName: text("socialName"),
    birthDate: text("birthDate"),
    joinedOn: text("joinedOn"),
    phone: text("phone"),
    whatsapp: text("whatsapp"),
    email: text("email"),
    emergencyContact: filled(EMERGENCY) ? contact("emergencyContact") : null,
    guardian: needsGuardian(draft, today) && filled(GUARDIAN)
      ? { ...contact("guardian"), verifiedOn: text("guardian.verifiedOn") } : null,
    hierarchyId: draft.hierarchyId === "" ? null : Number(draft.hierarchyId),
    functionIds: readIds(draft.functionIds),
    coroaLineIds: readIds(draft.coroaLineIds),
    ajuntoLineIds: readIds(draft.ajuntoLineIds),
    guides: draft.guides === "" ? null : readGuides(draft.guides).map(({ name, lineId }) => ({ name: name.trim(), lineId: Number(lineId) })),
  };
}

/** Cadastro novo: campos opcionais vazios não são enviados. */
export function createPayload(draft: Draft, today: string) {
  return Object.fromEntries(Object.entries(toRegistration(draft, today)).filter(([, value]) => value !== null && !(Array.isArray(value) && !value.length)));
}

/** Edição: só o que mudou em relação à versão lida, para não desfazer o trabalho de outra pessoa. */
export function changedPayload(base: Draft, draft: Draft, today: string) {
  const before = toRegistration(base, today);
  return Object.fromEntries(Object.entries(toRegistration(draft, today))
    .filter(([key, value]) => JSON.stringify(value) !== JSON.stringify(before[key as keyof typeof before])));
}

export type DraftDifference = { field: DraftField; current: string; mine: string | null };

/**
 * Leva o rascunho para a versão atual: o que a pessoa não tocou acompanha a versão atual e o que
 * ela digitou permanece. `mine` só aparece quando os dois lados mudaram o mesmo campo.
 */
export function rebaseDraft(base: Draft, current: Draft, draft: Draft) {
  const next = { ...draft };
  const differences: DraftDifference[] = [];
  for (const field of DRAFT_FIELDS) {
    const touched = draft[field] !== base[field];
    if (!touched) next[field] = current[field];
    if (current[field] === base[field] || current[field] === draft[field]) continue;
    differences.push({ field, current: current[field], mine: touched ? draft[field] : null });
  }
  return { draft: next, differences };
}

export const sameDraft = (a: Draft, b: Draft) => DRAFT_FIELDS.every(field => a[field] === b[field]);

/** Nomes dos obrigatórios ausentes em um cadastro sinalizado como incompleto. */
export function missingLabels(member: Member) {
  const missing: string[] = [];
  if (!member.name.trim()) missing.push("nome completo");
  if (!member.birthDate) missing.push("data de nascimento");
  if (!member.phone && !member.whatsapp) missing.push("telefone ou WhatsApp");
  if (!member.emergencyContact) missing.push("contato de emergência");
  if (member.age !== null && member.age < 18 && !member.guardian) missing.push("responsável legal");
  return missing;
}

export type Names = (kind: "hierarchies" | "functions" | "lines", id: number) => string;

/** Nome de cada opção escolhida. As fichas lidas cobrem o que o catálogo não trouxe. */
export function namesFrom(catalog: MemberCatalog, ...members: (Member | undefined)[]): Names {
  const known = members.filter(member => member !== undefined);
  const all = {
    hierarchies: [...catalog.hierarchies ?? [], ...known.flatMap(({ hierarchy }) => hierarchy ?? [])],
    functions: [...catalog.functions ?? [], ...known.flatMap(({ functions }) => functions)],
    lines: [
      ...catalog.orixas ?? [], ...catalog.guideLines ?? [],
      ...known.flatMap(({ coroa, ajunto, guides }) => [...coroa, ...ajunto, ...(guides ?? []).map(({ line }) => line)]),
    ],
  };
  return (kind, id) => all[kind].find(item => item.id === id)?.name ?? `opção ${id}`;
}

/** Valor do rascunho por extenso, para comparar duas versões. */
export function describeDraft(field: DraftField, value: string, names: Names) {
  if (field === "hasGuardian") return value ? "sim" : "não";
  const list = (items: string[]) => items.join(", ") || "vazio";
  switch (field) {
    case "hierarchyId": return value ? names("hierarchies", Number(value)) : "vazio";
    case "functionIds": return list(readIds(value).map(id => names("functions", id)));
    case "coroaLineIds":
    case "ajuntoLineIds": return list(readIds(value).map(id => names("lines", id)));
    case "guides": return list(readGuides(value).map(({ name, lineId }) => `${name || "sem nome"} (${lineId ? names("lines", Number(lineId)) : "sem linha"})`));
  }
  if (value === "") return "vazio";
  return /^\d{4}-\d{2}-\d{2}$/.test(value) ? formatDate(value) : value;
}
