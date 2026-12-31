import { cuffAdvancedDefaults, type CuffAdvanced } from './cuffDetails.ts';
import type { Params, P } from './model.ts';

// Nominal dimensional references, not a seal design or certification.
// Values transcribed from the published standard scans, not generic profiles.
const wiperSource='https://storage.ua.prom.st/1317536_gost_24811_81.pdf';
const chevronSource='https://www.promsnab62.ru/data/catalog/26/45_367435286.pdf';
const rotarySource='https://rosgosts.ru/file/gost/83/140/gost_8752-79.pdf';
const tuSource='https://sibkraspolimer.ru/formovie-izdeliya/rti/manjety-rezinovye-beskarkasnye-tu-38-105-376-92.html';
type SpecialSize={ label:string; d:number; D:number; H:number; id:number; dia_ext:number; h:number; wall:number; wall_ring:number; cuffBase:number; cuffFillet:number };
const makeSize=(rod:number,bore:number,outer:number,height:number,tip:number,seat:number,base:number,fillet:number,nominalOuter=outer):SpecialSize=>({
  label: rod+' × '+nominalOuter, d:rod,D:nominalOuter,H:height,id:bore,dia_ext:outer,h:height,wall:tip,wall_ring:seat,cuffBase:base,cuffFillet:fillet
});
export const SPECIAL_CUFF_SIZES:Readonly<Record<number,readonly SpecialSize[]>>={
  // ГОСТ 24811-81 табл. 1 стр. 2: d, d1, d2, H, a, h1, h, r.
  12:[4,5,6,8,10].map(d=>makeSize(d,d-1,d+10,4,1,1.5,2,1)),
  // Табл. 2 стр. 6: d, d1, d2, H, b2, b1, h1, R.
  13:[4,5].map(d=>makeSize(d,d-1,d+6,5,1.3,2.7,3,.5)),
  // ГОСТ 22704-77 табл. 3 стр. 22: d/D nominal; d1/D1 actual;
  // h3, h4, r2. A separate molded rubber pressure ring (КН).
  14:[makeSize(8,8.3,19.7,6.2,.6,4.2,4.2,.6,20),
      makeSize(16,16.3,25.7,5.8,.5,4.2,4.2,.5,26),
      makeSize(18,18.3,27.7,5.8,.5,4.2,4.2,.5,28),
      makeSize(20,20.3,29.7,5.8,.5,4.2,4.2,.5,30),
      makeSize(22,22.3,31.7,5.8,.5,4.2,4.2,.5,32)],
  // Табл. 2, стр. 11: d, D, b, b1, h, h1, h2, r, r1.
  15:[makeSize(8,8,20,4.8,1.2,1.8,1.4,.6),
      makeSize(16,16,26,4.5,1.0,1.2,1.6,.5),
      makeSize(18,18,28,4.5,1.0,1.2,1.6,.5)],
  // Табл. 4, стр. 33: d/D nominal; d2, D2; h5,h6,r3. Axisymmetric body only.
  16:[makeSize(8,9,19,3.6,.6,1.7,1.7,.6,20)]
};
export const isSpecialCuff=(kind:number)=>[12,13,14,15,16].includes(kind);
export function specialCuffPresetParams(kind:number,index=0):Partial<Params>{
  const row=SPECIAL_CUFF_SIZES[kind]?.[index];
  if(!row)throw Error('Неизвестный типоразмер справочного профиля');
  return {...cuffAdvancedDefaults,cuff:true,cuffKind:kind,cuffGostSize:index,cuffMirror:false,id:row.id,dia_ext:row.dia_ext,h:row.h,wall:row.wall,wall_ring:row.wall_ring,cuffBase:row.cuffBase,cuffFillet:row.cuffFillet};
}
type Section={path:P[];weights:number[];custom:Array<number|undefined>;auto:CuffAdvanced};
const tan=(angle:number)=>Math.tan(angle*Math.PI/180);
export function specialCuffSection(p:Params):Section{
  const {cuffKind:k,h,wall,wall_ring,cuffBase,cuffFillet}=p,w=(p.dia_ext-p.id)/2;
  const auto={...cuffAdvancedDefaults};
  const err=()=>{throw Error('Несовместимые размеры справочного профиля. Выберите типоразмер или измените размеры.');};
  if(!isSpecialCuff(k)||![h,w,wall,wall_ring,cuffBase,cuffFillet].every(Number.isFinite)||w<=0||h<=0||wall<=0||wall_ring<=0||cuffBase<=0||cuffFillet<0)err();
  let path:P[]=[],custom:Array<number|undefined>=[];
  if(k===12){
    // Figure 1: lip slopes 15°/30°, outer flange rises 7°. Use the
    // intersection of the actual slope lines instead of an invented step.
    const tip=wall,base=cuffBase,inner=h*tan(15);
    const x=(h-base+tip/tan(30)+w*tan(7))/(1/tan(30)+tan(7));
    const z=base+(x-w)*tan(7);
    if(!(tip<x&&x<w&&z>0&&z<h&&inner<w&&base<h))err();
    path=[[0,h],[inner,0],[w,0],[w,base],[x,z],[tip,h]];
    custom=[0,.5,0,0,cuffFillet,0];
  }else if(k===13){
    // Figure 2: upper 45° flank, inner lip and stepped seat.
    // h2/h=2.5/5, h/h_total=4/5 from table 2.
    const step=w-wall, heel=w-wall_ring, transition=h*.5, shoulder=h*.8;
    const tip=step-(h-shoulder)*tan(45);
    if(!(heel>0&&heel<w&&step>0&&step<w&&tip>0&&tip<step&&cuffBase<shoulder&&cuffBase>0))err();
    path=[[0,h],[heel,transition],[heel,0],[w,0],[w,cuffBase],[step,cuffBase],[step,shoulder],[tip,h]];
    custom=[0,0,cuffFillet,0,0,0,0,0];
  }else if(k===14){
    // Fig. 3, 105° included angle; nominal h4 is floor height.
    // The sharp virtual vertex is lower than the rounded V root.
    const r=cuffFillet,half=52.5*Math.PI/180;
    const virtual=cuffBase-r*(1/Math.sin(half)-1);
    if(!(virtual>0&&virtual<h&&w>2*r))err();
    path=[[0,h],[0,0],[w,0],[w,h],[w/2,virtual]];
    custom=[0,0,0,0,r];
  }else if(k===15){
    // Fig. 2: 90-degree external V, flat-sided internal rounded notch.
    const r=wall_ring, notchR=cuffFillet, half=wall/2, mid=w/2;
    const floor=cuffBase, shoulder=h-(mid-half), outerH=mid-r*(Math.SQRT2-1);
    if(!(r>0&&r*Math.SQRT1_2<mid&&half>0&&half<mid&&notchR<=half&&outerH>0&&outerH<h&&floor>0&&floor+notchR<shoulder))err();
    path=[[0,h],[0,outerH]];
    for(let i=0;i<=12;i++){
      const t=5*Math.PI/4+i*Math.PI/2/12;path.push([mid+r*Math.cos(t),Math.max(0,r+r*Math.sin(t))]);
    }
    path.push([w,outerH],[w,h],[mid+half,shoulder],[mid+half,floor+notchR]);
    if(notchR===0){path.push([mid+half,floor],[mid-half,floor]);}
    else for(let i=1;i<=12;i++){
      const t=-i*Math.PI/12;path.push([mid+half-notchR+notchR*Math.cos(t),floor+notchR+notchR*Math.sin(t)]);
    }
    // If the notch radius is less than half the notch width, use the
    // floor as a straight land between two circular corners.
    if(notchR>0&&notchR<half-1e-6){
      path.splice(path.length-12,12);
      for(let i=1;i<=6;i++){const t=-i*Math.PI/2/6;path.push([mid+half-notchR+notchR*Math.cos(t),floor+notchR+notchR*Math.sin(t)]);}
      for(let i=0;i<=6;i++){const t=-Math.PI/2-i*Math.PI/2/6;path.push([mid-half+notchR+notchR*Math.cos(t),floor+notchR+notchR*Math.sin(t)]);}
    }
    path.push([mid-half,shoulder],[0,h]);path.pop();custom=path.map(()=>0);
  }else{
    // Fig. 4: support ring nominal axial section; circumferential slots
    // are intentionally absent in this geometric reference body.
    const r=cuffFillet,mid=w/2,half=52.5*Math.PI/180,edge=mid/Math.tan(half)-r*(1/Math.sin(half)-1);
    const start=3*Math.PI/2-(Math.PI/2-half),end=3*Math.PI/2+(Math.PI/2-half);
    if(!(edge>0&&edge<h&&r>0&&r*Math.cos(half)<mid))err();
    path=[[0,h],[0,edge]];
    for(let i=0;i<=12;i++){const t=start+(end-start)*i/12;path.push([mid+r*Math.cos(t),Math.max(0,r+r*Math.sin(t))]);}
    path.push([w,edge],[w,h]);custom=path.map(()=>0);
  }
  if(path.some(([x,z])=>!Number.isFinite(x)||!Number.isFinite(z)||x<0||x>w||z<0||z>h))err();
  return {path,weights:path.map(()=>0),custom,auto};
}
export type GostSpecialReference={key:string;standard:string;label:string;category:string;source:string;note:string;nominal?:{d:number;D:number;H:number};params?:Partial<Params>};
const materialWarning='Справочная геометрия без допуска на производство. TPU-печать не заменяет штатную деталь, испытания и подбор материала.';
const entries=(kind:number,standard:string,label:string,category:string,source:string,note:string):GostSpecialReference[]=>
  SPECIAL_CUFF_SIZES[kind].map((s,i)=>({key:'special-'+kind+'-'+i,standard,label:label+' · '+s.label+' мм',category,source,note:note+' '+materialWarning,nominal:{d:s.d,D:s.D,H:s.H},params:specialCuffPresetParams(kind,i)}));
