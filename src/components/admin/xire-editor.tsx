"use client";
import { useEffect, useState } from "react";
import { loadXire, saveXire } from "@/app/admin/(panel)/xire/actions";
import { isOrixa } from "@/lib/xire";
import type { Line, XireSnapshot } from "@/lib/types";

export function XireEditor({lines: initialLines,snapshot: initial}: {lines:Line[];snapshot:XireSnapshot}) {
  const [lines,setLines]=useState(initialLines);
  const [saved,setSaved]=useState(initial);
  const [ids,setIds]=useState(initial.lineIds);
  const [selected,setSelected]=useState("");
  const [position,setPosition]=useState("");
  const [busy,setBusy]=useState(false);
  const [message,setMessage]=useState("");
  const [drag,setDrag]=useState<number|null>(null);
  const dirty=JSON.stringify(ids)!==JSON.stringify(saved.lineIds);
  useEffect(()=>{
    if (!dirty) return;
    const unload=(e:BeforeUnloadEvent)=>{e.preventDefault();e.returnValue="";};
    const click=(e:MouseEvent)=>{
      const a=(e.target as Element)?.closest?.("a[href]");
      if(a && !window.confirm("Descartar alterações não salvas?")){e.preventDefault();e.stopPropagation();}
    };
    window.addEventListener("beforeunload",unload);
    document.addEventListener("click",click,true);
    return ()=>{window.removeEventListener("beforeunload",unload);document.removeEventListener("click",click,true);};
  },[dirty]);
  function move(id:number,to:number){
    setIds(old=>{const next=old.filter(x=>x!==id);next.splice(to,0,id);return next;});
  }
  async function reload(){
    if(dirty&&!window.confirm("Descartar alterações locais?"))return;
    setBusy(true);
    try{const data=await loadXire();setLines(data.lines);setSaved(data.snapshot);setIds(data.snapshot.lineIds);setMessage("Sequência recarregada.");}
    catch{setMessage("Não foi possível recarregar.");}finally{setBusy(false);}
  }
  async function save(){
    setBusy(true);
    try{const result=await saveXire({version:saved.version,lineIds:ids});
      if(result.snapshot){setSaved(result.snapshot);setIds(result.snapshot.lineIds);setMessage("Sequência salva.");}
      else setMessage(result.error??"Falha ao salvar.");
    }catch{setMessage("Falha ao salvar.");}finally{setBusy(false);}
  }
  const available=lines.filter(line=>isOrixa(line)&&!ids.includes(line.id));
  return <div className="admin-form">
    <p className="admin-hint">Arraste ou use os botões para alterar a ordem.</p>
    <p role="status">{message}</p>
    <fieldset disabled={busy}>
      <ol className="ordem-passos">
        {ids.map((id,i)=><li key={id} draggable={!busy} onDragStart={()=>setDrag(id)} onDragEnd={()=>setDrag(null)} onDragOver={e=>e.preventDefault()} onDrop={e=>{e.preventDefault();if(drag!==null)move(drag,i);setDrag(null);}}>
          <strong>{lines.find(l=>l.id===id)?.nome}</strong>
          <div className="admin-actions" style={{flexWrap:"wrap"}}>
            <button className="admin-btn admin-btn--ghost" disabled={i===0} onClick={()=>move(id,i-1)} aria-label={`Subir ${lines.find(l=>l.id===id)?.nome}`}>Subir</button>
            <button className="admin-btn admin-btn--ghost" disabled={i===ids.length-1} onClick={()=>move(id,i+1)} aria-label={`Descer ${lines.find(l=>l.id===id)?.nome}`}>Descer</button>
            <button className="admin-btn admin-btn--danger" onClick={()=>setIds(old=>old.filter(x=>x!==id))}>Remover</button>
          </div>
        </li>)}
      </ol>
      {!ids.length&&<p>Nenhum participante.</p>}
      <div className="admin-field"><label htmlFor="xire-add">Orixá disponível</label><select className="admin-select" id="xire-add" value={selected} onChange={e=>setSelected(e.target.value)}><option value="">Selecione…</option>{available.map(l=><option key={l.id} value={l.id}>{l.nome}</option>)}</select></div>
      <div className="admin-field"><label htmlFor="xire-position">Posição (1 a {ids.length+1})</label><input className="admin-input" id="xire-position" type="number" min={1} max={ids.length+1} value={position} onChange={e=>setPosition(e.target.value)} placeholder={String(ids.length+1)}/></div>
      <button className="admin-btn" disabled={!available.some(l=>l.id===Number(selected))|| (position!==""&&(!Number.isInteger(Number(position))||Number(position)<1||Number(position)>ids.length+1))} onClick={()=>{move(Number(selected),position?Number(position)-1:ids.length);setSelected("");setPosition("");}}>Incluir</button>
      <div className="admin-form__actions"><button className="admin-btn" disabled={!dirty} onClick={save}>Salvar sequência</button><button className="admin-btn admin-btn--ghost" onClick={reload}>Recarregar</button></div>
    </fieldset>
  </div>;
}
