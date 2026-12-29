import { randomUUID } from "node:crypto";
import { WikiHelp } from "@/components/WikiHelp";
import { memberAllowed } from "@/lib/member-access";
import { getMemberCatalog, memberSession } from "@/lib/member-api";
import { civilToday, MEMBERS_PATH } from "@/lib/members";
import { DENIED, MemberFailure } from "../failure";
import { MemberForm } from "../member-form";
import "../membros.css";

export const metadata = { title: "Novo filho — Raízes de Aruanda" };

export default async function NovoFilhoPage() {
  const session = await memberSession();
  if (!memberAllowed(session, "member:edit")) return <MemberFailure failure={DENIED} retry={MEMBERS_PATH} />;
  return (
    <div className="membros">
      <header className="admin-page-head">
        <div>
          <h1 className="admin-page-title">Novo filho</h1>
          <p className="admin-page-lead">O cadastro começa com situação ativa e sem conta de acesso.</p>
        </div>
        <WikiHelp module="membros" guideId="membros-cadastrar" />
      </header>
      {/* Uma chave por abertura da tela: repetir o envio não cadastra a pessoa duas vezes. */}
      <MemberForm today={civilToday()} catalog={await getMemberCatalog()} guides={memberAllowed(session, "member:guides")} idempotencyKey={randomUUID()} />
    </div>
  );
}
