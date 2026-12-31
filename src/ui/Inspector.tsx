import React from "react";
import { mobile } from "../mobile";
import { GostReference } from "./GostReference";
import { GostProfiles } from "./GostProfiles";
import { activeGostFamily } from "../reference/profileFamilies.ts";

import {
  ChevronDown,
  Diameter,
  Layers3,
  SlidersHorizontal,
  Component,
  Blend,
  Box,
  Grid2x2,
  Settings2,
} from "lucide-react";
import {
  colors, densities, cuffBaseRange, cuffTypeDefaults, geometry, automaticCuffDetails, type2HoodAngleRange,
  type Params, type Model,
} from "../geometry/model";
import { cuffAdvancedDefaults, supportedCuffDetails, type CuffDetailKey } from "../geometry/cuffDetails";
export const profiles = [
  "Круглый",
  "Овальный",
  "Плоский",
  "D-образный",
  "X-образный",
];
export const f = (v: number) => Number(v.toFixed(3));
export const cuffProfiles = ["Исходная", "Тип 1", "Тип 2", "U-образная","L наружу","L внутрь","Зонтик"];
const cuffHints = [
  "Наклонная кромка с прямым основанием",
  "Тип 1: основание слева (внутри), капюшон справа (снаружи)",
  "Тип 2 (для штока): основание справа (снаружи), капюшон слева (внутри)",
  "Скруглённый двухкромочный U-профиль",
  "Компактная L-манжета: одна наклонная кромка наружу и широкая низкая пятка",
  "Компактная L-манжета: зеркальная форма с кромкой внутрь",
  "Компактная чашка-зонтик: широкая посадочная часть и отогнутая кромка",
];
// Generate a real miniature section of each default model. This stays in
// lockstep with the manifold mesh and is not a decorative approximation.
function cuffIcon(kind: number, mirror=false) {
  const section = geometry({...cuffTypeDefaults(kind),cuffMirror:mirror}).job.path;
  const minX = Math.min(...section.map(a => a[0]));
  const maxX = Math.max(...section.map(a => a[0]));
  const minY = Math.min(...section.map(a => a[1]));
  const maxY = Math.max(...section.map(a => a[1]));
  const scale = Math.min(37 / (maxX - minX), 38 / (maxY - minY));
  return section.map(([x, y], i) =>
    (i ? "L" : "M") + f(24 + (x - (minX + maxX) / 2) * scale) +
    " " + f(23 - (y - (minY + maxY) / 2) * scale)
  ).join(" ") + " Z";
}
function CuffProfilePicker({ selected, choose,mirror }: { selected: number; choose: (kind: number) => void;mirror:boolean }) {
  const icons = React.useMemo(() => cuffProfiles.map((_, i) => cuffIcon(i,mirror&&i===selected)), [selected,mirror]);
  return (
    <div className="cuffProfilePicker">
      <div className="row cuffProfileHeading"><b><Component /> Профиль манжеты</b></div>
      <div className="cuffProfileButtons" role="group" aria-label="Профиль манжеты">
        {cuffProfiles.map((label, kind) => (
          <button type="button" className={selected === kind ? "active" : ""}
            key={kind} aria-label={label} aria-pressed={selected === kind}
            title={cuffHints[kind]} onClick={() => choose(kind)}>
            <svg viewBox="0 0 48 46" aria-hidden="true">
              <path d={icons[kind]} />
            </svg>
            <span>{label}</span>
          </button>
        ))}
      </div>
      <p className="cuffProfileCaption">{mirror?"Профиль развёрнут по радиусу: внутренняя и наружная стороны поменяны местами.":(cuffHints[selected]??"Профиль выбран в разделе «Профили ГОСТ».")}</p>
      {selected>=4&&<p className="cuffProfileCaption">Макет формы для проверки размеров; не сертифицирован для эксплуатации в тормозах.</p>}
    </div>
  );
}
function Group({
  icon: Icon,
  name,
  open,
  children,
}: {
  icon: typeof Box;
  name: string;
  open?: boolean;
  children: React.ReactNode;
}) {
  return (
    <details open={open}>
      <summary>
        <Icon />
        {name}
        <ChevronDown className="ml-auto" />
      </summary>
      <div className="stack">{children}</div>
    </details>
  );
}
export function Field({
  label,
  value,
  min,
  max,
  step = 0.1,
  unit = "мм",
  explain,
  acceptInvalid = false,
  change,
}: {
  label: string;
  value: number;
  min: number;
  max: number;
  step?: number;
  unit?: string;
  explain?: string;
  acceptInvalid?: boolean;
  change: (v: number) => void;
}) {
  const [edit, set] = React.useState<string>();
  const hintId = React.useId();
  const invalid = acceptInvalid && (value < min || value > max);
  return (
    <div>
      <label className="row">
        {label}
        <span className="number">
          <input
            aria-label={label}
            aria-describedby={explain ? hintId : undefined}
            aria-invalid={invalid || undefined}
            type={mobile ? "text" : "number"}
            inputMode={min < 0 ? "text" : step === 1 ? "numeric" : "decimal"}
            enterKeyHint="done"
            onFocus={(e) => {
              if (mobile) {
                e.target.select();
                const el = e.target;
                setTimeout(() => el.scrollIntoView({ block: "center" }), 350);
              }
            }}
            step={step}
            min={min}
            max={max}
            value={edit ?? f(value)}
            onChange={(e) => {
              let v = e.target.value.replace(",", ".");
              set(e.target.value);
              if (mobile && !/^-?\d*\.?\d*$/.test(v)) return;
              if (
                v &&
                Number.isFinite(+v) &&
                (acceptInvalid || (+v >= min && +v <= max)) &&
                (step !== 1 || Number.isInteger(+v))
              )
                change(+v);
            }}
            onBlur={() => set(undefined)}
            onKeyDown={(e) => {
              if (e.key === "Enter") e.currentTarget.blur();
            }}
          />
          {unit}
        </span>
      </label>
      <input
        aria-label={label + " • шкала"}
        aria-describedby={explain ? hintId : undefined}
        disabled={max <= min}
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => change(+e.target.value)}
        style={
          {
            "--pct":
              (max > min ? Math.min(100, Math.max(0, (100 * (value - min)) / (max - min))) : 0) + "%",
          } as React.CSSProperties
        }
      />
      {explain && <p className="fieldHint" id={hintId}>{explain}</p>}
    </div>
  );
}

