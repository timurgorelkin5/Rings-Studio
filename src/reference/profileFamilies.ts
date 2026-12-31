import { referenceRows, referenceForParams, type ReferenceRow } from './catalog.ts';
import type { Params } from '../geometry/model.ts';

// Only families with reproducible geometry belong in the direct picker.
// A family is independent from its reference size; a size is merely a valid
// starting point that can be edited in the ordinary inspector.
export type GostFamily = { id: string; label: string; standard: string; cuff: boolean; rows: readonly ReferenceRow[]; initial: ReferenceRow };
const ringDefs = [
 ['ring-9833','Круглое кольцо','ГОСТ 9833-73'],
 ['ring-11408','Прямоугольное кольцо','ОСТ 1 11408-88'],
 ['ring-23825','Защитное кольцо','ГОСТ 23825-79'],
 ['ring-5228','КЧМ · круглое кольцо','ГОСТ 5228-89'],
 ['ring-6557','КН · фигурное кольцо','ГОСТ 6557-89'],
] as const;
const cuffDefs = [
 [8,'Гидравлическая · тип 1','ГОСТ 14896-84'],
 [9,'Гидравлическая · тип 3','ГОСТ 14896-84'],
 [10,'Гидравлическая · историческая','ГОСТ 6969-54'],
 [11,'Пневматическая · тип 2','ГОСТ 6678-72'],
 [12,'Грязесъёмник · тип 1','ГОСТ 24811-81'],
 [13,'Грязесъёмник · тип 2','ГОСТ 24811-81'],
 [14,'Нажимное кольцо','ГОСТ 22704-77'],
 [15,'V-манжета · геометрия','ГОСТ 22704-77'],
 [16,'Опорное кольцо · без пазов','ГОСТ 22704-77'],
] as const;
function makeFamily(id:string,label:string,standard:string,cuff:boolean,match:(r:ReferenceRow)=>boolean):GostFamily {
 const rows=referenceRows.filter(r=>r.cuff===cuff&&!!r.patch&&match(r));
 // Choose the smallest available recommended reference to suit both printers.
 const initial=[...rows].filter(r=>r.recommended!==false).sort((a,b)=>(a.actual.outerDiameter??Infinity)-(b.actual.outerDiameter??Infinity))[0]??rows[0];
 if(!initial)throw Error('Missing modelable family '+id);
 return {id,label,standard,cuff,rows,initial};
}
export const gostProfileFamilies:readonly GostFamily[]=[
 ...ringDefs.map(([id,label,standard])=>makeFamily(id,label,standard,false,r=>r.standard===standard)),
 ...cuffDefs.map(([kind,label,standard])=>makeFamily('cuff-'+kind,label,standard,true,r=>r.kind===kind)),
];
export function activeGostFamily(p:Params):GostFamily|undefined{
 const row=referenceForParams(p);
 return row&&gostProfileFamilies.find(f=>f.rows.some(r=>r.key===row.key));
}
