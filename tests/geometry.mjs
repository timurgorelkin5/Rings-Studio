import { createHash } from "node:crypto";
import test from "node:test";
import assert from "node:assert/strict";
import {
  geometry,
  defaults,
  cuff,
  cuffProfile,
  cuffBaseRange,
  cuffTypeDefaults,
  fallback,
} from "../src/geometry/model.ts";
import { scad } from "../src/export/files.ts";
test("Five profiles, two mesh controls and cuff", () => {
  for (const p of [
    ...[0, 1, 2, 3, 4].map((shape) => ({ ...defaults, shape })),
  ]) {
    for (const detail of [8, 64, 128]) {
      const { job, area, d } = geometry({ ...p, segments: 48, detail });
      const mesh = fallback(job);
      assert.equal(mesh.faces.length, 96 * job.path.length);
      assert.ok(mesh.volume > 0 && area > 0);
      assert.equal(d, 148);
      assert.ok(scad(p, job).includes("$fn = 48"));
    }
  }
});
test("Torus and flat gasket", () => {
  const m = geometry({ ...defaults, id: 48, wall: 6 });
  assert.equal(m.d, 60);
  assert.ok(Math.abs(m.area - 9 * Math.PI) < 0.05);
  assert.ok(
    Math.abs(fallback(m.job).volume / (2 * Math.PI ** 2 * 27 * 9) - 1) < 0.002,
  );
  const g = geometry({ ...defaults, shape: 2, h: 2, wall: 5, nx: 3, gap: 2 });
  assert.equal(g.area, 10);
  assert.equal(g.sx, 394);
});
test("Fit, shrinkage, base and boundaries", () => {
  const m = geometry({ ...defaults, allow: 0.2, shrink: 2 });
  assert.ok(Math.abs(m.fit - 0.4) < 1e-6);
  assert.ok(Math.abs(m.d - 148.4 / 0.98) < 1e-5);
  assert.ok(geometry({ ...defaults, flat: true }).height < 14);
  for (const p of [
    { ...defaults, nx: 12, ny: 6 },
    { ...defaults, wall: 0 },
    { ...cuff, wall: 0.39 },
    { ...cuff, wall_ring: 3.25 },
    { ...cuff, dia_ext: 31.5 },
    { ...cuff, h: 0.4 },
    { ...cuff, wall: 2.2 },
  ])
    assert.throws(() => geometry(p));
});

test("ring.scad / 882298", () => {
  for (const [dia_int, dia_ext, height, wall, wall_ring] of [
    [31.4, 37.9, 4.2, 0.8, 1],
    [24.35, 30.75, 5.25, 0.65, 1.15],
    [60, 74, 8, 1.25, 2],
  ]) {
    const p = {
      ...cuff,
      lip_start: 0,
      id: dia_int,
      dia_ext,
      h: height,
      wall,
      wall_ring,
    };
    const { job, d, area } = geometry(p);
    const w = (dia_ext - dia_int) / 2,
      r = dia_int / 2;
    const a = w - wall_ring,
      b = height - 0.4;
    const hx = Math.sqrt(wall ** 2 - 0.16),
      hy = (wall * Math.hypot(a, b)) / a;
    const expected = [
      [r, height],
      [r, 0],
      [r + wall_ring, 0],
      [r + w, b],
      [r + w, height],
      [r + w - hx, height],
      [r + wall_ring, hy],
      [r + wall_ring, height],
    ];
    assert.equal(job.segments, 200);
    assert.equal(d, dia_ext);
    assert.equal(job.path.length, 8);
    job.path
      .flat()
      .forEach((v, i) =>
        assert.ok(Math.abs(v - expected.flat()[i]) < 0.000001),
      );
    const mesh = fallback(job);
    assert.equal(mesh.faces.length, 3200);
    assert.ok(area > 0 && mesh.volume > 0);
    const code = scad(p, job);
    assert.ok(code.includes("wall_ring = " + wall_ring + ";"));
    assert.ok(code.includes("$fn = 200"));
  }
  assert.equal(
    geometry({ ...cuff, lip_start: 0, wall: 0.4 }).job.path.length,
    7,
  );
});

