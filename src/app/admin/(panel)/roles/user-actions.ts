"use server";

import { revalidatePath } from "next/cache";
import { readRbac } from "@/lib/rbac";
import { mutateRbac } from "@/lib/rbac-mutation";
import { searchUsers, validId, type UserOption, type Authorization } from "@/lib/rbac-users";
import { mutationMessage } from "@/lib/rbac-validation";

/** Query the unpaginated directory only after the administrator searches. */
export async function lookupUsers(term: string) {
  if (typeof term !== "string" || !term.trim() || term.length > 100) return { error: "Informe um nome ou usuário." };
  const result = await readRbac<UserOption[]>("/users");
  if (!result.ok) return { error: mutationMessage(result.status) };
  return { users: searchUsers(result.data, term) };
}

/** Retrieve effective access directly from the server. */
export async function userAccess(id: number) {
  if (!validId(id)) return { error: "Usuário inválido." };
  const result = await readRbac<Authorization>("/users/" + id + "/authorization");
  if (!result.ok) return { error: mutationMessage(result.status) };
  return { data: { roles: result.data.roles, permissions: result.data.permissions } };
}

/** Each assignment is independent. A failed mutation preserves the previous view. */
export async function changeUserRole(id: number, roleId: number, assign: boolean) {
  if (!validId(id) || !validId(roleId) || typeof assign !== "boolean") return { error: "Vínculo inválido." };
  const result = await mutateRbac("/users/" + id + "/roles/" + roleId, assign ? "PUT" : "DELETE");
  if (!result.ok) return { error: result.error };
  revalidatePath("/admin/roles");
  const updated = await userAccess(id);
  if (!updated.data) return { stale: true, error: "Vínculo salvo. Consulte o usuário novamente para atualizar os acessos." };
  return { data: updated.data };
}
