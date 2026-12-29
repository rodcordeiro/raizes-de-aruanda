import { WikiHelp } from "@/components/WikiHelp";
import { memberAllowed } from "@/lib/member-access";
import { getMember, getMemberCatalog, memberSession, orRecover } from "@/lib/member-api";
import { civilToday, MEMBERS_PATH } from "@/lib/members";
import { DENIED, MemberFailure } from "../../failure";
import { MemberForm } from "../../member-form";
import { memberId } from "../member-id";
import "../../membros.css";

export const metadata = { title: "Editar ficha — Raízes de Aruanda" };

export default async function EditarFichaPage({ params }: { params: Promise<{ id: string }> }) {
  const id = memberId((await params).id);
  if (!memberAllowed(await memberSession(), "member:edit")) return <MemberFailure failure={DENIED} retry={MEMBERS_PATH} />;
  const [read, catalog] = await Promise.all([getMember(id), getMemberCatalog()]);
  const result = await orRecover(read);
  if (!result.ok) return <MemberFailure failure={result} retry={`${MEMBERS_PATH}/${id}/editar`} />;
  return (
    <div className="membros">
      <header className="admin-page-head">
        <div>
          <h1 className="admin-page-title">Editar ficha</h1>
          <p className="admin-page-lead">{result.data.name || "Nome não informado"}</p>
        </div>
        <WikiHelp module="membros" guideId="membros-editar" />
      </header>
      <MemberForm today={civilToday()} catalog={catalog} member={result.data} />
    </div>
  );
}
