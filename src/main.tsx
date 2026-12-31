import React, { useEffect, useRef, useState, useMemo } from "react";
import { createRoot } from "react-dom/client";
import { isTauri, invoke } from "@tauri-apps/api/core";
import { mobile, android } from "./mobile";
import {
  Menu,
  PanelBottomOpen,
  PanelBottomClose,
  Maximize2,
} from "lucide-react";
import {
  ChevronDown,
  CheckCircle2,
  Box,
  Cylinder,
  History,
  Layers,
  RotateCcw,
  Sun,
  Moon,
  Printer,
  Download,
  Copy,
  Grid2x2,
  Scan,
  Plus,
  Minus,
  Circle,
  FileCode2,
  FolderOpen,
  Save,
  Camera,
  Blend,
  TriangleAlert,
  SquareDashed,
  LayoutGrid,
  CircleDashed,
  Mouse,
  Scissors,
  Eye,
  EyeOff,
} from "lucide-react";
import { scene, initial } from "./viewer/scene";
import { printers, sizes } from "./viewer/bed";
import {
  defaults,
  cuff,
  cuffTypeDefaults,
  colors,
  geometry,
  densities,
  fallback,
  type Params,
  type Mesh,
  type Model,
} from "./geometry/model";
import { Inspector, batch, f, Field, profiles, cuffProfiles } from "./ui/Inspector";
import { cuffAdvancedDefaults, readCuffDetails } from "./geometry/cuffDetails";
import { normalizeCuffProfile, migrateMirrorPreferences } from "./geometry/cuffMigration";
import { assertBedFits } from "./geometry/bedLimits";
import { scad, save } from "./export/files";
import { browserMesh } from "./export/browserMesh.ts";
import "./style.css";
import "./mobile.css";
const presets = [
  defaults,
  { ...defaults, id: 48, wall: 6, shaft: 48 },
  { ...defaults, shape: 2, id: 32, shaft: 32, wall: 5, h: 2 },
  ...cuffProfiles.map((_, kind) => cuffTypeDefaults(kind)),
];
function name(p: Params) {
  if (p.cuff) {
    const mm = (v: number) => v.toLocaleString("ru", { maximumFractionDigits: 3 });
    return "Манжета · " + cuffProfiles[p.cuffKind] + " · " + [p.id, p.dia_ext, p.h].map(mm).join(" × ") +
      " мм · кромка " + mm(p.wall) + " · основание " + mm(p.wall_ring) + " × " + mm(p.cuffKind === 0 ? p.lip_start : p.cuffBase) + " мм" +
      (p.cuffKind === 0 ? "" : " · R" + mm(p.cuffFillet)) + (p.cuffMirror?" · зеркально":"");
  }
  return (
    (p.cuff ? "Манжета" : profiles[p.shape]) +
    " · " +
    p.id +
    " × " +
    p.wall +
    " мм"
  );
}
function readMirrorPreferences(): boolean[]{
  try {
    const saved=JSON.parse(localStorage.cuffMirrorPreferences||"[]");
    const flags=migrateMirrorPreferences(saved, JSON.parse(localStorage.recent||"[]"));
    if(Array.isArray(saved)&&saved.length>=8) localStorage.cuffMirrorPreferences=JSON.stringify(flags);
    return flags;
  } catch { return cuffProfiles.map(()=>false); }
}
function App() {
  const [sheet, S] = useState(1);
  const [p, load] = useState<Params>(defaults),
    [opt, O] = useState(initial),
    [popup, menu] = useState(""),
    [printer, choose] = useState(Number(localStorage.printer) || 0),
    [custom, C] = useState([220, 220, 250]),
    [toast, T] = useState(""),
    [history, H] = useState<Params[]>(() => {
      try {
        const a = JSON.parse(localStorage.recent || "[]");
        if (!Array.isArray(a)) return [];
        return a.filter((v: Params) => v && typeof v === "object" &&
            (!v.cuff || v.wall_ring !== undefined || [1, 2, 3, 4, 5, 6, 7].includes(v.cuffKind)))
          .map((v: Params) => normalizeCuffProfile({ ...defaults, ...v }))
          .filter((v: Params) => !v.cuff || [0, 1, 2, 3, 4, 5, 6].includes(v.cuffKind));
      } catch {
        return [];
      }
    });
  const [result, M] = useState<{ key: string; mesh?: Mesh; error?: string }>({
    key: "",
  });
  const holder = useRef<HTMLDivElement>(null),
    gizmo = useRef<SVGSVGElement>(null),
    api = useRef<ReturnType<typeof scene> | null>(null),
    saved = useRef([defaults,{...cuff,cuffMirror:readMirrorPreferences()[0]}]),
    savedCuffs = useRef(cuffProfiles.map((_, kind) => ({...cuffTypeDefaults(kind),cuffMirror:readMirrorPreferences()[kind]}))),
    input = useRef<HTMLInputElement>(null);
  const size = sizes[printer] || custom;
  useEffect(() => {
    if (!mobile) return;
    window.ringsBack = () => {
      if (popup) {
        menu("");
        return true;
      }
      if (sheet !== 1) {
        S(1);
        return true;
      }
      if (opt.cut || opt.wire || opt.bounds || opt.xray) {
        view(0);
        return true;
      }
      return false;
    };
    return () => {
      delete window.ringsBack;
    };
  }, [popup, sheet, opt]);
  function set(a: Partial<Params>) {
    load((old) => ({ ...old, ...a }));
  }
  function apply(next: Params) {
    load(normalizeCuffProfile(next));
    menu("");
  }
  saved.current[+p.cuff] = p;
  if (p.cuff) savedCuffs.current[p.cuffKind] = p;
  useEffect(()=>{
    if(!p.cuff)return;
    try {
      const flags=readMirrorPreferences();
      flags[p.cuffKind]=p.cuffMirror;
      localStorage.cuffMirrorPreferences=JSON.stringify(flags);
    } catch { /* private/storage-disabled contexts retain session state */ }
  },[p.cuff,p.cuffKind,p.cuffMirror]);
  function chooseCuff(kind: number) {
    if (![0, 1, 2, 3, 4, 5, 6].includes(kind) || kind === p.cuffKind) return;
    apply(savedCuffs.current[kind] ?? cuffTypeDefaults(kind));
  }
  function resetCurrent() {
    apply(p.cuff ? cuffTypeDefaults(p.cuffKind) : defaults);
  }
  // Geometry is first evaluated for section dimensions only. A model outside
  // the selected printer's real build volume must never reach mesh generation
  // or any export path, including settings/preset/import printer changes.
  const { model: m, rawModel, error } = useMemo(() => {
    let rawModel: Model | undefined;
    try {
      if (!p.cuff && (p.shrink < 0 || p.shrink > 10 || p.allow < -3 || p.allow > 3))
        throw Error("Допустимая усадка 0–10%, припуск от −3 до 3 мм");
      rawModel = geometry(p);
      assertBedFits(rawModel, size, printers[printer]);
      return { model: rawModel, rawModel };
    } catch (e) {
      return { rawModel, error: String(e).replace("Error: ", "") };
    }
  }, [p, size, printer]);
  const single = useMemo(() => {
    if (rawModel) return rawModel;
    try { return geometry({ ...p, nx: 1, ny: 1 }); }
    catch { return undefined; }
  }, [p, rawModel]);
  const key = JSON.stringify(m?.job);
  const mesh = result.key === key ? result.mesh : undefined,
    err = error || (result.key === key && result.error);
  const total = p.nx * p.ny,
    volume = ((mesh?.volume || 0) * total) / 1000;
  useEffect(() => {
    api.current = scene(holder.current!, gizmo.current!);
    return () => api.current?.dispose();
  }, []);
  useEffect(() => {
    if (!m) return;
    let active = true;
    const id = setTimeout(async () => {
      try {
        if (android) {
          const issue = android.check(key);
          if (issue) throw Error(issue);
        }
        const mesh = isTauri()
          ? await invoke<Mesh>("generate", { job: m.job })
          : android ? fallback(m.job) : browserMesh(m.job);
        if (active) M({ key, mesh });
      } catch (e) {
        if (active) M({ key, error: String(e) });
      }
    }, 30);
    return () => {
      active = false;
      clearTimeout(id);
    };
  }, [key]);
  useEffect(() => {
    // Clear the previous model immediately whenever this layout has no valid mesh.
      api.current?.update(
        mesh,
        m,
        printer,
        size,
        p.cuff ? "#f13130" : colors[p.color],
        opt,
        p.cuff,
      );
  }, [mesh, m, printer, size, opt, p.color, p.cuff, err]);
  useEffect(() => {
    if (!mesh) return;
    let t = setTimeout(
      () =>
        H((old) => {
          let list = [
            p,
            ...old.filter((a) => JSON.stringify(a) !== JSON.stringify(p)),
          ].slice(0, 12);
          localStorage.recent = JSON.stringify(list);
          return list;
        }),
      1350,
    );
    return () => clearTimeout(t);
  }, [p, mesh]);
  useEffect(() => {
    let t = setTimeout(() => T(""), 3500);
    return () => clearTimeout(t);
  }, [toast]);
  useEffect(() => {
    const close = (e: KeyboardEvent) => {
      if (e.key === "Escape") menu("");
    };
    window.addEventListener("keydown", close);
    return () => window.removeEventListener("keydown", close);
  }, []);
  function toggle(a: string) {
    menu(popup === a ? "" : a);
  }
  async function output(format: string) {
    if (!m || !mesh || err) return;
    menu("");
    try {
      assertBedFits(m, size, printers[printer]);
      if (format === "copy") {
        if (android) android.copy(scad(p, m.job));
        else await navigator.clipboard.writeText(scad(p, m.job));
        T("Код OpenSCAD скопирован");
        return;
      }
      const file = await save(p, m.job, format);
      if (file) T("Сохранено • " + file);
    } catch (e) {
      T(String(e));
    }
  }
  async function read(file?: File) {
    if (!file) return;
    try {
      let obj = JSON.parse(await file.text());
      if (obj.dia_int !== undefined) {
        const oldKind = obj.cuff_type === undefined ? 0 : obj.cuff_type;
        if (![0, 1, 2, 3, 4, 5, 6, 7].includes(oldKind)) throw Error();
        if(obj.cuff_mirror!==undefined&&typeof obj.cuff_mirror!=="boolean") throw Error();
        const kind=oldKind===7?1:oldKind, mirror=obj.cuff_mirror===true;
        obj = {
          ...cuffTypeDefaults(kind),
          cuffMirror:oldKind===7?!mirror:mirror,
          id: obj.dia_int,
          dia_ext: obj.dia_ext,
          h: obj.height,
          wall: obj.wall,
          ...(kind === 0
            ? { wall_ring: obj.wall_ring, lip_start: obj.lip_start ?? 0 }
            : { wall_ring: obj.wall_ring === undefined ? cuffTypeDefaults(kind).wall_ring : obj.wall_ring, cuffBase: obj.cuff_base, cuffFillet: obj.cuff_fillet }),
          nx: obj.nx ?? 1,
          ny: obj.ny ?? 1,
          gap: obj.gap ?? 4,
          ...readCuffDetails(obj.cuff_advanced,kind),
        };
      } else if (obj.cuff) {
        T("Этот пресет создан для старой манжеты 1.0");
        return;
      } else obj = { ...cuffAdvancedDefaults, dia_ext: cuff.dia_ext, wall_ring: cuff.wall_ring, lip_start:0,
        cuffKind: 0, cuffBase: defaults.cuffBase, cuffFillet: defaults.cuffFillet, cuffMirror:false, ...obj };
      const next = { ...defaults };
      for (const k of Object.keys(defaults) as (keyof Params)[]) {
        if (
          typeof obj[k] !== typeof defaults[k] ||
          (typeof obj[k] === "number" &&
            (!Number.isFinite(obj[k]) || Math.abs(obj[k]) > 2000))
        )
          throw Error();
        Object.assign(next, { [k]: obj[k] });
      }
      if (
        !profiles[next.shape] ||
        !Object.hasOwn(densities, next.material) ||
        !colors[next.color] ||
        next.detail % 8 ||
        next.detail < 8 ||
        next.detail > 128 ||
        next.segments < 24 ||
        next.segments > 512 ||
        !Number.isInteger(next.segments) ||
        ![0, 1, 2].includes(next.mode) ||
        ![0, 1, 2, 3, 4, 5, 6].includes(next.cuffKind)
      )
        throw Error();
      geometry(next);
      apply(next);
    } catch {
      T("Некорректный файл пресета");
    }
  }
  function auto() {
    if (!single) return;
    const n = (x: number) =>
      Math.min(12, Math.floor((x + p.gap) / (single.d + p.gap)));
    let nx = n(size[0]),
      ny = n(size[1]);
    if (!nx || !ny || single.height > size[2]) {
      T("Модель не помещается на стол");
      return;
    }
    if (nx * ny > 64) {
      nx = Math.min(nx, 8);
      ny = Math.min(ny, Math.floor(64 / nx));
    }
    set({ nx, ny });
    T("Размещено " + nx * ny + " шт. • лимит 64");
    menu("");
  }
  const mode = opt.wire ? 1 : opt.cut ? 2 : opt.bounds ? 3 : 0;
  function view(i: number) {
    O({ ...opt, wire: i === 1, cut: i === 2, bounds: i === 3, xray: false });
    menu("");
  }
  const snap = (s: string) => {
    api.current?.snap(s);
    menu("");
  };
  return (
    <main
      className={
        (opt.light ? "light " : "") + (mobile ? "phone sheet" + sheet : "")
      }
    >
      <header>
        {mobile && (
          <button
            className="phoneBtn"
            aria-label="Меню"
            onClick={() => toggle("more")}
          >
            <Menu />
          </button>
        )}
        <div className="brand">
          <svg viewBox="0 0 42 42" width="40" height="40">
            <ellipse
              cx="21"
              cy="25"
              rx="17"
              ry="9"
              stroke="#177f87"
              strokeWidth="5"
              fill="none"
            />
            <ellipse
              cx="21"
              cy="15"
              rx="17"
              ry="9"
              stroke="#21ddbc"
              strokeWidth="5"
              fill="none"
            />
          </svg>
          <div>
            Rings & Cuffs<small>PARAMETRIC STUDIO</small>
          </div>
        </div>
        <div className="segment tabs">
          {["Колечки", "Манжеты"].map((a, i) => (
            <button
              key={a}
              className={+p.cuff === i ? "active" : ""}
              onClick={() => apply(saved.current[i])}
            >
              {i ? <Cylinder /> : <Circle />}
              {a}
            </button>
          ))}
        </div>
        {mobile ? (
          <button
            className="phoneBtn primary"
            onClick={() => toggle("files")}
            aria-label="Экспорт"
          >
            <Download />
          </button>
        ) : (
          <>
            <button onClick={() => toggle("presets")}>
              <Layers />
              Пресеты
              <ChevronDown />
            </button>
            <button title="История" onClick={() => toggle("history")}>
              <History />
            </button>
            <button
              title="Сброс"
              onClick={resetCurrent}
            >
              <RotateCcw />
              <span className="wide">Сброс</span>
            </button>
            <div className="flex-1" />
            <button
              title="Смена темы"
              onClick={() => O({ ...opt, light: !opt.light })}
            >
              {opt.light ? <Moon /> : <Sun />}
            </button>
            <button
              disabled={!mesh}
              title="Копировать .scad"
              onClick={() => output("copy")}
            >
              <FileCode2 />
              <span className="wide">.scad</span>
            </button>
            <button
              className="bordered"
              disabled={!mesh}
              onClick={() => output("obj")}
            >
              OBJ
            </button>
            <button
              className="primary"
              disabled={!mesh}
              onClick={() => output("stl")}
            >
              <Download />
              Экспорт STL
            </button>
          </>
        )}
      </header>
      {popup === "more" && (
        <section className="pop library">
          <b>Rings & Cuffs Studio</b>
          <button onClick={() => menu("presets")}>
            <Layers />
            Пресеты и файлы
          </button>
          <button onClick={() => menu("history")}>
            <History />
            История
          </button>
          <button
            onClick={() => {
              O({ ...opt, light: !opt.light });
              menu("");
            }}
          >
            <Sun />
            {opt.light ? "Тёмная" : "Светлая"} тема
          </button>
          <button onClick={resetCurrent}>
            <RotateCcw />
            Сброс параметров
          </button>
          <p>
            Один палец вращает модель. Два пальца перемещают её и меняют
            масштаб.
          </p>
        </section>
      )}
      {popup === "files" && (
        <section className="pop library">
          <b>Экспорт · {total} шт.</b>
          {["stl", "obj", "scad", "json", "copy"].map((item, i) => (
            <button key={item} disabled={!mesh} onClick={() => output(item)}>
              {i === 4 ? <Copy /> : <Download />}
              {
                [
                  "Бинарный STL",
                  "Модель OBJ",
                  "Файл OpenSCAD",
                  "Пресет JSON",
                  "Копировать .scad",
                ][i]
              }
            </button>
          ))}
        </section>
      )}
      <input
        hidden
        ref={input}
        type="file"
        accept=".json"
        onChange={(e) => {
          read(e.target.files?.[0]);
          e.target.value = "";
        }}
      />
      {popup && <div className="catch" onClick={() => menu("")} />}
      {["presets", "history"].includes(popup) && (
        <section className="pop library">
          <b>{popup === "history" ? "Последние сборки" : "Пресеты"}</b>
          {(popup === "history" ? history : presets).map((a, i) => (
            <button key={i} onClick={() => apply(a)}>
              {name(a)}
            </button>
          ))}
          <hr />
          <button onClick={() => input.current?.click()}>
            <FolderOpen />
            Загрузить JSON
          </button>
          <button disabled={!mesh} onClick={() => output("json")}>
            <Save />
            Сохранить JSON
          </button>
          <button disabled={!mesh} onClick={() => output("scad")}>
            <FileCode2 />
            Сохранить .scad
          </button>
        </section>
      )}
      <div className="work">
        {mobile && (
          <div className="drawer">
            <button onClick={() => S(sheet === 0 ? 1 : 0)}>
              <PanelBottomClose />
              {sheet === 0 ? "Параметры" : "Свернуть"}
            </button>
            <strong>
              {m
                ? [m.sx, m.sy, m.height].map(f).join(" × ") + " мм"
                : "Проверьте размеры"}
            </strong>
            <button
              aria-label="Развернуть параметры"
              onClick={() => S(sheet === 2 ? 1 : 2)}
            >
              {sheet === 2 ? <PanelBottomOpen /> : <Maximize2 />}
            </button>
          </div>
        )}
        <Inspector key={p.cuff ? "cuff-" + p.cuffKind : "ring"} p={p} set={set} m={m} size={size} diameter={single?.d} chooseCuff={chooseCuff} />
        <article>
          <div className="viewport" ref={holder} />
          <button className="printer glass" onClick={() => toggle("printer")}>
            <Printer />
            <div>
              {printers[printer]}
              <small>{size.join(" × ")} мм</small>
            </div>
            <ChevronDown />
          </button>
          {popup === "printer" && (
            <section className="pop beds">
              {printers.map((a, i) => (
                <button
                  key={i}
                  className={i === printer ? "active" : ""}
                  onClick={() => {
                    localStorage.printer = i;
                    choose(i);
                    if (i !== 4) menu("");
                  }}
                >
                  {a}
                  <small>{sizes[i]?.join(" × ")}</small>
                </button>
              ))}
              {printer === 4 &&
                "XYZ"
                  .split("")
                  .map((a, i) => (
                    <Field
                      key={a}
                      label={a}
                      min={50}
                      max={700}
                      step={1}
                      value={custom[i]}
                      change={(x) => C(custom.map((v, j) => (j === i ? x : v)))}
                    />
                  ))}
            </section>
          )}
          <div className="segment glass modes">
            {["Сплошной", "Сетка", "Разрез", "Габарит"].map((a, i) => (
              <button
                key={a}
                className={mode === i ? "active" : ""}
                onClick={() => view(i)}
              >
                {i === 2 && <Scissors />}
                {a}
              </button>
            ))}
          </div>
          <svg className="gizmo" ref={gizmo} viewBox="0 0 96 96">
            {["X", "Y", "Z"].map((a, i) => (
              <g
                key={a}
                fill={["#f37780", "#53da9e", "#609aff"][i]}
                onClick={() => snap(["Профиль", "Спереди", "Сверху"][i])}
              >
                <line
                  x1="48"
                  y1="48"
                  stroke="inherit"
                  style={{ stroke: ["#f37780", "#53da9e", "#609aff"][i] }}
                  strokeWidth="2"
                />
                <circle r="9" />
                <text
                  fill="#11161e"
                  textAnchor="middle"
                  dy="4"
                  fontSize="11"
                  fontWeight="bold"
                >
                  {a}
                </text>
              </g>
            ))}
          </svg>
          <div className="zoom glass">
            {[Plus, Minus, Scan, SquareDashed].map((Icon, i) => (
              <button
                title={
                  [
                    "Приблизить",
                    "Отдалить",
                    "Показать деталь",
                    "Общий план",
                  ][i]
                }
                key={i}
                onClick={() => snap(["+", "−", "Перспектива", "Стол"][i])}
              >
                <Icon />
              </button>
            ))}
          </div>
          {(err || toast) && (
            <div className="message glass" role={err ? "alert" : "status"}>
              {err && <TriangleAlert />}
              {err || toast}
            </div>
          )}
          {opt.bounds && m && (
            <div className="dimensions glass">
              X {f(m.sx)}　 Y {f(m.sy)}　 Z {f(m.height)} мм
            </div>
          )}
          {opt.cut && (
            <div className="section glass">
              {["X", "Y", "Z"].map((a, i) => (
                <button
                  key={a}
                  className={opt.axis === i ? "active" : ""}
                  onClick={() => O({ ...opt, axis: i, pos: 0 })}
                >
                  {a}
                </button>
              ))}
              <input
                aria-label="Смещение разреза"
                type="range"
                min={-0.99}
                max={0.99}
                step={0.01}
                value={opt.pos}
                onChange={(e) => O({ ...opt, pos: +e.target.value })}
              />
              <label>
                <input
                  type="checkbox"
                  checked={opt.caps}
                  onChange={() => O({ ...opt, caps: !opt.caps })}
                />{" "}
                Заливка
              </label>
            </div>
          )}
          <div className="tool glass">
            <button onClick={() => toggle("camera")}>
              <Camera />
              Камера
              <ChevronDown />
            </button>
            <button title="Сброс камеры" onClick={() => snap("Стол")}>
              <RotateCcw />
            </button>
            <i />
            <button
              className={opt.xray ? "active" : ""}
              onClick={() => O({ ...opt, xray: !opt.xray })}
            >
              <Blend />
              Рентген
            </button>
            <i />
            <button onClick={auto}>
              <LayoutGrid />
              Автораскладка
            </button>
            <button onClick={() => toggle("array")}>
              <Grid2x2 />
              Массив <strong>{total}</strong>
            </button>
            <button type="button" className={opt.hideBed?"active":""} aria-pressed={opt.hideBed} aria-label={opt.hideBed?"Показать стол":"Скрыть стол"} title={opt.hideBed?"Показать стол":"Скрыть стол"} onClick={()=>O({...opt,hideBed:!opt.hideBed})}>
              {opt.hideBed?<EyeOff/>:<Eye/>} Стол
            </button>
          </div>
          {popup === "camera" && (
            <section className="pop camera">
              {["Перспектива", "Сверху", ...(opt.hideBed?["Снизу"]:[]), "Спереди", "Профиль", "Стол"].map(
                (a) => (
                  <button key={a} onClick={() => snap(a)}>
                    {a}
                  </button>
                ),
              )}
            </section>
          )}
          {popup === "array" && (
            <section className="pop array">
              {batch(p, set, size, single?.d)}
              <button disabled={!single || 2 * single.d + p.gap > size[0] || single.d > size[1] || single.height > size[2]} onClick={() => set({ nx: 2, ny: 1 })}>
                <Copy />
                Дублировать
              </button>
              <button onClick={() => set({ nx: 1, ny: 1 })}>Одна деталь</button>
            </section>
          )}
        </article>
      </div>
      <footer>
        <span className={err ? "bad" : "good"}>
          <CheckCircle2 />
          {err
            ? "Ошибка"
            : mesh
              ? isTauri() || android
                ? "Manifold"
                : "Web • сетка проверена"
              : "Расчёт…"}
        </span>
        {m && (
          <>
            <span>
              <Box />
              {[m.sx, m.sy, m.height].map(f).join(" × ")} мм
            </span>
            <span>
              Сечение <b>{f(m.area)} мм²</b>
            </span>
            <span>
              Объём <b>{f(volume)} см³</b>
            </span>
            <span>
              Масса ≈{" "}
              <b>
                {f(volume * densities[p.material as keyof typeof densities])} г
              </b>
            </span>
            <span className="ml-auto">
              <CircleDashed />
              {((mesh?.faces.length || 0) * total).toLocaleString("ru")} треуг.
            </span>
          </>
        )}
      </footer>
    </main>
  );
}
createRoot(document.getElementById("root")!).render(<App />);
