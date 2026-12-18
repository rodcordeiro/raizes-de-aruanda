import { navigation } from "@/lib/wiki/navigation";
import { notFound } from "next/navigation";
import { getVisibleGuides } from "@/lib/wiki/visibility";
import { Guides, moduleName } from "../../Guides";

export default async function WikiArticle({ params }: { params: Promise<{ module: string; id: string }> }) {
  const { module, id } = await params;
  const guides = await getVisibleGuides();
  const guide = guides.find(g => g.module === module && g.id === id);
  if (!guide) notFound();
  const { previous, next, related } = navigation(guides, guide);

  return <>
    <nav aria-label="Caminho do guia">
      <a href="/admin/wiki">Wiki</a> / <a href={`/admin/wiki/${module}`}>{moduleName(module)}</a>
    </nav>
    <article>
      <h1>{guide.title}</h1>
      {/* Markdown versionado, compilado com HTML de entrada desativado. */}
      <div dangerouslySetInnerHTML={{ __html: guide.html }} />
    </article>
    {(previous || next) && <nav aria-label="Ordem de leitura">
      <ul className="wiki-cards">
        {previous && <li><a rel="prev" href={`/admin/wiki/${module}/${previous.id}`}>
          <span>Anterior</span><strong>{previous.title}</strong>
        </a></li>}
        {next && <li><a rel="next" href={`/admin/wiki/${module}/${next.id}`}>
          <span>Próximo</span><strong>{next.title}</strong>
        </a></li>}
      </ul>
    </nav>}
    {related.length > 0 && <section>
      <h2>Assuntos relacionados</h2>
      <Guides guides={related} />
    </section>}
  </>;
}
