import type { Model } from "./model.ts";

export type BedExtents = [number, number, number];

/** Native/export geometry is quantized to six decimal places in millimetres.
 * Check the generated, compensated contour and the complete rectangular
 * arrangement, not the nominal input diameter or one array element. */
export function bedExtents(model: Model): BedExtents {
  const { path, nx, ny, gap } = model.job;
  const diameter = 2 * Math.max(...path.map(([r]) => r));
  const z = path.map(([, z]) => z);
  const height = Math.max(...z) - Math.min(...z);
  // A full ring occupies its circumscribed diameter on both axes. The same
  // diameter defines center-to-center pitch in preview and native export.
  return [diameter * nx + gap * (nx - 1),
          diameter * ny + gap * (ny - 1), height];
}

const EPS_MM = 1e-6;

function fmt(values: readonly number[]) {
  return values.map(v => v.toLocaleString("ru-RU", {
    useGrouping: false, maximumFractionDigits: 6,
  })).join(" × ");
}

/** Returns normally only when the full oriented array fits X, Y and Z. */
export function assertBedFits(
  model: Model,
  limits: readonly number[],
  printerName: string,
): void {
  if (limits.length !== 3 || !limits.every(n => Number.isFinite(n) && n > 0))
    throw Error("Проверьте размеры рабочей области принтера " + printerName + " (X × Y × Z).");
  const actual = bedExtents(model);
  if (!actual.every(n => Number.isFinite(n) && n > 0))
    throw Error("Не удалось определить фактические габариты модели.");
  const excessive = ["X", "Y", "Z"].filter((_, i) => actual[i] - limits[i] > EPS_MM);
  if (excessive.length) {
    throw Error("Модель не помещается на " + printerName +
      " (превышение по " + excessive.join(", ") + "). " +
      "Габариты модели (X × Y × Z): " + fmt(actual) + " мм; " +
      "доступно: " + fmt(limits) + " мм.");
  }
}
