import test from 'node:test';
import assert from 'node:assert/strict';
import {defaults,cuff,cuffTypeDefaults,geometry} from '../src/geometry/model.ts';
import {preset,scad} from '../src/export/files.ts';
import {referenceRows,referenceForParams,referenceParams,referenceModified,actualModelDimensions,cuffReferenceKinds} from '../src/reference/catalog.ts';
import {decodeProject} from '../src/reference/presets.ts';
import {assertBedFits} from '../src/geometry/bedLimits.ts';

test('All verified selectable reference rows generate and round-trip exact geometry, with reference identity',()=>{
 assert.equal(new Set(referenceRows.map(r=>r.key)).size,referenceRows.length);
 let count=0,cuffCount=0,ringCount=0;
 for(const row of referenceRows){
  if(!row.patch){assert.throws(()=>referenceParams(row,row.cuff?cuff:defaults));continue}
  const p=referenceParams(row,row.cuff?cuff:defaults),m=geometry(p),json=preset(p),q=decodeProject(JSON.parse(JSON.stringify(json)));
  assert.equal(referenceForParams(p)?.key,row.key,row.key);
  assert.equal(referenceForParams(q)?.key,row.key,row.key);
  assert.deepEqual(geometry(q).job,m.job,row.key);
  assert.ok(!referenceModified(row,p),row.key);
  const a=actualModelDimensions(m,p.cuff);
  for(const k of ['innerDiameter','outerDiameter','height'])if(row.actual[k]!==undefined&&row.actual[k]!==null)assert.ok(Math.abs(a[k]-row.actual[k])<=.002,`actual dimensions ${row.key} ${k}: ${a[k]} vs ${row.actual[k]}`);
  if(p.cuff){assert.equal(json.cuff_gost_key,row.key);assert.equal(json.cuff_gost_size,row.index);cuffCount++}else{assert.equal(json.ringGostKey,row.key);ringCount++}
  count++;
 }
 assert.ok(count>300&&cuffCount>30&&ringCount>250);
 console.log('Verified reference rows',count,'rings',ringCount,'cuffs',cuffCount);
});
test('Manually changed reference geometry and selected nominal record remain separate and persist',()=>{
 for(const kind of cuffReferenceKinds){
  const row=referenceRows.find(r=>r.patch&&r.kind===kind);
  const p=referenceParams(row,cuff),q={...p,id:p.id+.2,dia_ext:p.dia_ext+.2,cuffMirror:true};
  const job=geometry(q).job,saved=decodeProject(preset(q));
  assert.equal(referenceForParams(saved)?.key,row.key);
  assert.deepEqual(geometry(saved).job,job);
  assert.ok(referenceModified(row,saved));
  assert.deepEqual(JSON.parse(/section\s*=\s*(\[[\s\S]*?\]);/.exec(scad(saved,job))[1]),job.path);
 }
 const row=referenceRows.find(r=>r.patch&&!r.cuff&&r.standard.includes('9833'));
 const p=referenceParams(row,defaults),edited={...p,wall:p.wall+.1},q=decodeProject(preset(edited));
 assert.deepEqual(geometry(q).job,geometry(edited).job);
 assert.equal(referenceForParams(q)?.key,row.key);
 assert.ok(referenceModified(row,q));
 const oversized=referenceRows.find(r=>r.patch&&!r.cuff&&r.actual.outerDiameter>320);
 const m=geometry(referenceParams(oversized,defaults));
 assert.throws(()=>assertBedFits(m,[256,256,256],'A1'));
 assert.throws(()=>assertBedFits(m,[340,320,340],'H2S'));
});
test('Legacy user projects and original five ring/seven cuff profiles remain unchanged',()=>{
 for(let shape=0;shape<5;shape++){
  const p={...defaults,shape},data=preset(p);
  assert.ok(!Object.hasOwn(data,'ringGostKey')&&!Object.hasOwn(data,'cuffGostSize')&&!Object.keys(data).some(k=>k.startsWith('gostKn')));
  assert.deepEqual(geometry(decodeProject(data)).job,geometry(p).job);
 }
 for(let kind=0;kind<7;kind++){
  const p=cuffTypeDefaults(kind),data=preset(p);
  assert.ok(!Object.hasOwn(data,'cuff_gost_key')&&!Object.hasOwn(data,'cuff_gost_size'));
  assert.deepEqual(geometry(decodeProject(data)).job,geometry(p).job);
 }
 for(const mirror of [false,true]){
  const p={...cuffTypeDefaults(1),cuffMirror:!mirror},data={...preset(p),cuff_type:7,cuff_mirror:mirror},q=decodeProject(data);
  assert.equal(q.cuffKind,1);assert.equal(q.cuffMirror,!mirror);assert.deepEqual(geometry(q).job,geometry(p).job);
 }
});
