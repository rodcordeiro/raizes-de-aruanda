import { PublicShell } from "@/components/public-shell";
import { getLines } from "@/lib/api";
import { sameName } from "@/lib/format";
import type { Line } from "@/lib/types";

export const metadata = { title: "Xirê da Casa — Raízes de Aruanda" };

const XIRE = [
  "Orixá Exu",
  "Ogun",
  "Oxóssi",
  "Obaluayê",
  "Ossain",
  "Oxumarê",
  "Nanã",
  "Irôko",
  "Iyá Legbara",
  "Oxum",
  "Obá",
  "Ewá",
  "Oyá",
  "Logun Edé",
  "Orixá Ibeji",
  "Ayrá",
  "Yemanjá",
  "Xangô",
  "Oxalá",
] as const;

function findOrixa(lines: Line[], nome: string) {
  const matches = lines.filter((line) =>
    sameName(line.categoria?.nome ?? "", "Orixá") && sameName(line.nome, nome)
  );
  return matches.length === 1 ? matches[0] : undefined;
}

export default async function XirePage() {
  const lines = await getLines();

  return (
    <PublicShell lines={lines}>
      <article id="xire" className="doc-page">
        <h1>Xirê da Casa</h1>
        <p>O Xirê é a ordem de saudação dos orixás, de acordo com os fundamentos do terreiro Raízes de Aruanda.</p>
        <ol className="ordem-passos">
          {XIRE.map((nome) => {
            const line = findOrixa(lines, nome);
            const saudacao = line?.saudacao?.trim();
            // A busca pública resolve pelo nome; não criar links ambíguos.
            const canLink = line && lines.filter((candidate) => sameName(candidate.nome, line.nome)).length === 1;
            return (
              <li key={nome}>
                {canLink ? <a href={`/?buscar=${encodeURIComponent(line.nome)}`}>{nome}</a> : nome}
                {saudacao ? <div>{saudacao}</div> : null}
              </li>
            );
          })}
        </ol>
      </article>
    </PublicShell>
  );
}
