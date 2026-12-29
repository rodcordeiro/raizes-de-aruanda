import type { MemberGuide } from "@/lib/members";
import { Section } from "./section";

/** Só é montada quando a API devolveu os guias a quem pode consultá-los. */
export function GuidesSection({ guides }: { guides: MemberGuide[] }) {
  return (
    <Section id="guias" title="Guias">
      <p className="admin-hint">Visível só para quem tem permissão de consultar guias.</p>
      {guides.length ? (
        <div className="admin-table-wrap">
          <table className="admin-table membros-guides">
            <thead><tr><th scope="col">Nome do guia</th><th scope="col">Linha</th></tr></thead>
            <tbody>{guides.map(({ name, line }) => <tr key={`${line.id} ${name}`}><td>{name}</td><td>{line.name}</td></tr>)}</tbody>
          </table>
        </div>
      ) : <p>Nenhum guia registrado.</p>}
    </Section>
  );
}
