import { formatWhen } from "@/lib/format";
import { formatDate, formatPhone, statusLabel } from "@/lib/members";

const OPERATIONS: Record<string, string> = {
  create: "Cadastro criado", update: "Ficha alterada", transition: "Situação alterada",
  block: "Login bloqueado", unblock: "Login desbloqueado", disable: "Cadastro desabilitado", enable: "Cadastro reabilitado",
  invite: "Convite emitido", accept_invitation: "Convite aceito",
};
export const operationLabel = (operation: string) => OPERATIONS[operation] ?? "Outra operação";

const FIELDS: Record<string, string> = {
  name: "Nome completo", socialName: "Apelido ou nome social", birthDate: "Data de nascimento", phone: "Telefone", whatsapp: "WhatsApp",
  email: "E-mail", joinedOn: "Data de ingresso", emergencyContact: "Contato de emergência", guardian: "Responsável legal",
  hierarchy: "Hierarquia", functions: "Funções e cargos", coroa: "Coroa", ajunto: "Ajuntó", guides: "Guias",
  status: "Situação", effectiveOn: "Data efetiva", leaveCategory: "Motivo da licença", expectedReturnOn: "Previsão de retorno",
  firstGiraOn: "Data da primeira gira", acceptedOn: "Data da aceitação",
  accessBlocked: "Bloqueio manual", accessDisabled: "Cadastro desabilitado", hasCredentials: "Senha definida",
  username: "Nome de usuário", invitationExpiresAt: "Validade do convite",
};
const RESTRICTED: Record<string, string> = {
  guides: "Lista de guias alterada", leaveCategory: "Motivo da licença registrado", username: "Nome de usuário alterado",
};
const LEAVE: Record<string, string> = { profissional: "Atividade profissional", saude: "Tratamento de saúde" };

/** Formata pelo tipo do campo. O que não é reconhecido não aparece, para não expor um dado novo sem querer. */
function show(field: string, value: unknown): string {
  if (value === null || value === undefined || value === "") return field === "status" ? statusLabel(null) : "vazio";
  if (typeof value === "boolean") return value ? "sim" : "não";
  if (Array.isArray(value)) return value.map(item => show(field, item)).join(", ") || "vazio";
  if (typeof value === "object") {
    const { name, line, relationship, phone, whatsapp, verifiedOn } = value as Record<string, unknown>;
    const parts = [
      name, relationship,
      typeof phone === "string" && `telefone ${formatPhone(phone)}`,
      typeof whatsapp === "string" && `WhatsApp ${formatPhone(whatsapp)}`,
      typeof verifiedOn === "string" && `conferido em ${formatDate(verifiedOn)}`,
    ].filter(part => typeof part === "string").join(" · ");
    return line ? `${parts} (${show(field, line)})` : parts;
  }
  const text = String(value);
  if (field === "status") return statusLabel(text);
  if (field === "leaveCategory") return LEAVE[text] ?? text;
  if (field === "phone" || field === "whatsapp") return formatPhone(text);
  if (field === "invitationExpiresAt") return formatWhen(text);
  return /^\d{4}-\d{2}-\d{2}$/.test(text) ? formatDate(text) : text;
}

/** Uma alteração por extenso. Na criação não há valor anterior. */
export function describeChange({ field, before, after, restricted }: { field: string; before?: unknown; after?: unknown; restricted?: true }) {
  if (restricted) return RESTRICTED[field] ?? "Dado restrito alterado";
  const label = FIELDS[field];
  if (!label) return "Outro dado alterado";
  return before === undefined ? `${label}: ${show(field, after)}` : `${label}: ${show(field, before)} → ${show(field, after)}`;
}
