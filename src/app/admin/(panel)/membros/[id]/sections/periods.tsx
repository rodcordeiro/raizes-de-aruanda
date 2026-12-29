import { formatDate, type Member } from "@/lib/members";
import { Section } from "./section";

export function PeriodsSection({ member }: { member: Member }) {
  return (
    <Section id="periodos" title="Períodos na Casa">
      {member.periods.length ? (
        <ol className="membros-periods">
          {member.periods.map(({ id, startedOn, endedOn }) => (
            <li key={id}>
              {startedOn ? `Desde ${formatDate(startedOn)}` : "Início não informado"}
              {endedOn ? `, encerrado em ${formatDate(endedOn)}.` : ", em andamento."}
            </li>
          ))}
        </ol>
      ) : <p>Nenhum período registrado.</p>}
    </Section>
  );
}
