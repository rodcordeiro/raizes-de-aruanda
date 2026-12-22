import { notFound } from "next/navigation";
import { WikiHelp } from "@/components/WikiHelp";
import { getRole } from "@/lib/rbac";
import { RoleForm } from "../role-form";

export default async function RolePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!/^[1-9]\d*$/.test(id) || !Number.isSafeInteger(Number(id))) notFound();
  const result = await getRole(Number(id));
  if (!result.ok) return <p className="admin-alert admin-alert--error" role="alert">{result.message}</p>;
  const role = result.data;
  return (
    <>
      <h1 className="admin-page-title">Editar role</h1>
      <WikiHelp module="roles" guideId="roles-gerenciar" />
      <p>{role.name} · Usuários vinculados: {role.userCount}</p>
      <RoleForm id={role.id} name={role.name} slug={role.slug} />
    </>
  );
}