const detailInfo:Record<CuffDetailKey,[string,string,string]>={
  cuffHeelWidth:['Ширина пятки','Основание','Радиальная ширина опорной поверхности, без скругления.'],
  cuffShoulderHeight:['Высота перегиба','Основание','Высота точки, где наружная грань от основания переходит к кромке.'],
  cuffHeelRadius:['Радиус пятки','Основание','Скругление углов нижней опорной поверхности.'],
  cuffShoulderRadius:['Радиус перегиба пятки','Основание','Отдельное плавное сопряжение наружной грани с пяткой.'],
  cuffSupportTop:['Верх опорной стенки','Опорная стенка','Толщина выше канавки; не изменяет нижнюю опору.'],
  cuffSupportRoot:['Корень опорной стенки','Опорная стенка','Радиальная толщина опоры на уровне дна канавки.'],
  cuffSupportRadius:['Радиус верха опоры','Опорная стенка','Скругление верхнего торца опорной стенки.'],
  cuffHoodHeight:['Высота капюшона','Рабочая кромка','Высота свободного торца от плоскости пятки.'],
  cuffHoodAngle:['Угол капюшона','Углы стенок','Наклон всей рабочей кромки от вертикали. Обе её грани перемещаются вместе; толщина и нижняя пятка сохраняются.'],
  cuffTipFace:['Высота торца капюшона','Рабочая кромка','Длина вертикальной контактной грани перед вершиной.'],
  cuffInnerBevelAngle:['Скос торца к канавке','Рабочая кромка','Угол от горизонтали только на конце капюшона, отдельно от наклона всей кромки. Авто 22° при исходных размерах.'],
  cuffTipWidth:['Толщина свободного конца','Рабочая кромка','Радиальная толщина свободного конца исходного профиля.'],
  cuffRootWidth:['Толщина корня капюшона','Рабочая кромка','Радиальная толщина стенки у основания канавки (до скругления).'],
  cuffTipRadius:['Радиус конца капюшона','Рабочая кромка','Скругление свободной кромки, ограничено длинами соседних граней.'],
  cuffOuterAngle:['Угол второй стенки','Углы стенок','Наклон всей второй стенки от вертикали, независимо от капюшона. Обе грани перемещаются совместно, толщина и пятка сохраняются.'],
  cuffOuterFace:['Высота наружного торца','Наружная стенка','Длина вертикальной наружной контактной грани.'],
  cuffOuterTip:['Толщина наружной кромки','Наружная стенка','Независимая радиальная толщина наружного свободного конца U-профиля.'],
  cuffOuterRoot:['Толщина наружного корня','Наружная стенка','Независимая радиальная толщина наружного плеча U-профиля.'],
  cuffOuterTipRadius:['Радиус наружной кромки','Наружная стенка','Скругление наружного свободного конца U-профиля.'],
  cuffGrooveDepth:['Глубина канавки','Канавка','Расстояние от полной высоты H до дна канавки.'],
  cuffGrooveWidth:['Ширина дна канавки','Канавка','Радиальная ширина дна U-профиля, независимая от кромок.'],
  cuffRootRadius:['Радиус дна канавки','Канавка','Ручной радиус перехода капюшона в основание; ограничен соседними гранями.'],
  cuffShoulderOffset:['Радиальный вылет перегиба','Основание','Радиальное смещение нижнего перегиба от посадочной пятки.'],
  cuffHeelChamferWidth:['Ширина фаски пятки','Основание','Радиальный размер фаски посадочной части.'],
  cuffHeelChamferHeight:['Высота фаски пятки','Основание','Осевой размер фаски посадочной части.'],
  cuffSkirtNotchWidth:['Глубина нижней выемки','Канавка','Радиальная глубина выемки относительно ширины опоры.'],
  cuffSkirtNotchHeight:['Высота нижней выемки','Канавка','Высота точки выемки над плоскостью пятки.'],
  cuffSkirtRootOffset:['Вылет корня кромки','Рабочая кромка','Радиальное смещение внутренней точки перехода в кромку.'],
  cuffSkirtRootHeight:['Высота корня кромки','Рабочая кромка','Осевое положение внутренней точки перехода в кромку.'],
  cuffSkirtTipHeight:['Высота низа конца кромки','Рабочая кромка','Расстояние от плоскости пятки до нижнего конца свободной кромки.'],
  cuffSkirtTopWidth:['Ширина верхней площадки','Опорная стенка','Радиальная ширина верхнего торца посадочной части.'],
  cuffSkirtShoulderWidth:['Положение верхнего перегиба','Рабочая кромка','Радиальное расстояние от внутреннего диаметра до верхней точки перегиба.'],
  cuffSkirtShoulderHeight:['Высота верхнего перегиба','Рабочая кромка','Высота верхней точки перегиба кромки.'],
  cuffSkirtNotchRadius:['Радиус нижней выемки','Канавка','Отдельное скругление точки нижней выемки.'],
};
function SectionDimensions({p,m,auto}:{p:Params;m?:Model;auto?:ReturnType<typeof automaticCuffDetails>}){
  let path=m?.job.path;
  if(!path)try{path=geometry({...p,nx:1,ny:1}).job.path;}catch{}
  if(!path)return <div className="cuffDiagramError">Разрез недоступен: проверьте размеры.</div>;
  const w=(p.dia_ext-p.id)/2,h=p.h,scale=Math.min(192/w,147/h),left=(320-w*scale)/2,bottom=188;
  const x=(r:number)=>left+(r-p.id/2)*scale,y=(z:number)=>bottom-z*scale;
  const pts=path.map(([r,z])=>`${x(r)},${y(z)}`).join(' '),top=y(h),right=left+w*scale;
  const rootDepth=p.cuffGrooveDepth>=0?p.cuffGrooveDepth:auto?.cuffGrooveDepth;
  const mm=(v:number)=>Number(v.toFixed(2)).toLocaleString('ru-RU');
  return <figure className="cuffDiagram">
    <svg viewBox="0 0 320 228" role="img" aria-label="Разрез манжеты с размерными указателями">
      <polygon points={pts} className="cuffDiagramProfile"/>
      <g className="cuffDimLine" fill="none"><path d={`M${left},${bottom+3}V${bottom+17} M${right},${bottom+3}V${bottom+17} M${left},${bottom+12}H${right} M${left},${bottom+12}l4,-3 M${left},${bottom+12}l4,3 M${right},${bottom+12}l-4,-3 M${right},${bottom+12}l-4,3`}/><path d={`M${right+3},${top}H${right+18} M${right+3},${bottom}H${right+18} M${right+12},${top}V${bottom} M${right+12},${top}l-3,4 M${right+12},${top}l3,4 M${right+12},${bottom}l-3,-4 M${right+12},${bottom}l3,-4`}/></g>
      <text x={(left+right)/2} y={bottom+27} textAnchor="middle">(D−d)/2 = {mm(w)} мм</text><text x={right+24} y={(top+bottom)/2} textAnchor="middle" transform={`rotate(-90 ${right+24} ${(top+bottom)/2})`}>H = {mm(h)} мм</text>
      {rootDepth!==undefined&&rootDepth>0&&rootDepth<h&&<g className="cuffGrooveDim"><line x1={left-8} x2={right+5} y1={y(h-rootDepth)} y2={y(h-rootDepth)} strokeDasharray="4 3"/><line x1={left-14} x2={left-14} y1={top} y2={y(h-rootDepth)}/><text x={left-21} y={(top+y(h-rootDepth))/2} textAnchor="middle" transform={`rotate(-90 ${left-21} ${(top+y(h-rootDepth))/2})`}>Канавка {mm(rootDepth)}</text></g>}
      <text x={left} y="14" textAnchor="start">Ø d {mm(p.id)}</text><text x={right} y="14" textAnchor="end">Ø D {mm(p.dia_ext)}</text>
    </svg><figcaption>Радиальное сечение в масштабе. Слева — внутренний Ø, справа — наружный Ø.</figcaption>
  </figure>;
}
function AdvancedCuff({p,set,m}:{p:Params;set:Edit;m?:Model}){
  const keys=supportedCuffDetails(p.cuffKind),w=Math.max(.02,(p.dia_ext-p.id)/2),h=Math.max(.02,p.h);
  let auto:ReturnType<typeof automaticCuffDetails>|undefined;
  try{auto=automaticCuffDetails(p);}catch{}
  const groups=['Основание','Опорная стенка','Рабочая кромка','Наружная стенка','Канавка'];
  const customized=keys.filter(k=>(p[k]??-1)!==-1).length;
  return <details className="advancedCuff">
    <summary><Settings2/> {keys.length?"Расширенные настройки":"Разрез и размеры"} {keys.length>0&&<span className="detailCount">{customized?`${customized} вручную`:'Авто'}</span>}<ChevronDown/></summary>
    <SectionDimensions p={p} m={m} auto={auto}/>
    {keys.length>0&&<><p className="detailHelp">Авто сохраняет исходные пропорции. Нажмите на поле для ручного ввода; кнопку «Авто» — чтобы вернуть расчётное значение.</p>
    <button className="detailReset bordered" type="button" onClick={()=>set({...cuffAdvancedDefaults})}>Вернуть все расширенные параметры в авто</button></>}
    {groups.map(name=>{const list=keys.filter(k=>detailInfo[k][1]===name);return list.length?<details className="cuffDetailGroup" key={name}><summary>{name}<ChevronDown/></summary><div className="stack">
      {list.map(k=>{const [label,,explain]=detailInfo[k],manual=(p[k]??-1)!==-1,isAngle=k.endsWith('Angle'),isRadius=k.endsWith('Radius');
        const max=isAngle?89:isRadius?Math.min(50,w,h):['cuffHoodHeight','cuffShoulderHeight','cuffTipFace','cuffOuterFace','cuffGrooveDepth','cuffHeelChamferHeight','cuffSkirtNotchHeight','cuffSkirtRootHeight','cuffSkirtTipHeight','cuffSkirtShoulderHeight'].includes(k)?h:w;
        const minimum=isAngle||isRadius||k==='cuffTipWidth'?0:.01;
        const value=manual?p[k]:Math.max(minimum,auto?.[k]??minimum);
        return <div key={k} className="detailField"><div className="detailMode"><span>{manual?'Ручной размер':'Автоматический размер'}</span><button type="button" className={!manual?'active':''} aria-label={`Авто: ${label}`} onClick={()=>set({[k]:-1})}>Авто</button></div><Field key={manual?'manual':'auto'} label={label} value={value} min={minimum} max={Math.max(minimum,max)} step={isAngle?.1:.01} unit={isAngle?'°':'мм'} change={v=>set({[k]:v})} acceptInvalid explain={explain}/></div>;
      })}</div></details>:null})}
    </details>;
}
function CuffAngles({p,set}:{p:Params;set:Edit}){
 const keys=supportedCuffDetails(p.cuffKind).filter(k=>k==='cuffHoodAngle'||k==='cuffOuterAngle');
 const rangeKey=JSON.stringify({...p,cuffHoodAngle:-1,cuffMirror:false});
 const hoodRange=React.useMemo(()=>type2HoodAngleRange(p),[rangeKey]);
 if(keys.length===0)return null;
 let auto:ReturnType<typeof automaticCuffDetails>|undefined;
 try{auto=automaticCuffDetails(p);}catch{}
 const mirrored=p.cuffMirror;
 const primaryOutside=(p.cuffKind===0||p.cuffKind===1)!==mirrored;
 return <section className="cuffAnglePanel"><div className="row cuffProfileHeading"><b><Settings2/> Углы стенок</b><span>°</span></div>
 <p className="detailHelp">Две независимые стенки. Обе грани каждой наклоняются вместе.</p>
 {keys.map(k=>{
   const [label,,explain]=detailInfo[k],manual=(p[k]??-1)!==-1;
   const side=(k==='cuffHoodAngle'?primaryOutside:!primaryOutside)?'наружная сторона':'внутренняя сторона';
   const legal=k==='cuffHoodAngle'?hoodRange:undefined;
   const hint=legal?explain+' Допустимый наклон для текущих размеров: '+legal.min+'–'+legal.max+'°.' :explain;
   return <div key={k} className="detailField"><div className="detailMode"><span>{side} · {manual?'вручную':'авто'}</span><button type="button" className={!manual?'active':''} aria-label={`Авто: ${label}`} onClick={()=>set({[k]:-1})}>Авто</button></div><Field key={manual?'manual':'auto'} label={label} value={manual?p[k]:Math.max(0,auto?.[k]??0)} min={legal?.min??0} max={legal?.max??89} step={.1} unit="°" change={v=>set({[k]:v})} acceptInvalid explain={hint}/></div>;
 })}
 </section>;
}
export type Edit = (a: Partial<Params>) => void;
const floorStep = (v: number, step = 0.01) =>
  Number.isFinite(v) ? Math.floor(v / step + 1e-8) * step : 0;
