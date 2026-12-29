/** Regras e textos da ficha usados no servidor e no navegador. Sem acesso à rede. */

export type MemberContact = { name: string; relationship: string; phone: string | null; whatsapp: string | null };
export type MemberGuardian = MemberContact & { verifiedOn: string; verifiedBy: { id: number; name: string | null } };

export type MemberSummary = {
  id: number;
  name: string;
  socialName: string | null;
  age: number | null;
  hierarchy: { id: number; name: string } | null;
  status: string | null;
};

export type MemberPeriod = { id: number; startedOn: string | null; endedOn: string | null };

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
  access: { loginEnabled: boolean };
  registrationIncomplete: boolean;
};

export type MemberFilters = { q: string; status: string; page: number };

export const MEMBERS_PATH = "/admin/membros";
export const MEMBERS_PAGE_SIZE = 25;

/** Abas da ficha e da edição, e etapas do cadastro novo. */
export const MEMBER_TABS = { cadastro: "Cadastro", religiao: "Religião" } as const;
export type MemberTab = keyof typeof MEMBER_TABS;
export const memberTab = (value: unknown): MemberTab => value === "religiao" ? "religiao" : "cadastro";

/** Situações que a API já aceita. API-10 e API-11 acrescentam as demais. */
export const MEMBER_STATUS_LABELS: Record<string, string> = { ativo: "Ativo" };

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
  joinedOn: "Data de ingresso",
} as const;

export type DraftField = keyof typeof FIELDS;
/** Valores digitados, sempre texto. As chaves seguem os nomes que a API usa nos erros. */
export type Draft = Record<DraftField, string>;
export type DraftErrors = Partial<Record<DraftField, string>>;

/** Na ordem em que aparecem na tela, para o foco ir ao primeiro erro. */
export const DRAFT_FIELDS = Object.keys(FIELDS) as DraftField[];
export const fieldLabel = (field: DraftField) => FIELDS[field];
export const fieldTab = (field: DraftField): MemberTab => field === "joinedOn" ? "religiao" : "cadastro";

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
  };
}

/** Cadastro novo: campos opcionais vazios não são enviados. */
export function createPayload(draft: Draft, today: string) {
  return Object.fromEntries(Object.entries(toRegistration(draft, today)).filter(([, value]) => value !== null));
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
