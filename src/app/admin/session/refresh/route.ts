import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { apiFetch } from "@/lib/api";
import { ACCESS_COOKIE, REFRESH_COOKIE, SESSION_REFRESH_PATH, tokenCookie } from "@/lib/session";

// Relative Location preserves the public origin even behind a reverse proxy.
function redirectTo(path: string) {
  return new NextResponse(null, {
    status: 303,
    headers: { Location: path, "Cache-Control": "no-store" },
  });
}

function adminTarget(next: string | null) {
  if (next && next.startsWith("/admin/") && !next.includes("\\")) {
    const target = new URL(next, "http://internal");
    if (target.pathname.startsWith("/admin/") && target.pathname !== SESSION_REFRESH_PATH && target.pathname !== "/admin/login") {
      return target.pathname + target.search;
    }
  }
  return "/admin/pontos";
}

export async function GET(request: Request) {
  const jar = await cookies();
  const refresh = jar.get(REFRESH_COOKIE)?.value;
  const login = () => {
    jar.set(ACCESS_COOKIE, "", tokenCookie(0));
    jar.set(REFRESH_COOKIE, "", tokenCookie(0));
    return redirectTo("/admin/login");
  };

  if (!refresh) return login();

  let body: { accessToken?: unknown; refreshToken?: unknown } | null;
  try {
    const response = await apiFetch("/api/v1/auth/refresh", {
      method: "POST",
      body: JSON.stringify({ refreshToken: refresh }),
    });
    if (!response.ok) return login();
    body = await response.json();
  } catch {
    return login();
  }

  if (typeof body?.accessToken !== "string" || !body.accessToken.trim() ||
      typeof body?.refreshToken !== "string" || !body.refreshToken.trim()) {
    return login();
  }

  jar.set(ACCESS_COOKIE, body.accessToken, tokenCookie(60 * 60));
  jar.set(REFRESH_COOKIE, body.refreshToken, tokenCookie(60 * 60 * 24 * 10));
  return redirectTo(adminTarget(new URL(request.url).searchParams.get("next")));
}
