"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { mutateRbac } from "@/lib/rbac-mutation";
import { validRole } from "@/lib/rbac-validation";

/** Handle only role metadata and explicitly confirmed deletion. */
export async function submitRole(id: number | null, version: number | null, remove: boolean, _state: { error: string }, form: FormData) {
  if (id !== null && (!Number.isSafeInteger(id) || id < 1)) return { error: "Role inválida." };
  if (id !== null && !remove && (!Number.isSafeInteger(version) || Number(version) < 1)) return { error: "Versão inválida. Recarregue a página." };
  const slug = String(form.get("slug") ?? "").trim();
  const name = String(form.get("name") ?? "").trim();
  if (remove && (!id || form.get("confirm") !== "sim")) return { error: "Confirme a exclusão." };
  if (!remove && !validRole(slug, name)) return { error: "Revise o nome e o slug." };
  const result = await mutateRbac(id ? "/roles/" + id : "/roles", remove ? "DELETE" : id ? "PATCH" : "POST",
    remove ? undefined : id ? { slug, name, version } : { slug, name });
  if (!result.ok) return { error: result.error };
  revalidatePath("/admin/roles", "layout");
  redirect("/admin/roles?ok=" + (remove ? "deleted" : "saved"));
}
