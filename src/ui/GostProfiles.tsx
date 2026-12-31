import React from 'react';
import { Component, TriangleAlert } from 'lucide-react';
import { defaults, cuff, geometry, type Params } from '../geometry/model.ts';
import { referenceParams } from '../reference/catalog.ts';
import { activeGostFamily, gostProfileFamilies, type GostFamily } from '../reference/profileFamilies.ts';

function sectionIcon(f:GostFamily, mirror=false){
 const p=referenceParams(f.initial,f.cuff?cuff:defaults);
 const path=geometry({...p,cuffMirror:mirror,nx:1,ny:1}).job.path;
 const xs=path.map(a=>a[0]),ys=path.map(a=>a[1]);
 const left=Math.min(...xs),right=Math.max(...xs),bottom=Math.min(...ys),top=Math.max(...ys);
 const scale=Math.min(36/(right-left),36/(top-bottom));
 return path.map(([x,y],i)=>`${i?'L':'M'}${(24+(x-(left+right)/2)*scale).toFixed(2)} ${(23-(y-(bottom+top)/2)*scale).toFixed(2)}`).join(' ')+' Z';
}
const icons=new Map(gostProfileFamilies.map(f=>[f.id,sectionIcon(f)]));
export function GostProfiles({p,set}:{p:Params;set:(a:Partial<Params>)=>void}){
 const active=activeGostFamily(p);
 const families=gostProfileFamilies.filter(f=>f.cuff===p.cuff);
 return <section className="gostProfilesPanel" aria-label="Профили ГОСТ">
  <div className="row cuffProfileHeading"><b><Component/> Профили ГОСТ</b><span>{families.length}</span></div>
  <p className="gostProfileHelp">Выберите форму. Все размеры можно изменить вручную; справочник типоразмеров необязателен.</p>
  <div className="gostProfileButtons" role="group" aria-label="Выбор профиля ГОСТ">
   {families.map(f=><button type="button" className={active?.id===f.id?'active':''} aria-label={`${f.label} — ${f.standard}`} aria-pressed={active?.id===f.id} key={f.id}
     title={`${f.label} · ${f.standard}`} onClick={()=>{if(active?.id!==f.id)set(referenceParams(f.initial,p))}}>
      <svg viewBox="0 0 48 46" aria-hidden="true"><path d={active?.id===f.id&&p.cuffMirror?sectionIcon(f,true):icons.get(f.id)}/></svg>
      <span className="gostProfileLabel"><b>{f.label}</b><small>{f.standard}</small></span>
    </button>)}
  </div>
  <p className="gostProfileHelp gostProfileCaution"><TriangleAlert/> Геометрия для моделирования и прототипов, без сертификации.</p>
 </section>;
}
