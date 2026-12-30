import { PublicShell } from "@/components/public-shell";
import { getLines } from "@/lib/api";
import { sameName } from "@/lib/format";
import { publicMetadata } from "@/lib/metadata";
import type { Line } from "@/lib/types";

export const metadata = publicMetadata({
  title: "Xirê da Casa",
  description: "A ordem de saudação dos orixás no Xirê, de acordo com os fundamentos do terreiro Raízes de Aruanda.",
  path: "/xire",
});

import { orderedXire } from "@/lib/xire";

export const dynamic = "force-dynamic";

export default async function XirePage() {
  let lines: Line[] = [];
  let participants: Line[] = [];
  let unavailable = false;
  try {
    lines = await getLines();
    participants = orderedXire(lines);
  } catch {
    unavailable = true;
  }
  return (
    <PublicShell lines={lines}>
      <article id="xire" className="doc-page">
        <h1>Xirê da Casa</h1>
        <p>O Xirê é a ordem de saudação dos orixás, de acordo com os fundamentos do terreiro Raízes de Aruanda.</p>
        {unavailable ? <p className="catalog-error" role="alert">Não foi possível carregar a sequência do Xirê.</p> :
          participants.length === 0 ? <p>A sequência do Xirê ainda não foi configurada.</p> :
          <ol className="ordem-passos xire-list">
            {participants.map(line => (
              <li key={line.id}>
                {lines.filter(candidate => sameName(candidate.nome, line.nome)).length === 1 ?
                  <a className="xire-name" href={`/?buscar=${encodeURIComponent(line.nome)}`}>{line.nome}</a> :
                  <span className="xire-name">{line.nome}</span>}
                {line.saudacao?.trim() ? <div className="xire-saudacao">{line.saudacao.trim()}</div> : null}
              </li>
            ))}
          </ol>}
      </article>
    </PublicShell>
  );
}