test("Straight base and raised sealing lip", () => {
  for (const lip_start of [0.01, 1.25, 2, 3]) {
    const { job, height, d } = geometry({ ...cuff, lip_start });
    assert.deepEqual(job.path.slice(0, 5), [
      [15.7, 4.2],
      [15.7, 0],
      [16.7, 0],
      [16.7, lip_start],
      [18.95, 3.8],
    ]);
    assert.equal(height, 4.2);
    assert.equal(d, 37.9);
    assert.ok(job.path[7][1] > lip_start && job.path[7][1] < height);
    assert.equal(fallback(job).faces.length, 3600);
    assert.ok(
      scad({ ...cuff, lip_start }, job).includes(
        "lip_start = " + lip_start + ";",
      ),
    );
  }
  for (const v of [-1, 3.7, 3.8, 4.2])
    assert.throws(() => geometry({ ...cuff, lip_start: v }));
});

// Compare the slider's closed interval to independent exhaustive profile
// generation on the exact input lattice; a narrow lip can lose either end.
test("Cuff base slider covers every viable hundredth and no impossible values", () => {
  const narrow = {
    ...cuff,
    id: 20,
    dia_ext: 24,
    h: 12,
    wall_ring: 1,
    wall: 1.04,
  };
  assert.deepEqual(cuffBaseRange(cuff), { min: 0, max: 3.38 });
  assert.deepEqual(cuffBaseRange(narrow), { min: 3.2, max: 10.25 });
  const fixtures = [cuff, narrow, { ...cuff, h: 0.41, wall: 0.4 }];
  for (const h of [0.8, 2.5, 6.72]) {
    for (const width of [1.01, 1.7, 3.4]) {
      for (const wall of [0.4, 0.65, 1.1]) {
        fixtures.push({ ...cuff, id: 10, dia_ext: 10 + 2 * width, h, wall });
      }
    }
  }
  for (const p of fixtures) {
    const ok = [];
    for (let i = 0; i <= Math.ceil(p.h * 100); i++) {
      try {
        cuffProfile({ ...p, lip_start: i / 100 });
        ok.push(i);
      } catch {}
    }
    const interval = cuffBaseRange(p);
    assert.deepEqual(
      interval,
      {
        min: (ok[0] ?? 0) / 100,
        max: (ok.at(-1) ?? 0) / 100,
      },
      JSON.stringify(p),
    );
    if (ok.length) assert.equal(ok.length, ok.at(-1) - ok[0] + 1);
  }
  // Real decimal entries, but the remaining vertical segment is only
  // 0.001385 mm: native geometry rejected it while old web preview accepted.
  assert.throws(
    () =>
      geometry({
        ...cuff,
        id: 31.4,
        dia_ext: 35.8,
        h: 0.8,
        wall: 0.75,
        wall_ring: 1,
        lip_start: 0.01,
      }),
    /участок профиля/,
  );
  for (const bad of [NaN, Infinity, -Infinity, -0.01]) {
    assert.throws(() => geometry({ ...cuff, lip_start: bad }));
  }
});

