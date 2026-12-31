import * as T from "three";
export const printers = [
  "Bambu Lab A1",
  "Bambu Lab H2S",
  "Prusa MK4",
  "180 × 180",
  "Свой стол",
];
export const sizes = [
  [256, 256, 256],
  [340, 320, 340],
  [250, 210, 220],
  [180, 180, 180],
];
export function bed(w: number, h: number, id: number, light: boolean) {
  const root = new T.Group();
  const shape = new T.Shape();
  if (id === 0) {
    shape.moveTo(0, 8);
    shape.quadraticCurveTo(0, 0, 8, 0);
    for (const [x, y] of [
      [70, 0],
      [82, -10],
      [250, -10],
    ])
      shape.lineTo(x, y);
    shape.quadraticCurveTo(258, -10, 258, -2);
    shape.lineTo(258, 250);
    shape.quadraticCurveTo(258, 258, 250, 258);
    for (const [x, y] of [
      [165, 258],
      [156, 266],
      [102, 266],
      [93, 258],
      [8, 258],
    ])
      shape.lineTo(x, y);
    shape.quadraticCurveTo(0, 258, 0, 250);
  } else if (id === 1) {
    shape.moveTo(-7.5, -14);
    shape.quadraticCurveTo(-7.5, -18.5, -2, -18.5);
    for (const [x, y] of [
      [104, -18.5],
      [120, -3],
      [220, -3],
      [236, -18.5],
      [342, -18.5],
    ])
      shape.lineTo(x, y);
    shape.quadraticCurveTo(347.5, -18.5, 347.5, -14);
    shape.lineTo(347.5, 325);
    for (const [x, y] of [
      [344, 328],
      [306, 328],
      [300, 323],
      [40, 323],
      [34, 328],
      [-4, 328],
      [-7.5, 325],
    ])
      shape.lineTo(x, y);
  } else {
    shape.moveTo(0, 0);
    shape.lineTo(w, 0);
    shape.lineTo(w, h);
    shape.lineTo(0, h);
  }
  shape.closePath();
  const base = new T.ExtrudeGeometry(shape, {
    depth: 2,
    bevelSize: 0.45,
    bevelThickness: 0.45,
    bevelSegments: 3,
  });
  base.translate(-w / 2, -h / 2, -2.52);
  root.add(
    new T.Mesh(
      base,
      new T.MeshStandardMaterial({
        color: light ? 0x9ca5b0 : 0x30353d,
        metalness: 0.35,
        roughness: 0.65,
      }),
    ),
  );
  const c = document.createElement("canvas");
  c.width = 2048;
  c.height = 2048;
  const ctx = c.getContext("2d")!,
    data = ctx.createImageData(2048, 2048);
  for (let i = 0; i < data.data.length; i += 4) {
    const a = (light ? 202 : 48) + Math.random() * 12;
    data.data.set([a, a + 4, a + 11, 255], i);
  }
  ctx.putImageData(data, 0, 0);
  ctx.scale(2048 / w, 2048 / h);
  const ink = light ? "48,60,78" : "213,225,249";
  for (let axis = 0; axis < 2; axis++) {
    ctx.save();
    if (axis) {
      ctx.translate(0, h);
      ctx.rotate(-Math.PI / 2);
    }
    let [W, H] = axis ? [h, w] : [w, h];
    for (let i = 0; i <= W; i += 10) {
      ctx.fillStyle = "rgba(" + ink + "," + (i % 50 ? ".15" : ".36") + ")";
      ctx.fillRect(i, 0, 0.24, H);
      ctx.fillStyle = "rgba(" + ink + ",.78)";
      ctx.fillRect(i, H - 1.6, 0.38, 1.6);
      ctx.font = "3.2px Arial";
      if (i && i % 50 === 0 && i < W - 4)
        ctx.fillText(String(i), i - 3, H - 2.7);
    }
    ctx.restore();
  }
  ctx.strokeStyle = "rgba(" + ink + ",.35)";
  ctx.lineWidth = 0.36;
  ctx.setLineDash([2, 1.4]);
  ctx.strokeRect(6, 6, w - 12, h - 12);
  ctx.fillStyle = "rgba(" + ink + ",.85)";
  ctx.font = "bold 5px Arial";
  ctx.fillText(printers[id], 11, 15);
  ctx.font = "3.6px Arial";
  ctx.fillText("TEXTURED PEI    /    " + w + " × " + h + " mm", 11, 21);
  ctx.fillStyle = "#fe6969";
  ctx.fillRect(1, h - 1, 24, 0.8);
  ctx.fillStyle = "#63cf97";
  ctx.fillRect(1, h - 25, 0.8, 24);
  const tex = new T.CanvasTexture(c);
  tex.colorSpace = T.SRGBColorSpace;
  tex.anisotropy = 8;
  const top = new T.Mesh(
    new T.PlaneGeometry(w, h),
    new T.MeshBasicMaterial({ map: tex }),
  );
  top.position.z = -0.05;
  root.add(top);
  return root;
}
