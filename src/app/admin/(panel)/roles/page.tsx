import { UserPanel } from "./user-panel";
import { WikiHelp } from "@/components/WikiHelp";
import { listRoles } from "@/lib/rbac";
import { RoleForm } from "./role-form";

export default async function RolesPage({ searchParams }: { searchParams: Promise<{ ok?: string }> }) {
  const result = await listRoles();
  if (!result.ok) return <p className="admin-alert admin-alert--error" role="alert">{result.message}</p>;
  const { ok } = await searchParams;
  return (
    <>
      <div className="admin-page-head">
        <div>
          <h1 className="admin-page-title">Roles</h1>
          <WikiHelp module="roles" guideId="roles-gerenciar" />
          <p className="admin-page-lead">Organize as permissões de acesso por função.</p>
        </div>
      </div>
      {(ok === "saved" || ok === "deleted") && <p role="status">{ok === "saved" ? "Role salva." : "Role excluída."}</p>}
      <details>
        <summary>Nova role</summary>
        <RoleForm />
      </details>
      {!result.data.length ? <p className="admin-empty">Nenhuma role cadastrada.</p> : (
        <div className="admin-table-wrap">
          <table className="admin-table">
            <thead><tr>
              <th scope="col">Nome</th><th scope="col">Slug</th>
              <th scope="col">Usuários</th><th scope="col">Ações</th>
            </tr></thead>
            <tbody>
              {result.data.map(role => (
                <tr key={role.id}>
                  <th scope="row">{role.name}</th><td>{role.slug}</td><td>{role.userCount}</td>
                  <td className="admin-table__actions">
                    <div className="admin-actions">
                      <a className="admin-btn admin-btn--ghost" href={"/admin/roles/" + role.id} aria-label={"Editar " + role.name}>Editar</a>
                      <a className="admin-btn admin-btn--danger" href={"/admin/roles/" + role.id + "/excluir"} aria-label={"Excluir " + role.name}>Excluir</a>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <UserPanel roles={result.data.map(({ id, name, slug }) => ({ id, name, slug }))} help={<WikiHelp module="roles" guideId="roles-usuarios" />} />
    </>
  );
}
