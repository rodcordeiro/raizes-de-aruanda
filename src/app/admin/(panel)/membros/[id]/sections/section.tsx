/** Moldura comum das seções da ficha. */
export function Section({ id, title, children }: { id: string; title: string; children: React.ReactNode }) {
  return (
    <section className="membros-section" aria-labelledby={`secao-${id}`}>
      <h2 id={`secao-${id}`}>{title}</h2>
      {children}
    </section>
  );
}

/** Pares de rótulo e valor. Vazio aparece por extenso, para não parecer falha de carregamento. */
export function Facts({ items }: { items: [label: string, value: React.ReactNode][] }) {
  return (
    <dl className="membros-facts">
      {items.map(([label, value]) => (
        <div key={label}>
          <dt>{label}</dt>
          <dd>{value || "Não informado"}</dd>
        </div>
      ))}
    </dl>
  );
}
