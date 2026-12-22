import { rbacStatus } from '@/lib/rbac-access';
import "server-only";
import { redirect } from "next/navigation";
import { can } from "@/lib/permissions";
import { getSession, sessionRecoveryPath } from "@/lib/session";
import { wikiGuides } from "./index";

/** Resolve a visibilidade pela sessão atual, inclusive para APIs legadas. */
export async function getVisibleGuides() {
  const session = await getSession();
  if (!session || session.expired) redirect(await sessionRecoveryPath());

  const { permissions, permissionsAvailable } = session;
  const unrestricted = permissionsAvailable === false ||
    (permissionsAvailable === undefined && permissions.length === 0);

  return wikiGuides.filter(guide =>
    guide.permissions.includes("role:assign") ? rbacStatus(session) === 200 && guide.permissions.every(slug => can(permissions, slug)) : unrestricted || guide.permissions.length === 0 ||
    (permissions.length > 0 && guide.permissions.every(slug => can(permissions, slug)))
  ).sort((a, b) => a.order - b.order || a.title.localeCompare(b.title, "pt-BR"));
}
