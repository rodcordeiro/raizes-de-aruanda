import type { Regencia, RegenciaHistory, CurrentRegencia, XireSnapshot, AuditPage, Category, Line, Point, Rythm, User } from "@/lib/types";

const BASE = process.env.API_BASE_URL ?? "http://localhost:3333";

type FetchInit = RequestInit & { token?: string };

export async function apiFetch(path: string, init: FetchInit = {}) {
  const headers = new Headers(init.headers);
  if (init.token) {
    headers.set("Authorization", `Bearer ${init.token}`);
  }
  if (init.body && !headers.has("Content-Type")) {
    headers.set("Content-Type", "application/json");
  }

  const { token: _token, ...rest } = init;
  return fetch(`${BASE}${path}`, { ...rest, headers, cache: "no-store" });
}

// Mensagens próprias: os códigos de sessão da API não são texto para o usuário.
const SESSION_ERRORS: Record<string, string> = {
  session_unavailable: "O acesso está temporariamente indisponível. Aguarde um pouco e tente novamente.",
  access_pending: "Seu acesso está sendo atualizado. Aguarde alguns minutos e tente novamente.",
  session_invalid: "Sessão encerrada. Entre novamente.",
};

/** Lê o `code` estável do erro sem consumir a resposta. */
export async function readErrorCode(response: Response) {
  try {
    const { code } = (await response.clone().json()) as { code?: unknown };
    return typeof code === "string" ? code : undefined;
  } catch {
    return undefined;
  }
}

export async function readError(response: Response) {
  const known = SESSION_ERRORS[(await readErrorCode(response)) ?? ""];
  if (known) return known;

  try {
    const data = (await response.json()) as { message?: string | string[] };
    if (Array.isArray(data.message)) {
      return data.message.join(" ");
    }
    if (typeof data.message === "string" && data.message.trim() !== "") {
      return data.message;
    }
  } catch {
    /* corpo vazio ou não JSON */
  }

  if (response.status === 401) {
    return "Sessão expirada. Entre novamente.";
  }
  if (response.status === 403) {
    return "Acesso negado.";
  }
  if (response.status === 429) {
    return "Muitas tentativas. Aguarde e tente de novo.";
  }

  return "Não foi possível concluir.";
}

async function readJson<T>(response: Response): Promise<T> {
  if (response.status === 204) {
    return undefined as T;
  }

  return (await response.json()) as T;
}

export async function getLines(signal?: AbortSignal) {
  const response = await apiFetch("/api/v1/lines", { signal });
  if (!response.ok) {
    throw new Error(await readError(response));
  }
  return readJson<Line[]>(response);
}

export async function getLine(id: number, token: string) {
  const response = await apiFetch(`/api/v1/lines/${id}`, { token });
  if (!response.ok) {
    return null;
  }
  return readJson<Line>(response);
}

export async function getCategories() {
  const response = await apiFetch("/api/v1/categories");
  if (!response.ok) {
    throw new Error(await readError(response));
  }
  return readJson<Category[]>(response);
}

/**
 * Ordem dos pontos de uma linha: nome do ritmo (pt-BR), depois ID do ponto; sem ritmo, ao final.
 * Ignora maiúsculas, como o agrupamento da barra de ritmos em LineView.
 */
function byRitmoThenId(a: Point, b: Point) {
  const left = a.ritmo?.nome?.toLocaleLowerCase("pt-BR") ?? "";
  const right = b.ritmo?.nome?.toLocaleLowerCase("pt-BR") ?? "";
  if (!left || !right) {
    return Number(!left) - Number(!right) || a.id - b.id;
  }
  return left.localeCompare(right, "pt-BR") || a.id - b.id;
}

export async function getPoints(linhaId?: number, pendenteGravar = false) {
  const query = new URLSearchParams();
  if (linhaId) query.set("linha", String(linhaId));
  if (pendenteGravar) query.set("pendente_gravar", "true");
  const suffix = query.size > 0 ? `?${query}` : "";
  const response = await apiFetch(`/api/v1/points${suffix}`);
  if (!response.ok) {
    throw new Error(await readError(response));
  }
  const points = await readJson<Point[]>(response);
  return linhaId ? points.sort(byRitmoThenId) : points;
}

export async function getPoint(id: number) {
  const response = await apiFetch(`/api/v1/points/${id}`);
  if (!response.ok) {
    return null;
  }
  return readJson<Point>(response);
}

export async function getRythms(token: string) {
  const response = await apiFetch("/api/v1/rythm", { token });
  if (!response.ok) {
    throw new Error(await readError(response));
  }
  return readJson<Rythm[]>(response);
}

