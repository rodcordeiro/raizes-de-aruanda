import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Página não encontrada — Raízes de Aruanda",
};

// Estática, sairia com cache de um ano, inclusive em /privacidade enquanto o aviso está pendente (src/middleware.ts).
export const dynamic = "force-dynamic";

// Vale para todo o site, inclusive o admin. Sem PublicShell: não depende da API.
export default function NotFound() {
  return (
    <main id="main">
      <div id="apresentacao">
        <img className="not-found-logo" src="/logo-raizes.png" alt="Raízes de Aruanda" width={96} height={96} />
        <h1>Página não encontrada</h1>
        <p>O endereço pode ter mudado ou estar incompleto.</p>
        <a className="catalog-retry not-found-link" href="/">
          Ver os pontos
        </a>
      </div>
    </main>
  );
}
