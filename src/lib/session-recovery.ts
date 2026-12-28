/** Coordenação da sessão entre abas. Roda no navegador e nunca recebe nem transmite tokens. */

export const SESSION_REFRESH_PATH = "/admin/session/refresh";
export const SESSION_STATE_PATH = "/admin/session/state";

/** Respostas de SESSION_STATE_PATH: as quatro primeiras vêm do GET, as demais do POST. */
const STATES = ["active", "expired", "missing", "unavailable", "renewed", "conflict", "refused"] as const;
export type SessionState = (typeof STATES)[number];

const CHANNEL = "raizes-session";
const LIMIT = 10_000;
const PAUSE = 2_000;
// Sem Web Locks, a API em modo legado recusa a aba perdedora antes de os cookies vencedores chegarem.
const REFUSED_GRACE = 3_000;

/** Aceita somente páginas do painel como destino, sem voltar ao login ou às rotas de sessão. */
export function adminTarget(next: unknown) {
  if (typeof next === "string" && next.startsWith("/admin/") && !next.includes("\\")) {
    const { pathname, search } = new URL(next, "http://internal");
    if (pathname.startsWith("/admin/") && !pathname.startsWith("/admin/session/") && pathname !== "/admin/login") {
      return pathname + search;
    }
  }
  return "/admin/pontos";
}

/**
 * Executa uma troca de cookies por vez neste navegador. Sem Web Locks, ou se a vez não chegar
 * em dez segundos, segue sem a trava: a proteção definitiva é a rotação atômica da API.
 */
export async function exclusive<T>(task: () => Promise<T>): Promise<T> {
  if (!globalThis.navigator?.locks) return task();
  let started = false;
  try {
    return await navigator.locks.request(CHANNEL, { signal: AbortSignal.timeout(LIMIT) }, () => {
      started = true;
      return task();
    });
  } catch (error) {
    if (started) throw error;
    return task();
  }
}

/** GET só lê e POST renova. O limite também descarta os cookies de uma resposta atrasada. */
async function request(method: "GET" | "POST"): Promise<SessionState> {
  try {
    const response = await fetch(SESSION_STATE_PATH, { method, cache: "no-store", signal: AbortSignal.timeout(LIMIT) });
    const { state } = await response.json();
    return STATES.includes(state) ? state : "unavailable";
  } catch {
    return "unavailable";
  }
}

/** Relê a sessão até outra aba concluir a renovação ou o prazo acabar. */
async function waitForWinner(deadline: number) {
  let wake = () => {};
  const channel = typeof BroadcastChannel === "undefined" ? null : new BroadcastChannel(CHANNEL);
  if (channel) channel.onmessage = () => wake();
  try {
    for (;;) {
      const state = await request("GET");
      if (state === "active") return "active";
      if (state === "missing") return "login";
      const left = deadline - Date.now();
      if (left <= 0) return state === "unavailable" ? "unavailable" : "login";
      await new Promise<void>((resolve) => {
        wake = resolve;
        setTimeout(resolve, Math.min(left, PAUSE));
      });
    }
  } finally {
    channel?.close();
  }
}

/** Recupera a sessão deste navegador. Só "login" indica que ela não pode mais ser usada. */
export async function recoverSession(): Promise<"active" | "login" | "unavailable"> {
  const start = Date.now();
  const state = await exclusive(async () => {
    const current = await request("GET");
    return current === "expired" ? request("POST") : current;
  });

  switch (state) {
    case "active":
      return "active";
    case "renewed":
      if (typeof BroadcastChannel !== "undefined") {
        const channel = new BroadcastChannel(CHANNEL);
        channel.postMessage("renewed");
        channel.close();
      }
      return "active";
    case "conflict":
      return waitForWinner(start + LIMIT);
    case "refused":
      return waitForWinner(globalThis.navigator?.locks ? 0 : Date.now() + REFUSED_GRACE);
    case "missing":
      return "login";
    default:
      return "unavailable";
  }
}
