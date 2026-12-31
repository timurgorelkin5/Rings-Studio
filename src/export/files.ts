import { invoke, isTauri } from "@tauri-apps/api/core";
import type { Job, Params } from "../geometry/model";
import { normalizeCuffProfile } from "../geometry/cuffMigration.ts";
import { browserExport } from "./browserMesh.ts";
import { referenceForParams } from "../reference/catalog.ts";
import { usesCuffDetails, cuffDetailValues, cuffAdvancedKeys } from "../geometry/cuffDetails.ts";
export function scad(p: Params, j: Job) {
  p=normalizeCuffProfile(p);
  if (p.cuff && !(p.cuffKind ?? 0) && !p.cuffMirror && !usesCuffDetails(p)) {
    const base = `dia_int = ${p.id};
dia_ext = ${p.dia_ext};
height = ${p.h};
wall = ${p.wall};
wall_ring = ${p.wall_ring};
lip_start = ${p.lip_start};

/* [Hidden] */
width = (dia_ext-dia_int)/2;
hx = sqrt(wall*wall - 0.4*0.4);
angle = atan((width-wall_ring)/(height-lip_start-0.4));
hy = lip_start + wall / sin(angle);
// Keep the editable SCAD subject to the same basic limits as the native mesh.
assert(dia_int >= 0.1 && dia_ext <= 2000 && width > wall_ring && wall_ring > 0,
       "Check inner and outer diameters and wall_ring.");
assert(height > 0.4 && height <= 1000 && lip_start >= 0 && lip_start < height-0.4,
       "The lip must start below the top of the cuff.");
assert(wall >= 0.4 && hx < width-wall_ring && hy < height,
       "Not enough space for this lip thickness and base height.");
points = [
 [0,height], [0,0], [-wall_ring,0], if (lip_start > 0) [-wall_ring,lip_start],
 [-width,height-0.4], [-width,height],
 if (hx > 0) [-width+hx,height], [-wall_ring,hy], [-wall_ring,height]
];
// The desktop generator checks edges after rounding radial and Z coordinates
// to one millionth of a mm. A shorter edge is not a printable mesh feature.
function meshpoint(p) = [round((dia_int/2-p[0])*1000000)/1000000, round(p[1]*1000000)/1000000];
min_edge = min([for (i=[0:len(points)-1])
    norm(meshpoint(points[(i+1)%len(points)])-meshpoint(points[i]))]);
assert(min_edge >= 0.002, "Profile contains an edge shorter than 0.002 mm.");
echo("value ",hx,angle,hy);
`;
    const part = `color("red")
    rotate_extrude($fn = 200)
        translate([-dia_int/2, 0])
            polygon(points);
`;
    return (
      base +
      (j.nx * j.ny === 1
        ? ""
        : `pitch = dia_ext + ${j.gap};
for(i=[0:${j.nx - 1}], k=[0:${j.ny - 1}])
  translate([(i-${(j.nx - 1) / 2})*pitch,(k-${(j.ny - 1) / 2})*pitch,0])
`) +
      part
    );
  }

  if (p.cuff) return sampledCuffScad(p, j);

  return `// Rings & Cuffs Studio • ${["O-ring", "Ellipse", "Gasket", "D-ring", "Quad-ring", "КН (ГОСТ 6557-89)"][p.shape]}
// Nominal ID ${p.id} mm, radial width ${p.wall} mm
columns = ${j.nx};
rows = ${j.ny};
spacing = ${j.gap}; // mm
radial_offset = 0;
height_scale = 1;

/* [Hidden] */
$fn = ${j.segments};
// Radius and height in mm, including print compensation
section = [
  ${j.path.map((a) => JSON.stringify(a)).join(",\n  ")}
];
pitch = spacing + 2 * (radial_offset + max([for (v = section) v[0]]));
module part() {
  rotate_extrude(convexity = 10)
    polygon(points = [for (v = section) [v[0]+radial_offset, v[1]*height_scale]]);
}
for (i = [0:columns-1], j = [0:rows-1])
  translate([(i-(columns-1)/2)*pitch, (j-(rows-1)/2)*pitch, 0])
    part();
`;
}
/**
 * The new non-legacy shapes are exported from the same authoritative contour
 * used by the viewer, Rust STL and OBJ. No second interpretation of the
 * profiles can silently alter a seal. OpenSCAD users can edit the contour
 * coordinates, revolved sector count, layout and proportional dimensions.
 * For independent base/fillet/lip changes use the app with its JSON preset.
 */
