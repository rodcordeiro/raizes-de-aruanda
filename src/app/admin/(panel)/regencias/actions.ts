"use server";

import { apiFetch, readRegencia } from "@/lib/api";
import { getSession } from "@/lib/session";
import type { Regencia } from "@/lib/types";

type Change =
  | { action: "create"; ano: number; lineIds: number[] }
  | { action: "update"; id: number; version: number; lineIds: number[] }
  | { action: "delete"; id: number; version: number };

type Result = { error: string } | { saved: Regencia | null };

function positive(value: number) {
  return Number.isSafeInteger(value) && value > 0;
}

/** Valida também chamadas diretas, sem confiar nos controles visíveis. */
export async function changeRegencia(change: Change): Promise<Result> {
  const invalid = "Confira o ano e selecione ao menos um Orixá, sem repetições.";
  const expired = "Sessão expirada. Entre novamente antes de continuar.";
  const denied = "Acesso negado. Confira suas permissões.";
  try {
    const session = await getSession();
    if (session?.expired && session.unavailable) return { error: "Não foi possível confirmar seu acesso. A alteração não foi enviada. Tente novamente em instantes." };
    if (!session || session.expired) return { error: expired };
    if (!change || !["create", "update", "delete"].includes(change.action)) return { error: invalid };
    if (session.permissionsAvailable === false || !session.permissions.includes("regencia:read") ||
        !session.permissions.includes(`regencia:${change.action}`)) return { error: denied };

    if (change.action === "create" ? !positive(change.ano) : !positive(change.id) || !positive(change.version)) {
      return { error: invalid };
    }
    if (change.action !== "delete") {
      const { lineIds } = change;
      if (!Array.isArray(lineIds) || !lineIds.length || !lineIds.every(positive) ||
          new Set(lineIds).size !== lineIds.length) return { error: invalid };
    }

    const path = "/api/v1/regencias";
    const token = session.token;
    const response = change.action === "create"
      ? await apiFetch(path, { method: "POST", token, body: JSON.stringify({ ano: change.ano, lineIds: change.lineIds }) })
      : change.action === "update"
        ? await apiFetch(`${path}/${change.id}`, { method: "PUT", token,
          body: JSON.stringify({ version: change.version, lineIds: change.lineIds }) })
        : await apiFetch(`${path}/${change.id}?version=${change.version}`, { method: "DELETE", token });

    switch (response.status) {
      case 400: return { error: invalid };
      case 401: return { error: expired };
      case 403: return { error: denied };
      case 404: return { error: "A regência não existe mais. Volte ao histórico para consultar os registros." };
      case 409: return { error: change.action === "create"
        ? "Este ano já foi cadastrado. Consulte o histórico ou escolha outro ano."
        : "Outra pessoa alterou a regência. Recarregue para ver a versão atual." };
      case 429: return { error: "Muitas tentativas. Aguarde antes de tentar novamente." };
    }
    if (change.action === "delete" && response.status === 204) return { saved: null };
    if (change.action !== "delete" && response.status === (change.action === "create" ? 201 : 200)) {
      const saved = await readRegencia(response, change.action === "update" ? change.id : undefined);
      if (change.action === "create" && saved.ano !== change.ano) return { error: "Ano inesperado. Consulte o histórico." };
      return { saved };
    }
  } catch {
    // A conexão pode cair após a gravação. Nunca repetir a escrita automaticamente.
  }
  return { error: "Não foi possível confirmar a operação. Confira o histórico antes de tentar novamente." };
}
