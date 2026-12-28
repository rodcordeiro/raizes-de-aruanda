import { cookies, headers } from "next/headers";
import { cache } from "react";
import { apiFetch, getMe, readErrorCode } from "@/lib/api";
import { SESSION_REFRESH_PATH } from "@/lib/session-recovery";

export const ACCESS_COOKIE = "raizes_access";
export const REFRESH_COOKIE = "raizes_refresh";

const DAY = 60 * 60 * 24;
const ACCESS_MAX_AGE = 60 * 60;
/** Validade do refresh na API: 15 dias no login e 10 a cada renovação. */
export const LOGIN_MAX_AGE = DAY * 15;
export const RENEWAL_MAX_AGE = DAY * 10;
// Menor que o limite do navegador, para a resposta com cookies não sair depois que a aba desistiu.
const API_LIMIT = 8_000;

type CookieJar = Awaited<ReturnType<typeof cookies>>;
type Tokens = { accessToken: string; refreshToken: string };

// /api/* belongs to the backend at the public gateway.
export async function sessionRecoveryPath() {
  const jar = await cookies();
  if (!jar.get(REFRESH_COOKIE)?.value) return "/admin/login";
  const pathname = (await headers()).get("x-pathname");
  return pathname ? `${SESSION_REFRESH_PATH}?next=${encodeURIComponent(pathname)}` : SESSION_REFRESH_PATH;
}

function tokenCookie(maxAge: number) {
  return {
    httpOnly: true,
    sameSite: "lax" as const,
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge,
  };
}

/** Confere o par antes de gravar qualquer cookie. */
export function isTokenPair(body: unknown): body is Tokens {
  const pair = body as Partial<Tokens> | null;
  return typeof pair?.accessToken === "string" && pair.accessToken.trim() !== "" &&
    typeof pair.refreshToken === "string" && pair.refreshToken.trim() !== "";
}

export function storeTokens(jar: CookieJar, tokens: Tokens, refreshMaxAge: number) {
  jar.set(ACCESS_COOKIE, tokens.accessToken, tokenCookie(ACCESS_MAX_AGE));
  jar.set(REFRESH_COOKIE, tokens.refreshToken, tokenCookie(refreshMaxAge));
}

export function clearTokens(jar: CookieJar) {
  jar.set(ACCESS_COOKIE, "", tokenCookie(0));
  jar.set(REFRESH_COOKIE, "", tokenCookie(0));
}

/** Troca o refresh na API. Só 401 significa sessão perdida; falha desconhecida é indisponibilidade. */
export async function renewTokens(refreshToken: string, signal = AbortSignal.timeout(API_LIMIT)) {
  try {
    const response = await apiFetch("/api/v1/auth/refresh", {
      method: "POST",
      body: JSON.stringify({ refreshToken }),
      signal,
    });
    if (response.status === 409) return { state: "conflict" as const };
    if (response.status === 401) return { state: "refused" as const };
    const body: unknown = response.ok ? await response.json() : null;
    if (isTokenPair(body)) return { state: "renewed" as const, tokens: body };
  } catch {
    // A API pode ter renovado sem a resposta chegar. A próxima tentativa revela o resultado.
  }
  return { state: "unavailable" as const };
}

/** Encerra a sessão atual na API. Retorna verdadeiro somente quando ela não vale mais lá. */
export async function endSession(access?: string, refresh?: string) {
  if (!access && !refresh) return true;
  const signal = AbortSignal.timeout(API_LIMIT);
  const close = async (token: string) => {
    const response = await apiFetch("/api/v1/auth/logout", { method: "POST", token, signal });
    if (response.ok) return "closed";
    if (response.status !== 401) return "unknown";
    return (await readErrorCode(response)) === "session_invalid" ? "closed" : "expired";
  };
  try {
    const result = access ? await close(access) : "expired";
    if (result !== "expired" || !refresh) return result === "closed";
    // O access venceu, mas o refresh ainda manteria a sessão aberta.
    const renewal = await renewTokens(refresh, signal);
    if (renewal.state === "renewed") return (await close(renewal.tokens.accessToken)) === "closed";
    return renewal.state === "refused";
  } catch {
    return false;
  }
}

/** Nulo sem access; `expired` quando não pode ser usada, com `unavailable` se a API não pôde confirmar. */
export const getSession = cache(async () => {
  const jar = await cookies();
  const access = jar.get(ACCESS_COOKIE)?.value;
  if (!access) {
    return null;
  }

  const me = await getMe(access).catch(() => ({ ok: false as const, status: 503 }));
  if (!me.ok) {
    return { expired: true as const, unavailable: me.status !== 401 };
  }

  return {
    expired: false as const,
    token: access,
    user: me.user,
    permissions: me.permissions,
    permissionsAvailable: me.permissionsAvailable,
  };
});