function sampledCuffScad(p: Params, j: Job) {
  return `// Rings & Cuffs Studio - cuff type ${p.cuffKind}
  // Actual generated profile (mm). Radial support/base parameter ${p.wall_ring}; base height ${p.cuffBase}; fillet ${p.cuffFillet}; radial tip lip width ${p.wall} (before fillet); flared root taper is generated automatically.
  // Radial reflection: ${p.cuffMirror?"true":"false"}
  // Advanced dimensions: ${JSON.stringify(cuffDetailValues(p))}
  // Reference designation (if selected): ${referenceForParams(p)?.standard??"manual"} ${referenceForParams(p)?.label??""}. Geometry prototype only, not a certified seal.
  // Adjust independent profile dimensions in Rings Studio using the JSON preset.
  // The three dimensions below scale the exported contour proportionally.

  dia_int = ${p.id};
  dia_ext = ${p.dia_ext};
  height = ${p.h};
  columns = ${j.nx};
  rows = ${j.ny};
  spacing = ${j.gap};

  /* [Hidden] */
  $fn = ${j.segments};
  reference_id = ${p.id};
  reference_od = ${p.dia_ext};
  reference_height = ${p.h};
  section = [
    ${j.path.map((a) => JSON.stringify(a)).join(",\n    ")}
  ];
  assert(dia_int >= 0.02 && dia_ext > dia_int && dia_ext <= 2000 &&
         height > 0 && height <= 1000, "Invalid cuff dimensions.");
  assert(columns >= 1 && columns <= 12 && rows >= 1 && rows <= 12 &&
         floor(columns) == columns && floor(rows) == rows &&
         columns*rows <= 64 && spacing >= 0.05 && spacing <= 100, "Invalid layout.");
  radial_scale = (dia_ext-dia_int)/(reference_od-reference_id);
  z_scale = height/reference_height;
  function scale_point(v) = [dia_int/2 + (v[0]-reference_id/2)*radial_scale,v[1]*z_scale];
  contour = [for (v=section) scale_point(v)];
  assert(min([for (v=contour) v[0]]) >= 0.01 && max([for (v=contour) v[0]]) <= 1000,
         "Contour extends beyond valid radii.");
  min_edge = min([for (i=[0:len(contour)-1]) norm(contour[(i+1)%len(contour)]-contour[i])]);
  assert(min_edge >= 0.001999999, "Profile contains an edge shorter than 0.002 mm.");
  pitch = spacing + 2*max([for (v=contour) v[0]]);
  module part() {
    rotate_extrude(convexity=10)
      polygon(points=contour);
  }
  for (i=[0:columns-1], k=[0:rows-1])
    translate([(i-(columns-1)/2)*pitch,(k-(rows-1)/2)*pitch,0])
      part();
  `;
}

export function preset(p: Params) {
  p=normalizeCuffProfile(p);
  const details = p.cuff ? cuffDetailValues(p) : {};
  const ref=referenceForParams(p);
  const extra = {...(Object.keys(details).length?{cuff_advanced:details}:{}),...(p.cuffMirror?{cuff_mirror:true}:{}),...(p.cuff&&ref?{cuff_gost_size:p.cuffGostSize,cuff_gost_key:ref.key}:{})};
  if (p.cuff && (p.cuffKind ?? 0) > 0) {
    return {
      cuff_type: p.cuffKind,
      dia_int: p.id,
      dia_ext: p.dia_ext,
      height: p.h,
      wall: p.wall,
      wall_ring: p.wall_ring,
      cuff_base: p.cuffBase,
      cuff_fillet: p.cuffFillet,
      nx: p.nx,
      ny: p.ny,
      gap: p.gap,
      ...extra,
    };
  }
  if (p.cuff) {
    // Preserve the established 1.2 legacy cuff schema exactly.
    return {
      dia_int: p.id,
      dia_ext: p.dia_ext,
      height: p.h,
      wall: p.wall,
      wall_ring: p.wall_ring,
      lip_start: p.lip_start,
      nx: p.nx,
      ny: p.ny,
      gap: p.gap,
      ...extra,
    };
  }
  // Existing O-ring files do not need any of the new cuff-only fields.
  const { cuffKind, cuffBase, cuffFillet, cuffMirror, cuffGostSize, ringGostKey, ...ring } = p;
  return {...Object.fromEntries(Object.entries(ring).filter(([k])=>!cuffAdvancedKeys.includes(k as typeof cuffAdvancedKeys[number])&&(p.shape===5||!k.startsWith("gostKn")))),...(ringGostKey?{ringGostKey}:{})};
}
export async function save(p: Params, job: Job, format: string) {
  let content =
    format === "json"
      ? JSON.stringify(preset(p), null, 2)
      : format === "scad"
        ? scad(p, job)
        : "";
  const android = window.RingsAndroid;
  if (android) {
    android.save(JSON.stringify(job), format, content);
    return null;
  }
  if (isTauri()) return invoke<string | null>("save", { job, format, content });
  const blob=content?new Blob([content],{type:"text/plain;charset=utf-8"}):format==="stl"||format==="obj"?browserExport(job,format):null;
  if(!blob) throw Error("Неизвестный формат экспорта");
  const a = document.createElement("a");
  a.download = "Rings." + format;
  a.href = URL.createObjectURL(blob);
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 3000);
  return a.download;
}
