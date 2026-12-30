import { WikiHelp } from "@/components/WikiHelp";
import { memberAllowed } from "@/lib/member-access";
import { getMember, getMemberSettings, memberSession, orRecover } from "@/lib/member-api";
import { civilToday, MEMBERS_PATH, statusLabel } from "@/lib/members";
import { DENIED, MemberFailure } from "../../failure";
import { memberId } from "../member-id";
import { TransitionForm } from "./transition-form";
import "../../membros.css";

export const metadata = { title: "Alterar situação — Raízes de Aruanda" };

export default async function AlterarSituacaoPage({ params }: { params: Promise<{ id: string }> }) {
  const id = memberId((await params).id);
  const session = await memberSession();
  if (!memberAllowed(session, "member:status")) return <MemberFailure failure={DENIED} retry={MEMBERS_PATH} />;
  const result = await orRecover(await getMember(id));
  if (!result.ok) return <MemberFailure failure={result} retry={`${MEMBERS_PATH}/${id}/situacao`} />;
  const { name, revision, status, possibleTransitions } = result.data;
  // Só quem tem `member:settings` lê o prazo. Sem ele, ou se a consulta falhar, a tela explica a regra sem o número.
  const settings = memberAllowed(session, "member:settings") && possibleTransitions.some(({ action }) => action === "desligar")
    ? await getMemberSettings() : null;
  return (
    <div className="membros">
      <header className="admin-page-head">
        <div>
          <h1 className="admin-page-title">Alterar situação</h1>
          <p className="admin-page-lead">{name || "Nome não informado"} · Situação atual: {statusLabel(status)}</p>
        </div>
        <WikiHelp module="membros" guideId="membros-situacao" />
      </header>
      <TransitionForm id={id} today={civilToday()} own={session.user.id === id} returnWaitMonths={settings?.ok ? settings.data.returnWaitMonths : null}
        initial={{ revision, status, possibleTransitions }} />
    </div>
  );
}
