import { cuffAdvancedDefaults, usesCuffDetails, editCuffDetails, standardCuffDetails, legacyDetailPath, type2InnerTipDrop, type2DefaultHoodAngle } from "./cuffDetails.ts";
import { compactCuffSection } from "./cuffCompact.ts";
import {isGostCuff,gostCuffPresetParams,gostCuffSection} from "./gostCuffs.ts";
import {isSpecialCuff,specialCuffPresetParams,specialCuffSection} from "./gostSpecialSeals.ts";
import {gostSpecialRingDefaults,gostKnProfile} from "./gostSpecialRings.ts";
export const defaults = {
  ...gostSpecialRingDefaults,
  ...cuffAdvancedDefaults,
  cuff: false,
  cuffKind: 0,
  cuffGostSize: 0,
  ringGostKey: "",
  cuffMirror: false,
  cuffBase: 1.2,
  cuffFillet: 0.35,
  id: 120,
  wall: 14,
  h: 8,
  detail: 64,
  segments: 192,
  valley: 16,
  mode: 0,
  shape: 0,
  round: 0,
  bevel: 0,
  flat: false,
  shrink: 0,
  allow: 0,
  shaft: 120,
  nozzle: 0.4,
  material: "TPU",
  color: 0,
  dia_ext: 37.9,
  wall_ring: 1,
  lip_start: 0,
  nx: 1,
  ny: 1,
  gap: 4,
};
export type Params = typeof defaults;
export const cuff = {
  ...defaults,
  cuff: true,
  id: 31.4,
  h: 4.2,
  wall: 0.8,
  lip_start: 2,
  segments: 200,
};
// Keep the original ring.scad as type 0; three new authored profiles use
// their own section generators. D/d/H are the actual finished envelope.
export function cuffTypeDefaults(kind: number): Params {
  if(isSpecialCuff(kind)) return {...cuff,...specialCuffPresetParams(kind,0)};
  if(isGostCuff(kind)) return {...cuff,...gostCuffPresetParams(kind,0)};
  if (!Number.isInteger(kind) || kind < 0 || kind > 7)
    throw Error("Неизвестный тип манжеты");
  if (kind === 0) return { ...cuff };
  if (kind === 7) return {...cuffTypeDefaults(1),cuffKind:7};
  if(kind>=4){
    // Illustrative dimensions, deliberately not from a real brake.
    const [h,wall,wall_ring,cuffBase,cuffFillet]=kind===6?[2.4,.49,1.53,.50,.045]:[2.4,.39,2.18,1.31,.045];
    return {...cuff,cuffKind:kind,h,wall,wall_ring,cuffBase,cuffFillet};
  }
  return {
    ...cuff,
    cuffKind: kind,
    h: kind === 2 ? 5.5 : kind === 3 ? 5.2 : 4.2,
    wall: kind === 1 ? 0.40 : 0.35,
    wall_ring: 0.8,
    cuffBase: kind === 1 ? 1.9 : 1.2,
    cuffFillet: kind === 3 ? 0.12 : 0.1,
  };
}

