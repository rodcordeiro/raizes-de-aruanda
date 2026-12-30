import type { Metadata, Viewport } from "next";
import { Source_Sans_3 } from "next/font/google";
import { baseOpenGraph, SITE_NAME, SITE_URL } from "@/lib/metadata";
import "./globals.css";

const sourceSans = Source_Sans_3({
  subsets: ["latin"],
  weight: ["400", "600", "700"],
  variable: "--font-sans",
});

// Cada área declara o próprio `dynamic`: aqui, "force-dynamic" impediria /convite de ser estática.

// og:title e og:description ficam de fora: o Next os deriva do title/description de cada página.
export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: "Pontos de Umbanda — Raízes de Aruanda",
  description: "Catálogo de pontos da Curimba do terreiro Raízes de Aruanda.",
  applicationName: SITE_NAME,
  manifest: "/manifest.json",
  icons: {
    icon: [
      { url: "/favicon-32x32.png", sizes: "32x32", type: "image/png" },
      { url: "/favicon-96x96.png", sizes: "96x96", type: "image/png" },
    ],
    apple: { url: "/apple-icon-180x180.png", sizes: "180x180", type: "image/png" },
  },
  openGraph: baseOpenGraph,
  // "summary" acomoda o logo quadrado sem o corte 1.91:1 do "summary_large_image".
  twitter: { card: "summary" },
};

// Mesmo valor de --brand em src/styles/main.css; meta tags não leem variáveis CSS.
export const viewport: Viewport = {
  themeColor: "#77927b",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="pt-br" className={sourceSans.variable}>
      <body>{children}</body>
    </html>
  );
}
