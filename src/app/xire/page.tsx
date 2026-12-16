import { PublicShell } from "@/components/public-shell";
import { getLines } from "@/lib/api";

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

export default async function XirePage() {
  const lines = await getLines();

  return (
    <PublicShell lines={lines}>
      <article id="xire" className="doc-page">
        <h1>Xirê da Casa</h1>
        <p>O Xirê é a ordem de saudação dos orixás, de acordo com os fundamentos do terreiro Raízes de Aruanda.</p>
        <ol className="ordem-passos">
          {XIRE.map((nome) => <li key={nome}>{nome}</li>)}
        </ol>
      </article>
    </PublicShell>
  );
}
