import test from "node:test";
import assert from "node:assert/strict";
import { defaults, cuffTypeDefaults, geometry } from "../src/geometry/model.ts";
import { bedExtents, assertBedFits } from "../src/geometry/bedLimits.ts";

const A1=[256,256,256], H2S=[340,320,340];
const aName="Bambu Lab A1", hName="Bambu Lab H2S";
const ring=(d,other={})=>({...defaults,id:d-16,wall:8,...other});
function pass(params, bed=A1, name=aName) {
  const m=geometry(params);
  const before=JSON.stringify(m);
  assert.doesNotThrow(()=>assertBedFits(m,bed,name));
  assert.equal(JSON.stringify(m),before,"Check should not mutate contour or dimensions");
  return m;
}
function fail(params, bed=A1, name=aName, axes="") {
  assert.throws(()=>assertBedFits(geometry(params),bed,name),e=>
    e.message.includes(name)&&e.message.includes("Габариты модели")&&
    e.message.includes("доступно:")&&(!axes||e.message.includes("превышение по "+axes))
  );
}

test("A1 exact diameter and all five compensated ring profile types",()=>{
  for(let shape=0;shape<=4;shape++){
    const m=pass(ring(256,{shape}));
    assert.deepEqual(bedExtents(m),[256,256,8]);
    fail(ring(256.001,{shape}),A1,aName,"X, Y");
  }
  const exact=pass(ring(243.2,{shrink:5}));
  assert.deepEqual(bedExtents(exact),[256,256,8.421053]);
  fail(ring(256,{shrink:5}),A1,aName,"X, Y");
  fail(ring(256,{allow:.001}),A1,aName,"X, Y");
});
test("H2S circular model limited by Y=320, not X=340",()=>{
  pass(ring(320),H2S,hName);
  fail(ring(320.001),H2S,hName,"Y");
  fail(ring(340),H2S,hName,"Y");
});
test("All cuff profiles unchanged: exact D/d/H and printer boundary",()=>{
  for(let kind=0;kind<=3;kind++){
    const p=cuffTypeDefaults(kind);
    for(const [d,bed,name] of [[256,A1,aName],[320,H2S,hName]]){
      const params={...p,id:d-6.5,dia_ext:d};
      const model=pass(params,bed,name);
      assert.equal(bedExtents(model)[0],d);
      fail({...params,id:params.id+.01,dia_ext:d+.01},bed,name,d===256?"X, Y":"Y");
    }
  }
});
test("Full arrays, pitches and non-square bed: all three axes independent",()=>{
  assert.deepEqual(bedExtents(pass(ring(126,{nx:2,ny:1,gap:4}))),[256,126,8]);
  fail(ring(126.001,{nx:2,ny:1,gap:4}),A1,aName,"X");
  fail(ring(126.001,{nx:1,ny:2,gap:4}),A1,aName,"Y");
  assert.deepEqual(bedExtents(pass(ring(168,{nx:2,ny:1,gap:4}),H2S,hName)),[340,168,8]);
  fail(ring(168,{nx:1,ny:2,gap:4}),H2S,hName,"Y");
  const array=pass(ring(158,{nx:2,ny:2,gap:4}),H2S,hName);
  assert.deepEqual(bedExtents(array),[320,320,8]);
  fail(ring(158.1,{nx:2,ny:2,gap:4}),H2S,hName,"Y");
  pass(ring(70,{shape:2,h:256}));
  fail(ring(70,{shape:2,h:256.001}),A1,aName,"Z");
  pass(ring(70,{shape:2,h:340}),H2S,hName);
  fail(ring(70,{shape:2,h:340.001}),H2S,hName,"Z");
  fail(ring(200,{nx:2,ny:2,shape:2,h:400}),H2S,hName,"X, Y, Z");
});
test("Custom bounds, quantization tolerance, invalid dimensions fail closed",()=>{
  pass(ring(50,{shape:2,h:35,nx:2,gap:3}),[103,50,35],"Мой стол");
  fail(ring(50,{shape:2,h:35,nx:2,gap:3.01}),[103,50,35],"Мой стол","X");
  const m=geometry(ring(50,{shape:2,h:35}));
  assert.doesNotThrow(()=>assertBedFits(m,[49.9999995,50,35],"Мой стол"));
  assert.throws(()=>assertBedFits(m,[49.999998,50,35],"Мой стол"));
  for(const size of [[50,50],[NaN,50,35],[0,50,35],[Infinity,50,35],[-1,50,35]])
    assert.throws(()=>assertBedFits(m,size,"Мой стол"),/рабочей области/);
});
