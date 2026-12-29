"use client";

import { useEffect, useId, useRef } from "react";

/**
 * Confirmação com título e consequência anunciados. O `dialog` nativo contém o foco e o devolve ao
 * acionador. Durante o envio (`pending`), Esc e os botões ficam sem efeito.
 */
export function ConfirmDialog({ open, title, children, confirmLabel, pending = false, error, onConfirm, onClose }: {
  open: boolean;
  title: string;
  children: React.ReactNode;
  confirmLabel: string;
  pending?: boolean;
  error?: string;
  onConfirm: () => void;
  onClose: () => void;
}) {
  const id = useId();
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    if (open) dialog.current?.showModal();
    else dialog.current?.close();
  }, [open]);

  return (
    <dialog ref={dialog} className="admin-dialog" aria-labelledby={`${id}-title`} aria-describedby={`${id}-text`}
      onCancel={event => { if (pending) event.preventDefault(); }}
      // O evento chega depois: se o modal já reabriu, ele se refere à vez anterior.
      onClose={() => { if (open && !dialog.current?.open) onClose(); }}>
      <div className="admin-dialog__body">
        <h2 className="admin-dialog__title" id={`${id}-title`}>{title}</h2>
        <div className="admin-dialog__text" id={`${id}-text`}>{children}</div>
        {error ? <p className="admin-alert admin-alert--error" role="alert">{error}</p> : null}
        <p className="visually-hidden" role="status">{pending ? "Enviando…" : ""}</p>
        <div className="admin-dialog__actions">
          <button type="button" className="admin-btn admin-btn--ghost" disabled={pending} onClick={onClose}>Cancelar</button>
          <button type="button" className="admin-btn" disabled={pending} onClick={onConfirm}>{confirmLabel}</button>
        </div>
      </div>
    </dialog>
  );
}
