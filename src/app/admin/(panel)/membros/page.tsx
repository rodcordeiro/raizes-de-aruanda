import { WikiHelp } from "@/components/WikiHelp";
import { memberAllowed } from "@/lib/member-access";
import { getAssignmentOptions, memberSession } from "@/lib/member-api";
import { MEMBERS_PATH } from "@/lib/members";
import { DENIED, MemberFailure } from "./failure";
import { MemberList } from "./member-list";
import "./membros.css";

export const metadata = { title: "Filhos — Raízes de Aruanda" };

export default async function MembrosPage() {
  const session = await memberSession();
  if (!memberAllowed(session)) return <MemberFailure failure={DENIED} retry={MEMBERS_PATH} />;
  return (
    <>
      <header className="admin-page-head">
        <div>
          <h1 className="admin-page-title">Filhos</h1>
          <p className="admin-page-lead">Cadastro dos filhos da Casa, inclusive de quem não tem conta de acesso.</p>
        </div>
        <div className="admin-actions">
          {memberAllowed(session, "member:settings") ? <a className="admin-btn admin-btn--ghost" href={`${MEMBERS_PATH}/prazo`}>Prazo de retorno</a> : null}
          {memberAllowed(session, "member:edit") ? <a className="admin-btn" href={`${MEMBERS_PATH}/novo`}>Novo filho</a> : null}
          <WikiHelp module="membros" guideId="membros-consultar" />
        </div>
      </header>
      <MemberList canExport={memberAllowed(session, "member:export")} userId={session.user.id} hierarchies={(await getAssignmentOptions()).hierarchies} />
    </>
  );
}
