import test from "node:test";
import assert from "node:assert/strict";
import {gostKnRows,gostKnPreset,gostKnProfile,gostSpecialRingDefaults} from "../src/geometry/gostSpecialRings.ts";
test("all seven KN rows yield nominal closed positive-area section",()=>{
 for(const row of gostKnRows){
  const a=gostKnPreset(row),p=a.params;
  const path=gostKnProfile(p,p.id/2,p.wall,p.h);
  assert.equal(path.length,9); 
  assert.equal(Math.max(...path.map(q=>q[0]))*2,a.D);
  assert.equal(Math.min(...path.map(q=>q[0]))*2,a.d);
  assert.equal(Math.max(...path.map(q=>q[1])),a.H);
  assert.ok(path.some(([r,z])=>r===a.d1/2&&z===a.h1));
  assert.ok(path.some(([r,z])=>r===a.d2/2&&z===0));
  const area=path.reduce((s,[x,y],i)=>{const [u,v]=path[(i+1)%path.length];return s+(x*v-y*u)/2},0);
  assert.ok(area>0);
 }
});
test("invalid edit fails rather than crossing inner or outer walls",()=>{
 const a=gostKnPreset(gostKnRows[0]),p=a.params;
 for(const invalid of [{gostKnD2:40},{gostKnStep:5},{gostKnGrooveHeight:6},{gostKnLipDepth:1},{gostKnLipLand:8},{gostKnOuterHeight:6}]){
  assert.throws(()=>gostKnProfile({...p,...invalid},p.id/2,p.wall,p.h));
 }
});
test("legal max lip-depth selection and editable nominal section",()=>{
 const a=gostKnPreset(gostKnRows[0]),p=a.params;
 const zero=gostKnProfile({...p,gostKnLipDepth:0},p.id/2,p.wall,p.h);
 assert.equal(zero.length,8);
 assert.deepEqual(gostSpecialRingDefaults,{gostKnD1:24,gostKnD2:22,gostKnStep:2,gostKnGrooveHeight:4,gostKnOuterHeight:5,gostKnLipLand:1,gostKnLipDepth:.5});
});

test("application entry geometry and lathe export preserve all seven KN profiles", async()=>{
 const {defaults,geometry,fallback}=await import("../src/geometry/model.ts");
 const {knGostCatalog}=await import("../src/geometry/gostRings.ts");
 for(const row of knGostCatalog){
  const p={...defaults,...row.params};
  const g=geometry(p),m=fallback(g.job);
  assert.equal(g.d,row.nominal.outerDiameter);
  assert.ok(Math.abs(g.height-row.nominal.height)<1e-8);
  assert.equal(Math.min(...g.job.path.map(pt=>pt[0]))*2,row.nominal.innerDiameter);
  assert.ok(m.volume>0 && m.faces.length===g.job.path.length*g.job.segments*2);
  const edges=new Map();
  for(const [a,b,c] of m.faces)for(const [x,y] of [[a,b],[b,c],[c,a]]){
   const key=Math.min(x,y)+"/"+Math.max(x,y);
   edges.set(key,(edges.get(key)??0)+(x<y?1:-1));
  }
  assert.ok([...edges.values()].every(n=>n===0));
 }
});