// A true tangent circular fillet in the radial section. Local radius is capped
// by the adjacent edge lengths (less than 40% of each edge at either end).
// This keeps opposing arcs separate, preserves nominal D/d/H on their short
// straight lands, and bounds mesh complexity for the native lathe and mobile.
function roundedCuff(path: P[], radius: number, weights: number[], custom?: (number|undefined)[]): P[] {
  if (radius === 0 && !custom?.some(r => (r ?? 0) > 0)) return path;
  const result: P[] = [];
  for (let i = 0; i < path.length; i++) {
    const a = path[(i + path.length - 1) % path.length],
      b = path[i],
      c = path[(i + 1) % path.length];
    const la = Math.hypot(a[0] - b[0], a[1] - b[1]),
      lc = Math.hypot(c[0] - b[0], c[1] - b[1]);
    const ux = (a[0] - b[0]) / la,
      uy = (a[1] - b[1]) / la,
      vx = (c[0] - b[0]) / lc,
      vy = (c[1] - b[1]) / lc;
    const cross = ux * vy - uy * vx;
    const theta = Math.acos(Math.max(-1, Math.min(1, ux * vx + uy * vy)));
    const half = theta / 2,
      tanHalf = Math.tan(half);
    const sweep = -Math.sign(cross) * (Math.PI - theta);
    const cornerR = custom?.[i] ?? radius * weights[i];
    if (!cornerR || Math.abs(cross) < 1e-8 || theta < 1e-5 ||
        Math.PI - theta < 1e-5 || !Number.isFinite(tanHalf)) {
      result.push(b);
      continue;
    }
    const tangent = Math.min(cornerR / tanHalf, 0.38 * Math.min(la, lc));
    const rr = tangent * tanHalf;
    if (tangent < 0.003 || rr * Math.abs(sweep) < 0.0035) {
      result.push(b);
      continue;
    }
    const bis = Math.hypot(ux + vx, uy + vy);
    const d = rr / Math.sin(half);
    const cx = b[0] + (ux + vx) / bis * d,
      cy = b[1] + (uy + vy) / bis * d;
    const at = Math.atan2(b[1] + uy * tangent - cy, b[0] + ux * tangent - cx);
    const count = Math.max(1, Math.min(6, Math.floor(rr * Math.abs(sweep) / .0035),
      Math.ceil(Math.abs(sweep) / (Math.PI / 12))));
    for (let j = 0; j <= count; j++) {
      const t = at + sweep * j / count;
      result.push([cx + rr * Math.cos(t), cy + rr * Math.sin(t)]);
    }
  }
  return result;
}

