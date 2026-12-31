import * as T from "three";
import {mobile} from "../mobile";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import { toCreasedNormals } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { bed } from "./bed";
import type { Mesh, Model } from "../geometry/model";
export const initial = {
  cut: false,
  axis: 1,
  pos: 0,
  caps: true,
  wire: false,
  bounds: false,
  xray: false,
  light: false,
  hideBed: false,
};
type State = typeof initial;
export function scene(el: HTMLElement, gizmo: SVGSVGElement) {
  const renderer = new T.WebGLRenderer({
    antialias: true,
    alpha: true,
    stencil: true,
  });
  renderer.localClippingEnabled = true;
  renderer.setPixelRatio(Math.min(mobile?1.6:2, devicePixelRatio));
  el.append(renderer.domElement);
  const world = new T.Scene(),
    camera = new T.PerspectiveCamera(32, 1, 0.05, 30000);
  camera.up.set(0, 0, 1);
  camera.position.set(1, -2, 2);
  const controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true;
  controls.dampingFactor = 0.16;
  controls.zoomToCursor = true;
  controls.maxDistance = 9000;
  controls.minDistance = 1;
  const key = new T.DirectionalLight(0xfffaff, 2.1);
  key.position.set(-4, -3, 8);
  const rim = new T.DirectionalLight(0xdce9ff, 2.3);
  rim.position.set(1, 6, 4);
  world.add(new T.HemisphereLight(0xe9f1ff, 0x697598, 1.35), key, rim);
  let table = new T.Group(),
    parts = new T.Group(),
    bedKey = "",
    oldMesh: Mesh | undefined,
    solid = new T.BufferGeometry();
  let span = 256,
    extent = 150,
    h = 10,
    dirty = true,
    mode = "Стол";
  function clear(root: T.Group) {
    world.remove(root);
    root.traverse((o) => {
      if (o instanceof T.Mesh || o instanceof T.LineSegments) {
        if (o.geometry !== solid) o.geometry.dispose();
        o.material.map?.dispose();
        o.material.dispose();
      }
    });
  }
  function snap(view: string) {
    if (view === "+" || view === "−") {
      camera.position
        .sub(controls.target)
        .multiplyScalar(view === "+" ? 0.8 : 1.25)
        .add(controls.target);
    } else {
      mode = view;
      let size = mode === "Стол" ? span : extent;
      controls.target.set(0, 0, mode === "Стол" ? 0 : h / 2);
      const dir =
        mode === "Сверху"
          ? [0, -0.00001, 1]
          : mode === "Снизу"
            ? [0,-0.00001,-1]
          : mode === "Спереди"
            ? [0, -1, 0]
            : mode === "Профиль"
              ? [1, 0, 0]
              : [0.67, -1.45, 1.15];
      camera.position
        .set(dir[0], dir[1], dir[2])
        .normalize()
        .multiplyScalar(
          (size * (mode === "Стол" ? 2.43 : 2.08)) / Math.min(1, camera.aspect),
        )
        .add(controls.target);
    }
    controls.update();
    dirty = true;
  }
  const resize = new ResizeObserver(() => {
    if(!el.clientHeight||!el.clientWidth)return;
    if(mobile)camera.position.sub(controls.target).multiplyScalar(Math.min(1,camera.aspect)/Math.min(1,el.clientWidth/el.clientHeight)).add(controls.target);
    camera.aspect = el.clientWidth / el.clientHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(el.clientWidth, el.clientHeight);
    dirty = true;
  });
  resize.observe(el);
  controls.addEventListener("change", () => (dirty = true));
  function draw() {
    controls.update();
    if (!dirty) return;
    dirty = false;
    camera.near = Math.max(0.02, controls.getDistance() * 0.01);
    camera.updateProjectionMatrix();
    renderer.render(world, camera);
    const q = camera.quaternion.clone().invert();
    [
      new T.Vector3(1, 0, 0),
      new T.Vector3(0, 1, 0),
      new T.Vector3(0, 0, 1),
    ].forEach((v, i) => {
      v.applyQuaternion(q);
      let [line, circle, text] = gizmo.children[i].children;
      let x = String(48 + 34 * v.x),
        y = String(48 - 34 * v.y);
      line.setAttribute("x2", x);
      line.setAttribute("y2", y);
      circle.setAttribute("cx", x);
      circle.setAttribute("cy", y);
      text.setAttribute("x", x);
      text.setAttribute("y", y);
    });
  }
  renderer.setAnimationLoop(draw);
  let lastLayout = "",
    wasCut = false;
  function update(
    mesh: Mesh | undefined,
    model: Model | undefined,
    id: number,
    size: number[],
    color: string,
    opt: State,
    isCuff=false,
  ) {
    const [w, d] = size,
      k = [id, w, d, opt.light].join();
    const refit = k !== bedKey;
    if (refit) {
      clear(table);
      table = bed(w, d, id, opt.light);
      world.add(table);
      span = Math.max(w, d);
      bedKey = k;
    }
    // This is a purely visual switch; both plate body and surface grid
    // disappear together. The dimensional limits remain in the model.
    table.visible = !opt.hideBed;
    renderer.domElement.dataset.bedVisible=String(table.visible);
    if (!opt.hideBed && mode === "Снизу") snap("Перспектива");
    clear(parts);
    parts = new T.Group();
    world.add(parts);
    dirty = true;
    if (!mesh || !model) return;
    const {
      job: { nx, ny, gap },
      sx,
      sy,
      height,
    } = model;
    h = height;
    extent = Math.max(sx, sy, h);
    if (mesh !== oldMesh) {
      solid.dispose();
      const indexed = new T.BufferGeometry();
      indexed.setAttribute(
        "position",
        new T.Float32BufferAttribute(mesh.vertices.flat(), 3),
      );
      indexed.setIndex(mesh.faces.flat());
      solid = toCreasedNormals(indexed, 0.65);
      indexed.dispose();
      oldMesh = mesh;
    }
    let normal = new T.Vector3().setComponent(
      opt.axis,
      opt.axis === 1 ? 1 : -1,
    );
    const level =
      opt.axis === 2
        ? ((1 + opt.pos) * h) / 2
        : (opt.pos * [sx, sy][opt.axis]) / 2;
    const plane = new T.Plane(normal, -level * normal.getComponent(opt.axis));
    const clip = opt.cut ? [plane] : [];
    const material = new T.MeshStandardMaterial({
      color,
      roughness: 0.34,
      metalness: 0.18,
      wireframe: opt.wire,
      transparent: opt.xray,
      opacity: opt.xray ? 0.38 : 1,
      side: T.DoubleSide,
      clippingPlanes: clip,
    });
    const r = model.d / 2;
    if (opt.bounds) {
      const box = new T.Box3Helper(
        new T.Box3(
          new T.Vector3(-sx / 2, -sy / 2, 0),
          new T.Vector3(sx / 2, sy / 2, h),
        ),
        new T.Color(0x20e5c4),
      );
      parts.add(box);
    }
    if (opt.cut)
      material.onBeforeCompile = (shader) => {
        shader.uniforms.cutAxis = { value: normal };
        shader.uniforms.cutOffset = { value: plane.constant };
        shader.uniforms.stroke = { value: Math.min(h * 0.03, extent * 0.0016) };
        shader.vertexShader =
          "varying vec3 worldPos;\n" +
          shader.vertexShader.replace(
            "#include <project_vertex>",
            "#include <project_vertex>\nworldPos=(modelMatrix*vec4(transformed,1.)).xyz;",
          );
        shader.fragmentShader =
          "varying vec3 worldPos;uniform vec3 cutAxis; uniform float cutOffset,stroke;\n" +
          shader.fragmentShader.replace(
            "#include <opaque_fragment>",
            "if(abs(dot(worldPos,cutAxis)+cutOffset)<stroke)outgoingLight=vec3(1.,.78,.09);\n#include <opaque_fragment>",
          );
      };
    const shadow = new T.MeshBasicMaterial({
      transparent: true,
      opacity: 0.24,
      color: 0x000008,
      depthWrite: false,
      clippingPlanes: clip,
    });
    const shade = new T.RingGeometry(
      Math.max(0, Math.min(...model.job.path.map((a) => a[0])) * 0.98),
      r * 1.012,
      160,
    );
    for (let i = 0; i < nx; i++)
      for (let j = 0; j < ny; j++) {
        const x = (i - (nx - 1) / 2) * (2 * r + gap),
          y = (j - (ny - 1) / 2) * (2 * r + gap);
        const obj = new T.Mesh(solid, material);
        obj.position.set(x, y, 0);
        obj.renderOrder = 4;
        parts.add(obj);
        if (!opt.wire && !opt.xray) {
          let s = new T.Mesh(shade, shadow);
          s.position.set(x, y, -0.022);
          parts.add(s);
        }
        if (opt.cut && opt.caps) {
          for (const side of [T.BackSide, T.FrontSide] as const) {
            const op =
              side === T.BackSide
                ? T.IncrementWrapStencilOp
                : T.DecrementWrapStencilOp;
            const mask = new T.MeshBasicMaterial({
              side,
              depthWrite: false,
              depthTest: false,
              colorWrite: false,
              stencilWrite: true,
              stencilFunc: T.AlwaysStencilFunc,
              stencilFail: op,
              stencilZFail: op,
              stencilZPass: op,
              clippingPlanes: clip,
            });
            let o = new T.Mesh(solid, mask);
            o.position.copy(obj.position);
            o.renderOrder = 1;
            parts.add(o);
          }
        }
      }
    if (opt.cut && opt.caps) {
      let cap = new T.Mesh(
        new T.PlaneGeometry(extent * 3, extent * 3),
        new T.MeshBasicMaterial({
          color: 0xffb565,
          side: T.DoubleSide,
          stencilWrite: true,
          stencilRef: 0,
          stencilFunc: T.NotEqualStencilFunc,
        }),
      );
      cap.quaternion.setFromUnitVectors(new T.Vector3(0, 0, 1), normal);
      cap.position.setComponent(opt.axis, level);
      cap.renderOrder = 2;
      cap.onAfterRender = (r) => r.clearStencil();
      parts.add(cap);
    }
    const layout = [nx, ny,isCuff].join();
    if (refit || layout !== lastLayout) {
      camera.aspect = el.clientWidth / el.clientHeight;
      camera.updateProjectionMatrix();
      snap(isCuff&&nx*ny===1?"Перспектива":"Стол");
    } else if (!wasCut && opt.cut && mode === "Стол" && extent < span)
      snap("Перспектива");
    wasCut = opt.cut;
    lastLayout = layout;
  }
  return {
    update,
    snap,
    dispose() {
      resize.disconnect();
      renderer.setAnimationLoop(null);
      controls.dispose();
      clear(parts);
      clear(table);
      solid.dispose();
      renderer.dispose();
      renderer.domElement.remove();
    },
  };
}
