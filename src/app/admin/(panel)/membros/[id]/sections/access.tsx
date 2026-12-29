import { statusLabel, statusRestrictsLogin, type Member } from "@/lib/members";
import { InviteActions } from "../invite-actions";
import { AccessActions } from "../access-actions";
import { Facts, Section } from "./section";

/** Cada motivo aparece à parte: um login indisponível pode ter mais de um. O nome de usuário não é devolvido pela API. */
export function AccessSection({ member, canManage, canInvite, own }: { member: Member; canManage: boolean; canInvite: boolean; own: boolean }) {
  const { loginEnabled, hasCredentials, blocked, disabled } = member.access;
  const restricted = statusRestrictsLogin(member.status);
  return (
    <Section id="acesso" title="Acesso ao sistema">
      <Facts items={[
        ["Login", loginEnabled ? "Habilitado" : hasCredentials ? "Indisponível" : "Sem credenciais"],
        ["Bloqueio manual", blocked ? "Bloqueado" : "Sem bloqueio"],
        ["Cadastro", disabled ? "Desabilitado" : "Habilitado"],
        ["Situação na Casa", restricted ? `${statusLabel(member.status)}: impede o login` : "Não impede o login"],
      ]} />
      {hasCredentials ? null : <p className="admin-hint">A pessoa ainda não tem usuário e senha. A ficha continua válida sem eles.</p>}
      {canInvite && !hasCredentials && !blocked && !disabled && (member.status === "ativo" || member.status === "licenciado") ? <InviteActions id={member.id} revision={member.revision} /> : null}
      {canManage ? <AccessActions member={{ id: member.id, revision: member.revision, name: member.name, status: member.status, access: member.access }} own={own} /> : null}
    </Section>
  );
}
