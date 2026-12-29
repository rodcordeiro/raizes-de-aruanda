import { formatAge, formatDate, formatPhone, missingLabels, type Member, type MemberContact } from "@/lib/members";
import { Facts, Section } from "./section";

function contactText({ name, relationship, phone, whatsapp }: MemberContact) {
  return <>
    {name} · {relationship}
    {phone ? <><br />Telefone {formatPhone(phone)}</> : null}
    {whatsapp ? <><br />WhatsApp {formatPhone(whatsapp)}</> : null}
  </>;
}

export function RegistrationSection({ member }: { member: Member }) {
  const missing = missingLabels(member);
  const adult = member.age !== null && member.age >= 18;
  const { guardian } = member;
  return (
    <Section id="cadastro" title="Dados cadastrais">
      {member.registrationIncomplete ? (
        <p className="admin-alert">
          Cadastro incompleto{missing.length ? <>. Falta informar: {missing.join(", ")}</> : null}. Ele já existia antes deste
          módulo, e isso não muda o acesso da pessoa.
        </p>
      ) : null}
      <Facts items={[
        ["Número do cadastro", `${member.id} (não muda)`],
        ["Nome completo", member.name],
        ["Apelido ou nome social", member.socialName],
        ["Nascimento", member.birthDate && `${formatDate(member.birthDate)}${member.age === null ? "" : ` · ${formatAge(member.age)}`}`],
        ["Data de ingresso", member.joinedOn && formatDate(member.joinedOn)],
        ["Telefone", member.phone && formatPhone(member.phone)],
        ["WhatsApp", member.whatsapp && formatPhone(member.whatsapp)],
        ["E-mail", member.email],
        ["Contato de emergência", member.emergencyContact && contactText(member.emergencyContact)],
        ["Responsável legal", guardian ? <>
          {contactText(guardian)}
          <br />Conferido em {formatDate(guardian.verifiedOn)}{guardian.verifiedBy.name ? ` por ${guardian.verifiedBy.name}` : ""}
        </> : adult && "Não se aplica"],
      ]} />
    </Section>
  );
}
