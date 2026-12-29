"use server";
import { apiFetch, readError, getLines, getXire } from "@/lib/api";
import { getSession } from "@/lib/session";
import { can } from "@/lib/permissions";
import { reconcileXire } from "@/lib/xire";
import type { XireSnapshot } from "@/lib/types";

export async function loadXire() {
  const session = await getSession();
  if (!session || session.expired || !("token" in session) || !can(session.permissions,"linha:update")) throw new Error("Acesso negado.");
  const [lines,snapshot] = await Promise.all([getLines(),getXire(session.token)]);
  return { lines, snapshot: reconcileXire(lines,snapshot) };
}

export async function saveXire(data: XireSnapshot) {
  const session = await getSession();
  if (session?.expired && session.unavailable) return { error:"Não foi possível confirmar seu acesso. Tente novamente em instantes." };
  if (!session || session.expired || !("token" in session) || !can(session.permissions,"linha:update")) return { error:"Acesso negado." };
  try {
    const response = await apiFetch("/api/v1/lines/xire",{token:session.token,method:"PUT",body:JSON.stringify(data)});
    if (!response.ok) return {error:response.status === 409 ? "A sequência foi alterada. Recarregue antes de salvar." : await readError(response)};
    return {snapshot: await response.json() as XireSnapshot};
  } catch { return {error:"Não foi possível salvar a sequência."}; }
}
