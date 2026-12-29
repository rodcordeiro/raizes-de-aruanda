import { WikiHelp } from "@/components/WikiHelp";
import { formatWhen, listMeta, pageStatus } from "@/lib/format";
import { memberAllowed } from "@/lib/member-access";
import { getMember, getMemberAudit, memberSession, orRecover } from "@/lib/member-api";
import { describeChange, operationLabel } from "@/lib/member-audit";
import { MEMBERS_PAGE_SIZE, MEMBERS_PATH } from "@/lib/members";
import { DENIED, MemberFailure } from "../../failure";
import { memberId } from "../member-id";
import "../../membros.css";

export const metadata = { title: "Alterações do cadastro — Raízes de Aruanda" };

/** Só leitura. Os textos são montados no servidor, e o valor restrito nunca chega ao navegador. */
export default async function AuditoriaDoFilhoPage({ params, searchParams }: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ pagina?: string }>;
}) {
  const id = memberId((await params).id);
  if (!memberAllowed(await memberSession(), "member:edit")) return <MemberFailure failure={DENIED} retry={MEMBERS_PATH} />;
  const { pagina } = await searchParams;
  const page = /^[1-9]\d{0,8}$/.test(pagina ?? "") ? Number(pagina) : 1;
  const path = `${MEMBERS_PATH}/${id}`;
  const [member, audit] = await Promise.all([getMember(id), getMemberAudit(id, page)]);
  for (const result of [await orRecover(member), await orRecover(audit)]) {
    if (!result.ok) return <MemberFailure failure={result} retry={`${path}/auditoria`} />;
  }
  if (!member.ok || !audit.ok) return null;

  const { items, total } = audit.data;
  const last = Math.max(1, Math.ceil(total / MEMBERS_PAGE_SIZE));
  const hrefFor = (next: number) => `${path}/auditoria${next > 1 ? `?pagina=${next}` : ""}`;
  return (
    <div className="membros">
      <header className="admin-page-head">
        <div>
          <h1 className="admin-page-title">Alterações do cadastro</h1>
          <p className="admin-page-lead">{member.data.name || "Nome não informado"}. Somente leitura.</p>
        </div>
        <WikiHelp module="membros" guideId="membros-alteracoes" />
      </header>
      {items.length ? <>
        <p className="admin-list-meta">{listMeta("registro", "registros", total, page, MEMBERS_PAGE_SIZE)}</p>
        <div className="admin-table-wrap membros-table-wrap">
          <table className="admin-table membros-table" role="table">
            <thead role="rowgroup">
              <tr role="row">{["Quando", "Quem", "Operação", "O que mudou"].map(title => <th scope="col" role="columnheader" key={title}>{title}</th>)}</tr>
            </thead>
            <tbody role="rowgroup">
              {items.map(({ id: entry, createdAt, actor, operation, changes }) => (
                <tr role="row" key={entry}>
                  <td role="cell" data-label="Quando">{formatWhen(createdAt)}</td>
                  <td role="cell" data-label="Quem">{actor || "—"}</td>
                  <td role="cell" data-label="Operação">{operationLabel(operation)}</td>
                  <td role="cell">
                    <ul className="membros-changes">
                      {changes.map(change => <li key={change.field}>{describeChange(change)}</li>)}
                    </ul>
                    {operation === "create" ? <p className="admin-hint">Sem valor anterior.</p> : null}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </> : <p className="admin-empty">{total ? "Esta página não tem registros." : "Nenhuma alteração registrada desde o início deste módulo."}</p>}
      {last > 1 ? (
        <nav className="admin-pagination" aria-label="Paginação de alterações">
          {page > 1 ? <a className="admin-btn admin-btn--ghost" href={hrefFor(Math.min(page - 1, last))}>Anterior</a> : null}
          <span className="admin-pagination__status">{pageStatus(total, page, MEMBERS_PAGE_SIZE)}</span>
          {page < last ? <a className="admin-btn admin-btn--ghost" href={hrefFor(page + 1)}>Próxima</a> : null}
        </nav>
      ) : null}
      <a className="admin-btn admin-btn--ghost membros-back" href={path}>Voltar à ficha</a>
    </div>
  );
}
