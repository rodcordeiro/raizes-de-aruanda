import { notFound } from "next/navigation";
import { getVisibleGuides } from "@/lib/wiki/visibility";
import { Guides, moduleName } from "../Guides";

export default async function WikiModule({ params }: { params: Promise<{ module: string }> }) {
  const { module } = await params;
  const guides = (await getVisibleGuides()).filter(g => g.module === module);
  if (!guides.length) notFound();

  return <>
    <a href="/admin/wiki">Wiki</a>
    <h1>{moduleName(module)}</h1>
    <Guides guides={guides} />
  </>;
}
