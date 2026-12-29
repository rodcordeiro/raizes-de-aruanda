import { formatDate, statusLabel, type Member } from "@/lib/members";
import { Facts, Section } from "./section";

export function StatusSection({ member }: { member: Member }) {
  return (
    <Section id="situacao" title="Situação">
      <Facts items={[["Situação atual", statusLabel(member.status)]]} />
      {member.returnEligibility ? (
        <p>{member.returnEligibility.eligibleOn === null ? "A data de retorno ainda não pode ser calculada."
          : `Retorno possível ${member.returnEligibility.eligible ? "desde" : "a partir de"} ${formatDate(member.returnEligibility.eligibleOn)}. Ninguém é reativado sozinho.`}</p>
      ) : null}
      {member.status === null ? (
        <p className="admin-hint">
          Este cadastro é anterior ao controle de situação. Ele não está ativo nem inativo até que a Casa informe a situação.
        </p>
      ) : null}
    </Section>
  );
}
