import type { Line, XireSnapshot } from "@/lib/types";
import { sameName } from "@/lib/format";

export function isOrixa(line: Line) {
  return sameName(line.categoria?.nome ?? "", "Orixá");
}

export function orderedXire(lines: Line[]) {
  if (!Array.isArray(lines) || lines.some(line => line.ordem_xire !== null &&
      (!Number.isSafeInteger(line.ordem_xire) || line.ordem_xire <= 0 || !isOrixa(line)))) {
    throw new Error("Contrato do Xirê inválido.");
  }
  const ordered = lines.filter(line => isOrixa(line) && line.ordem_xire !== null)
    .sort((a,b) => a.ordem_xire! - b.ordem_xire!);
  if (ordered.some((line,i) => line.ordem_xire !== i+1)) throw new Error("Sequência inconsistente.");
  return ordered;
}

export function reconcileXire(lines: Line[], snapshot: XireSnapshot) {
  const ids = orderedXire(lines).map(line => line.id);
  if (ids.length !== snapshot.lineIds.length || ids.some((id,i) => id !== snapshot.lineIds[i])) {
    throw new Error("Catálogo alterado. Recarregue antes de editar.");
  }
  return snapshot;
}
