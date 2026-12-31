import {gostKnRows,gostKnPreset} from "./gostSpecialRings.ts";
import type { Params } from "./model.ts";
export const GOST_RING_REFERENCE = {
  standard: "ГОСТ 9833-73", edition: "1998, изменения № 1–3",
  officialUrl: "https://protect.gost.ru/gost/details/1da6b926-0333-49bd-878b-d8a4957c13a9",
  scanUrl: "https://files.stroyinf.ru/Data2/1/4294820/4294820621.pdf",
  partial: true,
  coverage: "Частичная проверенная выборка таблиц 2–10; таблица 2 полностью.",
  technicalConditions: { standard:"ГОСТ 18829-2017", officialUrl:"https://protect.gost.ru/gost/details/c1fb9874-3558-4fc2-9b1a-7429628db5b4", note:"Технические условия; не новая размерная серия. Печать TPU не подтверждает требования к резине и испытаниям." },
  note: "Первые две части обозначения — диаметры штока и цилиндра, не размеры кольца. ID взят из d₁ таблицы, OD = ID + 2 × сечение. Номинальная геометрия без допусков. Печать TPU не подтверждает соответствие ГОСТ."
} as const;
// Explicit rod/cylinder/ID triples from official reprint scan, no interpolated sizes.
// Printed page numbers (same as PDF 0-based page indices).
type Group = readonly [number, number, number, boolean, readonly (readonly [number,number,number])[]];
const groups: readonly Group[] = [
  [2, 3, 14, true, [[3,5,2.8], [4,6,3.8], [5,7,4.7], [6,8,5.7], [8,10,7.7]]],
  [3, 3, 19, true, [[3,6,2.8], [4,7,3.8], [5,8,4.7], [6,9,5.7], [7,10,6.7], [8,11,7.7], [9,12,8.7], [10,13,9.7], [11,14,10.6], [12,15,11.6], [13,16,12.6]]],
  [4, 5, 25, true, [[4,8,3.8], [5,9,4.7], [6,10,5.7], [7,11,6.7], [8,12,7.7], [9,13,8.7], [10,14,9.7], [11,15,10.6], [12,16,11.6], [13,17,12.6], [14,18,13.6], [15,19,14.6], [16,20,15.6], [17,21,16.6], [18,22,17.5], [19,23,18.5], [20,24,19.5], [21,25,20.5], [22,26,21.5], [23,27,22.5], [24,28,23.5], [25,29,24.5], [26,30,25.5], [27,31,26.5], [28,32,27.5], [29,33,28.5], [30,34,29.5]]],
  [5, 8, 30, false, [[10,15,9.7], [11,16,10.6], [12,17,11.6], [13,18,12.6], [14,19,13.6], [15,20,14.6], [16,21,15.6], [17,22,16.6], [18,23,17.5], [19,24,18.5]]],
  [5, 8, 30, true, [[20,25,19.5], [22,27,21.5], [23,28,22.5], [24,29,23.5], [25,30,24.5], [27,32,26.5], [28,33,27.5], [30,35,29.5], [32,37,31], [33,38,32], [35,40,34], [36,41,35], [40,45,39], [45,50,44], [50,55,49], [55,60,54], [60,65,59], [65,70,63.5], [70,75,68.5], [75,80,73.5]]],
  [6, 10, 36, false, [[14,20,13.6], [15,21,14.6], [16,22,15.6], [17,23,16.6], [18,24,17.5], [19,25,18.5], [20,26,19.5], [21,27,20.5]]],
  [6, 10, 36, true, [[22,28,21.5], [23,29,22.5], [24,30,23.5], [25,31,24.5], [26,32,25.5], [27,33,26.5], [28,34,27.5], [29,35,28.5], [30,36,29.5], [32,38,31], [34,40,33], [35,41,34], [36,42,35], [38,44,37], [39,45,38], [40,46,39], [42,48,41], [44,50,43], [45,51,44]]],
  [6, 12, 36, true, [[100,106,98], [110,116,108], [120,126,118], [125,130,121.5], [150,155,146.5], [175,180,171], [195,200,191.5], [200,205,195.5]]],
  [6, 12, 36, false, [[205,210,200.5], [210,215,205.5], [250,255,245.5]]],
  [7, 13, 46, true, [[32,40,31], [34,42,33], [35,43,34], [36,44,35], [37,45,36], [38,46,37], [40,48,39], [42,50,41], [44,52,43], [45,53,44], [47,55,46], [48,56,47], [50,58,49], [52,60,51], [54,62,53], [55,63,54], [57,65,56], [58,66,57], [60,68,59], [62,70,61], [63,71,62], [64,72,62.5], [65,73,63.5], [67,75,65.5], [68,76,66.5], [70,78,68.5], [72,80,70.5], [74,82,72.5], [75,83,73.5], [77,85,75.5]]],
  [8, 15, 58, true, [[55,65,54], [61,71,60], [65,75,63.5], [71,81,70], [75,85,73.5], [78,88,76.5], [90,100,88.5], [95,105,93], [100,110,98], [105,115,103], [110,120,108]]],
  [9, 18, 75, false, [[82,95,79.5], [90,102,87.5], [100,112,97], [102,115,100], [105,118,103], [108,120,105], [110,122,107], [112,125,110], [115,128,113], [118,130,115], [120,132,117], [122,135,120], [125,138,122.5], [128,140,124.5], [130,142,126.5], [132,145,128.5]]],
  [10, 19, 85, false, [[135,150,129.5], [140,155,134.5], [145,160,139.5], [150,165,144.5], [155,170,149.5], [160,175,155], [165,180,160], [170,185,165], [175,190,170], [180,195,175]]],
  [10, 19, 85, true, [[185,200,180], [190,205,185], [195,210,191.5], [200,215,196.5], [205,220,201.5], [210,225,206.5], [215,230,211.5], [220,235,216.5], [225,240,221]]],
  [10, 20, 85, true, [[230,245,226], [235,250,231], [240,255,236], [245,260,241], [250,265,245.5], [255,270,250.5], [260,275,255.5], [265,280,260.5], [280,295,275], [285,300,280], [300,315,294.5], [305,320,299.5], [320,335,314.5], [325,340,319.5], [340,355,334], [345,360,339], [360,375,354], [365,380,359], [380,395,373.5], [390,405,383.5], [400,415,393.5], [420,435,413.5], [440,455,433.5], [450,465,443.5], [460,475,453.5], [480,495,473.5], [500,515,493.5]]],
];
export type GostRingPreset = Readonly<{
 key:string; standard:string; sizeLabel:string; designation:string;
 rodDiameter:number; cylinderDiameter:number; innerDiameter:number; outerDiameter:number; crossSection:number;
 table:number; sourcePage:number; recommended:boolean;
 nominal:Readonly<{rodDiameter:number; cylinderDiameter:number; innerDiameter:number; outerDiameter:number; crossSection:number}>;
 params:Partial<Params>; source:string; note:string; category:string;
}>;
const fmt=(n:number)=>String(n).padStart(3,"0");
export const GOST_RING_PRESETS: readonly GostRingPreset[] = groups.flatMap(([table,sourcePage,sectionCode,recommended,rows])=>rows.map(([rodDiameter,cylinderDiameter,innerDiameter])=>{
 const crossSection=sectionCode/10,outerDiameter=Number((innerDiameter+2*crossSection).toFixed(3));
 const designation=fmt(rodDiameter)+"-"+fmt(cylinderDiameter)+"-"+sectionCode;
 const nominal={rodDiameter,cylinderDiameter,innerDiameter,outerDiameter,crossSection};
 const params={cuff:false,shape:0,mode:0,id:innerDiameter,wall:crossSection,h:crossSection,allow:0,shrink:0,flat:false,round:0,bevel:0};
 return {key:"gost-9833-73:"+designation,standard:"ГОСТ 9833-73",sizeLabel:designation,designation,...nominal,table,sourcePage,recommended,nominal,params,source:GOST_RING_REFERENCE.scanUrl+"#page="+(sourcePage+1),note:"Таблица "+table+", стр. "+sourcePage+(recommended?"":"; применять не рекомендуется."),category:"Круглое сечение"};
}));
export const getGostRingPreset=(designation:string)=>GOST_RING_PRESETS.find(row=>row.designation===designation||row.key===designation);

