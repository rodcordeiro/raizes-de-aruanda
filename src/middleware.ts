import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { getPrivacyNotice, PRIVACY_PATH } from "@/lib/privacy-notice";

export function middleware(request: NextRequest) {
  // O loading.tsx da raiz inicia o streaming com 200; o 404 precisa sair antes da renderização.
  if (request.nextUrl.pathname === PRIVACY_PATH && !getPrivacyNotice()) {
    return NextResponse.rewrite(new URL("/_not-found", request.url), { status: 404 });
  }
  const headers = new Headers(request.headers);
  headers.set("x-pathname", request.nextUrl.pathname);
  return NextResponse.next({ request: { headers } });
}

export const config = {
  matcher: ["/admin/:path*", "/privacidade"],
};
