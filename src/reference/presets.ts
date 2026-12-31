import { defaults, cuff, cuffTypeDefaults, densities, colors, geometry, type Params } from "../geometry/model.ts";
import { cuffAdvancedDefaults, readCuffDetails } from "../geometry/cuffDetails.ts";
import { cuffReferenceKinds, isSelectableCuffKind, lookupCuffReference, findReference } from "./catalog.ts";

// Decode current and historical project JSON; the legacy Type 1 inward ID 7
// is normalized to Type 1 with inverted reflection. Reference metadata does
// not replace the independently saved physical dimensions.
export function decodeProject(raw:unknown):Params{
 if(!raw||typeof raw!=="object"||Array.isArray(raw))throw Error("Некорректный файл пресета");
 let obj:any=raw;
 if(obj.dia_int!==undefined){
   const oldKind=obj.cuff_type===undefined?0:obj.cuff_type;
   if(!Number.isInteger(oldKind)||!(oldKind===7||isSelectableCuffKind(oldKind)))throw Error();
   if(obj.cuff_mirror!==undefined&&typeof obj.cuff_mirror!=="boolean")throw Error();
   const kind=oldKind===7?1:oldKind,mirror=obj.cuff_mirror===true;
   let base=cuffTypeDefaults(kind);
   if(cuffReferenceKinds.includes(kind)){
     const n=obj.cuff_gost_size??0,key=obj.cuff_gost_key;
     if(!Number.isInteger(n)||n<0||key!==undefined&&typeof key!=="string")throw Error();
     const entry=lookupCuffReference(kind,n,key);
     if(!entry?.patch)throw Error("Неизвестный справочный типоразмер.");
     base={...base,...entry.patch(),cuffGostSize:entry.index??n};
   }
   obj={
     ...base,cuffMirror:oldKind===7?!mirror:mirror,ringGostKey:"",
     id:obj.dia_int,dia_ext:obj.dia_ext,h:obj.height,wall:obj.wall,
     ...(kind===0?{wall_ring:obj.wall_ring,lip_start:obj.lip_start??0}:
     {wall_ring:obj.wall_ring===undefined?base.wall_ring:obj.wall_ring,cuffBase:obj.cuff_base,cuffFillet:obj.cuff_fillet}),
     nx:obj.nx??1,ny:obj.ny??1,gap:obj.gap??4,...readCuffDetails(obj.cuff_advanced,kind),
   };
 }else if(obj.cuff)throw Error("Этот пресет создан для старой манжеты 1.0");
 else {
   const reference=obj.ringGostKey;
   if(reference!==undefined&&typeof reference!=="string")throw Error();
   const entry=reference?findReference(reference):undefined;
   const knDefaults=Object.fromEntries(Object.entries(defaults).filter(([k])=>k.startsWith("gostKn")));
   obj={...knDefaults,...cuffAdvancedDefaults,dia_ext:cuff.dia_ext,wall_ring:cuff.wall_ring,lip_start:0,
     cuffKind:0,cuffBase:defaults.cuffBase,cuffFillet:defaults.cuffFillet,cuffMirror:false,...obj,
     ringGostKey:entry&&!entry.cuff&&entry.patch?reference:"",cuffGostSize:0};
 }
 const next={...defaults};
 for(const k of Object.keys(defaults) as (keyof Params)[]){
   if(typeof obj[k]!==typeof defaults[k]||(typeof obj[k]==="number"&&(!Number.isFinite(obj[k])||Math.abs(obj[k])>2000)))throw Error();
   Object.assign(next,{[k]:obj[k]});
 }
 if(![0,1,2,3,4,5].includes(next.shape)||!Object.hasOwn(densities,next.material)||!colors[next.color]||
  next.detail%8||next.detail<8||next.detail>128||next.segments<24||next.segments>512||!Number.isInteger(next.segments)||
  ![0,1,2].includes(next.mode)||!isSelectableCuffKind(next.cuffKind)||!Number.isInteger(next.cuffGostSize)||next.cuffGostSize<0)throw Error();
 geometry(next);
 return next;
}