export function batch(p: Params, set: Edit, size: readonly number[], diameter?: number) {
  const count = (axis: number, other: number) => Math.min(12,
    Math.floor(64 / Math.max(1, other)),
    diameter && diameter > 0 ? Math.floor((size[axis] + p.gap + 1e-8) / (diameter + p.gap)) : 12);
  const gap = diameter === undefined ? 30 : Math.min(30,
    p.nx > 1 ? (size[0] - p.nx * diameter) / (p.nx - 1) : 30,
    p.ny > 1 ? (size[1] - p.ny * diameter) / (p.ny - 1) : 30);
  return (
    <>
      <Field
        label="Количество по X"
        value={p.nx}
        min={1}
        max={count(0, p.ny)}
        acceptInvalid
        step={1}
        unit="шт."
        change={(nx) => set({ nx })}
      />
      <Field
        label="Количество по Y"
        value={p.ny}
        min={1}
        max={count(1, p.nx)}
        acceptInvalid
        step={1}
        unit="шт."
        change={(ny) => set({ ny })}
      />
      <Field
        label="Зазор"
        value={p.gap}
        min={0.1}
        max={floorStep(gap, 0.1)}
        acceptInvalid
        change={(gap) => set({ gap })}
      />
    </>
  );
}
export function Inspector({
  p, set, m, size, diameter, chooseCuff,
}: { p: Params; set: Edit; m?: Model; size: readonly number[]; diameter?: number; chooseCuff: (kind: number) => void }) {
  const { cuff, mode, id, wall, shape } = p,
    od = f(id + 2 * wall);
  // Conservative per-field range caps, including array pitch, radial allowance
  // and shrink correction. The actual generated section is still checked
  // centrally; typing an excessive dimension is retained so it can be fixed.
  const nx = Math.max(1, p.nx), ny = Math.max(1, p.ny);
  const physicalDiameter = Math.max(0, Math.min(
    (size[0] - (nx - 1) * Math.max(0, p.gap)) / nx,
    (size[1] - (ny - 1) * Math.max(0, p.gap)) / ny));
  const reduction = cuff ? 1 : Math.max(0, 1 - p.shrink / 100);
  const diameterMax = floorStep(physicalDiameter * reduction - (cuff ? 0 : 2 * p.allow));
  const heightMax = floorStep(size[2] * reduction);
  const independentHeight = shape === 1 || shape === 2 || shape === 5;
  const fieldODmax = Math.min(700, diameterMax);
  const fieldWallMax = floorStep(Math.min(100,
    mode === 1 ? (od - 0.1) / 2 : (diameterMax - id) / 2,
    independentHeight ? 350 : heightMax));
  const unscaledHeight = independentHeight ? p.h : wall;
  const shrinkMax = floorStep(Math.min(10, 100 * (1 - Math.max(
    (id + 2 * wall + 2 * p.allow) / Math.max(0.000001, physicalDiameter),
    unscaledHeight / size[2]))));
  const allowanceMax = floorStep(Math.min(3, (physicalDiameter * reduction - id - 2 * wall) / 2));
  function field(
    key: keyof Params,
    label: string,
    min = 0,
    max = 20,
    step = 0.1,
    unit = "мм",
    explain?: string,
    acceptInvalid = false,
  ) {
    return (
      <Field
        key={key}
        label={label}
        min={min}
        max={max}
        step={step}
        unit={unit}
        explain={explain}
        acceptInvalid={acceptInvalid}
        value={+p[key]}
        change={(v) =>
          set({
            [key]: v,
            ...(key === "round"
              ? { bevel: 0 }
              : key === "bevel"
                ? { round: 0 }
                : {}),
          })
        }
      />
    );
  }
  if (cuff) {
    const legacy = p.cuffKind === 0, compact=p.cuffKind>=4&&p.cuffKind<=6, type1=p.cuffKind===1;
    const effectiveMirror=p.cuffMirror;
    const gostDual=p.cuffKind>=8&&p.cuffKind<=11, special=p.cuffKind>=12;
    
    const specialFields:Record<number,Array<[keyof Params,string]>>={
      12:[["wall","Ширина вершины a"],["cuffBase","Высота фланца h"],["cuffFillet","Радиус r"]],
      13:[["wall","Ширина ступени b2"],["wall_ring","Посадочная ширина b1"],["cuffBase","Высота h1"],["cuffFillet","Радиус задней кромки"]],
      14:[["cuffBase","Высота дна V (h4)"],["cuffFillet","Радиус r2"]],
      15:[["wall","Ширина паза b1"],["wall_ring","Наружный радиус r"],["cuffBase","Высота дна h1"],["cuffFillet","Внутренний радиус r1"]],
      16:[["cuffFillet","Радиус носика r3"]],
    };
    const radialWidth = Math.max(0, (p.dia_ext - p.id) / 2);
    // Do not change any other dimension in response to a field. Limit the
    // slider for usability, while allowing exact manually entered dimensions
    // to be checked by the common geometry validator (also used for export).
    const supportLimit = compact?radialWidth-.02:(radialWidth - 0.08) / 2;
    const strictHundredth = (n: number) => (Math.ceil(n * 100 - 1e-8) - 1) / 100;
    const baseWidthMax = Math.max(0.01, Math.min(50, strictHundredth(supportLimit)));
    const baseHeightMax = Math.max(0.05, Math.min(350, strictHundredth(p.h - 0.10)));
    const baseRange = legacy ? cuffBaseRange(p) : undefined;
    return (
      <aside className="cuffPanel">
        <div className="row title">
          <b>
            <SlidersHorizontal />
            Манжета
          </b>
          <span>мм</span>
        </div>
        <CuffProfilePicker selected={p.cuffKind} choose={chooseCuff} mirror={p.cuffMirror} />
        <GostProfiles p={p} set={set}/>
        <GostReference p={p} set={set} m={m}/>
        <button type="button" className="bordered cuffMirrorToggle" aria-label="Развернуть манжету" aria-pressed={p.cuffMirror} onClick={()=>set({cuffMirror:!p.cuffMirror})}>
          ⇄ Развернуть профиль · {p.cuffMirror?"Зеркально":"Обычно"}
        </button>
        <div className="stack">
          {field("id", "Внутренний Ø", 0.1, Math.min(500, diameterMax - 0.02, p.dia_ext - 0.02), 0.01, "мм", undefined, true)}
          {field("dia_ext", "Наружный Ø", Math.max(0.1, id + 0.02), fieldODmax, 0.01, "мм", "Максимум зависит от выбранного принтера и массива.", true)}
          {field("h", "Высота", legacy ? 0.41 : 0.1, Math.min(350, heightMax), 0.01, "мм", undefined, true)}
          {gostDual?<>
          {field("wall",effectiveMirror?"Толщина наружной кромки":"Толщина внутренней кромки",.02,Math.max(.02,radialWidth-p.wall_ring-.035),.01,"мм",undefined,true)}
          {field("wall_ring",effectiveMirror?"Толщина внутренней кромки":"Толщина наружной кромки",.02,Math.max(.02,radialWidth-p.wall-.035),.01,"мм",undefined,true)}
          {field("cuffBase","Высота перегиба опорной части",.02,baseHeightMax,.01,"мм",undefined,true)}
          {field("cuffFillet","Радиус перегиба",0,Math.min(50,radialWidth,p.h),.01,"мм",undefined,true)}
          </>:special?<>{(specialFields[p.cuffKind]??[]).map(([k,label])=>field(k,label,k==="cuffFillet"?0:.01,Math.min(50,k==="cuffBase"?p.h:radialWidth),.01,"мм",undefined,true))}</>:<>
          {field("wall", p.cuffKind === 6 ? "Высота торца кромки" : type1 || p.cuffKind === 2 ? "Толщина капюшона" : "Толщина кромки", legacy ? 0.4 : 0.1, 50, 0.01, "мм",
            type1 || p.cuffKind === 2 ? "Радиальная толщина свободного конца капюшона; к основанию он плавно утолщается. Основание не меняется." :
              p.cuffKind === 3 ? "Толщина свободных концов U-профиля; к основанию кромки плавно утолщаются. Основание не меняется." : p.cuffKind === 6 ? "Осевая высота свободного торца зонтичной кромки, отдельно от посадочной части." : compact ? "Радиальная ширина свободного конца одной L-кромки, отдельная от ширины пятки." : undefined, !legacy)}
          {legacy ? <>
            {field("wall_ring", "Толщина основания", 0.01, 50, 0.01, "мм", "Радиальная толщина прямой опорной части.")}
            <Field
              label="Высота основания"
              value={p.lip_start}
              min={baseRange!.min}
              max={baseRange!.max}
              step={0.01}
              acceptInvalid
              explain="Расстояние от низа до начала наклонной кромки. При 0 мм кромка начинается у основания, как в версии 1.1."
              change={(lip_start) => set({ lip_start })}
            />
          </> : <>
            {field("wall_ring", compact?"Ширина посадочной части":"Толщина основания", 0.01, baseWidthMax, 0.01,
              "мм", type1 ? (effectiveMirror?"Толщина прямой опорной части справа. Размер независим от капюшона.":"Толщина прямой опорной части слева. Размер независим от капюшона.") :
                p.cuffKind === 2 ? (p.cuffMirror?"Толщина прямой опорной части слева. Размер независим от капюшона.":"Толщина прямой опорной части справа. Размер независим от капюшона.") :
                  compact?"Радиальная ширина нижней посадочной части, отдельно от конца кромки.":"Радиальная толщина опорной части U-профиля, независимая от кромок.", true)}
            {field("cuffBase", "Высота основания", 0.05, baseHeightMax, 0.01,
              "мм", "Высота сплошной пятки; отдельный размер по вертикали.", true)}
            {field("cuffFillet", "Радиус скругления (макс.)", 0, 50, 0.01,
              "мм", "Желаемый радиус переходов; в тесном участке он автоматически уменьшается.", true)}
          </>}
          </>}
        </div>
        <CuffAngles p={p} set={set}/>
        <AdvancedCuff p={p} set={set} m={m}/>
      </aside>
    );
  }
  const toggle = (key: "flat", name: string) => (
    <label className="row">
      {name}
      <input
        type="checkbox"
        checked={p[key]}
        onChange={() => set({ [key]: !p[key] })}
      />
    </label>
  );
  return (
    <aside>
      <div className="row title">
        <b>
          <SlidersHorizontal />
          Параметры
        </b>
        <span>мм</span>
      </div>
      {!cuff && (
        <Group name="Профиль сечения" icon={Component} open>
          {shape===5&&<p className="gostActive">Фигурное КН · ГОСТ 6557-89 (справочный профиль)</p>}
          <div className="profiles">
            {profiles.map((label, i) => (
              <button
                key={i}
                title={
                  [
                    "Стандартный O-Ring",
                    "Эллиптический",
                    "Квадратный / плоская прокладка",
                    "Плоский низ для печати",
                    "Quad-Ring • 4 кромки",
                  ][i]
                }
                className={shape === i && !activeGostFamily(p) ? "active" : ""}
                onClick={() => set({ shape: i, ringGostKey: "" })}
              >
                <svg viewBox="0 0 32 32">
                  <path
                    d={
                      [
                        "M16 3a13 13 0 1 1-.01 0",
                        "M16 7a14 9 0 1 1-.01 0",
                        "M4 4H28V28H4Z",
                        "M3 27V17a13 13 0 0 1 26 0V27Z",
                        "M5 5Q9 1 13 5Q16 8 19 5Q23 1 27 5Q31 9 27 13Q24 16 27 19Q31 23 27 27Q23 31 19 27Q16 24 13 27Q9 31 5 27Q1 23 5 19Q8 16 5 13Q1 9 5 5Z",
                      ][i]
                    }
                  />
                </svg>
                {label}
              </button>
            ))}
          </div>
        </Group>
      )}
      <GostProfiles p={p} set={set}/>
      <GostReference p={p} set={set} m={m}/>
      <Group name="Размеры" icon={Diameter} open>
        <div className="segment">
          {[
            "ID + " + (cuff ? "стенка" : "сечение"),
            "OD + " + (cuff ? "стенка" : "сечение"),
            "ID + OD",
          ].map((a, i) => (
            <button
              className={mode === i ? "active" : ""}
              onClick={() => set({ mode: i })}
              key={i}
            >
              {a}
            </button>
          ))}
        </div>
        {mode !== 1 && (
          <Field
            label="Внутренний Ø (ID)"
            min={0.1}
            max={floorStep(mode === 2 ? Math.min(od - 0.2, diameterMax - 0.2) : Math.min(500, diameterMax - 2 * wall))}
            acceptInvalid
            step={0.01}
            value={id}
            change={(v) =>
              set({ id: v, wall: mode === 2 ? (od - v) / 2 : wall })
            }
          />
        )}
        {mode !== 0 && (
          <Field
            label="Наружный Ø (OD)"
            min={mode === 1 ? wall * 2 + 0.1 : id + 0.2}
            max={fieldODmax}
            acceptInvalid
            step={0.01}
            value={od}
            change={(v) =>
              set(mode === 1 ? { id: v - 2 * wall } : { wall: (v - id) / 2 })
            }
          />
        )}
        {mode !== 2 && (
          <Field
            label={
              cuff
                ? "Стенка"
                : shape === 0
                  ? "Диаметр сечения"
                  : "Ширина сечения"
            }
            min={0.1}
            max={fieldWallMax}
            acceptInvalid
            step={0.01}
            value={wall}
            change={(v) => set({ wall: v, id: mode === 1 ? od - 2 * v : id })}
          />
        )}
        {(cuff || shape === 1 || shape === 2 || shape === 5) &&
          field("h", "Высота", 0.1, Math.min(350, heightMax), 0.01, "мм", undefined, true)}
        {shape === 4 && field("valley", "Глубина впадин", 5, 24, 1, "%")}
        <div className="row computed">
          {["Наружный Ø (OD)", "Внутренний Ø (ID)", "Толщина стенки"][mode]}
          <strong>{f([od, id, wall][mode])} мм</strong>
        </div>
        {!cuff && shape < 2 && toggle("flat", "Плоская база для печати")}
      </Group>
      {shape===5&&<Group name="Фигурное КН · размеры профиля" icon={Settings2} open>
        {field("gostKnD1","Диаметр канавки d1",0.1,diameterMax,.01,"мм",undefined,true)}
        {field("gostKnD2","Нижний внутренний Ø d2",0.1,diameterMax,.01,"мм",undefined,true)}
        {field("gostKnStep","Высота нижней ступени h",.01,heightMax,.01,"мм",undefined,true)}
        {field("gostKnGrooveHeight","Высота канавки h1",.01,heightMax,.01,"мм",undefined,true)}
        {field("gostKnOuterHeight","Высота наружной ступени h2",.01,heightMax,.01,"мм",undefined,true)}
        {field("gostKnLipLand","Площадка кромки",.01,Math.min(50,wall),.01,"мм",undefined,true)}
        {field("gostKnLipDepth","Глубина кромки",0,Math.min(50,wall),.01,"мм",undefined,true)}
      </Group>}
      {(cuff || shape === 2) && (
        <Group name="Обработка кромок" icon={Box} open>
          {field("round", "Радиус скругления")}
          {field("bevel", "Фаска 45°")}
        </Group>
      )}
      <Group name="Материал и цвет" icon={Blend} open>
        <div className="segment">
          {Object.keys(densities).map((material) => (
            <button
              key={material}
              className={p.material === material ? "active" : ""}
              onClick={() => set({ material })}
            >
              {material}
            </button>
          ))}
        </div>
        <div className="row">
          <span>Цвет</span>
          <div className="flex gap-2">
            {colors.map((c, color) => (
              <button
                key={c}
                title={c}
                className={"swatch " + (p.color === color ? "chosen" : "")}
                style={{ background: c }}
                onClick={() => set({ color })}
              />
            ))}
          </div>
        </div>
      </Group>
      <Group name="Посадка и допуски" icon={Settings2}>
        {field("shaft", "Диаметр вала", 0, 600, 0.01)}
        {field("allow", "Припуск по радиусу", -3, allowanceMax, 0.01, "мм", undefined, true)}
        {field("shrink", "Усадка", 0, shrinkMax, 0.01, "%", undefined, true)}
        {field("nozzle", "Сопло", 0.1, 2, 0.01)}
        <p>
          Положительный припуск увеличивает оба радиуса. Посадка рассчитана
          после усадки.
        </p>
        {m && (
          <div className="row computed">
            {m.fit < 0 ? "Натяг" : "Зазор по диаметру"}
            <b>{f(Math.abs(m.fit))} мм</b>
          </div>
        )}
      </Group>
      <Group name="Плотность сетки" icon={Layers3} open>
        {field("segments", "Сегменты окружности", 24, 512, 1, "")}
        <Field
          label="Сегменты профиля"
          value={p.detail}
          min={8}
          max={128}
          step={8}
          unit=""
          change={(v) => set({ detail: 8 * Math.round(v / 8) })}
        />
        {m && (
          <div className="row computed">
            Треугольники
            <b>
              {(
                2 *
                p.segments *
                m.job.path.length *
                p.nx *
                p.ny
              ).toLocaleString("ru")}
            </b>
          </div>
        )}
      </Group>
      <Group name="Массив" icon={Grid2x2}>
        {batch(p, set, size, diameter)}
      </Group>
    </aside>
  );
}
