import { redirect } from "next/navigation";
import { WikiHelp } from "@/components/WikiHelp";
import { apiFetch, getLines, readRegencia, readRegenciaHistory } from "@/lib/api";
import { getSession, sessionRecoveryPath } from "@/lib/session";
import type { Regencia, RegenciaHistory, Regente } from "@/lib/types";
import { isOrixa } from "@/lib/xire";
import { RegenciaEditor } from "./editor";
import "./regencias.css";

export const metadata = { title: "Regência do Ano — Raízes de Aruanda" };

type Query = { acao?: string; id?: string; ok?: string };
const path = "/api/v1/regencias";
const home = "/admin/regencias";

function failure(status?: number) {
  const message = status === 401 ? "Sessão expirada. Entre novamente."
    : status === 403 ? "Acesso negado."
    : status === 404 ? "Regência não encontrada."
    : status === 429 ? "Muitas consultas. Aguarde antes de tentar novamente."
    : "Não foi possível carregar a regência ou o catálogo completo.";
  return <div role="alert" className="admin-alert admin-alert--error">
    <p>{message}</p>
    <a className="admin-btn admin-btn--ghost" href={home}>Recarregar histórico</a>
  </div>;
}

/** Carrega apenas os dados necessários à ação autorizada. */
export default async function RegenciasPage({ searchParams }: { searchParams: Promise<Query> }) {
  const session = await getSession();
  if (!session || session.expired) redirect(await sessionRecoveryPath());
  const { permissions, token } = session;
  const { acao, id, ok } = await searchParams;
  const create = permissions.includes("regencia:create");
  const update = permissions.includes("regencia:update");
  const remove = permissions.includes("regencia:delete");
  if (session.permissionsAvailable === false || !permissions.includes("regencia:read") ||
      (acao === "cadastrar" && !create) || (acao === "editar" && !update) || (acao === "excluir" && !remove)) {
    return failure(403);
  }
  if (acao && !["cadastrar", "editar", "excluir"].includes(acao)) return failure(404);

  let record: Regencia | undefined;
  let history: RegenciaHistory | undefined;
  let lines: Regente[] = [];
  try {
    if (acao === "editar" || acao === "excluir") {
      const key = Number(id);
      if (!Number.isSafeInteger(key) || key <= 0) return failure(404);
      const response = await apiFetch(`${path}/${key}`, { token });
      if (response.status !== 200) return failure(response.status);
      record = await readRegencia(response, key);
    } else {
      const response = await apiFetch(path, { token });
      if (response.status !== 200) return failure(response.status);
      history = await readRegenciaHistory(response);
    }
    if (acao === "editar" || acao === "cadastrar") {
      const catalog = await getLines();
      if (catalog.some(l => !Number.isSafeInteger(l.id) || l.id < 1 || !l.nome.trim() || !l.categoria.nome.trim()) ||
          new Set(catalog.map(l => l.id)).size !== catalog.length) return failure();
      lines = catalog.filter(isOrixa).map(({ id, nome }) => ({ id, nome }));
      if (record?.orixas.some(r => !lines.some(l => l.id === r.id && l.nome === r.nome))) return failure();
    }
  } catch {
    return failure();
  }

  if (acao) {
    const title = acao === "cadastrar" ? "Nova regência" : acao === "editar" ? "Editar regência" : "Excluir regência";
    return <section className="regencias">
      <header className="admin-page-head">
        <h1 className="admin-page-title">{title}</h1>
        <WikiHelp module="regencias" guideId={`regencias-${acao}`} />
      </header>
      <RegenciaEditor key={`${acao}-${id}`} record={record} removing={acao === "excluir"} lines={lines}
        maxYear={history && history.anoVigente + 1} occupied={history?.regencias.map(({ id, ano }) => ({ id, ano }))}
        canEdit={update} />
    </section>;
  }

  if (!history) return failure();
  const { regencias, anoVigente } = history;
  return <section className="regencias">
    <header className="admin-page-head">
      <h1 className="admin-page-title">Regência do Ano</h1>
      <div className="regencias__actions">
        <WikiHelp module="regencias" guideId="regencias-consultar" />
        {create && <a className="admin-btn" href="?acao=cadastrar">Nova regência</a>}
      </div>
    </header>
    {(ok === "salva" || ok === "excluida") && <p className="admin-alert admin-alert--ok" role="status">
      {ok === "salva" ? "Regência salva." : "Regência excluída."}
    </p>}
    {!regencias.some(r => r.ano === anoVigente) &&
      <p className="admin-alert">Regência de {anoVigente} ainda não definida.</p>}
    {!regencias.length && <p className="admin-empty">Nenhuma regência cadastrada.</p>}
    {regencias.map(r => <article key={r.id} className="regencias__entry" data-current={r.ano === anoVigente}>
      <div>
        <h2>{r.ano}{r.ano === anoVigente ? " · Vigente" : r.ano > anoVigente ? " · Próximo ano" : ""}</h2>
        <p>{r.orixas.map(o => o.nome).join(" → ")}</p>
      </div>
      <div className="regencias__actions">
        {update && <a className="admin-btn admin-btn--ghost" href={`?acao=editar&id=${r.id}`} aria-label={`Editar regência de ${r.ano}`}>Editar</a>}
        {remove && <a className="admin-btn admin-btn--ghost" href={`?acao=excluir&id=${r.id}`} aria-label={`Excluir regência de ${r.ano}`}>Excluir</a>}
      </div>
    </article>)}
  </section>;
}
