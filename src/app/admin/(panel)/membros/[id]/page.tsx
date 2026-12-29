import { WikiHelp } from "@/components/WikiHelp";
import { Alerts } from "@/components/admin/list";
import { memberAllowed } from "@/lib/member-access";
import { getMember, memberSession, orRecover } from "@/lib/member-api";
import { formatAge, MEMBERS_PATH, statusLabel } from "@/lib/members";
import { DENIED, MemberFailure } from "../failure";
import { memberId } from "./member-id";
import { AccessSection } from "./sections/access";
import { PeriodsSection } from "./sections/periods";
import { RegistrationSection } from "./sections/registration";
import { StatusSection } from "./sections/status";
import "../membros.css";

export const metadata = { title: "Ficha do filho — Raízes de Aruanda" };

const SAVED: Record<string, string> = { criado: "Filho cadastrado.", salvo: "Ficha salva." };

/** Cada seção é um componente próprio em `sections/`, com suas permissões e ações. */
export default async function FichaPage({ params, searchParams }: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ ok?: string }>;
}) {
  const id = memberId((await params).id);
  const session = await memberSession();
  if (!memberAllowed(session)) return <MemberFailure failure={DENIED} retry={MEMBERS_PATH} />;
  const result = await orRecover(await getMember(id));
  if (!result.ok) return <MemberFailure failure={result} retry={`${MEMBERS_PATH}/${id}`} />;

  const member = result.data;
  const { ok } = await searchParams;
  return (
    <div className="membros">
      <a className="admin-btn admin-btn--ghost membros-back" href={MEMBERS_PATH}>Voltar à lista</a>
      <header className="admin-page-head">
        <div>
          <h1 className="admin-page-title">{member.name || "Nome não informado"}</h1>
          <p className="admin-page-lead">
            {[statusLabel(member.status), member.age === null ? "Idade não informada" : formatAge(member.age)].join(" · ")}
          </p>
        </div>
        <div className="admin-actions">
          {memberAllowed(session, "member:edit") ? <a className="admin-btn" href={`${MEMBERS_PATH}/${id}/editar`}>Editar ficha</a> : null}
          <WikiHelp module="membros" guideId="membros-consultar" />
        </div>
      </header>
      <Alerts ok={ok ? SAVED[ok] : undefined} />
      <RegistrationSection member={member} />
      <StatusSection member={member} />
      <PeriodsSection member={member} />
      <AccessSection member={member} />
    </div>
  );
}
