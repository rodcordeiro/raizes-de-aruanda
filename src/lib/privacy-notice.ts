import source from "@/content/aviso-privacidade.json";

export const PRIVACY_PATH = "/privacidade";

export type PrivacyNotice = {
  situacao: "aprovado";
  aprovacao: { responsavel: string; data: string };
  canal: { email: string };
  secoes: { titulo: string; paragrafos: string[] }[];
  procedimento: string[];
};

const isText = (value: unknown): value is string => typeof value === "string" && value.trim() !== "";
const isTextList = (value: unknown): value is string[] => Array.isArray(value) && value.length > 0 && value.every(isText);

/** Data civil AAAA-MM-DD existente e não futura em São Paulo. */
function isApprovalDate(value: unknown): value is string {
  if (!isText(value) || !/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return false;
  }
  const date = new Date(`${value}T00:00:00Z`);
  const today = new Intl.DateTimeFormat("en-CA", { timeZone: "America/Sao_Paulo" }).format(new Date());
  return !Number.isNaN(date.getTime()) && date.toISOString().startsWith(value) && value <= today;
}

/** Lista o que falta para publicar o aviso; vazia somente quando ele está aprovado e completo. */
export function privacyNoticePending(value: unknown = source): string[] {
  const notice = (value ?? {}) as { [key: string]: any };
  const pending: string[] = [];
  if (notice.situacao !== "aprovado") {
    pending.push("situacao");
  }
  if (!isText(notice.aprovacao?.responsavel)) {
    pending.push("aprovacao.responsavel");
  }
  if (!isApprovalDate(notice.aprovacao?.data)) {
    pending.push("aprovacao.data");
  }
  if (!isText(notice.canal?.email) || !/^[^\s@?&]+@[^\s@?&]+\.[^\s@?&]+$/.test(notice.canal.email)) {
    pending.push("canal.email");
  }
  if (!Array.isArray(notice.secoes) || notice.secoes.length === 0 || !notice.secoes.every((item) => isText(item?.titulo) && isTextList(item?.paragrafos))) {
    pending.push("secoes");
  }
  if (!isTextList(notice.procedimento)) {
    pending.push("procedimento");
  }
  return pending;
}

/** Aviso publicável, ou `null` enquanto faltar aprovação ou conteúdo. Página, link e middleware dependem só desta função. */
export function getPrivacyNotice(): PrivacyNotice | null {
  return privacyNoticePending().length === 0 ? (source as unknown as PrivacyNotice) : null;
}
