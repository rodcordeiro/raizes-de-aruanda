import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { PublicShell } from "@/components/public-shell";
import { getLines } from "@/lib/api";
import { publicMetadata } from "@/lib/metadata";
import { getPrivacyNotice, PRIVACY_PATH } from "@/lib/privacy-notice";

export const dynamic = "force-dynamic";

export function generateMetadata(): Metadata {
  if (!getPrivacyNotice()) {
    return {};
  }
  return publicMetadata({
    title: "Aviso de privacidade",
    description: "Aviso de privacidade e canal de atendimento do terreiro Raízes de Aruanda.",
    path: PRIVACY_PATH,
  });
}

export default async function PrivacyPage() {
  const notice = getPrivacyNotice();
  if (!notice) {
    notFound();
  }
  // O aviso não depende do catálogo: com a API fora, só a navegação por linhas fica vazia.
  const lines = await getLines().catch(() => []);

  return (
    <PublicShell lines={lines}>
      <article id="privacidade" className="doc-page">
        <h1>Aviso de privacidade</h1>
        {notice.secoes.map((section, index) => (
          <section key={index}>
            <h2>{section.titulo}</h2>
            {section.paragrafos.map((paragraph, position) => (
              <p key={position}>{paragraph}</p>
            ))}
          </section>
        ))}
        <section>
          <h2>Canal de atendimento</h2>
          <p>
            <a className="doc-link" href={`mailto:${notice.canal.email}`}>
              {notice.canal.email}
            </a>
          </p>
        </section>
        <section>
          <h2>Como fazer um pedido</h2>
          <ol className="ordem-passos">
            {notice.procedimento.map((step, index) => (
              <li key={index}>{step}</li>
            ))}
          </ol>
        </section>
        <p>
          Aprovado em <time dateTime={notice.aprovacao.data}>{notice.aprovacao.data.split("-").reverse().join("/")}</time>.
        </p>
      </article>
    </PublicShell>
  );
}
