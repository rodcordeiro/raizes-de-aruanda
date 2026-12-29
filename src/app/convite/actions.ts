"use server";

import { apiFetch } from "@/lib/api";

/** Não repete consumo, não devolve dados de identidade, nem cria sessão. */
export async function acceptInvitation(code: string, password: string) {
  if (typeof code !== "string" || !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(code)) return "invalid" as const;
  if (typeof password !== "string" || !password.trim() || password.length > 1024) return "password" as const;
  try {
    const result = await apiFetch("/api/v1/auth/invitations/accept", { method: "POST", body: JSON.stringify({ code, password }), redirect: "error", signal: AbortSignal.timeout(8000) });
    if (result.status === 204) return "success" as const;
    const problem = await result.json().catch(() => null);
    if (result.status === 404) return "invalid" as const;
    if (result.status === 400) return "password" as const;
    if (result.status === 429 || (problem?.code && ["audit_write_failed", "access_pending", "invitation_unavailable", "invitation_not_configured"].includes(problem.code))) return "retry" as const;
    return "uncertain" as const;
  } catch { return "uncertain" as const; }
}
