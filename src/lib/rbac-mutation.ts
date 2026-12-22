import "server-only";
import { rbacRequest } from "@/lib/rbac";
import { mutationMessage } from "@/lib/rbac-validation";

/** Authorize each mutation server-side and forward only known error fields. */
export async function mutateRbac(path: string, method: "POST" | "PUT" | "PATCH" | "DELETE", data?: unknown) {
  try {
    const response = await rbacRequest(path, { method, body: JSON.stringify(data) });
    if (response.ok) return { ok: true as const, status: response.status };
    const problem = await response.json().catch(() => null);
    const code = typeof problem?.code === "string" ? problem.code : undefined;
    const count = Number.isSafeInteger(problem?.userCount) ? problem.userCount : undefined;
    return { ok: false as const, status: response.status, code, error: mutationMessage(response.status, code, count) };
  } catch (error) {
    if (!(error instanceof TypeError)) throw error;
    return { ok: false as const, status: 503, code: undefined, error: mutationMessage(503) };
  }
}
