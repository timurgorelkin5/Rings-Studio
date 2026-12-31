// Independent axisymmetric pressure-fitting ring КН, ГОСТ 6557-89.
// Official scan, drawing 1 p.2 and complete table 1 p.3, nominal dimensions.
// The drawing gives a 1.0±0.5 mm land, at most 0.5 mm upper internal vertical
// edge and R1 max; choose 1.0 mm, 0.5 mm, and sharp (R=0) respectively.
// This is editable nominal geometry, not material certification or a validated seal.
export const gostSpecialRingDefaults={
 gostKnD1:24, gostKnD2:22, gostKnStep:2, gostKnGrooveHeight:4,
 gostKnOuterHeight:5, gostKnLipLand:1, gostKnLipDepth:.5,
};
export type GostKnParams=typeof gostSpecialRingDefaults & {id:number};
export function gostKnProfile(p:GostKnParams,r:number,w:number,H:number):[number,number][] {
 const offset=r-p.id/2, R=r+w;
 const g1=p.gostKnD1/2+offset,g2=p.gostKnD2/2+offset;
 const step=p.gostKnStep,gz=p.gostKnGrooveHeight,oz=p.gostKnOuterHeight,land=p.gostKnLipLand,depth=p.gostKnLipDepth;
 if(![r,R,H,g1,g2,step,gz,oz,land,depth].every(Number.isFinite) ||
 !(r>0&&r<g2&&g2<g1&&g1<R&&land>0&&r+land<R&&step>0&&step<gz&&gz<H-depth&&oz>0&&oz<H&&depth>=0&&depth<=.5))
 throw Error("Проверьте размеры фигурного кольца КН: d < d₂ < d₁ < D, 0 < h < h₁ < H − глубина кромки, 0 < h₂ < H, ширина площадки меньше радиальной толщины.");
 const path:[number,number][]=[
  [g2,0],[R,0],[R,oz],[r+land,H],[r,H],
 ];
 if(depth>0) path.push([r,H-depth]);
 path.push([g1,gz],[g1,step],[g2,step]);
 return path;
}
// [DN, outside D, axial H, top bore d, groove d1, bottom bore d2,
// lower step h, inner groove upper h1, outer shoulder h2]
export const gostKnRows=[
 [25,32,6,19,24,22,2,4,5],
 [50,61.5,9,46,51.5,48,2.5,5,7.5],
 [70,76.5,10,60,67.5,64,3,6,8],
 [80,87,11,70,78,74,3,7,9],
 [90,108,11,91,99,95,3,7,9],
 [110,121,11,104,112,108,3,7,9],
 [150,162,12,140,148,144,3,7.5,10]
] as const;
export const gostKnPreset=(row:typeof gostKnRows[number])=>{
 const [dn,D,H,d,d1,d2,h,h1,h2]=row;
 return {dn,D,H,d,d1,d2,h,h1,h2,params:{
  cuff:false,shape:5,mode:0,id:d,wall:(D-d)/2,h:H,allow:0,shrink:0,flat:false,round:0,bevel:0,
  gostKnD1:d1,gostKnD2:d2,gostKnStep:h,gostKnGrooveHeight:h1,gostKnOuterHeight:h2,
  gostKnLipLand:1,gostKnLipDepth:.5,
 }};
};
