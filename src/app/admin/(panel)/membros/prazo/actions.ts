"use server";

import { getMemberSettings, isId, putMemberSettings } from "@/lib/member-api";

/** Grava o prazo. A chave identifica este conteúdo, para uma repetição não gravar duas vezes. */
export async function saveSettings(returnWaitMonths: number, revision: number, idempotencyKey: string) {
  if (!Number.isSafeInteger(returnWaitMonths) || returnWaitMonths < 0 || !isId(revision)) {
    return { ok: false as const, kind: "invalid" as const, message: "Informe um número inteiro de meses, a partir de 0." };
  }
  return putMemberSettings({ returnWaitMonths, revision }, String(idempotencyKey));
}

/** Relê o prazo sem sair da página, para manter o que foi digitado. */
export async function reloadSettings() {
  return getMemberSettings();
}
