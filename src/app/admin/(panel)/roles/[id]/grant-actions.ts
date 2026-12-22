"use server";

import { revalidatePath } from "next/cache";
import { getRole, listPermissions, rbacRequest, type Permission } from "@/lib/rbac";
import { mutationMessage } from "@/lib/rbac-validation";
import { validId } from "@/lib/rbac-users";

/** Send one versioned replacement. A conflict only triggers reads for comparison. */
export async function replaceGrants(id: number, version: number, catalogVersion: number, permissionIds: number[]) {
  if (![id, version, catalogVersion].every(validId) || !Array.isArray(permissionIds) ||
      !permissionIds.every(validId) || new Set(permissionIds).size !== permissionIds.length) {
    return { error: "Seleção ou versão inválida. Recarregue a página." };
  }
  try {
    const response = await rbacRequest("/roles/" + id + "/permissions", {
      method: "PUT",
      body: JSON.stringify({ version, catalogVersion, permissionIds }),
    });
    const body = await response.json().catch(() => null);
    if (response.ok) {
      if (body?.id !== id || !validId(body.version) || !Array.isArray(body.permissions)) {
        return { error: mutationMessage(503) };
      }
      revalidatePath("/admin/roles/" + id);
      return { saved: { version: Number(body.version), permissions: body.permissions as Permission[] } };
    }
    if (response.status === 409 && ["RBAC_VERSION_CONFLICT", "RBAC_CATALOG_CONFLICT"].includes(body?.code)) {
      const [current, catalog] = await Promise.all([getRole(id), listPermissions()]);
      return {
        error: "A role ou o catálogo mudou. Suas escolhas foram preservadas. Recarregue antes de editar novamente.",
        conflict: true,
        remote: current.ok && catalog.ok ? { role: current.data, catalog: catalog.data } : undefined,
      };
    }
    if (body?.code === "RBAC_WILDCARD_UNRESOLVED") return { error: "Há um curinga sem ações correspondentes. Consulte a administração." };
    return { error: mutationMessage(response.status, body?.code) };
  } catch (error) {
    if (!(error instanceof TypeError)) throw error;
    return { error: mutationMessage(503) };
  }
}