export async function getRythm(id: number, token: string) {
  const response = await apiFetch(`/api/v1/rythm/${id}`, { token });
  if (!response.ok) {
    return null;
  }
  return readJson<Rythm>(response);
}

export async function getMe(token: string) {
  const response = await apiFetch("/api/v1/users/me", { token });
  if (!response.ok) {
    return { ok: false as const, status: response.status };
  }

  const user = await readJson<User>(response);
  const permissions = Array.isArray(user.permissions)
    ? user.permissions.filter((slug) => typeof slug === "string" && slug.trim() !== "")
    : [];

  return {
    ok: true as const,
    status: 200,
    user: {
      id: user.id,
      name: user.name ?? "",
      username: user.username ?? "",
    },
    permissions,
    permissionsAvailable: user.permissionsAvailable,
  };
}

export async function getAudit(token: string, page: number) {
  const response = await apiFetch(`/api/v1/audit-logs?page=${page}&limit=20`, { token });
  if (response.status === 403) {
    return { denied: true as const };
  }
  if (!response.ok) {
    throw new Error(await readError(response));
  }

  return { denied: false as const, page: await readJson<AuditPage>(response) };
}

export async function getXire(token: string): Promise<XireSnapshot> {
  const response = await apiFetch("/api/v1/lines/xire", { token });
  if (!response.ok) throw new Error(await readError(response));
  const data = await readJson<XireSnapshot>(response);
  if (!Number.isSafeInteger(data.version) || data.version < 0 || !Array.isArray(data.lineIds) ||
      data.lineIds.some(id => !Number.isSafeInteger(id) || id <= 0) ||
      new Set(data.lineIds).size !== data.lineIds.length) throw new Error("Contrato do Xirê inválido.");
  return data;
}

export async function getCurrentRegencia(): Promise<CurrentRegencia> {
  const response = await apiFetch("/api/v1/regencias/current");
  if (response.status !== 200) throw new Error(await readError(response));
  const data: unknown = await response.json();
  if (!isCurrentRegencia(data)) throw new Error("Contrato da regência inválido.");
  return data;
}

function isCurrentRegencia(data: unknown): data is CurrentRegencia {
  if (typeof data !== "object" || data === null || !("ano" in data) ||
      typeof data.ano !== "number" || !Number.isSafeInteger(data.ano) || data.ano <= 0 ||
      !("regencia" in data)) return false;
  if (data.regencia === null) return true;
  if (typeof data.regencia !== "object" || !("orixas" in data.regencia) ||
      !Array.isArray(data.regencia.orixas) || data.regencia.orixas.length === 0) return false;
  const ids = new Set<number>();
  for (const regente of data.regencia.orixas) {
    if (typeof regente !== "object" || regente === null ||
        typeof regente.id !== "number" || !Number.isSafeInteger(regente.id) || regente.id <= 0 ||
        typeof regente.nome !== "string" || regente.nome.trim() === "" || ids.has(regente.id)) return false;
    ids.add(regente.id);
  }
  return true;
}

/** Retorna somente os campos do contrato administrativo. */
export async function readRegencia(response: Response, expectedId: number | undefined): Promise<Regencia> {
  return parseRegencia(await readJson<Regencia>(response), expectedId);
}

function parseRegencia(data: Regencia, expectedId?: number): Regencia {
  if (!Number.isSafeInteger(data.id) || data.id < 1 || (expectedId !== undefined && expectedId !== data.id) ||
      !Number.isSafeInteger(data.version) || data.version < 1 ||
      !isCurrentRegencia({ ano: data.ano, regencia: data })) {
    throw new Error("Regência inválida.");
  }
  const { id, ano, version, orixas } = data;
  return { id, ano, version, orixas: orixas.map(({ id, nome }) => ({ id, nome })) };
}

/** Rejeita histórico incoerente antes de sugerir um ano para cadastro. */
export async function readRegenciaHistory(response: Response): Promise<RegenciaHistory> {
  const { anoVigente, regencias } = await readJson<RegenciaHistory>(response);
  if (!Number.isSafeInteger(anoVigente) || anoVigente < 1 || !Array.isArray(regencias) ||
      regencias.some(r => r.ano > anoVigente + 1) ||
      new Set(regencias.map(r => r.id)).size !== regencias.length ||
      new Set(regencias.map(r => r.ano)).size !== regencias.length) {
    throw new Error("Histórico de regências inválido.");
  }
  return { anoVigente, regencias: regencias.map(r => parseRegencia(r)).sort((a, b) => b.ano - a.ano) };
}
