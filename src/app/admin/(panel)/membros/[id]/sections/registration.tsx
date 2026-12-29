import { formatAge, formatDate, formatPhone, type Member, type MemberContact } from "@/lib/members";
import { Facts, Section } from "./section";

const contactFacts = ({ name, relationship, phone, whatsapp }: MemberContact): [string, React.ReactNode][] => [
  ["Nome", name],
  ["Parentesco", relationship],
  ["Telefone", phone && formatPhone(phone)],
  ["WhatsApp", whatsapp && formatPhone(whatsapp)],
];

/** Dados pessoais, contatos e responsável. */
export function RegistrationSection({ member }: { member: Member }) {
  const adult = member.age !== null && member.age >= 18;
  const { guardian, emergencyContact } = member;
  return <>
    <Section id="pessoais" title="Dados pessoais">
      <Facts items={[
        ["Número do cadastro", `${member.id} (não muda)`],
        ["Nome completo", member.name],
        ["Apelido ou nome social", member.socialName],
        ["Nascimento", member.birthDate && `${formatDate(member.birthDate)}${member.age === null ? "" : ` · ${formatAge(member.age)}`}`],
      ]} />
    </Section>
    <Section id="contatos" title="Contatos">
      <Facts items={[
        ["Telefone", member.phone && formatPhone(member.phone)],
        ["WhatsApp", member.whatsapp && formatPhone(member.whatsapp)],
        ["E-mail", member.email],
      ]} />
    </Section>
    <Section id="emergencia" title="Contato de emergência">
      {emergencyContact ? <Facts items={contactFacts(emergencyContact)} /> : <p>Não informado.</p>}
    </Section>
    <Section id="responsavel" title="Responsável legal">
      {guardian ? <Facts items={[
        ...contactFacts(guardian),
        ["Conferência", `Conferido em ${formatDate(guardian.verifiedOn)}${guardian.verifiedBy.name ? ` por ${guardian.verifiedBy.name}` : ""}`],
      ]} /> : <p>{adult ? "Não se aplica: maior de idade." : "Não informado."}</p>}
    </Section>
  </>;
}
