import { WikiHelp } from "@/components/WikiHelp";
import { Alerts } from "@/components/admin/list";
import { memberAllowed } from "@/lib/member-access";
import { getAssignmentOptions, getMember, memberSession, orRecover } from "@/lib/member-api";
import { civilToday, FORM_TRANSITIONS, formatAge, formatDate, memberTab, MEMBERS_PATH, missingLabels, statusLabel } from "@/lib/members";
import { ExportButton } from "../export-button";
import { DENIED, MemberFailure } from "../failure";
import { memberId } from "./member-id";
import { ReadmissionForm } from "./readmission-form";
import { Reactivate } from "./reactivate";
import { RecordTabs } from "./record-tabs";
import { AccessSection } from "./sections/access";
import { GuidesSection } from "./sections/guides";
import { HistorySection } from "./sections/history";
import { PeriodsSection } from "./sections/periods";
import { RegistrationSection } from "./sections/registration";
import { ReligionSection } from "./sections/religion";
import { StatusSection } from "./sections/status";
import "../membros.css";

export const metadata = { title: "Ficha do filho — Raízes de Aruanda" };

const SAVED: Record<string, string> = {
  criado: "Filho cadastrado.", salvo: "Ficha salva.",
  block: "Login bloqueado. As sessões foram encerradas.", unblock: "Bloqueio manual retirado.",
  disable: "Cadastro desabilitado. As sessões foram encerradas.", enable: "Cadastro reabilitado.",
  desligar: "Desligamento registrado. As sessões foram encerradas.", novo_ingresso: "Novo ingresso registrado.",
  licenciar: "Licença registrada.", afastar: "Afastamento registrado. As sessões foram encerradas.",
  suspender: "Suspensão registrada. As sessões foram encerradas.", informar_ativo: "Situação informada.", reativar: "Filho reativado.",
};

/** Cada seção é um componente próprio em `sections/`, com suas permissões e ações, dentro da sua aba. */
export default async function FichaPage({ params, searchParams }: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ ok?: string; aviso?: string; aba?: string }>;
}) {
  const id = memberId((await params).id);
  const session = await memberSession();
  if (!memberAllowed(session)) return <MemberFailure failure={DENIED} retry={MEMBERS_PATH} />;
  const result = await orRecover(await getMember(id));
  if (!result.ok) return <MemberFailure failure={result} retry={`${MEMBERS_PATH}/${id}`} />;

  const member = result.data;
  const { ok, aviso, aba } = await searchParams;
  const missing = missingLabels(member);
  const back = member.possibleTransitions.find(({ action }) => action === "reativar");
  const readmission = member.possibleTransitions.find(({ action }) => action === "novo_ingresso");
  const eligibleOn = member.returnEligibility?.eligibleOn;
  const readmissionAllowed = memberAllowed(session, "member:status") && readmission && member.returnEligibility?.eligible && eligibleOn && member.settingsRevision;
  const readmissionOptions = readmissionAllowed ? await getAssignmentOptions() : null;
  const changes = member.possibleTransitions.some(({ action }) => (FORM_TRANSITIONS as readonly string[]).includes(action));
  return (
    <div className="membros">
      <a className="admin-btn admin-btn--ghost membros-back" href={MEMBERS_PATH}>Voltar à lista</a>
      <header className="admin-page-head">
        <div>
          <h1 className="admin-page-title">{member.name || "Nome não informado"}</h1>
          <p className="admin-page-lead">
            {[statusLabel(member.status), member.hierarchy?.name, member.age === null ? "Idade não informada" : formatAge(member.age)].filter(Boolean).join(" · ")}
          </p>
        </div>
        <div className="admin-actions">
          {memberAllowed(session, "member:edit") ? <a className="admin-btn admin-btn--ghost" href={`${MEMBERS_PATH}/${id}/auditoria`}>Ver alterações</a> : null}
          {changes ? <a className="admin-btn admin-btn--ghost" href={`${MEMBERS_PATH}/${id}/situacao`}>Alterar situação</a> : null}
          {readmissionAllowed && readmissionOptions?.hierarchies && readmissionOptions.functions ? <ReadmissionForm name={member.name} id={id} revision={member.revision} settingsRevision={member.settingsRevision!} eligibleOn={eligibleOn!} earliestOn={readmission.earliestOn ?? eligibleOn!} today={civilToday()} hierarchy={member.hierarchy?.id ?? null} assigned={member.functions.map(({ id }) => id)} hierarchies={readmissionOptions.hierarchies} functions={readmissionOptions.functions} /> : null}
          {back ? <Reactivate today={civilToday()} earliestOn={back.earliestOn} eligibleOn={member.returnEligibility?.eligibleOn ?? null}
            since={member.transitions.at(-1)?.effectiveOn ?? null}
            member={{ id, revision: member.revision, name: member.name, status: member.status, access: member.access }} /> : null}
          {memberAllowed(session, "member:export") ? <ExportButton format="pdf" id={id} includesGuides={memberAllowed(session, "member:guides")} /> : null}
          {memberAllowed(session, "member:edit") ? <a className="admin-btn" href={`${MEMBERS_PATH}/${id}/editar`}>Editar ficha</a> : null}
          <WikiHelp module="membros" guideId="membros-consultar" />
        </div>
      </header>
      {readmissionAllowed && (!readmissionOptions?.hierarchies || !readmissionOptions.functions) ? <p className="admin-alert" role="alert">Não foi possível carregar atribuições para o novo ingresso. Recarregue a ficha.</p> : null}
      <Alerts ok={ok ? SAVED[ok] : undefined} />
      {aviso === "sessoes" ? (
        <p className="admin-alert" role="status">
          A restrição foi salva, mas o encerramento das sessões ainda não foi confirmado. A pessoa já está sem acesso, e o
          sistema conclui sozinho em alguns minutos. Não é preciso repetir.
        </p>
      ) : null}
      {member.registrationIncomplete ? (
        <p className="admin-alert">
          Cadastro incompleto{missing.length ? <>. Falta informar: {missing.join(", ")}</> : null}. Ele já existia antes deste
          módulo, e isso não muda o acesso da pessoa.
        </p>
      ) : null}
      {eligibleOn && !member.returnEligibility?.eligible ? (
        <p className="admin-alert">
          Retorno possível a partir de {formatDate(eligibleOn)}. Até lá, {member.status === "desligado" ? "o novo ingresso" : "a reativação"} não está disponível.
        </p>
      ) : null}
      <RecordTabs initial={memberTab(aba)}
        cadastro={<>
          <RegistrationSection member={member} />
          <AccessSection member={member} canManage={memberAllowed(session, "member:access")} canInvite={memberAllowed(session, "user:invite")} own={session.user.id === id} />
        </>}
        religiao={<>
          <ReligionSection member={member} />
          {member.guides ? <GuidesSection guides={member.guides} /> : null}
          <StatusSection member={member} />
          <PeriodsSection member={member} />
          <HistorySection member={member} />
        </>} />
    </div>
  );
}