// Match the geometric checks on the Rust side after its six-decimal input
// quantization. No invalid self-crossing ring makes it to preview/export.
function validateNewCuff(path: P[]): void {
  if (path.length < 3 || path.length > 160)
    throw Error("Слишком сложный профиль манжеты");
  const p = path.map(([x, y]) => [+x.toFixed(6), +y.toFixed(6)] as P);
  const orient = (a: P, b: P, c: P) => (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
  const m = p.length;
  for (let i = 0; i < m; i++) {
    const a = p[i], b = p[(i+1)%m], c = p[(i+2)%m];
    if (!a.every(Number.isFinite) || a[0] < .01 || a[0] > 1000 || a[1] < 0 || a[1] > 1000 ||
        Math.hypot(a[0]-b[0],a[1]-b[1]) < .002 ||
        (Math.abs(orient(a,b,c)) < 1e-10 && (a[0]-b[0])*(c[0]-b[0])+(a[1]-b[1])*(c[1]-b[1]) > 0))
      throw Error("Слишком короткий участок профиля. Увеличьте размеры или измените скругление");
    for (let j = i+2; j < m; j++) {
      if (i===0 && j===m-1) continue;
      const c0=p[j], d=p[(j+1)%m];
      if ([0,1].every(k=> Math.min(a[k],b[k])<=Math.max(c0[k],d[k])+1e-8 &&
          Math.min(c0[k],d[k])<=Math.max(a[k],b[k])+1e-8) &&
          orient(a,b,c0)*orient(a,b,d)<=1e-14 && orient(c0,d,a)*orient(c0,d,b)<=1e-14)
        throw Error("Кромки манжеты пересекаются. Измените размеры основания или кромки");
    }
  }
}

function newCuffProfile(p: Params, applyAngles=true): P[] {
  const { cuffKind: kind, id, dia_ext, h, wall: lip, wall_ring: support,
    cuffBase: base, cuffFillet: fillet } = p;
  if (![1,2,3,4,5,6].includes(kind)) throw Error("Неизвестный тип манжеты");
  if (![id,dia_ext,h,lip,support,base,fillet].every(Number.isFinite) ||
      id < .1 || id > 500 || dia_ext <= id || dia_ext > 700 ||
      h < .1 || h > 350 || lip < .1 || lip > 50 ||
      support < .01 || support > 50 ||
      base < .05 || base > 350 || fillet < 0 || fillet > 50)
    throw Error("Проверьте размеры манжеты в мм");
  const width = (dia_ext-id)/2, gap = width-2*support, rise = h-base;
  if(kind>=4){
    const section=compactCuffSection(p);
    const rounded=roundedCuff(section.path,fillet,section.weights,section.custom).map(([x,y])=>[id/2+x,Math.max(0,y)] as P);
    validateNewCuff(rounded);
    return rounded;
  }
  if (!(gap > .08)) throw Error("Основания слишком толстые: увеличьте ширину манжеты или уменьшите толщину основания");
  if (!(rise > Math.max(.1,support*.55)))
    throw Error("Высота кромки слишком мала. Уменьшите высоту основания или увеличьте высоту манжеты");

  // Small, separately capped transition fillets retain the sharp V-root in
  // the reference sketch, without removing the adjustable external rounding.
  const transitionRadius = Math.min(.15, rise*.08);
  const rootWeight = fillet > 0 ? Math.min(1,transitionRadius/fillet) : 1;
  function taperWidth(nominal: number, available: number, monotone: number): number {
    // Radial thickness is measured at the free lip end. The matching
    // root must be thicker, and the straight/gently curved branch narrows
    // towards the tip. If there is no space to taper, do not reshape the heel.
    const minimum = Math.max(lip*1.05,monotone+.006);
    if (!(available > minimum))
      throw Error("Недостаточно места для утолщения капюшона у основания. Уменьшите толщину конца капюшона или увеличьте ширину манжеты.");
    return Math.min(available,Math.max(nominal,lip*1.35,minimum+.004));
  }
  let path: P[], weights: number[];
  if (kind === 1) {
    // Photo-referenced Type1: a wider flat heel, near-vertical support, narrow groove, and smooth outer shoulder.
    const ref = Math.min(.8,(width-.08)*.5);
    const refGap = width-2*ref;
    const refHeel = ref+refGap*.76;
    const refKink = refHeel+refGap*.035;
    const refRoot = ref+refGap*.10;
    const heel = support===ref ? refHeel : support+(width-support)*(refHeel-ref)/(width-ref);
    const kink = support===ref ? refKink : heel+(width-heel)*(refKink-refHeel)/(width-refHeel);
    const anchor = support===ref ? refRoot : support+(width-support)*(refRoot-ref)/(width-ref);
    const outerTop=base+rise*.78;
    // The short straight end face is independent of entered lip thickness:
    // varying the inner flank never changes the heel or outer cap outline.
    const tip=Math.min(support*.20,rise*.10);
    const capX=width-lip;
    const capRise=outerTop-base;
    const outerAtBase=kink+(width-kink)*(base-base*.63)/(outerTop-tip-base*.63);
    const monotone=(lip*capRise+(width-lip-outerAtBase)*tip)/(capRise-tip);
    const thick=taperWidth(outerAtBase-anchor,outerAtBase-support-.018,monotone);
    const wedgeX=outerAtBase-thick;
    if (!(capX > wedgeX+.005)) throw Error("Капюшон слишком толстый для этих размеров");
    path = [
      [0,h],[0,0],[heel,0],[kink,base*.63],
      [width,outerTop-tip],[width,outerTop],[capX,outerTop],
      [wedgeX,base],[support,base],[support*.90,h]
    ];
    weights = [.28,.14,.14,2.4,.28,.28,.35,rootWeight,rootWeight,.28];
  } else if (kind === 2) {
    // Tall U-like shaft seal: right outer supporting wall stays unchanged.
    // The left inner cap is tapered independently above its fixed heel.
    const slope=Math.min(gap*.18,support*.32), inner=h-rise*.08;
    const tip=Math.min(support*.60,rise*.23);
    const leftTip=Math.min(support*.20,rise*.10);
    const capRise=inner-base;
    const outerAtBase=slope*(inner-leftTip-base)/(inner-leftTip-base*.20);
    const rightRoot=width-support-slope;
    const monotone=(lip*capRise+(outerAtBase-lip)*leftTip)/(capRise-leftTip);
    const thick=taperWidth(support+slope-outerAtBase,rightRoot-.08-outerAtBase,monotone);
    const leftRoot=outerAtBase+thick;
    if (!(width-lip-support>.08))
      throw Error("Недостаточно места для канавки между основанием и капюшоном");
    path = [
      [0,inner],[0,inner-leftTip],[slope,base*.20],[slope,0],
      [width-slope,0],[width-slope,base*.25],[width,h-tip],[width,h],
      [width-support,h],[rightRoot,base],[leftRoot,base],[lip,inner-type2InnerTipDrop(lip,leftTip,capRise)]
    ];
    weights = [.45,.20,.14,.20,.20,.14,.20,.45,.45,rootWeight,rootWeight,.45];
  } else {
    // Rounded U-cup: retain the curved exterior heel and deeper V-groove.
    // Both free lips taper to their entered width; the lower groove stays
    // fixed while thickness varies above the shoulder.
    const splay=Math.min(gap*.25,support*.45), inner=h-rise*.025;
    const tip=Math.min(support*.28,rise*.10);
    if (!(width-2*lip>.08))
      throw Error("Кромки слишком толстые: нужна открытая канавка между ними");
    const shoulderZ=base+rise*.18;
    const outerShoulder=splay*(.30+(.60-.18)/(.60-.12)*(.82-.30));
    const lowerRoot=support+gap*.41;
    const capRise=inner-shoulderZ;
    const monotone=(lip*capRise+(outerShoulder-lip)*tip)/(capRise-tip);
    const thick=taperWidth(support+gap*.25-outerShoulder,lowerRoot-.018-outerShoulder,monotone);
    const shoulder=outerShoulder+thick;
    path = [
      [0,inner],[0,inner-tip],[splay*.30,base+rise*.60],
      [splay*.82,base+rise*.12],[splay+support*.18,base*.16],[splay+support*.42,0],
      [width-splay-support*.42,0],[width-splay-support*.18,base*.16],
      [width-splay*.82,base+rise*.12],[width-splay*.30,base+rise*.60],
      [width,h-tip],[width,h],[width-lip,h],
      [width-shoulder,shoulderZ],[width-lowerRoot,base],
      [lowerRoot,base],[shoulder,shoulderZ],[lip,inner]
    ];
    weights = path.map((_,i)=>i>=13&&i<=16?rootWeight:1);
  }
  const edited=(usesCuffDetails(p)||kind===2)?editCuffDetails(p,path,weights,applyAngles):{path,weights,custom:undefined};
  const rounded=roundedCuff(edited.path,fillet,edited.weights,edited.custom).map(([x,y])=>[id/2+x,Math.max(0,y)] as P);
  validateNewCuff(rounded);
  return rounded;
}

// ring.scad uses negative X. Reflecting X into positive radius gives
// a counterclockwise profile for the Rust lathe.
export function cuffProfile(p: Params): P[] {
  if(p.cuffMirror!==undefined&&typeof p.cuffMirror!=="boolean")throw Error("Некорректный разворот профиля");
  // Type 1 inward is an independently selectable preset: its nominal
  // section is exactly the radial mirror of Type 1. The optional mirror
  // switch reverses that orientation again, with all dimensions intact.
  if(p.cuffKind===7)return cuffProfile({...p,cuffKind:1,cuffMirror:!p.cuffMirror});
  if(p.cuffMirror){
    // Reflect the sampled section around the radial midpoint and reverse
    // vertex order to retain CCW orientation for the manifold Rust lathe.
    const center2=(p.id+p.dia_ext)/2;
    return cuffProfile({...p,cuffMirror:false}).map(([r,z])=>[center2-r,z] as P).reverse();
  }
  if(isGostCuff(p.cuffKind)||isSpecialCuff(p.cuffKind)){
    const section=isSpecialCuff(p.cuffKind)?specialCuffSection(p):gostCuffSection(p);
    const rounded=roundedCuff(section.path,0,section.weights,section.custom).map(([x,y])=>[p.id/2+x,Math.max(0,y)] as P);
    validateNewCuff(rounded);return rounded;
  }
  if ((p.cuffKind ?? 0) !== 0) return newCuffProfile(p);
  const { id, dia_ext, h, wall, wall_ring } = p;
  const width = (dia_ext - id) / 2;
  if (
    ![id, dia_ext, h, wall, wall_ring].every(Number.isFinite) ||
    id <= 0 ||
    dia_ext <= id
  )
    throw Error("Наружный диаметр должен быть больше внутреннего");
  if (h <= 0.4) throw Error("Высота должна превышать 0,4 мм");
  if (wall < 0.4) throw Error("Толщина кромки должна быть не меньше 0,4 мм");
  if (wall_ring <= 0 || wall_ring >= width)
    throw Error("Уменьшите толщину кольца или увеличьте наружный диаметр");
  const hx = Math.sqrt(wall * wall - 0.4 * 0.4);
  // Both faces of the lip share the same straight base. At zero lift this
  // reduces to the original ring.scad construction.
  const start = p.lip_start;
  if (!Number.isFinite(start) || start < 0 || start >= h - 0.4)
    throw Error("Уменьшите высоту основания под кромкой");
  const angle = Math.atan((width - wall_ring) / (h - start - 0.4));
  const hy = start + wall / Math.sin(angle);
  if (hy >= h || hx >= width - wall_ring)
    throw Error(
      "Недостаточно места для кромки. Измените высоту основания, толщину кромки или диаметры",
    );
  if (usesCuffDetails(p)) {
    const edited=editCuffDetails(p,legacyDetailPath(p),Array(9).fill(0));
    const rounded=roundedCuff(edited.path,0,edited.weights,edited.custom).map(([x,y])=>[id/2+x,Math.max(0,y)] as P);
    validateNewCuff(rounded);
    return rounded;
  }
  const r = id / 2,
    b = r + wall_ring,
    R = dia_ext / 2;
  const path: P[] = [
    [r, h],
    [r, 0],
    [b, 0],
    ...(start > 0 ? [[b, start] as P] : []),
    [R, h - 0.4],
    [R, h],
  ];
  if (hx > 0) path.push([R - hx, h]);
  path.push([b, hy], [b, h]);
  // Use the same coordinates and shortest-edge threshold as the Rust lathe.
  // A positive but vanishing top land otherwise previews in TS and fails on
  // export (this can occur even for inputs entered to hundredths of an mm).
  const exportPath = path.map(([x, y]) => [+x.toFixed(6), +y.toFixed(6)] as P);
  if (
    exportPath.some(([x, y], i) => {
      const [u, v] = exportPath[(i + 1) % exportPath.length];
      return Math.hypot(u - x, v - y) < 0.002;
    })
  )
    throw Error(
      "Слишком короткий участок профиля. Измените высоту основания или толщину кромки",
    );
  return path;
}

// Inclusive interval of feasible hundredths of a millimetre. A very thick
// lip on a narrow ring can require a positive *minimum* as well as a maximum.
// Use the continuous maximum of the top land to locate a feasible lattice
// point, then search both monotone sides using the actual export predicate.
export function cuffBaseRange(p: Params): { min: number; max: number } {
  const empty = { min: 0, max: 0 };
  if ((p.cuffKind ?? 0) !== 0) return empty;
  const run = (p.dia_ext - p.id) / 2 - p.wall_ring;
  const travel = p.h - 0.4;
  const last = Math.ceil(travel * 100);
  if (!(run > 0 && travel > 0 && p.wall >= 0.4 && Number.isSafeInteger(last)))
    return empty;
  const checked = (step: number) => {
    try {
      cuffProfile({ ...p, lip_start: step / 100 });
      return true;
    } catch {
      return false;
    }
  };
  // land(s) = h - s - wall * hypot(run, travel - s) / run.
  // This is concave. If wall <= run its maximum is at s = 0.
  const peak =
    p.wall > run
      ? travel - (run * run) / Math.sqrt((p.wall - run) * (p.wall + run))
      : 0;
  let mid = Math.min(last, Math.max(0, Math.floor(100 * peak)));
  if (!checked(mid) && (++mid > last || !checked(mid))) return empty;
  let bad = -1,
    lo = mid;
  while (lo - bad > 1) {
    const step = Math.floor((lo + bad) / 2);
    if (checked(step)) lo = step;
    else bad = step;
  }
  let hi = mid;
  bad = last + 1;
  while (bad - hi > 1) {
    const step = Math.floor((hi + bad) / 2);
    if (checked(step)) hi = step;
    else bad = step;
  }
  return { min: lo / 100, max: hi / 100 };
}
export const densities = {
  PLA: 1.24,
  PETG: 1.27,
  TPU: 1.21,
  NBR: 1.15,
  FKM: 1.85,
};
export const colors = [
  "#508cff",
  "#42cdb2",
  "#ff9952",
  "#ef637d",
  "#dce2ed",
  "#414753",
];
export type P = [number, number];
export type Job = {
  segments: number;
  path: P[];
  nx: number;
  ny: number;
  gap: number;
};
export type Mesh = { vertices: number[][]; faces: number[][]; volume: number };
export function geometry(p: Params) {
  const { nx, ny, gap, wall: w, cuff, shape, flat, round, bevel } = p;
  const scale = cuff ? 1 : 1 / (1 - p.shrink / 100),
    r = p.id / 2 + (cuff ? 0 : p.allow),
    R = r + w,
    H = cuff || shape === 2 || shape === 1 || shape === 5 ? p.h : w;
  if (
    r < 0.05 ||
    w < 0.05 ||
    H < 0.05 ||
    scale <= 0 ||
    !Number.isInteger(nx) ||
    !Number.isInteger(ny) ||
    nx * ny > 64 ||
    nx < 1 ||
    ny < 1 ||
    gap < 0.05
  )
    throw Error("Проверьте размеры и количество (до 64 шт.)");
  const path: P[] = [],
    n = p.detail;
  function add(x: number, y: number) {
    path.push([x, y]);
  }
  function arc(
    x: number,
    y: number,
    a: number,
    start: number,
    end: number,
    n: number,
  ) {
    for (let i = 0; i <= n; i++) {
      let t = ((start + ((end - start) * i) / n) * Math.PI) / 180;
      add(x + a * Math.cos(t), y + a * Math.sin(t));
    }
  }
  if (cuff) {
    path.push(...cuffProfile(p));
  } else if (shape <= 1) {
    arc(r + w / 2, w / 2, w / 2, -90, 270, n);
    path.pop();
    for (const a of path) a[1] *= H / w;
    if (flat) {
      const count = Math.max(1, Math.round(n / 22));
      path.splice(0, count);
      path.splice(1 - count || path.length);
    }
  } else if (shape === 5) {
    path.push(...gostKnProfile(p, r, w, H));
  } else if (shape === 3) {
    add(r, 0);
    add(R, 0);
    arc(r + w / 2, w / 2, w / 2, 0, 180, n / 2);
  } else if (shape === 4) {
    for (let side = 0; side < 4; side++) {
      const t = (side * Math.PI) / 2;
      function local(x: number, y: number) {
        add(
          r + w * (0.5 + x * Math.cos(t) - y * Math.sin(t)),
          w * (0.5 + y * Math.cos(t) + x * Math.sin(t)),
        );
      }
      for (let i = 0; i < n / 8; i++) {
        const j = i / (n / 8);
        local(
          -0.3 + 0.6 * j,
          -0.5 + (p.valley / 100) * Math.sin(j * Math.PI) ** 2,
        );
      }
      for (let i = 0; i < n / 8; i++) {
        const a = (i * Math.PI * 4) / n;
        local(0.3 + 0.2 * Math.sin(a), -0.3 - 0.2 * Math.cos(a));
      }
    }
  } else {
    const f = round || bevel,
      edge = f;
    if (2 * Math.max(f, edge) >= Math.min(w, H) || round * bevel > 0)
      throw Error("Уменьшите фаску или скругление");
    function corner(x: number, y: number, a: number, k = f) {
      if (k && round && k === round) arc(x, y, k, a, a + 90, n / 4);
      else if (k) arc(x, y, k, a, a + 90, 1);
      else add(x, y);
    }
    corner(r + edge, edge, 180, edge);
    corner(R - edge, edge, 270, edge);
    corner(R - f, H - f, 0);
    corner(r + f, H - f, 90);
  }
  const low = Math.min(...path.map((a) => a[1])),
    high = Math.max(...path.map((a) => a[1]));

  const points = path.map(
    ([x, z]) => [+(x * scale).toFixed(6), +((z - low) * scale).toFixed(6)] as P,
  );
  const d = Math.max(...points.map((a) => a[0])) * 2,
    height = (high - low) * scale;
  const area = points.reduce((s, [x, y], i) => {
    const [u, v] = points[(i + 1) % points.length];
    return s + (x * v - y * u) / 2;
  }, 0);
  const minWall = cuff
    ? Math.min(w, p.wall_ring, (p.cuffKind ?? 0) === 0 ? Infinity : p.cuffBase)
    : shape === 4
      ? w * (1 - (2 * p.valley) / 100)
      : Math.min(w, H);
  return {
    job: { segments: cuff ? 200 : p.segments, path: points, nx, ny, gap },
    d,
    height,
    area,
    fit: 2 * Math.min(...path.map((a) => a[0])) - p.shaft,
    thin: minWall * scale < 2 * p.nozzle,
    sx: (d + gap) * nx - gap,
    sy: (d + gap) * ny - gap,
  };
}
export type Model = ReturnType<typeof geometry>;
export function fallback({ path, segments }: Job): Mesh {
  let vertices: number[][] = [],
    faces: number[][] = [],
    volume = 0;
  const m = path.length,
    n = segments;
  for (let i = 0; i < n; i++)
    path.forEach(([r, z], j) => {
      let a = (2 * Math.PI * i) / n,
        k = (i + 1) % n,
        l = (j + 1) % m;
      vertices.push([Math.cos(a) * r, Math.sin(a) * r, z]);
      faces.push(
        [i * m + j, k * m + j, k * m + l],
        [i * m + j, k * m + l, i * m + l],
      );
      const [u, v] = path[l];
      volume += ((r + u) * (r * v - z * u) * Math.sin((2 * Math.PI) / n)) / 6;
    });
  return { vertices, faces, volume };
}

// Exact 12 uninclined Type 2 landmarks (without the auto/manual hood shear).
// Needed to derive auto dimensions independently of inserted angle landmarks.
export function type2UninclinedProfile(p:Params):P[]{
  return newCuffProfile({...p,cuffKind:2,cuffMirror:false,cuffFillet:0,
    cuffHoodAngle:-1,cuffOuterAngle:-1,cuffHeelRadius:-1,cuffShoulderRadius:-1,cuffRootRadius:-1,cuffTipRadius:-1,cuffSupportRadius:-1,cuffOuterTipRadius:-1},false);
}
// Feasible slider interval at the actual current dimensions, including the
// independently set second wall and fillets. A manually typed invalid value
// still reaches geometry validation rather than being silently clamped.
export function type2HoodAngleRange(p:Params): {min:number;max:number}|undefined{
  if(p.cuffKind!==2)return undefined;
  const q={...p,cuffMirror:false};
  const okay=(v:number)=>{try{cuffProfile({...q,cuffHoodAngle:v});return true;}catch{return false;}};
  let auto=0;
  try{const a=type2UninclinedProfile(q).map(([x,z])=>[x-q.id/2,z] as P);auto=type2DefaultHoodAngle(q,a);}catch{return undefined;}
  let pivot=[auto,0,3,5,10,15,20,30,40,50,60,70,80,p.cuffHoodAngle].find(v=>v>=0&&okay(v));
  if(pivot===undefined)return undefined;
  let lo=0,hi=pivot;
  if(!okay(0))for(let i=0;i<13;i++){const m=(lo+hi)/2;if(okay(m))hi=m;else lo=m;}
  else hi=0;
  let minimum=Math.ceil(hi*10-1e-8)/10;
  lo=pivot;hi=89;
  if(okay(89))lo=89;else for(let i=0;i<13;i++){const m=(lo+hi)/2;if(okay(m))lo=m;else hi=m;}
  let maximum=Math.floor(lo*10+1e-8)/10;
  // Avoid a quantized endpoint that happens to introduce a too-short edge.
  while(minimum<maximum&&!okay(minimum))minimum=+(minimum+.1).toFixed(1);
  while(maximum>minimum&&!okay(maximum))maximum=+(maximum-.1).toFixed(1);
  return maximum>=minimum&&okay(minimum)&&okay(maximum)?{min:minimum,max:maximum}:undefined;
}

// Values shown under Auto come from the same unrounded basic contour, rather
// than hard-coded values that would drift as the main diameters change.
export function automaticCuffDetails(p: Params) {
  if(isSpecialCuff(p.cuffKind)){ 
    try{return specialCuffSection(p).auto;} 
    catch{return specialCuffSection(cuffTypeDefaults(p.cuffKind)).auto;} 
  } 
  if(isGostCuff(p.cuffKind)){
    try{return gostCuffSection(p).auto;}
    catch{return gostCuffSection({...cuffTypeDefaults(p.cuffKind),...gostCuffPresetParams(p.cuffKind,p.cuffGostSize??0)}).auto;}
  }
  if(p.cuffKind===7)return automaticCuffDetails({...p,cuffKind:1,cuffMirror:false});
  if(p.cuffKind>=4){
    try{return compactCuffSection(p).auto;}
    catch{return compactCuffSection({...p,...cuffAdvancedDefaults}).auto;}
  }
  if(p.cuffKind===2){
    let a:P[];
    try{a=type2UninclinedProfile(p).map(([r,z])=>[r-p.id/2,z] as P);}
    catch{a=type2UninclinedProfile({...p,...cuffAdvancedDefaults}).map(([r,z])=>[r-p.id/2,z] as P);}
    const dimensions=standardCuffDetails(p,a);
    dimensions.cuffHoodAngle=p.cuffHoodAngle>=0?p.cuffHoodAngle:type2DefaultHoodAngle(p,a);
    if(p.cuffOuterAngle>=0)dimensions.cuffOuterAngle=p.cuffOuterAngle;
    return dimensions;
  }
  const q = {...p,...cuffAdvancedDefaults,cuffFillet:0,cuffMirror:false};
  const path = q.cuffKind===0?legacyDetailPath(q):cuffProfile(q).map(([r,z])=>[r-q.id/2,z] as P);
  if(p.cuffKind!==0 && usesCuffDetails(p)) {
    try {
      const sharp={...p,cuffFillet:0,cuffMirror:false,cuffHoodAngle:-1,cuffOuterAngle:-1,cuffHeelRadius:-1,cuffShoulderRadius:-1,cuffRootRadius:-1,cuffTipRadius:-1,cuffSupportRadius:-1,cuffOuterTipRadius:-1};
      const details=standardCuffDetails(p,cuffProfile(sharp).map(([r,z])=>[r-p.id/2,z] as P));
      // Whole-hood angle edits can insert real contour landmarks. Other
      // dimensions stay unchanged, so measure them on the uninclined section.
      if(p.cuffHoodAngle>=0)details.cuffHoodAngle=p.cuffHoodAngle;
      if(p.cuffOuterAngle>=0)details.cuffOuterAngle=p.cuffOuterAngle;
      return details;
    } catch { /* impossible current edits still display the recoverable basic values */ }
  }
  const details=standardCuffDetails(p,path);
  if(p.cuffHoodAngle>=0)details.cuffHoodAngle=p.cuffHoodAngle;
  if(p.cuffOuterAngle>=0)details.cuffOuterAngle=p.cuffOuterAngle;
  return details;
}


