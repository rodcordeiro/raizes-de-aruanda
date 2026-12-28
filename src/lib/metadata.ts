import type { Metadata } from "next";

export const SITE_URL = "https://raizes.rodrigocordeiro.com.br";
export const SITE_NAME = "Raízes de Aruanda";

/** Base do Open Graph. O Next substitui (não mescla) `openGraph` entre layout e página. */
export const baseOpenGraph = {
  type: "website",
  locale: "pt_BR",
  siteName: SITE_NAME,
  images: [{ url: "/og-logo.jpg", width: 640, height: 640, type: "image/jpeg", alt: "Logotipo do Terreiro Raízes de Aruanda" }],
} satisfies Metadata["openGraph"];

/** Dados schema.org do terreiro; `sameAs` liga o site aos perfis oficiais. */
export const organizationJsonLd = {
  "@context": "https://schema.org",
  "@type": "Organization",
  name: "Terreiro Raízes de Aruanda",
  alternateName: SITE_NAME,
  url: SITE_URL,
  logo: `${SITE_URL}/og-logo.jpg`,
  sameAs: [
    "https://www.instagram.com/terreiroraizesdearuanda",
    "https://www.threads.com/@terreiroraizesdearuanda",
    "https://www.facebook.com/terreiroraizesdearuanda",
  ],
};

/**
 * Monta as tags de uma página pública, com canonical e og:url próprios.
 * O Next deriva og:title e og:description de `title` e `description`.
 * @param path Caminho canônico relativo à raiz do site, com query quando ela define o conteúdo.
 */
export function publicMetadata({ title, description, path }: { title: string; description: string; path: string }): Metadata {
  return {
    title: `${title} — ${SITE_NAME}`,
    description,
    alternates: { canonical: path },
    openGraph: { ...baseOpenGraph, url: path },
  };
}
