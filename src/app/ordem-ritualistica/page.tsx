import { PublicShell } from "@/components/public-shell";
import { getCurrentRegencia, getLines } from "@/lib/api";
import { sameName } from "@/lib/format";
import { publicMetadata } from "@/lib/metadata";
import type { CurrentRegencia, Line, Regente } from "@/lib/types";

export const metadata = publicMetadata({
  title: "Ordem ritualística",
  description: "A ordem ritualística de abertura das giras no terreiro Raízes de Aruanda: referência para a Curimba e os filhos da casa.",
  path: "/ordem-ritualistica",
});

export const dynamic = "force-dynamic";

/** Mesma regra da home: só há link quando nome e ID batem com uma única linha do catálogo. */
function NomeRegente({ regente, lines }: { regente: Regente; lines: Line[] }) {
  const matches = lines.filter((line) => sameName(line.nome, regente.nome));
  return matches.length === 1 && matches[0].id === regente.id ? (
    <a href={`/?buscar=${encodeURIComponent(matches[0].nome)}`} className="brand">{regente.nome}</a>
  ) : (
    regente.nome
  );
}

/** Cita ano e nomes só com exatamente dois regentes; nos demais casos, inclusive com a API fora, vale a frase geral. */
function SegundoRegente({ current, lines }: { current: CurrentRegencia | null; lines: Line[] }) {
  const orixas = current?.regencia?.orixas ?? [];
  if (current === null || orixas.length !== 2) {
    return <>Se o ano estiver regido por dois orixás, cantamos também para o segundo orixá regente da casa.</>;
  }

  return (
    <>
      Se o ano estiver regido por dois orixás — como em {current.ano}, com <NomeRegente regente={orixas[0]} lines={lines} /> e <NomeRegente regente={orixas[1]} lines={lines} /> —, cantamos também para o segundo orixá regente da casa.
    </>
  );
}

export default async function OrdemPage() {
  const [lines, current] = await Promise.all([
    getLines().catch(() => []),
    getCurrentRegencia().catch(() => null),
  ]);

  return (
    <PublicShell lines={lines}>
      <article id="ordem-ritualistica" className="doc-page">
        <h1>Ordem ritualística de abertura</h1>
        <p>
          A abertura de cada gira no terreiro Raízes de Aruanda segue uma ordem fixa. Este texto é o canhoto da Curimba e também referência para os filhos da casa: o procedimento ritualístico executado antes do trabalho das linhas.
        </p>
        <ol className="ordem-passos">
          <li>Saudamos a matriarca — ou, em sua ausência, o patriarca.</li>
          <li>
            Cantamos para a defumação e para a entrada dos demais filhos, nesta ordem:
            <ul>
              <li>egbomis;</li>
              <li>yawos;</li>
              <li>abians.</li>
            </ul>
          </li>
          <li>Cantamos para as yalorixás da casa entrarem.</li>
          <li>Cantamos para os babalorixás da casa entrarem.</li>
        </ol>
        <p>
          <strong>5.</strong> Cantamos para o babalorixá patriarca da casa entrar somente se ele ainda não tiver sido o primeiro a entrar — ou seja, quando a abertura não começou pela saudação ao patriarca.
        </p>
        <ol className="ordem-passos" start={6}>
          <li>
            Saudamos a esquerda: as linhas de Exu, Pomba-gira e Exu-mirim, saudadas no início de cada trabalho, nesta ordem:
            <ol>
              <li>
                <a href="/?buscar=Exu#877" className="brand">Exu Gira Mundo</a> — ponto 877
              </li>
              <li>
                <a href="/?buscar=Exu#880" className="brand">Exu Arranca Toco</a> (Pai Edgar) — ponto 880
              </li>
              <li>
                <a href="/?buscar=Exu#707" className="brand">Exu do Lodo</a> (Mãe Leonor e Pai Gilberto) — ponto 707
              </li>
              <li>Pombagira Maria Mulambo (Mãe Leonor, Mãe Márcia e Mãe Jaciara) — ponto não registrado</li>
              <li>
                <a href="/?buscar=Pomba-gira#887" className="brand">Pombagira Dona Pitombeira</a> (Pai Edgar) — ponto 887
              </li>
              <li>
                <a href="/?buscar=Exu-mirim#718" className="brand">Exu Mirim</a> (Egbomi Anderson) — ponto 718
              </li>
            </ol>
          </li>
          <li>Cantamos o ponto para retirar as esteiras de bater cabeça.</li>
          <li>Cantamos para abrir a gira.</li>
          <li>
            Saudamos os orixás da casa:
            <ul>
              <li>Oxóssi;</li>
              <li>Oyá;</li>
              <li>Nanã.</li>
            </ul>
          </li>
          <li>Saudamos o orixá regente do ano em nossa casa.</li>
          <li>Cantamos para o orixá que será saudado na gira.</li>
          <li>Cantamos para a linha que será saudada na gira.</li>
        </ol>
        <p>
          <strong>13.</strong> <SegundoRegente current={current} lines={lines} />
        </p>
        <ol className="ordem-passos" start={14}>
          <li>Saudamos o fechamento da gira.</li>
          <li>Saudamos o fechamento do couro: o encerramento espiritual dos trabalhos daquela gira.</li>
        </ol>
      </article>
    </PublicShell>
  );
}
