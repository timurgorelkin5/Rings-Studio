// Advanced cuff dimensions in mm (angles in degrees). -1 means automatic:
// leave the original profile landmark exactly where the basic generator puts it.
export const cuffAdvancedDefaults = {
  cuffHeelWidth:-1, cuffShoulderHeight:-1, cuffHoodHeight:-1, cuffHoodAngle:-1,
  cuffTipFace:-1, cuffTipWidth:-1, cuffRootWidth:-1,
  cuffSupportTop:-1, cuffSupportRoot:-1, cuffOuterAngle:-1,
  cuffOuterFace:-1, cuffOuterTip:-1, cuffOuterRoot:-1,
  cuffGrooveDepth:-1, cuffGrooveWidth:-1,
  cuffHeelRadius:-1, cuffShoulderRadius:-1, cuffRootRadius:-1, cuffTipRadius:-1,
  cuffSupportRadius:-1, cuffOuterTipRadius:-1, cuffInnerBevelAngle:-1,
  cuffShoulderOffset:-1, cuffHeelChamferWidth:-1, cuffHeelChamferHeight:-1,
  cuffSkirtNotchWidth:-1, cuffSkirtNotchHeight:-1, cuffSkirtRootOffset:-1, cuffSkirtRootHeight:-1,
  cuffSkirtTipHeight:-1, cuffSkirtTopWidth:-1, cuffSkirtShoulderWidth:-1, cuffSkirtShoulderHeight:-1, cuffSkirtNotchRadius:-1,
};
export type CuffDetailKey=keyof typeof cuffAdvancedDefaults;
export const cuffAdvancedKeys=Object.keys(cuffAdvancedDefaults) as CuffDetailKey[];
export type CuffAdvanced=typeof cuffAdvancedDefaults;
type Point=[number,number];
type Input=CuffAdvanced & {cuffKind:number;id:number;dia_ext:number;h:number;wall:number;wall_ring:number;cuffBase:number;cuffFillet:number;lip_start:number};
const kinds:Record<number,CuffDetailKey[]>={
  0:['cuffHeelWidth','cuffHoodHeight','cuffHoodAngle','cuffOuterAngle','cuffTipFace','cuffTipWidth','cuffSupportTop','cuffGrooveDepth','cuffHeelRadius','cuffShoulderRadius','cuffRootRadius','cuffTipRadius','cuffSupportRadius'],
  1:['cuffHeelWidth','cuffShoulderHeight','cuffHoodHeight','cuffHoodAngle','cuffOuterAngle','cuffTipFace','cuffRootWidth','cuffSupportTop','cuffGrooveDepth','cuffHeelRadius','cuffShoulderRadius','cuffRootRadius','cuffTipRadius','cuffSupportRadius'],
  2:['cuffHeelWidth','cuffShoulderHeight','cuffHoodHeight','cuffHoodAngle','cuffTipFace','cuffInnerBevelAngle','cuffRootWidth','cuffSupportTop','cuffSupportRoot','cuffOuterAngle','cuffOuterFace','cuffGrooveDepth','cuffHeelRadius','cuffShoulderRadius','cuffRootRadius','cuffTipRadius','cuffSupportRadius'],
  3:['cuffHeelWidth','cuffShoulderHeight','cuffHoodHeight','cuffHoodAngle','cuffTipFace','cuffRootWidth','cuffOuterAngle','cuffOuterFace','cuffOuterTip','cuffOuterRoot','cuffGrooveDepth','cuffGrooveWidth','cuffHeelRadius','cuffShoulderRadius','cuffRootRadius','cuffTipRadius','cuffOuterTipRadius'],
  4:['cuffShoulderHeight','cuffShoulderOffset','cuffTipFace','cuffRootWidth','cuffHeelRadius','cuffShoulderRadius','cuffRootRadius','cuffTipRadius','cuffSupportRadius'],
  5:['cuffShoulderHeight','cuffShoulderOffset','cuffTipFace','cuffRootWidth','cuffHeelRadius','cuffShoulderRadius','cuffRootRadius','cuffTipRadius','cuffSupportRadius'],
  6:['cuffHeelChamferWidth','cuffHeelChamferHeight','cuffShoulderOffset','cuffSkirtNotchWidth','cuffSkirtNotchHeight','cuffSkirtRootOffset','cuffSkirtRootHeight','cuffSkirtTipHeight','cuffSkirtTopWidth','cuffSkirtShoulderWidth','cuffSkirtShoulderHeight','cuffHeelRadius','cuffShoulderRadius','cuffRootRadius','cuffTipRadius','cuffSupportRadius','cuffSkirtNotchRadius'],
};
const gostKeys:CuffDetailKey[]=["cuffHeelWidth","cuffShoulderOffset","cuffHoodHeight","cuffHoodAngle","cuffOuterAngle","cuffTipFace","cuffOuterFace","cuffGrooveDepth","cuffHeelChamferWidth","cuffHeelChamferHeight","cuffHeelRadius","cuffShoulderRadius","cuffRootRadius","cuffTipRadius","cuffOuterTipRadius"];
export const supportedCuffDetails=(kind:number)=>kind>=8&&kind<=11?gostKeys:kinds[kind===7?1:kind]??[];
export const usesCuffDetails=(p:Input)=>supportedCuffDetails(p.cuffKind??0).some(k=>(p[k]??-1)!==-1);
export function cuffDetailValues(p:Input):Partial<CuffAdvanced>{return Object.fromEntries(supportedCuffDetails(p.cuffKind).filter(k=>(p[k]??-1)!==-1).map(k=>[k,p[k]]));}
const bad=()=>{throw Error('Расширенные размеры не помещаются в сечение. Уменьшите толщину, высоту или угол либо верните авто.');};
const sideX=(a:Point[],indices:number[],z:number)=>{
  for(let i=1;i<indices.length;i++){
    const [x0,z0]=a[indices[i-1]],[x1,z1]=a[indices[i]];
    if(z0!==z1&&z>=Math.min(z0,z1)-1e-8&&z<=Math.max(z0,z1)+1e-8)return x0+(x1-x0)*(z-z0)/(z1-z0);
  }
  return bad() as never;
};
const angle=(dx:number,dz:number)=>Math.atan2(dx,dz)*180/Math.PI;
const tan=(v:number)=>Math.tan(v*Math.PI/180);
// Default Type 2 hood inclination is deliberately more pronounced than the
// old nearly vertical wall. Preserve the previous heel, tip and radial
// thickness. The extra inclination is limited by the actual gap between roots
// and transition height so narrow sections remain usable. This is separate
// from the 22-degree end-face bevel.
export function type2DefaultHoodAngle(p:Input,a:Point[]):number{
  const kx=a[2][0],kz=a[2][1],tx=a[1][0],tz=a[1][1],root=a[10][1];
  const old=angle(kx-tx,tz-kz);
  if(root<=kz+.025||Math.min(tz,a[11][1])<=root+.004)return old;
  const basis=kx+(tx-kx)*(root-kz)/(tz-kz);
  const rk=a[5],rt=a[6],rr=a[9][1];
  const rb=rk[0]+(rt[0]-rk[0])*(rr-rk[1])/(rt[1]-rk[1]);
  const rightShift=p.cuffOuterAngle>=0?rt[0]-(rt[1]-rr)*tan(p.cuffOuterAngle)-rb:0;
  // Retain a small open groove rather than pinching it shut. For the standard
  // dimensions the requested +9 degrees remains unchanged across 0.3–1 mm
  // lip widths; adaptive fallback is only for genuinely constrained sections.
  const gap=a[9][0]+rightShift-a[10][0];
  const cap=basis+Math.max(0,Math.min(gap*.96,gap-.012));
  const bendMax=kx+(root-kz)*tan(65)*.96;
  return Math.max(old,Math.min(old+9,angle(Math.min(cap,bendMax)-tx,tz-root)));
}
// Type 2 has a gently descending inner lip face toward the open groove.
// Bound the drop for very narrow/short tips so the edge keeps its land.
export function type2InnerTipDrop(width:number,face:number,rise:number,manualAngle?:number):number{
  // Auto aims at 22 degrees, retaining a straight contact land even in tight
  // dimensions. A manual angle is never silently reduced: reject if it cannot
  // fit the selected tip thickness / axial rise. The section intersection check remains authoritative.
  if(manualAngle===undefined)return Math.min(width*tan(22),face*.94,rise*.08);
  const drop=width*tan(manualAngle);
  if(!Number.isFinite(drop)||manualAngle<0||manualAngle>89||drop>=rise*.85)bad();
  return drop;
}
// Legacy stable nine-landmark profile: duplicate zero heel/tip lands are removed
// only after applying manual dimensions, unlike the exact old automatic branch.
export function legacyDetailPath(p:Input):Point[]{
  const w=(p.dia_ext-p.id)/2,s=p.wall_ring,start=p.lip_start;
  const hx=Math.sqrt(p.wall*p.wall-.16),hy=start+p.wall/Math.sin(Math.atan((w-s)/(p.h-start-.4)));
  return [[0,p.h],[0,0],[s,0],[s,start],[w,p.h-.4],[w,p.h],[w-hx,p.h],[s,hy],[s,p.h]];
}
function groups(kind:number){
  if(kind===0)return {heel:[1,2],shoulder:[3],root:[7],tip:[4,5,6],support:[0,8],outer:[]};
  if(kind===1)return {heel:[1,2],shoulder:[3],root:[7,8],tip:[4,5,6],support:[0,9],outer:[]};
  if(kind===2)return {heel:[3,4],shoulder:[2,5],root:[9,10],tip:[0,1,11],support:[6,7,8],outer:[]};
  return {heel:[5,6],shoulder:[3,4,7,8],root:[13,14,15,16],tip:[0,1,17],support:[],outer:[10,11,12]};
}
export function standardCuffDetails(p:Input,a:Point[]):CuffAdvanced{
  const k=p.cuffKind??0,w=(p.dia_ext-p.id)/2,h=p.h;
  const radius=k===0?0:p.cuffFillet,rootRadius=k===0?0:Math.min(radius,.15,(h-p.cuffBase)*.08);
  const v={...cuffAdvancedDefaults,cuffHeelRadius:radius*(k===0?0:k===1?.14:k===2?.2:1),
    cuffShoulderRadius:radius*(k===0?0:k===1?2.4:k===2?.14:1),cuffRootRadius:rootRadius,cuffTipRadius:radius*(k===0?0:k===1?.28:k===2?.45:1),
    cuffSupportRadius:radius*(k===0?0:k===1?.28:.45),cuffOuterTipRadius:radius};
  if(k===0)Object.assign(v,{cuffHeelWidth:a[2][0],cuffHoodHeight:a[5][1],cuffHoodAngle:angle(w-a[3][0],a[4][1]-a[3][1]),cuffTipFace:a[5][1]-a[4][1],cuffTipWidth:w-a[6][0],cuffSupportTop:a[8][0],cuffOuterAngle:0,cuffGrooveDepth:h-a[7][1]});
  else if(k===1)Object.assign(v,{cuffHeelWidth:a[2][0],cuffShoulderHeight:a[3][1],cuffHoodHeight:a[5][1],cuffHoodAngle:angle(w-a[3][0],a[4][1]-a[3][1]),cuffTipFace:a[5][1]-a[4][1],cuffRootWidth:sideX(a,[2,3,4,5],a[7][1])-a[7][0],cuffSupportTop:a[9][0],cuffOuterAngle:0,cuffGrooveDepth:h-a[7][1]});
  else if(k===2)Object.assign(v,{cuffHeelWidth:a[4][0]-a[3][0],cuffShoulderHeight:a[2][1],cuffHoodHeight:a[0][1],cuffHoodAngle:angle(a[2][0],a[1][1]-a[2][1]),cuffTipFace:a[0][1]-a[1][1],cuffRootWidth:a[10][0]-sideX(a,[0,1,2,3],a[10][1]),cuffSupportRoot:sideX(a,[4,5,6,7],a[9][1])-a[9][0],cuffSupportTop:w-a[8][0],cuffOuterAngle:angle(w-a[5][0],a[6][1]-a[5][1]),cuffOuterFace:h-a[6][1],cuffInnerBevelAngle:angle(a[0][1]-a[11][1],a[11][0]-a[0][0]),cuffGrooveDepth:h-a[9][1]});
  else Object.assign(v,{cuffHeelWidth:a[6][0]-a[5][0],cuffShoulderHeight:a[3][1],cuffHoodHeight:a[0][1],cuffHoodAngle:angle(a[2][0],a[1][1]-a[2][1]),cuffTipFace:a[0][1]-a[1][1],cuffRootWidth:a[16][0]-sideX(a,[0,1,2,3,4,5],a[16][1]),cuffOuterAngle:angle(w-a[9][0],a[10][1]-a[9][1]),cuffOuterFace:h-a[10][1],cuffOuterTip:w-a[12][0],cuffOuterRoot:sideX(a,[6,7,8,9,10,11],a[13][1])-a[13][0],cuffGrooveDepth:h-a[14][1],cuffGrooveWidth:a[14][0]-a[15][0]});
  return v;
}
// A hood angle is a whole-section inclination, not the position of just one
// exterior vertex. Shear both boundaries by the same radial displacement at
// each axial level, anchored at the unchanged heel and complete free tip.
// Breakpoints on a flank are sampled on the original straight segment, so
// the two walls keep exactly the same radial thickness at equal heights.
type HoodShift={chain:number[];heel:number;knee:number;tip:number;innerTip:number;direction:1|-1;target:number;root?:number};
function coherentHoods(a:Point[],weights:number[],custom:Array<number|undefined>,specs:HoodShift[],w:number,support?:{root:number;top:number;chain:number[];angle:number}){
  type Shift={at:(z:number)=>number;breaks:number[]};
  const vertexShifts=new Map<number,Shift>(),edgeShifts=new Map<string,Shift>();
  for(const s of specs){
    const floor=a[s.heel][1],kz=a[s.knee][1],tz=a[s.tip][1],anchor=Math.min(tz,a[s.innerTip][1]);
    const tipX=a[s.tip][0],kneeX=a[s.knee][0];
    // Single straight-flank hoods start at the actual groove root (not the
    // lower heel corner). Keep that lower heel corner fixed and blend the
    // changed inclination to it continuously, rather than pulling a single
    // low exterior vertex inward. The U's two existing shoulders stay fixed.
    const smooth=s.root!==undefined;
    const basis=smooth?a[s.root!][1]:kz,lower=smooth?kz:floor;
    const basisX=kneeX+(tipX-kneeX)*(basis-kz)/(tz-kz);
    const target=tipX+s.direction*(tz-basis)*tan(s.target),delta=target-basisX;
    if(Math.abs(delta)<1e-10)continue;
    if(!Number.isFinite(delta)||basis<=lower+(smooth?.025:.004)||anchor<=basis+.004||tz<=basis+.004)
      throw Error('Для такого изменения наклона недостаточно высоты перехода. Увеличьте высоту основания или выберите другой угол.');
    if(target<0||target>w||Math.abs(target-(smooth?kneeX:a[s.heel][0]))/(basis-lower)>tan(smooth?65:75))
      throw Error('При таком наклоне стенка слишком резко загибается у основания. Измените наклон или размеры основания.');
    // For a manually bevelled tip the intact tip anchor can be below the
    // exterior contact land. A reversed upper flank would fold inward.
    const anchorX=kneeX+(tipX-kneeX)*(anchor-kz)/(tz-kz);
    if(s.direction*(target-anchorX)<-1e-8)
      throw Error('При таком наклоне кромка загибается внутрь у торца. Измените угол или высоту торца.');
    const at=(z:number)=>{
      if(z>=anchor||z<=lower)return 0;
      if(z>=basis)return delta*(anchor-z)/(anchor-basis);
      const t=(z-lower)/(basis-lower);
      if(!smooth)return delta*t;
      // Cubic Hermite transition: zero displacement and derivative at the
      // original heel corner, exactly matching the upper hood at the root.
      const derivative=-delta/(anchor-basis);
      return delta*(3*t*t-2*t*t*t)+derivative*(basis-lower)*(t*t*t-t*t);
    };
    const breaks=smooth?[lower,...Array.from({length:7},(_,i)=>lower+(basis-lower)*(i+1)/8),basis,anchor]:[floor,kz,anchor];
    const shift:Shift={at,breaks};
    for(const i of s.chain)vertexShifts.set(i,shift);
    for(let i=1;i<s.chain.length;i++)edgeShifts.set(s.chain[i-1]+':'+s.chain[i],shift);
  }
  if(support&&support.angle!==0){
    const floor=a[support.root][1],top=a[support.top][1];
    if(top<=floor+.004)bad();
    const at=(z:number)=>Math.max(0,z-floor)*tan(support.angle);
    const shift:Shift={at,breaks:[floor]};
    for(const i of support.chain)if(i!==support.root)vertexShifts.set(i,shift);
    for(let i=1;i<support.chain.length;i++)edgeShifts.set(support.chain[i-1]+':'+support.chain[i],shift);
  }
  if(!vertexShifts.size)return {path:a,weights,custom};
  const path:Point[]=[],nextWeights:number[]=[],nextCustom:Array<number|undefined>=[];
  const push=(v:Point,weight:number,rad:number|undefined)=>{path.push(v);nextWeights.push(weight);nextCustom.push(rad);};
  for(let i=0;i<a.length;i++){
    const [x,z]=a[i],j=(i+1)%a.length,shift=vertexShifts.get(i);
    push([x+(shift?.at(z)??0),z],weights[i],custom[i]);
    const edge=edgeShifts.get(i+':'+j),[u,v]=a[j];
    if(!edge||Math.abs(v-z)<1e-10)continue;
    const steps=edge.breaks.map(b=>(b-z)/(v-z)).filter(t=>t>1e-8&&t<1-1e-8).sort((a,b)=>a-b);
    for(const t of steps){
      const zz=z+(v-z)*t;
      push([x+(u-x)*t+edge.at(zz),zz],.2,undefined);
    }
  }
  if(path.some(([x,z])=>!Number.isFinite(x)||!Number.isFinite(z)||x<-1e-8||x>w+1e-8))
    throw Error('Наклон выводит капюшон за диаметры. Уменьшите угол или измените размеры.');
  return {path,weights:nextWeights,custom:nextCustom};
}
// Change only specifically requested landmarks. The automatic values are
// derived from the approved section, so no additional settings change it.
export function editCuffDetails(p:Input,baseline:Point[],weights:number[],applyAngles=true){
  const k=p.cuffKind??0,w=(p.dia_ext-p.id)/2,h=p.h;
  const a=baseline.map(v=>[...v] as Point),auto=standardCuffDetails(p,baseline),supported=supportedCuffDetails(k);
  const manual=(key:CuffDetailKey)=>(p[key]??-1)!==-1;
  const get=(key:CuffDetailKey)=>manual(key)?p[key]:auto[key];
  for(const key of supported)if(manual(key)){
    const v=p[key],angleField=key.endsWith('Angle'),radius=key.endsWith('Radius');
    if(!Number.isFinite(v)||v<0||v>(angleField?89:radius?50:Math.max(w,h))||(!angleField&&!radius&&v===0&&key!=='cuffTipWidth'))bad();
  }
  const geometryEdit=supported.some(key=>manual(key)&&!key.endsWith('Radius'));
  if(geometryEdit){
    if(k===0||k===1){
      if(manual('cuffHeelWidth'))a[2][0]=get('cuffHeelWidth');
      if(k===1&&manual('cuffShoulderHeight'))a[3][1]=get('cuffShoulderHeight');
      const top=get('cuffHoodHeight'),face=get('cuffTipFace');
      if(top>h||face>=top-a[3][1])bad();
      if(manual('cuffHoodHeight')||manual('cuffTipFace')){a[4][1]=top-face;a[5][1]=a[6][1]=top;}

      if(a[3][0]<=0||a[3][0]>=w)bad();
      if(k===0&&manual('cuffTipWidth'))a[6][0]=w-get('cuffTipWidth');
      if(manual('cuffGrooveDepth')){a[7][1]=h-get('cuffGrooveDepth');if(k===1)a[8][1]=a[7][1];}
      if(k===1&&(manual('cuffRootWidth')||manual('cuffGrooveDepth')||manual('cuffShoulderHeight')||manual('cuffHoodHeight')||manual('cuffTipFace'))){
        a[7][0]=sideX(a,[2,3,4,5],a[7][1])-get('cuffRootWidth');
      }
      if(manual('cuffSupportTop'))a[k===0?8:9][0]=get('cuffSupportTop');
      // A sharp groove must remain open and below the free lip.
      if(a[7][1]<=0||a[7][1]>=top||a[6][0]<=a[7][0]||a[7][0]<(k===1?a[8][0]+.003:.003))bad();
      if(k===0&&a[7][1]<=a[3][1])bad();
    }else{
      const u=k===3, leftBottom=u?5:3,rightBottom=u?6:4, leftTipEnd=u?17:11,rightTop=u?11:7,rightFace=u?10:6,rightTipEnd=u?12:8;
      if(manual('cuffHeelWidth')){const b=(w-get('cuffHeelWidth'))/2;a[leftBottom][0]=b;a[rightBottom][0]=w-b;}
      if(manual('cuffShoulderHeight')){a[u?3:2][1]=get('cuffShoulderHeight');if(u)a[8][1]=get('cuffShoulderHeight');}
      const top=get('cuffHoodHeight'),face=get('cuffTipFace'),outsideFace=get('cuffOuterFace');
      if(top>h||face>=top-a[2][1]||outsideFace>=h-a[u?9:5][1])bad();
      if(manual('cuffHoodHeight')||manual('cuffTipFace')){
        a[0][1]=top;a[1][1]=top-face;
        a[leftTipEnd][1]=top;
      }
      if(manual('cuffOuterFace'))a[rightFace][1]=h-outsideFace;


      if(u&&manual('cuffOuterTip'))a[rightTipEnd][0]=w-get('cuffOuterTip');
      if(!u&&manual('cuffSupportTop'))a[rightTipEnd][0]=w-get('cuffSupportTop');
      const leftRoot=u?16:10,rightRoot=u?13:9, grooveLeft=u?15:10,grooveRight=u?14:9;
      if(manual('cuffGrooveDepth')){
        const z=h-get('cuffGrooveDepth');a[grooveLeft][1]=a[grooveRight][1]=z;
        if(u){a[leftRoot][1]=z+(baseline[16][1]-baseline[15][1]);a[rightRoot][1]=z+(baseline[13][1]-baseline[14][1]);}
      }
      if(u&&manual('cuffGrooveWidth')){const gap=get('cuffGrooveWidth');a[15][0]=(w-gap)/2;a[14][0]=(w+gap)/2;}
      if(!u&&(manual('cuffGrooveDepth')||manual('cuffHoodHeight')||manual('cuffTipFace')||manual('cuffInnerBevelAngle'))){
        a[leftTipEnd][1]=top-type2InnerTipDrop(a[leftTipEnd][0],face,top-a[leftRoot][1],manual('cuffInnerBevelAngle')?p.cuffInnerBevelAngle:undefined);
      }
      if(manual('cuffRootWidth')||manual('cuffGrooveDepth')||manual('cuffShoulderHeight')||manual('cuffHoodHeight')||manual('cuffTipFace')){
        a[leftRoot][0]=sideX(a,u?[0,1,2,3,4,5]:[0,1,2,3],a[leftRoot][1])+get('cuffRootWidth');
      }
      const rightRootKey=u?'cuffOuterRoot':'cuffSupportRoot';
      if(manual(rightRootKey)||manual('cuffGrooveDepth')||manual('cuffOuterFace')||(u&&manual('cuffShoulderHeight'))){
        a[rightRoot][0]=sideX(a,u?[6,7,8,9,10,11]:[4,5,6,7],a[rightRoot][1])-get(rightRootKey);
      }
      if(a[grooveLeft][0]>=a[grooveRight][0]-.003||a[leftRoot][0]>=a[rightRoot][0]-.003||a[grooveLeft][1]<=0||a[leftRoot][1]>=top||a[rightRoot][1]>=h||a[leftTipEnd][0]>=a[rightTipEnd][0]-.003)bad();
    }
  }
  if(a.some(([x,z])=>!Number.isFinite(x)||!Number.isFinite(z)||x<-1e-8||x>w+1e-8||z<-1e-8||z>h+1e-8))bad();
  const custom:Array<number|undefined>=a.map(()=>undefined),g=groups(k);
  for(const [key,indices] of [['cuffHeelRadius',g.heel],['cuffShoulderRadius',g.shoulder],['cuffRootRadius',g.root],['cuffTipRadius',g.tip],['cuffSupportRadius',g.support],['cuffOuterTipRadius',g.outer]] as [CuffDetailKey,number[]][]){if(manual(key))for(const i of indices)custom[i]=get(key);}
  const shifts:HoodShift[]=[];
  if(applyAngles&&(manual('cuffHoodAngle')||k===2)){
    if(k===0||k===1)shifts.push({chain:[2,3,4,5,6,7],heel:2,knee:3,tip:4,innerTip:6,direction:-1,target:p.cuffHoodAngle,root:7});
    if(k===2)shifts.push({chain:[10,11,0,1,2,3],heel:3,knee:2,tip:1,innerTip:11,direction:1,target:manual('cuffHoodAngle')?p.cuffHoodAngle:type2DefaultHoodAngle(p,a),root:10});
    if(k===3)shifts.push({chain:[16,17,0,1,2,3],heel:3,knee:2,tip:1,innerTip:17,direction:1,target:p.cuffHoodAngle});
  }
  if(applyAngles&&manual('cuffOuterAngle')){
    if(k===2)shifts.push({chain:[4,5,6,7,8,9],heel:4,knee:5,tip:6,innerTip:8,direction:-1,target:p.cuffOuterAngle,root:9});
    if(k===3)shifts.push({chain:[8,9,10,11,12,13],heel:8,knee:9,tip:10,innerTip:12,direction:-1,target:p.cuffOuterAngle});
  }
  // The straight support in the original/Type 1 profiles is a second
  // wall, independently inclined toward the groove from its fixed root.
  // Both of its boundaries are sheared together, preserving all thicknesses.
  // A positive inclination retains the ID on the lower outer land.
  const support=applyAngles&&manual('cuffOuterAngle')&&k<=1?{root:k===0?7:8,top:0,
    chain:k===0?[7,8,0,1]:[8,9,0,1],angle:p.cuffOuterAngle}:undefined;
  const corrected=coherentHoods(a,weights,custom,shifts,w,support);
  // Old legacy presets may use zero launch height or zero horizontal tip land.
  // Eliminate duplicate landmarks and combine manual radii before filleting.
  if(k===0){
    const {path,weights,custom}=corrected;
    for(let i=path.length-1;i>=1;i--)if(Math.hypot(path[i][0]-path[i-1][0],path[i][1]-path[i-1][1])<1e-9){custom[i-1]=custom[i]??custom[i-1];path.splice(i,1);weights.splice(i,1);custom.splice(i,1);}
  }
  return corrected;
}
export function readCuffDetails(value:unknown,kind:number):Partial<CuffAdvanced>{
  if(value===undefined)return {};
  if(!value||typeof value!=='object'||Array.isArray(value))throw Error('Недопустимые расширенные параметры манжеты');
  const allowed=supportedCuffDetails(kind),result:Partial<CuffAdvanced>={};
  for(const [key,val] of Object.entries(value)){
    const k=key as CuffDetailKey;
    if(!allowed.includes(k)||typeof val!=='number'||!Number.isFinite(val)||val < -1||val>2000)throw Error('Недопустимый размер '+key);
    if(val!==-1)result[k]=val;
  }
  return result;
}