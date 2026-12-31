import test from "node:test";
import assert from "node:assert/strict";
import { defaults, geometry } from "../src/geometry/model.ts";
import { GOST_RING_PRESETS, GOST_RING_REFERENCE, getGostRingPreset, ringGostCatalog, ostGostCatalog, backupGostCatalog, pipeGostCatalog, referenceRingGostCatalog } from "../src/geometry/gostRings.ts";
test("partial table selection, uniqueness and nine sections",()=>{
 assert.equal(GOST_RING_PRESETS.length,214);
 assert.equal(GOST_RING_REFERENCE.partial,true);
 assert.equal(new Set(GOST_RING_PRESETS.map(r=>r.designation)).size,214);
 assert.deepEqual([...new Set(GOST_RING_PRESETS.map(r=>r.crossSection))],[1.4,1.9,2.5,3,3.6,4.6,5.8,7.5,8.5]);
 assert.equal(GOST_RING_PRESETS.filter(r=>r.table===2).length,5);
});
test("nominal rod/cylinder not ID/OD",()=>{
 const r=getGostRingPreset("010-014-25");
 assert.deepEqual(r.nominal,{rodDiameter:10,cylinderDiameter:14,innerDiameter:9.7,outerDiameter:14.7,crossSection:2.5});
 assert.equal(getGostRingPreset("999-999-25"),undefined);
 assert.equal(getGostRingPreset("082-095-75").recommended,false);
});
test("all exact sizes produce editable nominal round geometry",()=>{
 for(const r of GOST_RING_PRESETS){
  const g=geometry({...defaults,...r.params}), xs=g.job.path.map(p=>p[0]),zs=g.job.path.map(p=>p[1]);
  assert.ok(Math.abs(Math.min(...xs)*2-r.innerDiameter)<1e-8,r.designation);
  assert.ok(Math.abs(Math.max(...xs)*2-r.outerDiameter)<1e-8,r.designation);
  assert.ok(Math.abs(Math.max(...zs)-Math.min(...zs)-r.crossSection)<1e-8,r.designation);
 }
});

test("special verified nominal geometry and reference-only cards",()=>{
 for(const r of [...ostGostCatalog,...backupGostCatalog,...pipeGostCatalog]){
  const g=geometry({...defaults,...r.params}), xs=g.job.path.map(p=>p[0]),zs=g.job.path.map(p=>p[1]);
  assert.ok(Math.abs(Math.min(...xs)*2-r.nominal.innerDiameter)<1e-8,r.key);
  assert.ok(Math.abs(Math.max(...xs)*2-r.nominal.outerDiameter)<1e-8,r.key);
  assert.ok(Math.abs(Math.max(...zs)-Math.min(...zs)-r.nominal.height)<1e-8,r.key);
 }
 assert.equal(new Set(ringGostCatalog.map(r=>r.key)).size,ringGostCatalog.length);
 assert.ok(referenceRingGostCatalog.every(r=>!r.params));
});
