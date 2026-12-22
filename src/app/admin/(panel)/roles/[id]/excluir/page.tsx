import { notFound } from "next/navigation";
import { WikiHelp } from "@/components/WikiHelp";
import { getRole } from "@/lib/rbac";
import { RoleForm } from "../../role-form";

export default async function RolePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!/^[1-9]\d*$/.test(id) || !Number.isSafeInteger(Number(id))) notFound();
  const result = await getRole(Number(id));
  if (!result.ok) return <p className="admin-alert admin-alert--error" role="alert">{result.message}</p>;
  const role = result.data;
  return (
    <>
      <h1 className="admin-page-title">Excluir role</h1>
      <WikiHelp module="roles" guideId="roles-gerenciar" />
      <p>{role.name} · Usuários vinculados: {role.userCount}</p>
      {role.userCount > 0 ? (
        <>
          <p role="alert">Não é possível excluir uma role em uso. Revise os vínculos antes de continuar.</p>
          <a href="/admin/roles">Voltar às roles</a>
        </>
      ) : <RoleForm id={role.id} name={role.name} slug={role.slug} remove />}
    </>
  );
}
