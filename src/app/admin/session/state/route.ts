import { cookies, headers } from "next/headers";
import { getSession, REFRESH_COOKIE, RENEWAL_MAX_AGE, renewTokens, storeTokens } from "@/lib/session";
import type { SessionState } from "@/lib/session-recovery";

const STATUS = { renewed: 200, conflict: 409, refused: 401, unavailable: 503 };

function reply(state: SessionState, status = 200) {
  return Response.json({ state }, { status, headers: { "Cache-Control": "no-store" } });
}

/** Mesma regra das Server Actions: o Origin precisa ser o host público da requisição. */
async function sameOrigin() {
  const list = await headers();
  const site = list.get("sec-fetch-site");
  const origin = list.get("origin");
  if (!origin || (site && site !== "same-origin")) return false;
  try {
    return new URL(origin).host === (list.get("x-forwarded-host") ?? list.get("host"));
  } catch {
    return false;
  }
}

/** Informa a situação da sessão sem renovar nem apagar cookies. */
export async function GET() {
  const session = await getSession();
  if (session && !session.expired) return reply("active");
  if (session?.unavailable) return reply("unavailable");
  return reply((await cookies()).get(REFRESH_COOKIE)?.value ? "expired" : "missing");
}

/**
 * Renova a sessão. Os cookies só mudam em caso de sucesso: uma recusa pode chegar depois de
 * outra aba ter renovado ou entrado de novo, e apagá-los derrubaria a sessão válida.
 */
export async function POST() {
  if (!(await sameOrigin())) return reply("unavailable", 403);
  const jar = await cookies();
  const refresh = jar.get(REFRESH_COOKIE)?.value;
  if (!refresh) return reply("missing", 401);

  const renewal = await renewTokens(refresh);
  if (renewal.state === "renewed") storeTokens(jar, renewal.tokens, RENEWAL_MAX_AGE);
  return reply(renewal.state, STATUS[renewal.state]);
}
