"use server";

import { revalidatePath } from "next/cache";
import { validPermission } from "@/lib/permission-catalog";
import { listPermissions } from "@/lib/rbac";
import { mutateRbac } from "@/lib/rbac-mutation";

/** PUT returns the same response for a new or existing slug. */
export async function registerPermission(_previous: { error: string; notice: string }, form: FormData) {
  const slug = String(form.get("slug") ?? "").trim();
  if (!validPermission(slug)) return { error: "Use o formato recurso:acao, sem espaços, acentos ou curingas.", notice: "" };
  const current = await listPermissions();
  if (!current.ok) return { error: current.message, notice: "" };
  if (current.data.some(permission => permission.slug === slug)) {
    revalidatePath("/admin/permissoes");
    return { error: "", notice: "A permissão " + slug + " já existe. Nenhuma alteração realizada." };
  }
  const response = await mutateRbac("/permissions", "PUT", { slug });
  if (!response.ok) return { error: response.error, notice: "" };
  revalidatePath("/admin/permissoes");
  revalidatePath("/admin/roles", "layout");
  return { error: "", notice: "Permissão disponível no catálogo: " + slug + "." };
}
