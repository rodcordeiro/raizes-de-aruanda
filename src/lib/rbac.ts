import "server-only";
import { redirect } from "next/navigation";
import { apiFetch, readError } from "@/lib/api";
import { getSession, sessionRecoveryPath } from "@/lib/session";
import { rbacStatus } from "@/lib/rbac-access";

export type Role = { id: number; slug: string; name: string; version: number; userCount: number };
export type Permission = { id: number; slug: string };
export type RoleDetail = Role & { catalogVersion: number; permissions: Permission[] };

/** Shared by pages and actions. Credentials never leave this module. */
export async function rbacRequest(path: string, init: RequestInit = {}) {
  const session = await getSession();
  if (!session || session.expired) redirect(await sessionRecoveryPath());
  if (rbacStatus(session) !== 200) {
    return Response.json({ message: "Acesso negado." }, { status: 403 });
  }
  const response = await apiFetch(path === "/users" ? "/api/v1/users" : "/api/v1/rbac" + path, { ...init, token: session.token, redirect: "error" });
  if (response.status === 401) redirect(await sessionRecoveryPath());
  return response;
}

/** Return a safe error for an unavailable service and preserve HTTP status codes. */
export async function readRbac<T>(path: string) {
  try {
    const response = await rbacRequest(path);
    if (!response.ok) return { ok: false as const, status: response.status, message: await readError(response) };
    return { ok: true as const, data: (await response.json()) as T };
  } catch (error) {
    if (!(error instanceof TypeError || error instanceof SyntaxError)) throw error;
    return { ok: false as const, status: 503, message: "Não foi possível consultar a API. Tente novamente." };
  }
}

export const listRoles = () => readRbac<Role[]>("/roles");
export const listPermissions = () => readRbac<Permission[]>("/permissions");
export const getRole = (id: number) => readRbac<RoleDetail>("/roles/" + id);
