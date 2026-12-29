import type { WikiGuide } from "@/lib/wiki/index";

const names: Record<string, string> = {
  "primeiros-passos": "Primeiros passos",
  xire: "Xirê",
  regencias: "Regência do Ano",
  membros: "Filhos",
  auditoria: "Auditoria",
  catalogo: "Catálogo",
};

/** Nome de exibição do módulo. */
export function moduleName(slug: string) {
  return Object.hasOwn(names, slug) ? names[slug] : slug.replaceAll("-", " ").replace(/^./, c => c.toUpperCase());
}

/** Lista apenas guias já filtrados no servidor. */
export function Guides({ guides }: { guides: WikiGuide[] }) {
  return <ul className="wiki-cards">
    {guides.map(guide => <li key={guide.id}>
      <a href={`/admin/wiki/${guide.module}/${guide.id}`}>
        <strong>{guide.title}</strong>
        <span>{guide.description}</span>
      </a>
    </li>)}
  </ul>;
}