test("Raised-lip meshes keep one watertight oriented shell including the 360° seam", () => {
  for (const p of [
    { ...cuff, lip_start: 0 },
    { ...cuff, lip_start: 0.01 },
    { ...cuff, lip_start: 2 },
    { ...cuff, lip_start: 3.38 },
    { ...cuff, wall: 0.4, lip_start: 1.23 },
  ]) {
    const { job } = geometry(p),
      { vertices, faces, volume } = fallback(job);
    const edges = new Map(),
      neighbors = vertices.map(() => []);
    let signed = 0;
    for (const [i, j, k] of faces) {
      const [a, b, c] = [vertices[i], vertices[j], vertices[k]];
      const u = b.map((val, axis) => val - a[axis]),
        v = c.map((val, axis) => val - a[axis]);
      const n = [
        u[1] * v[2] - u[2] * v[1],
        u[2] * v[0] - u[0] * v[2],
        u[0] * v[1] - u[1] * v[0],
      ];
      assert.ok(Math.hypot(...n) > 1e-9, "no collapsed triangles");
      signed += (a[0] * n[0] + a[1] * n[1] + a[2] * n[2]) / 6;
      for (const [x, y] of [
        [i, j],
        [j, k],
        [k, i],
      ]) {
        const key = Math.min(x, y) * vertices.length + Math.max(x, y);
        const pair = edges.get(key) ?? [0, 0];
        pair[x < y ? 0 : 1]++;
        edges.set(key, pair);
        neighbors[x].push(y);
      }
    }
    for (const pair of edges.values()) assert.deepEqual(pair, [1, 1]);
    const reached = new Set([0]),
      stack = [0];
    while (stack.length)
      for (const next of neighbors[stack.pop()]) {
        if (!reached.has(next)) {
          reached.add(next);
          stack.push(next);
        }
      }
    assert.equal(reached.size, vertices.length, "single connected surface");
    assert.equal(
      vertices.length - edges.size + faces.length,
      0,
      "ring topology",
    );
    assert.ok(signed > 0 && Math.abs(volume - signed) < 1e-7 * signed);
  }
});


test("Legacy profile remains exactly unchanged; tapered reference defaults are independent", () => {
  const legacy=geometry(cuffTypeDefaults(0)).job.path;
  assert.equal(createHash("sha256").update(JSON.stringify(legacy)).digest("hex"),
    "b17efa9ae3e7b2dbf4caedec0d06a978a36ad689d60d7f9b6c988f83e81d7646");
  for(let k=1;k<=3;k++){
    const p=cuffTypeDefaults(k);
    assert.equal(p.wall,k===1?.40:.35);
    assert.equal(p.wall_ring,.8);
    assert.equal(p.cuffFillet,k===3?.12:.1);
    // Outer heel landmarks from the reference profile remain fixed
    // (sharp contour, before applying the newly reduced corner radius).
    const a=geometry({...p,cuffFillet:0}).job.path;
    if(k===1)assert.deepEqual(a.slice(0,4),[[15.7,4.2],[15.7,0],[17.754,0],[17.81175,1.197]]);
    if(k===2)for(const v of [[15.956,.24],[15.956,0],[18.694,0],[18.694,.3]])assert.ok(a.some(q=>q[0]===v[0]&&q[1]===v[1]),"Type2 original lower heel landmark");
    if(k===3)assert.deepEqual(a.slice(4,8),[[16.204,.192],[16.396,0],[18.254,0],[18.446,.192]]);
  }
});
test("Restored profiles retain true envelope and are not collapsed into identical forms", () => {
  const params = [1,2,3].map(cuffTypeDefaults);
  const min = (ps,axis)=>Math.min(...ps.map(p=>p[axis]));
  const max = (ps,axis)=>Math.max(...ps.map(p=>p[axis]));
  const sharp = params.map(p=>geometry({...p,cuffFillet:0}));
  assert.equal(params[0].h,4.2);
  assert.equal(params[1].h,5.5);
  assert.equal(params[2].h,5.2);
  assert.ok(sharp[0].job.path[2][0]-sharp[0].job.path[1][0]>params[0].wall_ring, "Type1 retains thick angled heel");
  assert.notDeepEqual(sharp[0].job.path,sharp[1].job.path);
  assert.notDeepEqual(sharp[1].job.path,sharp[2].job.path);
  const legacy = geometry(cuff).job.path;
  assert.deepEqual(geometry(cuffTypeDefaults(0)).job.path,legacy);
  assert.deepEqual(geometry({...cuff,cuffKind:undefined}).job.path,legacy);
  for(const p of params) {
    for(const f of [0,.15,p.cuffFillet,4]) {
      const current={...p,cuffFillet:f}, {job,d,height,area}=geometry(current);
      assert.equal(job.segments,200);
      assert.ok(job.path.length>=8&&job.path.length<=160);
      assert.ok(area>0);
      assert.ok(Math.abs(min(job.path,0)*2-p.id)<1e-6);
      assert.equal(d,p.dia_ext);
      assert.ok(Math.abs(height-p.h)<1e-9);
      assert.equal(min(job.path,1),0);
      assert.ok(Math.abs(max(job.path,1)-p.h)<1e-6);
      assert.deepEqual(geometry({...current,lip_start:0}).job.path,job.path,
        "new shapes not affected by legacy-only controls");
    }
    const a=geometry(p).job.path;
    assert.notDeepEqual(a,geometry({...p,cuffFillet:0}).job.path);
    assert.notDeepEqual(a,geometry({...p,cuffBase:1.55}).job.path);
    assert.notDeepEqual(a,geometry({...p,wall:.65}).job.path);
    assert.notDeepEqual(a,geometry({...p,wall_ring:.75}).job.path);
  }
  assert.throws(()=>cuffTypeDefaults(99));
});

