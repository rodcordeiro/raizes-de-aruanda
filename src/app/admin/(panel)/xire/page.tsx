import { WikiHelp } from "@/components/WikiHelp";
import { loadXire } from "./actions";
import { XireEditor } from "@/components/admin/xire-editor";

export default async function XireAdminPage() {
  try {
    const data = await loadXire();
    return <><div className="admin-page-head"><h1 className="admin-page-title">Xirê da Casa</h1>
          <WikiHelp module="xire" guideId="xire-editar" /></div><XireEditor {...data}/></>;
  } catch {
    return <p role="alert" className="admin-alert admin-alert--error">Não foi possível carregar o Xirê ou acesso negado. <a href="/admin/xire">Recarregar</a></p>;
  }
}
