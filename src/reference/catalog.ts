import { cuffTypeDefaults, defaults, type Params, type Model } from "../geometry/model.ts";
import { ringGostCatalog } from "../geometry/gostRings.ts";
import { GOST_CUFF_PRESETS, gostCuffPresetParams } from "../geometry/gostCuffs.ts";
import { GOST_SPECIAL_REFERENCES } from "../geometry/gostSpecialSeals.ts";

export type RefDims = Record<string, number | null | undefined>;
export type ReferenceRow = {
  key: string;
  cuff: boolean;
  category: string;
  standard: string;
  label: string;
  nominal: RefDims;
  actual: RefDims;
  source?: string;
  note?: string;
  recommended?: boolean;
  kind?: number;
  index?: number;
  patch?: () => Partial<Params>;
};

type RawRing = {
 key:string; standard:string; sizeLabel:string; category?:string;
 nominal?:RefDims; params?:Partial<Params>; source?:string;note?:string;recommended?:boolean;
};
type RawSpecial = {
 key:string;standard:string;label:string;category:string;source?:string;note?:string;
 nominal?:RefDims;params?:Partial<Params>;
};
const ringRows:ReferenceRow[]=(ringGostCatalog as readonly RawRing[]).map(r=>{
 const n=r.nominal??{},a=r.params;
 const nominal:RefDims={...n};
 // The rod and bore designations are not the free ring envelope.
 delete nominal.innerDiameter;delete nominal.outerDiameter;delete nominal.crossSection;delete nominal.height;
 return {
   key:r.key,cuff:false,category:r.category??"Кольца",standard:r.standard,label:r.sizeLabel,
   nominal,actual:a?{
     innerDiameter:a.id??n.innerDiameter,
     outerDiameter:n.outerDiameter??(a.id!==undefined&&a.wall!==undefined?a.id+2*a.wall:undefined),
     height:n.height??(a.shape===0?a.wall:a.h),
     crossSection:n.crossSection??a.wall
   }:{innerDiameter:n.innerDiameter,outerDiameter:n.outerDiameter,height:n.height,crossSection:n.crossSection},
   note:r.note,source:r.source,recommended:r.recommended,patch:a?()=>({...a,...(typeof n.rodDiameter==="number"?{shaft:n.rodDiameter}:{}),ringGostKey:r.key}):undefined
 };
});
const cuffRows:ReferenceRow[]=GOST_CUFF_PRESETS.map(r=>({
 key:r.key,cuff:true,category:r.kind===11?"Пневматические манжеты":r.kind===10?"Исторические стандарты":"Гидравлические манжеты",
 standard:r.standard,label:r.label,kind:r.kind,index:r.index,nominal:{d:r.nominalId,D:r.nominalOd},
 actual:{innerDiameter:r.id,outerDiameter:r.od,height:r.h},
 source:r.source,note:"Справочная геометрия свободного профиля; по проверенным строкам, не полный размерный ряд.",
 patch:()=>gostCuffPresetParams(r.kind,r.index)
}));
const specialRows:ReferenceRow[]=(GOST_SPECIAL_REFERENCES as readonly RawSpecial[]).map(r=>({
 key:r.key,cuff:true,category:r.category,standard:r.standard,label:r.label,
 nominal:{...(r.nominal??{})},
 actual:r.params?{innerDiameter:r.params.id,outerDiameter:r.params.dia_ext,height:r.params.h}:{},
 kind:r.params?.cuffKind,index:r.params?.cuffGostSize,
 source:r.source,note:r.note,patch:r.params?()=>({...r.params}):undefined
}));
export const referenceRows:readonly ReferenceRow[]=[...ringRows,...cuffRows,...specialRows];
export const cuffReferenceKinds=Array.from(new Set(referenceRows.filter(r=>r.cuff&&r.patch&&r.kind!==undefined).map(r=>r.kind!)));
export const isSelectableCuffKind=(kind:number)=>[0,1,2,3,4,5,6].includes(kind)||cuffReferenceKinds.includes(kind);
export const findReference=(key:string)=>referenceRows.find(r=>r.key===key);
export function referenceForParams(p:Params):ReferenceRow|undefined{
 return p.cuff?referenceRows.find(r=>r.cuff&&r.patch&&r.kind===p.cuffKind&&r.index===(p.cuffGostSize??0)):
 referenceRows.find(r=>!r.cuff&&r.patch&&r.key===p.ringGostKey);
}
export function lookupCuffReference(kind:number,index:number,key?:string):ReferenceRow|undefined{
 if(key!==undefined){const r=findReference(key);return r?.cuff&&r.patch&&r.kind===kind?r:undefined}
 return referenceRows.find(r=>r.cuff&&r.patch&&r.kind===kind&&r.index===index);
}
export function referenceParams(row:ReferenceRow,p:Params):Params{
 if(!row.patch)throw Error("В этом стандарте доступна только справочная карточка.");
 const patch=row.patch();
 if(row.cuff){
   const kind=row.kind??patch.cuffKind;
   if(kind===undefined||!cuffReferenceKinds.includes(kind))throw Error("Неизвестный справочный профиль.");
   return {...cuffTypeDefaults(kind),...patch,cuff:true,cuffKind:kind,cuffGostSize:row.index??patch.cuffGostSize??0,ringGostKey:"",
     nx:p.nx,ny:p.ny,gap:p.gap,color:p.color,material:p.material,nozzle:p.nozzle};
 }
 return {...p,...patch,cuff:false,cuffKind:0,cuffGostSize:0,cuffMirror:false,ringGostKey:row.key};
}
export function referenceModified(row:ReferenceRow,p:Params):boolean{
 if(!row.patch)return false;
 const patch=row.patch();
 const keys=Object.keys(patch) as (keyof Params)[];
 return !!p.cuffMirror&&p.cuff||keys.some(k=>k!=="ringGostKey"&&patch[k]!==undefined&&
   (typeof patch[k]==="number"?Math.abs(Number(p[k])-Number(patch[k]))>1e-5:p[k]!==patch[k]));
}
export function actualModelDimensions(m:Model|undefined,cuff:boolean):RefDims|undefined{
 if(!m)return undefined;
 const d=Math.min(...m.job.path.map(a=>a[0]))*2;
 return {innerDiameter:d,outerDiameter:m.d,height:m.height,...(!cuff?{crossSection:(m.d-d)/2}:{})};
}
