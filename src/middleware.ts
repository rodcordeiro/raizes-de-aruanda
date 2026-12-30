import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { getPrivacyNotice, PRIVACY_PATH } from "@/lib/privacy-notice";

export function middleware(request: NextRequest) {
  if (request.nextUrl.pathname === "/convite") {
    const host = request.nextUrl.hostname;
    const https = (request.headers.get("x-forwarded-proto") ?? request.nextUrl.protocol.replace(":", "")) === "https";
    const privateHeaders = { "Cache-Control": "no-store, private", "Referrer-Policy": "no-referrer", "X-Robots-Tag": "noindex, nofollow" };
    if (!https && !["localhost", "127.0.0.1", "[::1]"].includes(host)) return new NextResponse("É necessário HTTPS para abrir um convite.", { status: 400, headers: privateHeaders });
    // Sem rewrite: atrás de HTTPS o Next pode tratá-lo como destino externo. A página é estática e não recebe a query.
    const response = NextResponse.next();
    for (const [key, value] of Object.entries(privateHeaders)) response.headers.set(key, value);
    return response;
  }
  // O loading.tsx da raiz inicia o streaming com 200; o 404 precisa sair antes da renderização. Sem cache, para o aviso aparecer assim que for publicado.
  if (request.nextUrl.pathname === PRIVACY_PATH && !getPrivacyNotice()) {
    return NextResponse.rewrite(new URL("/_not-found", request.url), { status: 404, headers: { "Cache-Control": "private, no-cache, no-store, max-age=0, must-revalidate" } });
  }
  const headers = new Headers(request.headers);
  headers.set("x-pathname", request.nextUrl.pathname);
  return NextResponse.next({ request: { headers } });
}

export const config = {
  matcher: ["/admin/:path*", "/privacidade", "/convite"],
};
