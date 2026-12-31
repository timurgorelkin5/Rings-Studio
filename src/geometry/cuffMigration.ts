import type { Params } from "./model.ts";

// Since 1.3.10 the standalone inward Type 1 is represented by Type 1
// with its radial reflection flag. Legacy type 7 was intrinsically mirrored.
export function normalizeCuffProfile(p: Params): Params {
  if(!p.cuff || p.cuffKind!==7) return p;
  if(p.cuffMirror!==undefined&&typeof p.cuffMirror!=="boolean") throw Error("Некорректный разворот профиля");
  return {...p,cuffKind:1,cuffMirror:!p.cuffMirror};
}

export function migrateMirrorPreferences(saved: unknown, recent: unknown): boolean[] {
  const values=Array.isArray(saved)?saved:[];
  const flags=Array.from({length:values.length>8?values.length:7},(_,k)=>k!==7&&values[k]===true);
  if(values.length===8) {
    // When both old presets had their own preference, retain the most
    // recently used orientation. Existing untouched Type 1 stays unchanged.
    const active=Array.isArray(recent)?recent.find(v=>v?.cuff===true&&(v.cuffKind===1||v.cuffKind===7)):undefined;
    if(active?.cuffKind===7) flags[1]=values[7]!==true;
  }
  return flags;
}