// Compute the exact material intersections at a horizontal section. Different
// hood thicknesses must give equal intersections throughout the shaped heel.
function radialSlice(path,z) {
  const xs=[];
  for(let i=0;i<path.length;i++){
    const [a,y]=path[i],[b,v]=path[(i+1)%path.length];
    if((y<=z&&z<v)||(v<=z&&z<y)) xs.push(a+(b-a)*(z-y)/(v-y));
  }
  return xs.sort((a,b)=>a-b);
}
test("Lip thickness preserves the entire shaped heel; support and axial base independent",()=>{
  for(const kind of [1,2,3])for(const dims of [{},{id:4,dia_ext:10.5}]){
    const p={...cuffTypeDefaults(kind),...dims};
    for(const f of [0,p.cuffFillet]){
      const paths=[.3,.5,.65,.8,1].map(wall=>geometry({...p,cuffFillet:f,wall}).job.path);
      for(const z of [.1,.25,.5,.75,.9].map(v=>v*p.cuffBase)){
        const reference=radialSlice(paths[0],z);
        for(const candidate of paths.slice(1)){
          const sample=radialSlice(candidate,z);
          assert.equal(sample.length,reference.length);
          for(let i=0;i<sample.length;i++)assert.ok(Math.abs(sample[i]-reference[i])<1e-7,
            'heel changed at type '+kind+', z '+z);
        }
      }
      const section=geometry({...p,cuffFillet:f}).job.path;
      const thicker=geometry({...p,cuffFillet:f,wall_ring:1}).job.path;
      assert.notDeepEqual(radialSlice(section,p.cuffBase*.5),radialSlice(thicker,p.cuffBase*.5));
      if(kind===1||kind===2) {
        const z=kind===1?p.h*.97:p.h*.97;
        const reference=radialSlice(paths[0],z);
        for(const candidate of paths.slice(1)){
          const sample=radialSlice(candidate,z);
          const baseSide=kind===1?sample.slice(0,2):sample.slice(-2);
          const refSide=kind===1?reference.slice(0,2):reference.slice(-2);
          assert.ok(Math.abs(baseSide[0]-refSide[0])<1e-7&&Math.abs(baseSide[1]-refSide[1])<1e-7,
            "Supporting upper side also fixed with hood edits");
        }
      }
    }
  }
});
test("Radial working tip width is exact on sharp profiles under independent support edits",()=>{
  for(const support of [.6,.8,1,1.15])for(const wall of [.3,.5,.8,1]){
    for(const k of [1,2,3]){
      const p={...cuffTypeDefaults(k),wall_ring:support,wall,cuffFillet:0};
      const a=cuffProfile(p);
      const eq=(x,y)=>assert.ok(Math.abs(x-y)<1e-10);
      if(k===1){
        eq(a[5][0]-a[6][0],wall); // outside working cap
        eq(a.at(-1)[0]-a[0][0],support*.90); // left axial support tapers at top
        eq(a.at(-2)[0]-a[0][0],support); // full width at the heel
        eq(a[4][0],p.dia_ext/2);
      }else if(k===2){
        eq(a.at(-1)[0]-a[0][0],wall); // left inner hood
        const top=a.filter(v=>Math.abs(v[1]-p.h)<1e-10).map(v=>v[0]);eq(Math.max(...top)-Math.min(...top),support); // right outer support
      }else{
        eq(a.at(-1)[0]-a[0][0],wall);
        eq(a[11][0]-a[12][0],wall);
      }
    }
  }
});

