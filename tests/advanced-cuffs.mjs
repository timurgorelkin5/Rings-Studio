import {test} from 'node:test';
import assert from 'node:assert/strict';
import {geometry,cuffTypeDefaults,automaticCuffDetails,defaults,fallback} from '../src/geometry/model.ts';
import {cuffAdvancedDefaults,supportedCuffDetails,readCuffDetails,cuffDetailValues} from '../src/geometry/cuffDetails.ts';
import {preset,scad,save} from '../src/export/files.ts';
import {assertBedFits} from '../src/geometry/bedLimits.ts';
function variant(key,v){return key==='cuffShoulderRadius'?.25:v===0?.025:v*.95;}
function envelope(model,p){
 assert.ok(model.area>0);
 const a=model.job.path;
 assert.equal(model.d,p.dia_ext);
 assert.ok(Math.abs(model.height-p.h)<1e-6);
 assert.equal(Math.min(...a.map(v=>v[0])),p.id/2);
 assert.equal(Math.min(...a.map(v=>v[1])),0);
}
test('Every visible advanced control truly changes the physical section, all automatic resets restore it',()=>{
 let count=0;
 for(let k=0;k<4;k++){
   const p=cuffTypeDefaults(k),auto=automaticCuffDetails(p),base=geometry(p);
   for(const key of supportedCuffDetails(k)){
     const value=variant(key,auto[key]),edited={...p,[key]:value},m=geometry(edited);
     envelope(m,p);
     assert.notDeepEqual(m.job.path,base.job.path,`type ${k} field ${key}`);
     assert.deepEqual(geometry({...edited,[key]:-1}).job,base.job);
     assert.deepEqual(geometry({...edited,...cuffAdvancedDefaults}).job,base.job);
     count++;
   }
 }
 assert.equal(count,61);
});
test('Manual profiles retain old explicit dimensions on JSON roundtrip and exact sampled SCAD',async()=>{
 const old=globalThis.window;let captured;
 try{
 globalThis.window={RingsAndroid:{save:(...x)=>captured=x}};
 for(let k=0;k<4;k++){
   const p=cuffTypeDefaults(k),auto=automaticCuffDetails(p),q={...p,cuffHeelWidth:auto.cuffHeelWidth*.95,cuffTipRadius:.04};
   const j=geometry(q).job,file=preset(q);
   assert.deepEqual(file.cuff_advanced,cuffDetailValues(q));
   assert.deepEqual(readCuffDetails(JSON.parse(JSON.stringify(file)).cuff_advanced,k),cuffDetailValues(q));
   const migrated={...cuffTypeDefaults(k),id:file.dia_int,dia_ext:file.dia_ext,h:file.height,wall:file.wall,wall_ring:file.wall_ring,
     ...(k===0?{lip_start:file.lip_start}:{cuffBase:file.cuff_base,cuffFillet:file.cuff_fillet}),...readCuffDetails(file.cuff_advanced,k)};
   assert.deepEqual(geometry(migrated).job,j);
   assert.deepEqual(JSON.parse(/section\s*=\s*(\[[\s\S]*?\]);/.exec(scad(q,j))[1]),j.path);
   await save(q,j,'stl');assert.deepEqual(JSON.parse(captured[0]),j);
   await save(q,j,'json');assert.deepEqual(JSON.parse(captured[2]),file);
   assert.equal(Object.hasOwn(preset(p),'cuff_advanced'),false);
 }
 assert.equal(Object.hasOwn(preset(defaults),'cuffHeelWidth'),false);
 }finally{if(old===undefined)delete globalThis.window;else globalThis.window=old}
});
test('Manual angles, roots, radii and heel dimensions cannot bypass geometry and bed checks',()=>{
 for(let k=0;k<4;k++){
  const p=cuffTypeDefaults(k);
  for(const key of supportedCuffDetails(k))for(const val of [Infinity,NaN,-.2,999])assert.throws(()=>geometry({...p,[key]:val}),`type ${k}, ${key}: ${val}`);
  assert.throws(()=>geometry({...p,cuffGrooveDepth:p.h+.1}));
  const q={...p,id:249.5,dia_ext:256,cuffHeelWidth:automaticCuffDetails(p).cuffHeelWidth*.95};
  assert.doesNotThrow(()=>assertBedFits(geometry(q),[256,256,256],'A1'));
  assert.throws(()=>assertBedFits(geometry({...q,id:249.51,dia_ext:256.01}),[256,256,256],'A1'));
  assert.throws(()=>assertBedFits(geometry({...q,id:313.51,dia_ext:320.01}),[340,320,340],'H2S'));
 }
 assert.throws(()=>readCuffDetails({cuffOuterTip:1},0));
 assert.throws(()=>readCuffDetails({random:'x'},1));
});
test('Advanced sections triangulate into a continuous manifold lathe shell',()=>{
 for(let k=0;k<4;k++){
   const p=cuffTypeDefaults(k),auto=automaticCuffDetails(p),q={...p,cuffHeelWidth:auto.cuffHeelWidth*.95,cuffRootRadius:.04,cuffTipRadius:.045,cuffHoodHeight:auto.cuffHoodHeight*.99};
   const m=geometry(q),{vertices,faces,volume}=fallback(m.job);const edges=new Map();
   assert.ok(volume>0);
   for(const [a,b,c] of faces)for(const [x,y] of [[a,b],[b,c],[c,a]]){let id=Math.min(x,y)*vertices.length+Math.max(x,y),pair=edges.get(id)??[0,0];pair[x<y?0:1]++;edges.set(id,pair);}
   for(const pair of edges.values())assert.deepEqual(pair,[1,1]);
   assert.equal(vertices.length-edges.size+faces.length,0);
 }
});