import {cuffAdvancedDefaults,supportedCuffDetails,type CuffAdvanced,type CuffDetailKey} from './cuffDetails.ts';
import type {Params,P} from './model.ts';

// Generic compact L and cup/umbrella section prototypes. Coordinates are
// generated from the user's dimensions; nothing is a calibrated brake part.
// x is radial distance from ID and z is axial height from the seat.
type CompactSection={path:P[];weights:number[];custom:Array<number|undefined>;auto:CuffAdvanced};
const invalid=()=>{throw Error('Размеры компактного профиля не помещаются в сечение. Измените толщину, высоту или верните авто.');};
const positive=(v:number)=>Number.isFinite(v)&&v>.002;
export function compactCuffSection(p:Params):CompactSection{
  const {cuffKind:k,h,wall:lip,wall_ring:seat,cuffBase:base,cuffFillet:fillet}=p,w=(p.dia_ext-p.id)/2,rise=h-base;
  if(![4,5,6].includes(k)||![w,h,lip,seat,base,rise].every(positive)||!Number.isFinite(fillet)||fillet<0||seat>=w-.02)invalid();
  const auto={...cuffAdvancedDefaults},valid=supportedCuffDetails(k);
  const manual=(key:CuffDetailKey)=>(p[key]??-1)!==-1;
  for(const key of valid)if(manual(key)){
    const value=p[key];
    if(!Number.isFinite(value)||value<0||value>(key.endsWith('Radius')?50:Math.max(w,h))||(!key.endsWith('Radius')&&!positive(value)))invalid();
  }
  const pick=(key:CuffDetailKey,def:number)=>{auto[key]=def;return manual(key)?p[key]:def;};
  let path:P[]=[],heel:number[]=[],shoulder:number[]=[],tip:number[]=[],root:number[]=[],support:number[]=[],notch:number[]=[];
  if(k===4||k===5){
    // L: broad low seat and a single free tapered lip. No second tall wall
    // and no industrial shaft-seal profile. The mirror retains exact dimensions.
    const shoulderH=pick('cuffShoulderHeight',base*.325),shoulderOffset=pick('cuffShoulderOffset',(w-seat)*(.09/.33));
    const shoulderX=seat+shoulderOffset;
    const face=pick('cuffTipFace',Math.min(h*(.11/.73),rise*.5));
    if(![shoulderH,shoulderOffset,face].every(positive)||shoulderH>=base-.02||shoulderX>=w-.02||base>=h-face-.02)invalid();
    const outsideAtBase=shoulderX+(w-shoulderX)*(base-shoulderH)/(h-face-shoulderH);
    const rootWidth=pick('cuffRootWidth',outsideAtBase-w*.5),rootX=outsideAtBase-rootWidth;
    if(!positive(rootWidth)||rootWidth<=lip+.005||rootX<=.02||rootX>=w-lip-.02)invalid();
    path=[[0,base],[0,0],[seat,0],[shoulderX,shoulderH],[w,h-face],[w,h],[w-lip,h],[rootX,base]];
    heel=[1,2];shoulder=[3];tip=[4,5,6];root=[7];support=[0];
  }else{
    // Umbrella-shaped prototype: a compact central seating pad and a lower
    // outward deflected skirt. Each contour landmark corresponds to a dimension.
    const inset=pick('cuffHeelChamferWidth',w*.08),chamferH=pick('cuffHeelChamferHeight',h*(.06/.73));
    const shoulderOffset=pick('cuffShoulderOffset',(w-seat)*(.07/.53)),shoulderX=seat+shoulderOffset;
    const notchWidth=pick('cuffSkirtNotchWidth',seat*(.02/.47)),notchX=seat-notchWidth;
    const notchH=pick('cuffSkirtNotchHeight',base+rise*(.15/.58));
    const rootOffset=pick('cuffSkirtRootOffset',(w-seat)*(.11/.53)),rootX=seat+rootOffset;
    const rootH=pick('cuffSkirtRootHeight',notchH+(h-notchH)*(.06/.43));
    const tipH=pick('cuffSkirtTipHeight',h*(.17/.73)),tipTop=tipH+lip;
    const topWidth=pick('cuffSkirtTopWidth',w*.44),upperShoulder=pick('cuffSkirtShoulderWidth',w*.68),upperH=pick('cuffSkirtShoulderHeight',h*(.59/.73));
    if(![inset,chamferH,shoulderOffset,notchWidth,notchH,rootOffset,rootH,tipH,topWidth,upperShoulder,upperH].every(positive)||
       inset>=seat-.02||chamferH>=h-.02||shoulderX>=w-.02||notchX<=inset+.02||
       notchH<=base+.02||rootH<=notchH+.02||rootX<=notchX+.02||rootX>=w-.02||
       tipH>=rootH-.02||tipTop>=upperH-.02||upperH>=h-.02||topWidth>=upperShoulder-.02||upperShoulder>=w-.02||
       upperH<=rootH+.02||lip>=h-.02)invalid();
    path=[[0,h],[0,chamferH],[inset,0],[seat,0],[shoulderX,base],[notchX,notchH],[rootX,rootH],[w,tipH],[w,tipTop],[upperShoulder,upperH],[topWidth,h]];
    heel=[1,2,3];shoulder=[4,9];tip=[7,8];root=[6];notch=[5];support=[0,10];
  }
  const weights=path.map(()=>1),custom:Array<number|undefined>=path.map(()=>undefined);
  const radius=(key:CuffDetailKey,ids:number[],def:number)=>{
    if(!ids.length)return;
    const value=pick(key,def);
    for(const i of ids){weights[i]=fillet>0?def/fillet:1;if(manual(key))custom[i]=value;}
  };
  radius('cuffHeelRadius',heel,fillet*.65);
  radius('cuffShoulderRadius',shoulder,fillet*.45);
  radius('cuffTipRadius',tip,fillet*.42);
  radius('cuffRootRadius',root,Math.min(fillet,.10,rise*.10));
  radius('cuffSupportRadius',support,fillet*.55);
  radius('cuffSkirtNotchRadius',notch,Math.min(fillet*.5,.10,rise*.08));
  if(path.some(([x,z])=>!Number.isFinite(x)||!Number.isFinite(z)||x<0||x>w||z<0||z>h))invalid();
  const area=path.reduce((sum,[x,z],i)=>{const [u,v]=path[(i+1)%path.length];return sum+(x*v-z*u)/2},0);
  if(area<=0)invalid();
  if(k===5){path=path.map(([x,z])=>[w-x,z] as P).reverse();weights.reverse();custom.reverse();}
  return {path,weights,custom,auto};
}