import type { Metadata } from "next";
import { LineView, Presentation } from "@/components/line-view";
import { PublicShell } from "@/components/public-shell";
import { getCurrentRegencia, getLines, getPoints } from "@/lib/api";
import { sameName } from "@/lib/format";
import { organizationJsonLd, publicMetadata } from "@/lib/metadata";

export const dynamic = "force-dynamic";

type HomeProps = { searchParams: Promise<{ buscar?: string }> };

/** Usa o nome da linha buscada nas tags; sem linha correspondente ou com a API fora, vale o padrão da home. */
export async function generateMetadata({ searchParams }: HomeProps): Promise<Metadata> {
  const { buscar = "" } = await searchParams;
  const lines = buscar ? await getLines().catch(() => []) : [];
  const line = lines.find((item) => sameName(item.nome, buscar));

  if (!line) {
    return publicMetadata({
      title: "Pontos de Umbanda",
      description: "Catálogo de pontos da Curimba do terreiro Raízes de Aruanda.",
      path: "/",
    });
  }

  return publicMetadata({
    title: `Pontos de ${line.nome}`,
    description: `Pontos de ${line.nome} no catálogo da Curimba do terreiro Raízes de Aruanda.`,
    path: `/?buscar=${encodeURIComponent(line.nome)}`,
  });
}

export default async function HomePage({ searchParams }: HomeProps) {
  const { buscar = "" } = await searchParams;
  const lines = await getLines();
  const selected = buscar ? lines.find((line) => sameName(line.nome, buscar)) ?? null : null;
  const points = selected ? await getPoints(selected.id) : [];

  const regencia = buscar ? null : await getCurrentRegencia().catch(() => null);

  return (
    <PublicShell lines={lines} activeName={selected?.nome}>
      {buscar ? null : (
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(organizationJsonLd).replace(/</g, "\\u003c") }} />
      )}
      {buscar ? <LineView line={selected} points={points} fallbackName={buscar} /> : <Presentation currentRegencia={regencia} lines={lines} />}
    </PublicShell>
  );
}
