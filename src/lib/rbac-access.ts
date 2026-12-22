type Session = {
  expired: boolean;
  permissionsAvailable?: boolean;
  permissions?: string[];
} | null;

/** RBAC requires a literal grant, even when the catalog allows a fallback. */
export function rbacStatus(session: Session) {
  if (!session || session.expired) return 401;
  return session.permissionsAvailable !== false && session.permissions?.includes("role:assign") ? 200 : 403;
}

/** Keep navigation aligned with server-side access checks. */
export function rbacLinks(session: Session) {
  return rbacStatus(session) === 200
    ? [{ href: "/admin/roles", label: "Roles" }, { href: "/admin/permissoes", label: "Permissões" }]
    : [];
}
