import { Alerts } from "@/components/admin/list";
import { WikiHelp } from "@/components/WikiHelp";
import { memberAllowed } from "@/lib/member-access";
import { getMemberSettings, memberSession, orRecover } from "@/lib/member-api";
import { MEMBERS_PATH } from "@/lib/members";
import { DENIED, MemberFailure } from "../failure";
import { SettingsForm } from "./settings-form";
import "../membros.css";

export const metadata = { title: "Prazo de retorno — Raízes de Aruanda" };

export default async function PrazoPage({ searchParams }: { searchParams: Promise<{ ok?: string }> }) {
  if (!memberAllowed(await memberSession(), "member:settings")) return <MemberFailure failure={DENIED} retry={MEMBERS_PATH} />;
  const result = await orRecover(await getMemberSettings());
  if (!result.ok) return <MemberFailure failure={result} retry={`${MEMBERS_PATH}/prazo`} />;
  return (
    <div className="membros">
      <header className="admin-page-head">
        <div>
          <h1 className="admin-page-title">Prazo de retorno</h1>
          <p className="admin-page-lead">Tempo mínimo entre o desligamento e o início de um novo ingresso.</p>
        </div>
        <WikiHelp module="membros" guideId="membros-prazo" />
      </header>
      <Alerts ok={(await searchParams).ok === "salvo" ? "Prazo salvo." : undefined} />
      <SettingsForm settings={result.data} />
    </div>
  );
}
