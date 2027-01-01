import type { NextConfig } from "next";

const isDev = process.env.NODE_ENV === "development";

// Sem nonce, porque /convite é estática de propósito: por isso script e estilo inline seguem permitidos.
// O modo de desenvolvimento do Next usa eval e WebSocket.
const contentSecurityPolicy = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline'${isDev ? " 'unsafe-eval'" : ""}`,
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data:", // as imagens dos guias da Wiki vão embutidas no HTML
  "font-src 'self'",
  `connect-src 'self'${isDev ? " ws:" : ""}`,
  "media-src 'self' https:", // áudio direto dos pontos, em qualquer endereço HTTPS
  "frame-src https://www.youtube.com",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'none'",
].join("; ");

const nextConfig: NextConfig = {
  output: "standalone",
  poweredByHeader: false,
  // /convite troca o Referrer-Policy por no-referrer em src/middleware.ts.
  headers: async () => [
    {
      source: "/:path*",
      headers: [
        { key: "Content-Security-Policy", value: contentSecurityPolicy },
        { key: "X-Content-Type-Options", value: "nosniff" },
        { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
      ],
    },
  ],
};

export default nextConfig;
