import { getVisibleGuides } from "@/lib/wiki/visibility";
import { searchGuides } from "@/lib/wiki/search";
import "./search.css";
import { Guides, moduleName } from "./Guides";

type WikiProps = { searchParams: Promise<{ q?: string | string[] }> };

export default async function WikiHome({ searchParams }: WikiProps) {
  const { q } = await searchParams;
  const query = ((Array.isArray(q) ? q[0] : q) ?? "").trim().slice(0, 160);
  const guides = await getVisibleGuides();
  const results = query ? searchGuides(guides, query) : [];
  const first = guides.filter(g => g.module === "primeiros-passos");
  const modules = [...new Set(guides.map(g => g.module))].filter(m => m !== "primeiros-passos");

  return <>
    <h1>Wiki</h1>
    <form className="wiki-search" role="search" action="/admin/wiki" method="get">
      <label htmlFor="wiki-query">O que você quer fazer?</label>
      <input className="admin-input" id="wiki-query" name="q" type="search" maxLength={160}
        defaultValue={query} placeholder="Ex.: cadastrar um ponto" />
      <button type="submit">Pesquisar</button>
    </form>
    {query && <section>
      <h2>Resultados para “{query}”</h2>
      {results.length ? <Guides guides={results} /> :
        <p>Nenhum guia encontrado. Tente outras palavras ou explore a Wiki abaixo.</p>}
      <a href="/admin/wiki">Limpar pesquisa</a>
    </section>}
    {first.length > 0 && <section>
      <h2>Primeiros passos</h2>
      <Guides guides={first} />
    </section>}
    {modules.length > 0 && <section>
      <h2>Explore por módulo</h2>
      <ul className="wiki-cards">
        {modules.map(m => <li key={m}>
          <a href={`/admin/wiki/${m}`}><strong>{moduleName(m)}</strong></a>
        </li>)}
      </ul>
    </section>}
  </>;
}
