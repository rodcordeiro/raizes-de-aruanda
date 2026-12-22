import { WikiHelp } from "@/components/WikiHelp";
import { listPermissions } from "@/lib/rbac";
import { PermissionCatalog } from "./permission-catalog";

export default async function PermissionsPage() {
  const result = await listPermissions();
  return (
    <>
      <div className="admin-page-head">
        <div>
          <h1 className="admin-page-title">Permissões</h1>
          <WikiHelp module="permissoes" guideId="permissoes-cadastrar" />
          <p className="admin-page-lead">Consulte ações por recurso ou cadastre uma permissão.</p>
        </div>
      </div>
      {result.ok ? <PermissionCatalog items={result.data} /> : (
        <p role="alert" className="admin-alert admin-alert--error">{result.message}</p>
      )}
    </>
  );
}
