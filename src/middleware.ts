import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { getPrivacyNotice, PRIVACY_PATH } from "@/lib/privacy-notice";

export function middleware(request: NextRequest) {
  if (request.nextUrl.pathname === "/convite") {
    const host = request.nextUrl.hostname;
    const https = (request.headers.get("x-forwarded-proto") ?? request.nextUrl.protocol.replace(":", "")) === "https";
    const privateHeaders = { "Cache-Control": "no-store, private", "Referrer-Policy": "no-referrer", "X-Robots-Tag": "noindex, nofollow" };
    if (!https && !["localhost", "127.0.0.1", "[::1]"].includes(host)) return new NextResponse("É necessário HTTPS para abrir um convite.", { status: 400, headers: privateHeaders });
    // Retira a query da renderização do Next; o navegador a lê uma vez e limpa o endereço.
    const clean = request.nextUrl.clone(); clean.search = "";
    const response = request.nextUrl.search ? NextResponse.rewrite(clean) : NextResponse.next();
    for (const [key, value] of Object.entries(privateHeaders)) response.headers.set(key, value);
    return response;
  }
  // O loading.tsx da raiz inicia o streaming com 200; o 404 precisa sair antes da renderização.
  if (request.nextUrl.pathname === PRIVACY_PATH && !getPrivacyNotice()) {
    return NextResponse.rewrite(new URL("/_not-found", request.url), { status: 404 });
  }
  const headers = new Headers(request.headers);
  headers.set("x-pathname", request.nextUrl.pathname);
  return NextResponse.next({ request: { headers } });
}

export const config = {
  matcher: ["/admin/:path*", "/privacidade", "/convite"],
};
