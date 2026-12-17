"use client";

import { useActionState, useState } from "react";
import { saveLine } from "@/app/admin/actions";

type Option = { id: number; nome: string };

export function LineForm({
  id,
  nome,
  categoriaId,
  canal,
  saudacao,
  categorias,
  xire,
  ordem,
}: {
  id?: number;
  nome: string;
  categoriaId: string;
  canal: string;
  saudacao: string;
  categorias: Option[];
  xire?: {version:number;lineIds:number[]};
  ordem?: number | null;
}) {
  const [state, action, pending] = useActionState(saveLine, { error: "" });

  const [category,setCategory] = useState(categoriaId);
  const [position,setPosition] = useState(ordem == null ? "" : String(ordem));
  const [name,setName] = useState(nome);
  const [youtube,setYoutube] = useState(canal);
  const [greeting,setGreeting] = useState(saudacao);
  const isOrixa = categorias.find(c=>String(c.id)===category)?.nome.localeCompare("Orixá","pt-BR",{sensitivity:"base"})===0;
  const changed = position !== (ordem == null ? "" : String(ordem));
  const max = (xire?.lineIds.length ?? 0) + (id && xire?.lineIds.includes(id) ? 0 : 1);
  return (
    <form className="admin-form" action={action}>
      {id ? <input type="hidden" name="id" value={id} /> : null}
      {state.error ? (
        <div className="admin-alert admin-alert--error" role="alert">
          <p>{state.error}</p>
          <button type="button" className="admin-btn admin-btn--ghost" onClick={()=>{if(window.confirm("Descartar edição e recarregar?"))window.location.reload();}}>Recarregar</button>
        </div>
      ) : null}
      <div className="admin-field">
        <label className="admin-label" htmlFor="nome">
          Nome
        </label>
        <input className="admin-input" id="nome" name="nome" type="text" required maxLength={255} value={name} onChange={e=>setName(e.target.value)} />
      </div>
      <div className="admin-field">
        <label className="admin-label" htmlFor="categoria">
          Categoria
        </label>
        <select className="admin-select" id="categoria" name="categoria" required value={category} onChange={e=>setCategory(e.target.value)}>
          <option value="">Selecione…</option>
          {categorias.map((categoria) => (
            <option value={categoria.id} key={categoria.id}>
              {categoria.nome}
            </option>
          ))}
        </select>
      </div>
      <div className="admin-field">
        <label className="admin-label" htmlFor="canal_youtube">
          Canal do YouTube
        </label>
        <input className="admin-input" id="canal_youtube" name="canal_youtube" type="text" inputMode="url" maxLength={255} placeholder="https://…" value={youtube} onChange={e=>setYoutube(e.target.value)} />
        <p className="admin-hint">Opcional.</p>
      </div>
      <div className="admin-field">
        <label className="admin-label" htmlFor="saudacao">
          Saudação
        </label>
        <input className="admin-input" id="saudacao" name="saudacao" type="text" maxLength={100} value={greeting} onChange={e=>setGreeting(e.target.value)} />
        <p className="admin-hint">Opcional. Cumprimento ritual da linha.</p>
      </div>
      {xire && isOrixa ? <div className="admin-field">
        <label className="admin-label" htmlFor="ordem_xire">Posição no Xirê</label>
        <input className="admin-input" id="ordem_xire" type="number" min={1} max={max} value={position} onChange={e=>setPosition(e.target.value)} />
        <p className="admin-hint">1 a {max}. Deixe vazio para não participar.</p>
        {changed && <><input type="hidden" name="ordem_xire" value={position}/><input type="hidden" name="xireVersion" value={xire.version}/></>}
      </div> : !isOrixa && ordem != null ? <p className="admin-hint">A mudança de categoria removerá esta linha do Xirê e renumerará as demais.</p> : null}
      <div className="admin-form__actions">
        <button className="admin-btn" type="submit" disabled={pending}>
          {id ? "Salvar" : "Criar linha"}
        </button>
        <a className="admin-btn admin-btn--ghost" href="/admin/linhas">
          Cancelar
        </a>
      </div>
    </form>
  );
}