test("All working caps taper monotonically toward a distinctly thinner free end",()=>{
  for(let k=1;k<=3;k++)for(let wall of [.3,.35,.45,.65,.8,1]){
    let p={...cuffTypeDefaults(k),cuffFillet:0,wall},a=cuffProfile(p);
    for(let side of k===1?[1]:k===2?[0]:[0,1]){
      const root=p.cuffBase+(k===3?(p.h-p.cuffBase)*.18:0)+.001;
      const tip=(k===1?p.cuffBase+(p.h-p.cuffBase)*.78:
        k===2?a.at(-1)[1]:side?p.h:p.h-(p.h-p.cuffBase)*.025)-.001;
      const widths=Array.from({length:25},(_,i)=>{
        const xs=radialSlice(a,root+(tip-root)*i/24);
        assert.ok(xs.length===4||(k===3&&side===1&&xs.length===2));
        return side?xs.at(-1)-xs.at(-2):xs[1]-xs[0];
      });
      assert.ok(widths[0]>wall*1.05);
      if(wall===.35)assert.ok(widths[0]>2.4*wall,"Default cap root should be clearly thicker");
      assert.ok(Math.abs(widths.at(-1)-wall)<.002,"Actual free tip thickness");
      for(let i=1;i<widths.length;i++)assert.ok(widths[i]<widths[i-1]+1e-8,"No reverse flare toward free end");
    }
  }
  assert.throws(()=>geometry({...cuffTypeDefaults(3),wall:1.2}),/утолщения/);
});

// Fit the circle through local fillet samples nearest each sharp root corner;
// this verifies actual geometric radius, not merely a default field.
function cornerRadius(sharp,rounded,index){
  const q=sharp[index];
  const [a,b,c]=rounded.map(v=>({v,d:Math.hypot(v[0]-q[0],v[1]-q[1])}))
    .sort((x,y)=>x.d-y.d).slice(0,3).map(x=>x.v);
  const x=Math.hypot(a[0]-b[0],a[1]-b[1]),
        y=Math.hypot(b[0]-c[0],b[1]-c[1]),
        z=Math.hypot(c[0]-a[0],c[1]-a[1]);
  const twiceArea=Math.abs((b[0]-a[0])*(c[1]-a[1])-(c[0]-a[0])*(b[1]-a[1]));
  return x*y*z/(2*twiceArea);
}
test("Actual groove root fillets are small, even with large external rounding",()=>{
  for(let k=1;k<=3;k++){
    const p=cuffTypeDefaults(k),sharp=cuffProfile({...p,cuffFillet:0});
    const rounded=cuffProfile(p),wide=cuffProfile({...p,cuffFillet:1});
    const roots=k===1?[7,8]:k===2?sharp.map((v,i)=>({v,i})).filter(x=>Math.abs(x.v[1]-p.cuffBase)<1e-8).sort((a,b)=>b.v[0]-a.v[0]).slice(0,2).map(x=>x.i):[14,15];
    for(const i of roots){
      assert.ok(k===1?cornerRadius(sharp,rounded,i)<=p.cuffFillet+1e-5:Math.abs(cornerRadius(sharp,rounded,i)-p.cuffFillet)<1e-5,
        "Expected measured root radius at default");
      assert.ok(cornerRadius(sharp,wide,i)<=.15+1e-5,
        "Large selected exterior fillet must not broaden the groove root");
    }
  }
});

test("Decimal inputs and malformed profiles on all new cuff kinds",()=>{
  for (const kind of [1,2,3]) {
    const p={...cuffTypeDefaults(kind),id:24.35,dia_ext:30.75,h:5.25,
      wall:.65,cuffBase:1.15,cuffFillet:.32,nx:2,ny:3,gap:2.55};
    const m=geometry(p);
    assert.equal(m.d,30.75);
    assert.ok(Math.abs(m.height-5.25)<1e-9);
    assert.ok(Math.abs(m.sx-64.05)<1e-9 && Math.abs(m.sy-97.35)<1e-9);
    assert.ok(Math.abs(m.job.path.reduce((d,a)=>Math.min(d,a[0]),Infinity)*2-24.35)<1e-6);
    for(const delta of [
      {id:0},{id:501},{dia_ext:24.35},{dia_ext:701},{dia_ext:26.0},
      {wall:0},{wall:-1},{wall:Infinity},{cuffBase:.01},{cuffBase:5.2},
      {cuffBase:NaN},{cuffFillet:-.1},{cuffFillet:51},{h:351},{h:NaN},
      {cuffKind:99}
    ])assert.throws(()=>geometry({...p,...delta}),JSON.stringify(delta));
  }
});

