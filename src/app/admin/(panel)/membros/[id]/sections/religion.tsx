import { formatDate, type Member } from "@/lib/members";
import { Facts, Section } from "./section";

export function ReligionSection({ member }: { member: Member }) {
  return (
    <Section id="religiao" title="Religião e funções">
      <Facts items={[["Data de ingresso", member.joinedOn && formatDate(member.joinedOn)]]} />
    </Section>
  );
}
