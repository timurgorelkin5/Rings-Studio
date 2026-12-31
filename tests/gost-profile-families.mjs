import {test} from 'node:test';
import assert from 'node:assert/strict';
import {gostProfileFamilies,activeGostFamily} from '../src/reference/profileFamilies.ts';
import {referenceRows,referenceParams,referenceModified} from '../src/reference/catalog.ts';
import {defaults,cuff,geometry} from '../src/geometry/model.ts';
import {preset} from '../src/export/files.ts';
import {decodeProject} from '../src/reference/presets.ts';
import {assertBedFits} from '../src/geometry/bedLimits.ts';

test('all 14 direct profiles have modelable reference rows; no reference-only records added',()=>{
 assert.equal(gostProfileFamilies.filter(f=>!f.cuff).length,5);
 assert.equal(gostProfileFamilies.filter(f=>f.cuff).length,9);
 assert.deepEqual(gostProfileFamilies.filter(f=>f.cuff).map(f=>f.initial.kind),[8,9,10,11,12,13,14,15,16]);
 const all=gostProfileFamilies.flatMap(f=>f.rows.map(r=>r.key));
 assert.equal(new Set(all).size,all.length);
 assert.deepEqual(new Set(all),new Set(referenceRows.filter(r=>r.patch).map(r=>r.key)));
});
test('each family default models, fits both printers, can be edited, saved and restored; active family remains selected',()=>{
 for(const f of gostProfileFamilies){
  const p=referenceParams(f.initial,f.cuff?cuff:defaults),m=geometry(p);
  assert.equal(activeGostFamily(p)?.id,f.id);
  assertBedFits(m,[256,256,256],'A1'); assertBedFits(m,[340,320,340],'H2S');
  const q=f.cuff?{...p,h:p.h,id:p.id+.1,dia_ext:p.dia_ext+.1,cuffMirror:true}:{...p,id:p.id+.1};
  const job=geometry(q).job;
  const saved=decodeProject(JSON.parse(JSON.stringify(preset(q))));
  assert.deepEqual(geometry(saved).job,job,f.id);
  assert.equal(activeGostFamily(saved)?.id,f.id);
  assert.equal(referenceModified(f.initial,saved),true);
 }
});
