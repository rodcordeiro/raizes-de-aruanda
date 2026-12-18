"use server";

import { getVisibleGuides } from "./visibility";

/** Consulta novamente a sessão a cada abertura ou troca de guia. */
export async function loadWikiHelp(module: string, guideId: string) {
  const guides = (await getVisibleGuides()).filter(g => g.module === module);
  const guide = guides.find(g => g.id === guideId);
  if (guide) return { title: guide.title, html: guide.html, items: [] };

  return {
    title: "Guias do módulo",
    html: "",
    items: guides.map(({ id, title }) => ({ id, title })),
  };
}
