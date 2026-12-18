import { getVisibleGuides } from "@/lib/wiki/visibility";
import { Guides, moduleName } from "./Guides";

export default async function WikiHome() {
  const guides = await getVisibleGuides();
  const first = guides.filter(g => g.module === "primeiros-passos");
  const modules = [...new Set(guides.map(g => g.module))].filter(m => m !== "primeiros-passos");

  return <>
    <h1>Wiki</h1>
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
