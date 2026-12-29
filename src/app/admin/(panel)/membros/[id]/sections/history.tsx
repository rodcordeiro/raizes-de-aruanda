import { formatWhen } from "@/lib/format";
import { formatDate, LEAVE_LABELS, statusLabel, type Member, type MemberTransition } from "@/lib/members";
import { Section } from "./section";

function detail({ action, leaveCategory, expectedReturnOn, firstGiraOn, acceptedOn }: MemberTransition) {
  const known: Record<string, string> = {
    informar_ativo: "Situação informada em cadastro antigo", reativar: "Retorno", desligar: "Fim do período", novo_ingresso: "Novo ingresso",
  };
  return [
    known[action],
    leaveCategory && `Motivo: ${LEAVE_LABELS[leaveCategory] ?? leaveCategory}`,
    expectedReturnOn && `Previsão de retorno: ${formatDate(expectedReturnOn)}`,
    firstGiraOn && `Primeira gira: ${formatDate(firstGiraOn)}`,
    acceptedOn && `Aceitação: ${formatDate(acceptedOn)}`,
  ].filter(Boolean).join(". ") || "—";
}

/** Mudanças de situação, da mais recente para a mais antiga. Data efetiva e registro são coisas distintas. */
export function HistorySection({ member: { transitions, periods } }: { member: Member }) {
  const ordinal = new Map(periods.map(({ id }, index) => [id, `${index + 1}º período`]));
  return (
    <Section id="historico" title="Histórico da situação">
      {transitions.length ? (
        <div className="admin-table-wrap membros-table-wrap">
          <table className="admin-table membros-table" role="table">
            <thead role="rowgroup">
              <tr role="row">{["Período", "Situação", "Data efetiva", "Registrado em", "Detalhe"].map(title => <th scope="col" role="columnheader" key={title}>{title}</th>)}</tr>
            </thead>
            <tbody role="rowgroup">
              {[...transitions].reverse().map(event => (
                <tr role="row" key={event.id}>
                  <td role="cell" data-label="Período">{ordinal.get(event.periodId) ?? "—"}</td>
                  <td role="cell" data-label="Situação">{statusLabel(event.status)}</td>
                  <td role="cell" data-label="Data efetiva">{formatDate(event.effectiveOn)}</td>
                  <td role="cell" data-label="Registrado em">{formatWhen(event.registeredAt)}{event.registeredBy ? ` por ${event.registeredBy}` : ""}</td>
                  <td role="cell" data-label="Detalhe">{detail(event)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : <p>Nenhuma mudança de situação registrada.</p>}
    </Section>
  );
}
