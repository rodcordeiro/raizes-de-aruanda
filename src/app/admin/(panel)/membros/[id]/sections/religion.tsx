import { formatDate, type Member, type MemberOption } from "@/lib/members";
import { Facts, Section } from "./section";

const list = (items: MemberOption[]) => items.map(({ name }) => name).join(", ");

export function ReligionSection({ member }: { member: Member }) {
  const functions = (kind: string) => list(member.functions.filter(item => item.kind === kind)) || "Nenhum registro";
  return (
    <Section id="religiao" title="Religião e funções">
      <Facts items={[
        ["Coroa", list(member.coroa)],
        ["Ajuntó", list(member.ajunto)],
        ["Hierarquia", member.hierarchy?.name],
        ["Funções ritualísticas", functions("ritual")],
        ["Cargos administrativos", functions("administrative")],
        ["Data de ingresso", member.joinedOn && formatDate(member.joinedOn)],
      ]} />
    </Section>
  );
}