// Special dimensional references. Do not equate intricate profiles with generic rings.
export type RingGostEntry = Readonly<{
 key:string; standard:string; sizeLabel:string; nominal: Readonly<{rodDiameter?:number; cylinderDiameter?:number; innerDiameter?:number; outerDiameter?:number; crossSection?:number; height?:number}>;
 params?:Partial<Params>; note?:string; category?:string; source?:string; recommended?:boolean;
}>;
const ostScan="https://9833018.ru/upload/import/images/nemetallicheskie/%D0%9E%D0%A1%D0%A2%201%2011408-88/%D0%9E%D0%A1%D0%A2%201%2011408-88.pdf";
const backupScan="https://meganorm.ru/Data/310/31048.pdf";
const pipeScan="https://rtkco.ru/gost_5228-89.pdf";
const brakeScan="https://ural-rti.ru/wp-content/uploads/2026/04/gost-38-2021.pdf";
const fireScan="https://files.stroyinf.ru/Data2/1/4294823/4294823054.pdf";
const flatParams=(id:number,wall:number,h:number):Partial<Params>=>({cuff:false,shape:2,mode:0,id,wall,h,allow:0,shrink:0,flat:false,round:0,bevel:0});
const ostRows=[
 [2,.5,2,2],[2,6,6,2],[2.5,2,2,2],[2.5,3.5,3,2],[3,.5,2.5,2],[3,.5,1,2],[3,.8,4.5,2],[3,.8,1.5,2],[3,.8,3.5,2],[3,1,1.5,2],[3,2,2,2],[3,2.5,2.5,2],[3.5,2,2,2],[4,.8,2,2],[4,1,2,2],[4,1.5,3,2],[4,2,2,2],[4,2.5,2.5,2],[4,6,6,2],
 [4.5,1,2.5,3],[4.5,1.5,3,3],[4.5,2,2,3],[4.5,2.5,2.5,3],[5,1,2.5,3],[5,2,3,3],[5,2,2,3],[5,2,2.5,3],[5,2.5,2.5,3],[5,3,3,3],[5.5,2,2.5,3],[5.5,2,2,3],[5.5,2.5,2.5,3],[6,1,1.5,3],[6,2,2,3],[6,2,2.5,3],[6,2,3,3],[6,2.5,2.5,3],[6,2.5,2,3],[6,3,3,3],
 [8,.5,2,4],[8,1,2,4],[8,1.5,2.5,4],[8,2,3,4],[8,2,2.5,4],[8,2,4,4],[8,2,2,4],[8,2,3.5,4],[8,2.5,3,4],[8,3,3,4],[10,1,2,4],[10,1.5,3,4]
];
export const ostGostCatalog:readonly RingGostEntry[]=ostRows.map(([d,h,b,page])=>({
 key:"ost-1-11408-88:"+d+"-"+h+"-"+b,standard:"ОСТ 1 11408-88",sizeLabel:"d "+d+" × h "+h+" × b "+b,
 nominal:{innerDiameter:d,outerDiameter:d+2*b,crossSection:b,height:h}, params:flatParams(d,b,h), category:"Прямоугольное сечение",
 source:ostScan+"#page="+page, note:"Черт. 1–2, стр. "+page+"; частичная выборка. Номинальный прямоугольный профиль исполнений 1/2 (без допусков/шероховатости); скругление 4 кромок до 0,3 мм по черт. 1."
}));
const backupRows=[[3,4.9],[3,5],[3,5.8],[3,6],[3.1,5],[3.2,6],[3.5,6.3],[3.5,6.5],[3.7,6.5],[4,5.9],[4,6],[4,6.8],[4,7],[4,7.7],[4,8],[4.1,6],[4.2,7],[4.3,8],[4.5,7.3],[4.5,7.5],[4.5,8.2],[4.5,8.5],[4.7,7.5],[4.8,8.5],[5,7.8],[5,8],[5,8.7],[5,9],[5.2,8],[5.3,9],[5.5,8.3],[5.5,8.5],[5.5,9.2],[5.5,9.5]];
export const backupGostCatalog:readonly RingGostEntry[]=backupRows.map(([d,D])=>{
 const b=(D-d)/2;
 return {key:"gost-23825-79:"+d+"-"+D,standard:"ГОСТ 23825-79",sizeLabel:Math.round(d*10)+"-"+Math.round(D*10), nominal:{innerDiameter:d,outerDiameter:D,height:1,crossSection:b},params:flatParams(d,b,1),category:"Защитное кольцо",source:backupScan+"#page=4",note:"Стр. 2, чертёж и таблица, замкнутый прямоугольный профиль, осевая толщина 1 мм. Частичная выборка. Материал стандарта — фторопласт-4, не TPU."};
});
const pipeRows=[[100,110,14],[150,160,14],[200,200,14],[250,264,17],[300,300,17],[400,400,20],[500,448,20]];
export const pipeGostCatalog:readonly RingGostEntry[]=pipeRows.map(([dn,id,cs])=>({
 key:"gost-5228-89:kchm-"+dn,standard:"ГОСТ 5228-89",sizeLabel:"КЧМ "+dn,
 nominal:{innerDiameter:id,outerDiameter:id+2*cs,crossSection:cs,height:cs},
 params:{...flatParams(id,cs,cs),shape:0},category:"КЧМ — круглое сечение",source:pipeScan+"#page=5",
 note:"Таблица 3 полностью, d₁ = ID, d₂ = диаметр сечения. Условный проход "+dn+" мм не равен ID. Большие кольца могут превышать размер стола."
}));
export const referenceRingGostCatalog:readonly RingGostEntry[]=[
 {key:"gost-18829-2017:info",standard:"ГОСТ 18829-2017",sizeLabel:"Технические условия",nominal:{},category:"Справка",source:GOST_RING_REFERENCE.technicalConditions.officialUrl,note:GOST_RING_REFERENCE.technicalConditions.note},
 {key:"gost-38-2021:ku",standard:"ГОСТ 38-2021",sizeLabel:"КУ — рис. 1",nominal:{innerDiameter:34,outerDiameter:48,height:12},category:"Фигурное кольцо",source:brakeScan+"#page=7",note:"Таблица 1: D=48, D₁=42, D₂=38, D₃=37, d=34, d₁=40, d₂=47, H=12, h=9, h₁=3, h₂=4, h₃=3 мм. Справка: неоднозначная привязка промежуточных ступеней; не моделируется."},
 ...([1,2] as const).map(group=>({key:"gost-38-2021:kp-"+group,standard:"ГОСТ 38-2021",sizeLabel:"КП группа "+group,nominal:{innerDiameter:29.5,outerDiameter:47.7,height:group===1?9:9.8},category:"Фигурное кольцо",source:brakeScan+"#page=8",note:"Рис. 2, табл. 1: D=47,7, D₁=39, d=29,5; H="+(group===1?"9,0":"9,8")+", h₁="+(group===1?"4,5":"5,3")+", h₂=1, h₃=3,5, r=3, t≥4,4 мм. Радиус r не привязан однозначно к переходу; справка без модели."})),
 ...[[80,84,11,93,65,76,72,77,3,6,6.5,9,10],[100,107,11,116,88,99,95,100,3,6.5,7,9,10.5],[125,133,12,142,113,124,120,125,3,7,7.5,10,11]].map(([dn,D,H,D1,d,d1,d2,d3,h,h1,h2,h3,h4])=>({
 key:"gost-6557-89:kv-"+dn,standard:"ГОСТ 6557-89",sizeLabel:"КВ "+dn,nominal:{innerDiameter:d,outerDiameter:D1,height:H},category:"Пожарная арматура",source:fireScan+"#page=3",note:"Черт. 2, табл. 2: D="+D+", H="+H+", D₁="+D1+", d="+d+", d₁="+d1+", d₂="+d2+", d₃="+d3+", h="+h+", h₁="+h1+", h₂="+h2+", h₃="+h3+", h₄="+h4+" мм. Справка: требуется достоверно определить привязку скругления R5 и сопряжения наклонных граней."})),
 ...[[100,119,40],[150,165,56],[200,222,72],[250,272,88],[300,322,104],[400,425,136],[500,526,168]].map(([dn,d,sockets])=>({
 key:"gost-5228-89:sam-"+dn,standard:"ГОСТ 5228-89",sizeLabel:"САМ "+dn,nominal:{},category:"Фигурное кольцо с гнездами",source:pipeScan+"#page=4",note:"Черт. 1, табл. 2: d="+d+" мм, "+sockets+" гнёзд. Дискретные отверстия Ø7,5 нельзя получить простым вращением сечения; справка."+ (dn>=300?" Размеры отмечены звёздочкой в таблице; допускаются рабочие чертежи.":"")})),
 ...[[100,116,14.6,17.7,9.2,3.1],[150,160,14.6,17.7,9.2,3.1],[200,215,14.6,17.7,9.2,3.1],[250,262,18.4,22.4,11,4],[300,300,18.4,22.4,11,4],[400,412,18.4,22.4,11,4],[500,512,18.4,22.4,11,4]].map(([dn,d1,B,H,h,pitch])=>({
 key:"gost-5228-89:tchm-"+dn,standard:"ГОСТ 5228-89",sizeLabel:"ТЧМ "+dn,nominal:{},category:"Трапециевидное рифлёное кольцо",source:pipeScan+"#page=6",note:"Черт. 3, табл. 4: d₁="+d1+", B="+B+", H="+H+", h="+h+", шаг рифлений="+pitch+" мм. Рифлёное сечение требует проверки геометрии канавок и углов; справка без модели."}))
];
export const knGostCatalog:readonly RingGostEntry[]=gostKnRows.map(row=>{
 const a=gostKnPreset(row);
 return {key:"gost-6557-89:kn-"+a.dn,standard:"ГОСТ 6557-89",sizeLabel:"КН "+a.dn,
 nominal:{innerDiameter:a.d,outerDiameter:a.D,height:a.H},
 params:a.params,category:"КН — фигурное кольцо",source:fireScan+"#page=3",
 note:"Черт. 1 стр. 2, полная таблица 1 стр. 3. Номинальные размеры; выбор площадки 1 мм из допуска ±0,5, глубины верхней кромки 0,5 мм (max), R=0 (max R1). Не подтверждает пригодность для пожарной арматуры."};
});
export const ringGostCatalog:readonly RingGostEntry[]=[...GOST_RING_PRESETS,...ostGostCatalog,...backupGostCatalog,...pipeGostCatalog,...knGostCatalog,...referenceRingGostCatalog];
export const getRingGostEntry=(key:string)=>ringGostCatalog.find(row=>row.key===key);
