"use client";

import { useRef } from "react";

export type TabItem<T extends string> = { id: T; label: string; panel: React.ReactNode };

/**
 * Abas com as teclas do padrão ARIA: setas, Home e End. Os painéis ficam sempre na página e o
 * inativo só é ocultado, para um formulário não perder o que foi digitado.
 */
export function Tabs<T extends string>({ label, items, active, onChange }: {
  label: string;
  items: TabItem<T>[];
  active: T;
  onChange: (id: T) => void;
}) {
  const list = useRef<HTMLDivElement>(null);
  const move = (event: React.KeyboardEvent) => {
    const current = items.findIndex(item => item.id === active);
    const next = { ArrowRight: current + 1, ArrowLeft: current - 1, Home: 0, End: items.length - 1 }[event.key];
    if (next === undefined) return;
    event.preventDefault();
    const { id } = items[(next + items.length) % items.length];
    onChange(id);
    list.current?.querySelector<HTMLElement>(`#aba-${id}`)?.focus();
  };
  return (
    <>
      <div className="admin-tabs" role="tablist" aria-label={label} ref={list} onKeyDown={move}>
        {items.map(({ id, label: text }) => (
          <button className="admin-tab" type="button" role="tab" key={id} id={`aba-${id}`} aria-controls={`painel-${id}`}
            aria-selected={id === active} tabIndex={id === active ? 0 : -1} onClick={() => onChange(id)}>{text}</button>
        ))}
      </div>
      {items.map(({ id, panel }) => (
        <div role="tabpanel" key={id} id={`painel-${id}`} aria-labelledby={`aba-${id}`} hidden={id !== active}>{panel}</div>
      ))}
    </>
  );
}
