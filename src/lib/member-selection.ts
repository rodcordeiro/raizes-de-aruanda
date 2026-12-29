import type { MemberFilters } from "@/lib/members";

const KEY = "raizes-members";
export const NO_FILTERS: MemberFilters = { q: "", status: "", hierarchyId: "", page: 1 };

/**
 * A seleção vale só nesta aba e para quem a fez. Fica fora da URL porque a busca pode conter o
 * nome de uma pessoa, e sair da conta a apaga.
 */
export function readSelection(userId: number): MemberFilters {
  try {
    const saved = JSON.parse(sessionStorage.getItem(KEY) ?? "null");
    if (saved?.userId === userId) {
      return { q: String(saved.q), status: String(saved.status), hierarchyId: String(saved.hierarchyId ?? ""), page: Number(saved.page) || 1 };
    }
  } catch {
    // Armazenamento bloqueado ou inválido: a lista abre sem filtros.
  }
  return NO_FILTERS;
}

export function saveSelection(userId: number, filters: MemberFilters) {
  try {
    sessionStorage.setItem(KEY, JSON.stringify({ userId, ...filters }));
  } catch {
    // Sem armazenamento, a lista funciona e só não lembra a seleção.
  }
}

export function forgetSelection() {
  try {
    sessionStorage.removeItem(KEY);
  } catch {
    // Nada foi guardado.
  }
}
