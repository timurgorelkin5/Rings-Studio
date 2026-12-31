import {cuffAdvancedDefaults,supportedCuffDetails,type CuffAdvanced,type CuffDetailKey} from './cuffDetails.ts';
import type {Params,P} from './model.ts';

// Independently transcribed, selected sizes from the official printed scans.
// Not an exhaustive standard catalogue; this is editable geometry only.
// Nominal interface dimensions and free-state model envelope are different.
export type GostCuffPreset={
  kind:number; index:number; key:string; standard:string; label:string; nominalId:number; nominalOd:number|null;
  id:number; od:number; h:number; source:string; heelId:number; heelWidth:number;
  shoulder:number; grooveFloor:number; grooveOpening:number; innerHeight:number;
  tipFace:number; heelChamfer:number; grooveRadius:number; shoulderRadius:number;
  outerCurveRadius:number; innerCurveRadius:number;
};
const rows:GostCuffPreset[]=[];
const add=(r:Omit<GostCuffPreset,'index'|'key'>)=>{
  const index=rows.filter(v=>v.kind===r.kind).length;
  rows.push({...r,index,key:'gost-'+r.kind+'-'+index});
};
const h84='https://storage.ua.prom.st/2891683_gost_14896_84.pdf';
const h54='https://meganorm.ru/Data2/1/4294768/4294768077.pdf';
const p72='https://files.stroyinf.ru/Data2/1/4294822/4294822997.pdf';
// 14896-84 fig.1/table 1 and fig.2/table 2 (selected first page rows).
// [designation D, mating d, reference heel d1, physical tip d2, top width b, groove opening b1]
for(const [D,d,d1,d2,b,b1] of [
 [12,4,4.2,2.5,5.5,3.5],[13,5,5.2,3.5,5.5,3.5],[14,6,6.2,4.5,5.5,3.5],
 [16,8,8.2,5.5,6.5,4],[18,10,10.2,7.5,6.5,4],[20,12,12.2,9.5,6.5,4],[22,14,14.2,11.5,6.5,4],
 [25,15,15.3,12,8,4.5],[26,16,16.3,13,8,4.5],[28,18,18.3,15,8,4.5],
 [30,20,20.3,17,8,4.5],[32,22,22.3,19,8,4.5],[35,25,25.3,22,8,4.5],
 [36,26,26.3,23,8,4.5],[37,27,27.3,24,8,4.5],[38,28,28.3,25,8,4.5],[40,30,30.3,27,8,4.5],[42,32,32.3,29,8,4.5]
]){
  const large=D>=25,h=large?7:6;
  add({kind:8,standard:'ГОСТ 14896-84 (1)',label:D+'×'+d,nominalId:d,nominalOd:D,id:d2,od:+(d2+2*b).toFixed(3),h,
    source:h84+'#page=3',heelId:d1,heelWidth:large?4.7:3.8,shoulder:large?3.5:3,grooveFloor:large?4.3:3.5,grooveOpening:b1,
    innerHeight:h,tipFace:.5,heelChamfer:0,grooveRadius:.5,shoulderRadius:.5,outerCurveRadius:0,innerCurveRadius:0});
}
// 14896-84 consolidated edition fig.8/table 8. Type 3 (type 2 excluded).
// Dash in mating-cylinder column is retained as null rather than guessed.
for(const [designation,d,D,d1,d2] of [
 [12,4,12,4.2,2.8],[13,5,null,5.2,3.8],[14,6,null,6.2,4.8],[16,8,16,8.2,6.8],
 [18,10,null,10.2,8.8],[20,12,20,12.2,10.8],[22,14,null,14.2,12.8],[24,16,null,16.2,14.8]
] as Array<[number,number,number|null,number,number]>){
  add({kind:9,standard:'ГОСТ 14896-84 (3)',label:designation+'×'+d,nominalId:d,nominalOd:D,id:d2,od:+(d2+10.4).toFixed(3),h:5,
    source:h84+'#page=8',heelId:d1,heelWidth:3.8,shoulder:3,grooveFloor:3.5,grooveOpening:3.2,
    innerHeight:5,tipFace:.5,heelChamfer:0,grooveRadius:.5,shoulderRadius:1,outerCurveRadius:0,innerCurveRadius:0});
}
// Historical 6969-54, pp.15-16. Selected table rows; star-marked sizes omitted.
// [mating d,D, physical heel d1,D1, free-state lip d2,D2,H,h,R1,R2,R3,h1,f]
for(const [d,D,d1,D1,d2,D2,H,h,R1,R2,R3,h1,f] of [
 [6,14,6.4,13.6,4.8,15.2,4,2,10,3,1,2.5,.6],
 [8,16,8.4,15.6,6.8,17.2,4,2,10,3,1,2.5,.6],
 [10,18,10.4,17.6,8.8,19.2,4,2,10,3,1,2.5,.6],
 [12,20,12.4,19.6,10.8,21.2,4,2,10,3,1,2.5,.6],
 [14,22,14.4,21.6,12.8,23.2,4,2,10,3,1,2.5,.6],
 [10,22,10.6,21.4,8.2,23.8,6,3,15,4.5,1.5,3.8,1],
 [16,28,16.6,27.4,14.2,29.8,6,3,15,4.5,1.5,3.8,1],
 [18,30,18.6,29.4,16.2,31.8,6,3,15,4.5,1.5,3.8,1],
 [20,32,20.6,31.4,18.2,33.8,6,3,15,4.5,1.5,3.8,1],
 [14,30,14.8,29.2,11.6,32.4,8,4,20,6,2,5.2,1.2],
 [16,32,16.8,31.2,13.6,34.4,8,4,20,6,2,5.2,1.2],
 [22,38,22.8,37.2,19.6,40.4,8,4,20,6,2,5.2,1.2]
]){
  // Opening dimension B denotes mating width, not the physical groove width.
  // Curve landmarks not dimensioned in the scan are model approximations,
  // while all displayed diameters and H originate directly in the table.
  const width=(D2-d2)/2;
  add({kind:10,standard:'ГОСТ 6969-54 (исторический)',label:D+'×'+d,nominalId:d,nominalOd:D,id:d2,od:D2,h:H,source:h54+'#page=5',
    heelId:d1,heelWidth:+((D1-d1)/2).toFixed(3),shoulder:+(H-h1).toFixed(3),grooveFloor:h,grooveOpening:width*.76,
    innerHeight:H,tipFace:Math.min(.25,H*.06),heelChamfer:f,grooveRadius:R3,shoulderRadius:0,outerCurveRadius:R1,innerCurveRadius:R2});
}
// 6678-72 fig.2/table 3. PNEUMATIC rod seals, not hydraulic certification.
// [nominal rod d, free ID d1, heel ID d2, free OD D1, heel OD D2, d3,
// H, H1, H2, base h, b, root radius r, corner r1]
for(const [d,d1,d2,D1,D2,d3,H,H1,H2,h,b,r,r1] of [
 [5,4,6,14,12,9,4,3.5,1.5,1,1,.5,.25],[6,5,7,15,13,10,4,3.5,1.5,1,1,.5,.25],
 [8,7,9,17,15,12,4,3.5,1.5,1,1,.5,.25],[9,8,10,18,16,13,4,3.5,1.5,1,1,.5,.25],
 [10,9,12,21,19,15.5,5,4.5,2,1,1,.5,.25],[11,10,13,22,20,16.5,5,4.5,2,1,1,.5,.25],
 [12,11,14,23,21,17.5,5,4.5,2,1,1,.5,.25],[14,13,16,25,23,19.5,5,4.5,2,1,1,.5,.25],
 [16,15,18,29,27,22.5,6,5.5,2.5,1.5,1.5,.8,.25],[18,17,20,31,29,24.5,6,5.5,2.5,1.5,1.5,.8,.25],
 [20,19,22,33.5,31,26.5,6,5.5,2.5,1.5,1.5,.8,.25],[22,21,24,35.5,33,28.5,6,5.5,2.5,1.5,1.5,.8,.25],
 [25,24,27,38.5,36,31.5,6,5.5,2.5,1.5,1.5,.8,.25],[28,27,30,41.5,39,34.5,6,5.5,2.5,1.5,1.5,.8,.25],
 [32,31,34,45.5,43,38.5,6,5.5,2.5,1.5,1.5,.8,.25],[36,34.5,38,49.5,47,42.5,6,5.5,2.5,1.5,1.5,.8,.25],
 [40,38.5,42,53.5,51,46.5,6,5.5,2.5,1.5,1.5,.8,.25],[45,43.55,48,60.5,58,53,6,5.5,2.5,1.5,1.5,.8,.25],
 [50,48.5,53,65.5,63,58,6,5.5,2.5,1.5,1.5,.8,.25],[56,54,59,71.5,69,64,6,5.5,2.5,1.5,1.5,.8,.25],
 [60,58,63,75.5,73,68,6,5.5,2.5,1.5,1.5,.8,.25]
]){
  add({kind:11,standard:'ГОСТ 6678-72 (пневматика, 2)',label:'d '+d,nominalId:d,nominalOd:null,id:d1,od:D1,h:H,
    source:p72+'#page=5',heelId:d2,heelWidth:(D2-d2)/2,shoulder:h,grooveFloor:H2,
    grooveOpening:Math.max(.7,(D1-d1)/2-2*b),innerHeight:H1,tipFace:r1,heelChamfer:0,grooveRadius:r,shoulderRadius:r1,outerCurveRadius:0,innerCurveRadius:0});
}
export const GOST_CUFF_PRESETS:readonly GostCuffPreset[]=rows;
export const isGostCuff=(kind:number)=>kind>=8&&kind<=11&&Number.isInteger(kind);
export const gostCuffPresets=(kind:number):readonly GostCuffPreset[]=>rows.filter(r=>r.kind===kind);
function rowFor(kind:number,index:number){
  const row=rows.find(p=>p.kind===kind&&p.index===index);
  if(!row)throw Error('Неизвестный справочный размер манжеты.');
  return row;
}
export function gostCuffPresetParams(kind:number,index:number):Partial<Params>{
  const r=rowFor(kind,index),w=(r.od-r.id)/2,t=(w-r.grooveOpening)/2;
  return {...cuffAdvancedDefaults,cuff:true,cuffKind:kind,cuffGostSize:index,id:r.id,dia_ext:r.od,h:r.h,wall:t,wall_ring:t,
    cuffBase:r.shoulder,cuffFillet:r.shoulderRadius,shaft:r.nominalId};
}
type Section={path:P[];weights:number[];custom:Array<number|undefined>;auto:CuffAdvanced};
const invalid=()=>{throw Error('Справочная геометрия не помещается: проверьте ширину основания, толщины, высоту и углы кромок.')};
const pick=(p:Params,key:CuffDetailKey,def:number)=>p[key]>=0?p[key]:def;
const angle=(dx:number,dz:number)=>Math.atan2(dx,dz)*180/Math.PI;
const tan=(v:number)=>Math.tan(v*Math.PI/180);
// Two complete lip branches. Adjusting an inclination moves the outer AND
// inner root by the identical radial delta. The heel and the contact tips stay
// fixed; valid dimensions are enforced by the caller's section intersection test.
export function gostCuffSection(p:Params):Section{
  if(![p.id,p.dia_ext,p.h,p.wall,p.wall_ring,p.cuffBase,p.cuffFillet].every(Number.isFinite)||p.id<.1||p.id>500||p.dia_ext<=p.id||p.dia_ext>700||p.h<.1||p.h>350||p.wall<.1||p.wall>50||p.wall_ring<.01||p.wall_ring>50||p.cuffBase<.05||p.cuffFillet<0||p.cuffFillet>50)invalid();
  for(const key of supportedCuffDetails(p.cuffKind)){const v=p[key]??-1;if(!Number.isFinite(v)||v<0&&v!==-1)invalid();}
  const r=rowFor(p.cuffKind,p.cuffGostSize??0),w=(p.dia_ext-p.id)/2,h=p.h,s=p.cuffBase,
    rw=(r.od-r.id)/2,scale=w/rw,sz=h/r.h;
  const auto={...cuffAdvancedDefaults};
  function value(k:CuffDetailKey,def:number){auto[k]=def;return pick(p,k,def);}
  const heelW=value('cuffHeelWidth',r.heelWidth*scale),heelX=value('cuffShoulderOffset',(r.heelId-r.id)/2*scale);
  const xL=heelX,xR=xL+heelW;
  const hL=value('cuffHoodHeight',r.innerHeight*sz),hR=h;
  const floor=h-value('cuffGrooveDepth',h-r.grooveFloor*sz);
  const faceL=value('cuffTipFace',r.tipFace*sz),faceR=value('cuffOuterFace',r.tipFace*sz);
  const tipL=p.wall,tipR=p.wall_ring;
  const chamfer=value('cuffHeelChamferHeight',r.heelChamfer*sz),
    chamferW=value('cuffHeelChamferWidth',chamfer*tan(30));
  if(![w,h,s,xL,xR,hL,floor,faceL,faceR,tipL,tipR,chamfer,chamferW].every(Number.isFinite)||
    w<=.1||h<=.1||s<=.02||floor<=s+.015||hL<=floor+.03||hR<=floor+.03||xL<0||xR>w||
    heelW<=.05||faceL<0||faceR<0||faceL>=hL-floor-.01||faceR>=hR-floor-.01||
    tipL<=.02||tipR<=.02||tipL+tipR>=w-.035||chamfer<0||chamfer>=s||chamferW<0||2*chamferW>=heelW-.02)invalid();
  const topL=hL-faceL,topR=hR-faceR;
  const baseOuterL=xL*(topL-floor)/(topL-s);
  const baseOuterR=w-(w-xR)*(topR-floor)/(topR-s);
  const commonCenter=(xL+xR)/2;
  const rootGap=Math.min(.14*scale,(w-tipL-tipR)*.12,heelW*.12);
  const rootL=commonCenter-rootGap/2,rootR=commonCenter+rootGap/2;
  const angleL=value('cuffHoodAngle',angle(baseOuterL,topL-floor));
  const angleR=value('cuffOuterAngle',angle(w-baseOuterR,topR-floor));
  if(![angleL,angleR].every(a=>Number.isFinite(a)&&a>=0&&a<85))invalid();
  const shiftL=(topL-floor)*tan(angleL)-baseOuterL;
  const shiftR=w-(topR-floor)*tan(angleR)-baseOuterR;
  const outerL=baseOuterL+shiftL,outerR=baseOuterR+shiftR;
  const innerL=rootL+shiftL,innerR=rootR+shiftR;
  if(outerL<0||outerR>w||outerL>=innerL-.015||outerR<=innerR+.015||innerR<=innerL+.01||
    innerL<=tipL*.3||innerR>=w-tipR*.3)invalid();
  // Historical 6969 curved flank dimensions R1/R2 are
  // retained in the preset metadata; the editable model is an approximation
  // not a claim that the full historic manufacturing contour is reproduced.
  const path:P[]=[];const custom:Array<number|undefined>=[];
  const rootRounding=value('cuffRootRadius',r.grooveRadius*Math.min(scale,sz));
  const heelRadius=value('cuffHeelRadius',p.cuffFillet*.24);
  const shoulderRadius=value('cuffShoulderRadius',p.cuffFillet);
  const tipRadius=value('cuffTipRadius',0),outerTipRadius=value('cuffOuterTipRadius',0);
  const addP=(x:number,z:number,radius=0)=>{path.push([x,z]);custom.push(radius)};
  addP(0,hL); if(faceL>.003)addP(0,topL,tipRadius);
  addP(outerL,floor);
  addP(xL,s,shoulderRadius);
  if(chamfer>.003&&chamferW>.003)addP(xL,chamfer);
  addP(xL+chamferW,0,heelRadius);addP(xR-chamferW,0,heelRadius);
  if(chamfer>.003&&chamferW>.003)addP(xR,chamfer);
  addP(xR,s,shoulderRadius);addP(outerR,floor);
  if(faceR>.003)addP(w,topR,outerTipRadius);addP(w,hR);
  addP(w-tipR,hR,outerTipRadius);
  if(faceR>.003)addP((w-tipR)+(rootR-(w-tipR))*faceR/(hR-floor),topR);
  addP(innerR,floor,rootRounding);addP(innerL,floor,rootRounding);
  if(faceL>.003)addP(tipL+(rootL-tipL)*faceL/(hL-floor),topL);
  addP(tipL,hL,tipRadius);
  return {path,weights:path.map(()=>0),custom,auto};
}
