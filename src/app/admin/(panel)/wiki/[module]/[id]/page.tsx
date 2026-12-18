import { notFound } from "next/navigation";
import { getVisibleGuides } from "@/lib/wiki/visibility";
import { moduleName } from "../../Guides";

export default async function WikiArticle({ params }: { params: Promise<{ module: string; id: string }> }) {
  const { module, id } = await params;
  const guides = await getVisibleGuides();
  const guide = guides.find(g => g.module === module && g.id === id);
  if (!guide) notFound();

  return <>
    <nav aria-label="Caminho do guia">
      <a href="/admin/wiki">Wiki</a> / <a href={`/admin/wiki/${module}`}>{moduleName(module)}</a>
    </nav>
    <article>
      <h1>{guide.title}</h1>
      {/* Markdown versionado, compilado com HTML de entrada desativado. */}
      <div dangerouslySetInnerHTML={{ __html: guide.html }} />
    </article>
  </>;
}
