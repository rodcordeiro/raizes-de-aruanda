"use client";

import { useEffect, useRef } from "react";

export const DISCARD_MESSAGE = "Descartar as alterações não salvas?";

/**
 * Avisa antes de perder alterações. Links normais usam a confirmação nativa; a saída por Server
 * Action exige confirmação própria. Marque `current` como verdadeiro antes de sair de propósito.
 */
export function useDiscardGuard(dirty: boolean) {
  const leaving = useRef(false);
  useEffect(() => {
    if (!dirty) return;
    function beforeUnload(event: BeforeUnloadEvent) {
      if (leaving.current) return;
      event.preventDefault();
      event.returnValue = "";
    }
    function logout(event: SubmitEvent) {
      if (!(event.target instanceof HTMLFormElement) || !event.target.closest(".admin-header")) return;
      if (window.confirm(DISCARD_MESSAGE)) leaving.current = true;
      else {
        event.preventDefault();
        event.stopPropagation();
      }
    }
    window.addEventListener("beforeunload", beforeUnload);
    document.addEventListener("submit", logout, true);
    return () => {
      window.removeEventListener("beforeunload", beforeUnload);
      document.removeEventListener("submit", logout, true);
    };
  }, [dirty]);
  return leaving;
}
