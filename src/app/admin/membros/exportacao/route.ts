import { apiFetch } from "@/lib/api";
import { memberAllowed } from "@/lib/member-access";
import { civilToday, MEMBER_STATUS_LABELS } from "@/lib/members";
import { getSession } from "@/lib/session";

const PRIVATE = { "Cache-Control": "no-store, private", "X-Content-Type-Options": "nosniff" };
const error = (message: string, status: number) => Response.json({ message }, { status, headers: PRIVATE });

/** POST keeps personal search terms out of the browser URL and requires same-origin use. */
export async function POST(request: Request) {
  const origin = request.headers.get("origin");
  const site = request.headers.get("sec-fetch-site");
  try {
    if (!origin || (site && site !== "same-origin") || new URL(origin).host !== (request.headers.get("x-forwarded-host") ?? request.headers.get("host"))) return error("Origem não autorizada.", 403);
  } catch { return error("Origem não autorizada.", 403); }
  const session = await getSession();
  if (!session || session.expired) return error(session?.unavailable ? "Acesso temporariamente indisponível. Tente novamente." : "Sua sessão terminou. Entre novamente.", session?.unavailable ? 503 : 401);
  if (!memberAllowed(session, "member:export")) return error("Você não tem permissão para exportar.", 403);
  const body = await request.json().catch(() => null);
  let path: string, mime: string, filename: string;
  if (body?.format === "csv") {
    const { q, status, hierarchyId } = body;
    if (typeof q !== "string" || q.length > 100 || typeof status !== "string" || (status && !Object.hasOwn(MEMBER_STATUS_LABELS, status)) || typeof hierarchyId !== "string" || (hierarchyId && (!/^\d+$/.test(hierarchyId) || !Number.isSafeInteger(Number(hierarchyId)) || Number(hierarchyId) < 1))) return error("Confira os filtros.", 400);
    const query = new URLSearchParams();
    if (q.trim()) query.set("q", q.trim());
    if (status) query.set("status", status);
    if (hierarchyId) query.set("hierarchyId", hierarchyId);
    path = `/api/v1/members/export.csv?${query}`;
    mime = "text/csv"; filename = `filhos-${civilToday()}.csv`;
  } else if (body?.format === "pdf" && Number.isSafeInteger(body.id) && body.id > 0) {
    path = `/api/v1/members/${body.id}/export.pdf`;
    mime = "application/pdf"; filename = `ficha-${civilToday()}.pdf`;
  } else return error("Exportação inválida.", 400);
  try {
    const response = await apiFetch(path, { token: session.token, redirect: "error", signal: AbortSignal.timeout(30_000) });
    if (!response.ok) {
      const problem = await response.json().catch(() => null);
      if (problem?.code === "member_export_too_large") return error(`A seleção excedeu o limite${Number.isSafeInteger(problem.max) && problem.max > 0 ? ` de ${problem.max} registros` : ""}. Refine os filtros e tente novamente.`, 400);
      if (problem?.code === "audit_write_failed") return error("A exportação foi impedida porque a auditoria não pôde ser registrada. Tente novamente.", 500);
      if (response.status === 401 || response.status === 403) return error("Acesso expirado ou não autorizado. Confira suas permissões.", response.status);
      if (response.status === 429) return error("Muitas tentativas. Aguarde e tente novamente.", 429);
      return error("Não foi possível exportar. Tente novamente.", response.status >= 400 && response.status <= 599 ? response.status : 502);
    }
    if (response.status !== 200 || response.headers.get("content-type")?.split(";")[0].trim().toLowerCase() !== mime || !/^attachment(?:;|$)/i.test(response.headers.get("content-disposition") ?? "") || !response.body) return error("A resposta não contém um arquivo válido. Nenhum download foi iniciado.", 502);
    return new Response(response.body, { status: 200, headers: { ...PRIVATE, "Content-Type": mime === "text/csv" ? "text/csv; charset=utf-8" : mime, "Content-Disposition": `attachment; filename="${filename}"` } });
  } catch { return error("Não foi possível receber o arquivo. Tente novamente.", 503); }
}
