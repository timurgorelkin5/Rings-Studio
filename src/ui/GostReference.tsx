import React from "react";
import { BookOpen, ChevronDown, Search, TriangleAlert, CheckCircle2 } from "lucide-react";
import type { Model, Params } from "../geometry/model.ts";
import { referenceRows, referenceForParams, referenceParams, referenceModified, actualModelDimensions, type RefDims } from "../reference/catalog.ts";

const display:Record<string,string>={d:"d (номин.)",D:"D (номин.)",H:"H (справ.)",
 rodDiameter:"Ø штока (d)",cylinderDiameter:"Ø цилиндра (D)",
 innerDiameter:"ID (внутренний Ø)",outerDiameter:"OD (наружный Ø)",height:"H (высота)",crossSection:"Сечение / ширина"};
function dimsList(d:RefDims){
 return Object.entries(d).filter(([,v])=>v!==undefined);
}
function Dims({title,dims}:{title:string;dims:RefDims}){
 const items=dimsList(dims);
 if(!items.length)return null;
 return <div className="gostDims"><b>{title}</b><dl>{items.map(([k,v])=><React.Fragment key={k}><dt>{display[k]??k}</dt><dd>{v==null?"—":Number(v.toFixed(3)).toLocaleString("ru-RU")+" мм"}</dd></React.Fragment>)}</dl></div>;
}
export function GostReference({p,set,m}:{p:Params;set:(a:Partial<Params>)=>void;m?:Model}){
 const rows=React.useMemo(()=>referenceRows.filter(r=>r.cuff===p.cuff),[p.cuff]);
 const active=referenceForParams(p);
 const [chosen,setChosen]=React.useState(active?.key??rows[0]?.key??"");
 const [query,Q]=React.useState("");
 const [error,E]=React.useState("");
 React.useEffect(()=>{if(active){setChosen(active.key);Q("");E("")}},[active?.key]);
 const row=rows.find(r=>r.key===chosen)??rows[0];
 if(!row)return null;
 const categories=Array.from(new Set(rows.map(r=>r.category)));
 const standards=Array.from(new Set(rows.filter(r=>r.category===row.category).map(r=>r.standard)));
 const sizes=rows.filter(r=>r.standard===row.standard&&r.category===row.category);
 const q=query.toLowerCase().replace(/,/g,".").trim();
 const matches=sizes.filter(r=>!q||[r.label,...Object.values(r.nominal),...Object.values(r.actual)].join(" ").toLowerCase().includes(q));
 const options=matches.some(r=>r.key===row.key)?matches:[row,...matches];
 const modified=active?referenceModified(active,p):false;
 const applied=active?.key===row.key;
 const current=actualModelDimensions(m,p.cuff);
 function select(key:string){setChosen(key);Q("");E("")}
 function apply(){
   try{set(referenceParams(row,p));E("")}
   catch(e){E(String(e).replace(/^Error: /,""))}
 }
 return <details className="gostReference" open={active?true:undefined}>
  <summary><BookOpen/> Справочные размеры ГОСТ
   <span className="gostBadge">{active?"Применено":"Справочник"}</span><ChevronDown/></summary>
  <div className="gostBody">
   {active&&<p className="gostActive" role="status"><CheckCircle2/><span>{active.standard} · {active.label}{modified?" · изменено вручную":""}</span></p>}
   <label className="gostSelectLabel">Категория
    <select aria-label="Категория ГОСТ" value={row.category} onChange={e=>select(rows.find(r=>r.category===e.target.value)!.key)}>
     {categories.map(c=><option key={c}>{c}</option>)}
    </select>
   </label>
   <label className="gostSelectLabel">Стандарт / профиль
    <select aria-label="Стандарт ГОСТ" value={row.standard} onChange={e=>select(rows.find(r=>r.category===row.category&&r.standard===e.target.value)!.key)}>
     {standards.map(s=><option key={s}>{s}</option>)}
    </select>
   </label>
   {sizes.length>9&&<label className="gostSearch"><Search/><input aria-label="Поиск типоразмера ГОСТ" placeholder="Поиск по размеру или обозначению" value={query} onChange={e=>Q(e.target.value)}/></label>}
   <label className="gostSelectLabel">Типоразмер / запись
    <select aria-label="Типоразмер ГОСТ" value={row.key} onChange={e=>{setChosen(e.target.value);E("")}}>
     {options.map(r=><option value={r.key} key={r.key}>{r.label}{!r.patch?" • справка":""}{r.recommended===false?" • не рекоменд.":""}</option>)}
    </select>
   </label>
   {q&&<small>Найдено: {matches.length} из {sizes.length}{matches.length===0?" — выбранная запись сохранена":""}</small>}
   <Dims title="Номинальные размеры сопряжения" dims={row.nominal}/>
   <Dims title={row.patch?"Справочная геометрия свободной детали":"Справочные размеры детали (без модели)"} dims={row.actual}/>
   {applied&&(current?<Dims title="Фактические размеры текущей модели" dims={current}/>:<p className="gostWarn">Модель не рассчитана: проверьте размеры и выбранный стол.</p>)}
   {row.note&&<p className="gostNote">{row.note}</p>}
   {row.source&&(row.source.startsWith("https://")?<a className="gostSource" href={row.source} target="_blank" rel="noopener noreferrer">Открыть источник ↗</a>:<p className="gostNote">Источник: {row.source}</p>)}
   <button type="button" className="bordered gostApply" aria-label="Применить типоразмер ГОСТ" disabled={!row.patch} onClick={apply}>{row.patch?(applied&&modified?"Вернуть справочные размеры":applied?"Применить повторно":"Применить размеры к модели"):"Только справка · модель недоступна"}</button>
   {!row.patch&&<p className="gostWarn"><TriangleAlert/>Нет подтверждённой воспроизводимой геометрии или это сборная/армированная деталь. Текущая модель не изменится.</p>}
   {error&&<p className="gostWarn" role="alert">{error}</p>}
   {active&&!p.cuff&&<button type="button" className="gostDetach" onClick={()=>set({ringGostKey:""})}>Убрать справочную привязку</button>}
   <p className="gostCaution"><TriangleAlert/><span>Справочные размеры для геометрии, примерки и прототипов. Допуски, состав материала, армирование и испытания не воспроизводятся автоматически. Не сертифицировано для тормозов, гидравлики и других нагруженных уплотнений.</span></p>
  </div>
 </details>
}