export const GOST_SPECIAL_REFERENCES:readonly GostSpecialReference[]=[
  ...entries(12,'ГОСТ 24811-81','Грязесъёмник тип 1','Грязесъёмники',wiperSource+'#page=5','Черт. 1, табл. 1. Резиновый фланцевый профиль; скругления в пределах геометрического построения. d — диаметр штока, d1 — отверстие.'),
  ...entries(13,'ГОСТ 24811-81','Грязесъёмник тип 2','Грязесъёмники',wiperSource+'#page=9','Черт. 2, табл. 2. Резиновый ступенчатый профиль, размеры детали d1/d2.'),
  {key:'wiper-3',standard:'ГОСТ 24811-81',label:'Грязесъёмник тип 3',category:'Грязесъёмники',source:wiperSource+'#page=12',nominal:{d:20,D:30,H:7},note:'Черт. 3, табл. 3: резиновое основание и отдельный пластмассовый скребок. Составное изделие, только справка; единый профиль для TPU не предусмотрен.'},
  {key:'wiper-4',standard:'ГОСТ 24811-81',label:'Грязесъёмник тип 4',category:'Грязесъёмники',source:wiperSource+'#page=15',nominal:{d:4,D:10,H:5.5},note:'Черт. 4, табл. 4: запрессовываемый резиновый профиль с отдельным металлическим каркасом. Только справка.'},
  {key:'chevron-pack',standard:'ГОСТ 22704-77',label:'Шевронный комплект / манжета',category:'Шевронные уплотнения',source:chevronSource,note:'Черт. 1–2, табл. 1–2: пакет из резинотканевых манжет с нажимным и опорным кольцами; армирование тканью обязательно по конструкции. Только справка.'},
  ...entries(15,'ГОСТ 22704-77','V-манжета (геометрия)','Шевронные уплотнения',chevronSource+'#page=11','Черт. 2 и табл. 2: только осесимметричная геометрия одной манжеты; штатная деталь изготовлена из резинотканевого материала и не воспроизводится монолитной TPU-печатью.'),
  ...entries(14,'ГОСТ 22704-77','Нажимное кольцо КН','Шевронные уплотнения',chevronSource+'#page=22','Черт. 3, табл. 3; размеры отдельного резинового кольца, не шевронного комплекта.'),
  ...entries(16,'ГОСТ 22704-77','Опорное кольцо (сечение, без прорезей)','Шевронные уплотнения',chevronSource+'#page=33','Черт. 4, табл. 4: осесимметричное тело для изучения профиля, без обязательных прорезей; неполная геометрия, не штатная деталь.'),
  {key:'rotary-1',standard:'ГОСТ 8752-79',label:'Сальник тип 1 (без пыльника)',category:'Армированные сальники',source:rotarySource,nominal:{d:6,D:22,H:7},note:'Черт. 1 и табл. 1 задают только d/D/h; размеров кромки, каркаса и пружины нет. рабочая резиновая кромка, армирующий каркас и пружина. Без металлических деталей и специальной резины не является штатным сальником. Только справка.'},
  {key:'rotary-2',standard:'ГОСТ 8752-79',label:'Сальник тип 2 (с пыльником)',category:'Армированные сальники',source:rotarySource,note:'Черт. 1 и табл. 2 задают только габариты, не внутреннюю геометрию:  дополнительная грязезащитная кромка; каркас и пружина являются отдельными деталями. Только справка.'},
  {key:'tu-nr',standard:'ТУ 38-105376-92',label:'НР — бескаркасная манжета',category:'Бескаркасные сальники',source:tuSource,note:'Доступен каталог изготовителя, а не первичный полный текст ТУ. Неразъёмная конструкция; точные размеры профиля и материалы не подтверждены. Только справка.'},
  {key:'tu-r',standard:'ТУ 38-105376-92',label:'Р — бескаркасная манжета',category:'Бескаркасные сальники',source:tuSource,note:'Разъёмное исполнение; доступно описание изготовителя, полный первичный чертёж ТУ не найден. Только справка.'},
  {key:'tu-ur',standard:'ТУ 38-105376-92',label:'УР — уплотнение воротниковое',category:'Бескаркасные сальники',source:tuSource,note:'Каталог изготовителя; полный первичный чертёж ТУ и условия сборки не подтверждены. Только справка.'},
];


