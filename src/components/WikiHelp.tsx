"use client";

import { useId, useRef, useState } from "react";
import { loadWikiHelp } from "@/lib/wiki/help";
import styles from "./WikiHelp.module.css";

type Props = { module: string; guideId: string };
type Help = Awaited<ReturnType<typeof loadWikiHelp>>;

/** Abre a ajuda sem desmontar a tarefa nem enviar o formulário. */
export function WikiHelp({ module, guideId }: Props) {
  const title = useId();
  const trigger = useRef<HTMLButtonElement>(null);
  const panel = useRef<HTMLDialogElement>(null);
  const request = useRef(0);
  const [help, setHelp] = useState<Help | null>(null);
  const [failed, setFailed] = useState(false);

  async function open(id: string) {
    const current = ++request.current;
    setFailed(false);
    setHelp(null);
    if (!panel.current?.open) panel.current?.showModal();
    panel.current?.querySelector("button")?.focus();
    panel.current?.scrollTo(0, 0);
    try {
      const result = await loadWikiHelp(module, id);
      if (request.current === current) setHelp(result);
    } catch {
      if (request.current === current) setFailed(true);
    }
  }

  return <>
    <button type="button" ref={trigger} className={styles.button} aria-haspopup="dialog"
      onClick={() => open(guideId)}>Ajuda</button>
    <dialog ref={panel} aria-labelledby={title} className={styles.panel} onClose={() => {
      ++request.current;
      setHelp(null);
      trigger.current?.focus();
    }}>
      <div className={styles.bar}>
        <strong id={title}>Ajuda da Wiki</strong>
        <button type="button" className={styles.button} onClick={() => panel.current?.close()}>Fechar</button>
      </div>
      <div aria-live="polite" className={styles.content}>
        {failed ? <p>Não foi possível carregar a ajuda. Feche e tente novamente.</p>
          : !help ? <p>Buscando ajuda…</p> : <>
            <h2>{help.title}</h2>
            {help.html ? <article dangerouslySetInnerHTML={{ __html: help.html }} onClick={event => {
              const link = (event.target as Element).closest("a");
              if (link) {
                event.preventDefault();
                window.open(link.href, "_blank", "noopener,noreferrer");
              }
            }} /> :
              <p>Não há um guia disponível para esta tarefa.</p>}
            {help.html && help.items.length > 0 && <h3>Assuntos relacionados</h3>}
            {help.items.map(item => <button key={item.id} type="button" className={styles.button}
                onClick={() => open(item.id)}>{item.title}</button>)}

          </>}
      </div>
    </dialog>
  </>;
}