test("New mesh profiles are closed oriented lathe shells",()=>{
  for(const kind of [1,2,3]) for(const radius of [0,.35]) {
    const p={...cuffTypeDefaults(kind),cuffFillet:radius}, {job}=geometry(p), {vertices,faces,volume}=fallback(job);
    assert.ok(volume>0);
    assert.equal(faces.length,job.path.length*400);
    const edges=new Map();
    let signed=0;
    for(const [i,j,k] of faces){
      const [a,b,c]=[vertices[i],vertices[j],vertices[k]],
        u=b.map((v,axis)=>v-a[axis]),v=c.map((v,axis)=>v-a[axis]);
      const n=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]];
      assert.ok(Math.hypot(...n)>1e-9);
      signed+=(a[0]*n[0]+a[1]*n[1]+a[2]*n[2])/6;
      for(const [x,y] of [[i,j],[j,k],[k,i]]){
        const id=Math.min(x,y)*vertices.length+Math.max(x,y);
        const pair=edges.get(id)??[0,0];pair[x<y?0:1]++;edges.set(id,pair);
      }
    }
    for(const pair of edges.values())assert.deepEqual(pair,[1,1]);
    assert.equal(vertices.length-edges.size+faces.length,0);
    assert.ok(signed>0&&Math.abs(volume-signed)<1e-7*signed);
  }
});

// 1.3.4: verify the small correction, not merely the nominal setting.
test("Type1 0.40 mm and slightly tapered support, unrelated archived jobs unchanged",()=>{
  const p={...cuffTypeDefaults(1),cuffFillet:0},q=geometry(p).job.path;
  assert.equal(p.wall,.40);
  assert.ok(Math.abs((q[5][0]-q[6][0])-.40)<1e-8);
  assert.ok(Math.abs(q.at(-2)[0]-q[0][0]-.80)<1e-8);
  assert.ok(Math.abs(q.at(-1)[0]-q[0][0]-.72)<1e-8);
  assert.ok(Math.abs(radialSlice(q,p.cuffBase+(p.h-p.cuffBase)*.5)[1]-q[0][0]-.76)<1e-8);
  const oldTip=geometry({...p,wall:.35}).job.path;
  assert.ok(Math.abs(oldTip[5][0]-oldTip[6][0]-.35)<1e-8,"explicit saved tip width remains valid");
  for(const z of [.2,.7,1.3,1.7])assert.deepEqual(radialSlice(q,z),radialSlice(oldTip,z));
  const hash=m=>createHash("sha256").update(JSON.stringify(m.job)).digest("hex");
  for(const [k,h] of [[0,"e1a71579a427e38710a03dd128b6a2791ac4bdb822979634d86044bfe58af126"],[3,"a4b69fd9c5a91175f913cc88e98f9d2bc4698611827d81f529f2fc35e102f0f0"]])assert.equal(hash(geometry(cuffTypeDefaults(k))),h);
  const rings=["c475bd70a3f763c27a7a8433dea8cd84bc92062aadaa05499e512823cdc4d4b4","ee29bbee4dfaea215402b1913a3a489506b273a70a7ffed062c37dd93c80b036","5eaa0f3bb7d099f57eec69cb0867b67842afd84dc9f60de646759d3c5921c41a","591701094646a77275c5a9a14e618537031d94792046b1316706b191badbf1e3","c5300106aa85c177f98720a063e48f206306bc8977b4719cf8d1e60c36285e1d"];
  rings.forEach((h,shape)=>assert.equal(hash(geometry({...defaults,shape})),h));
});