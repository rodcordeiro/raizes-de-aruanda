export type MemberPermission =
  | "member:read" | "member:edit" | "member:status" | "member:guides"
  | "member:export" | "member:settings" | "member:access" | "user:invite";

type Session = {
  expired: boolean;
  permissionsAvailable?: boolean;
  permissions?: string[];
} | null;

/** Filhos exige cada slug literal. Curinga, lista vazia ou permissões indisponíveis não liberam nada. */
export function memberAllowed(session: Session, ...slugs: MemberPermission[]) {
  if (!session || session.expired || session.permissionsAvailable === false) return false;
  return (["member:read", ...slugs] as string[]).every(slug => session.permissions?.includes(slug));
}
