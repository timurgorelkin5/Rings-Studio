import test from 'node:test';
import assert from 'node:assert/strict';
import {geometry,cuffTypeDefaults,cuffProfile,type2UninclinedProfile,automaticCuffDetails,fallback,defaults} from '../src/geometry/model.ts';
import {readCuffDetails} from '../src/geometry/cuffDetails.ts';
import {assertBedFits} from '../src/geometry/bedLimits.ts';
import {preset,scad,save} from '../src/export/files.ts';
const p=cuffTypeDefaults(2),angleOf=q=>{const a=cuffProfile({...q,cuffMirror:false,cuffFillet:0});return Math.atan2(a[0][1]-a.at(-1)[1],a.at(-1)[0]-a[0][0])*180/Math.PI};
const fromPreset=data=>({...cuffTypeDefaults(data.cuff_type??0),id:data.dia_int,dia_ext:data.dia_ext,h:data.height,wall:data.wall,wall_ring:data.wall_ring,
 ...((data.cuff_type??0)>0?{cuffBase:data.cuff_base,cuffFillet:data.cuff_fillet}:{lip_start:data.lip_start}),nx:data.nx,ny:data.ny,gap:data.gap,cuffMirror:data.cuff_mirror===true,...readCuffDetails(data.cuff_advanced,data.cuff_type??0)});
test('Type2 requested default 22 degrees; manually set angles change only inner tip, cannot silently clamp',()=>{
 assert.ok(Math.abs(angleOf(p)-22)<1e-9);
 const sharp=type2UninclinedProfile({...p,cuffFillet:0});
 for(const angle of [0,5,12,22,32,45,55]){
   const q={...p,cuffInnerBevelAngle:angle,cuffFillet:0},path=type2UninclinedProfile(q);
   assert.ok(Math.abs(angleOf(q)-angle)<1e-8);
   assert.deepEqual(path.slice(0,11),sharp.slice(0,11),'angle changes only selected tip face');
   assert.equal(path[11][0],sharp[11][0]);
   assert.equal(geometry(q).d,p.dia_ext);
   assert.ok(Math.abs(geometry(q).height-p.h)<1e-9);
   assert.deepEqual(geometry(fromPreset(preset(q))).job,geometry(q).job);
   assert.ok(Math.abs(automaticCuffDetails(q).cuffInnerBevelAngle-angle)<1e-8);
 }
 for(const v of [-.01,90,Infinity,NaN])assert.throws(()=>geometry({...p,cuffInnerBevelAngle:v}));
 assert.throws(()=>geometry({...p,cuffInnerBevelAngle:89}),'very steep angle cannot fit');
 const narrow={...p,wall:.65};
 assert.ok(angleOf(narrow)<22,'Auto protects land on tight geometry and reports actual angle');
 assert.ok(Math.abs(automaticCuffDetails(narrow).cuffInnerBevelAngle-angleOf(narrow))<1e-8);
 assert.deepEqual(geometry({...p,cuffInnerBevelAngle:-1}).job,geometry(p).job);
});
test('Reflection of all seven selectable types preserves D/d/H, CCW topology, JSON, SCAD and bed limits',async()=>{
 const initial=globalThis.window;
 try{
  let capture;
  globalThis.window={RingsAndroid:{save:(...x)=>capture=x}};
  for(let k=0;k<7;k++){
   const p={...cuffTypeDefaults(k),...(k===2?{cuffInnerBevelAngle:33}:{})};
   const a=geometry(p),q={...p,cuffMirror:true},b=geometry(q),center2=(p.id+p.dia_ext)/2;
   assert.equal(b.job.path.length,a.job.path.length);
   for(let i=0;i<a.job.path.length;i++){
    const [r,z]=a.job.path[i],v=b.job.path[a.job.path.length-1-i];
    assert.ok(Math.abs(v[0]-(center2-r))<1.1e-6);
    assert.equal(v[1],z);
   }
   assert.equal(b.d,a.d);assert.equal(b.height,a.height);
   assert.ok(b.area>0&&Math.abs(b.area-a.area)<1e-4);
   assert.ok(Math.abs(Math.min(...b.job.path.map(v=>v[0]))-p.id/2)<1e-6);
   assert.equal(Math.min(...b.job.path.map(v=>v[1])),0);
   assert.deepEqual(automaticCuffDetails(q),automaticCuffDetails(p),'same dimensions after mirror');
   assert.notDeepEqual(b.job.path,a.job.path,'orientation is reflected');
   assert.ok(!Object.hasOwn(preset(p),'cuff_mirror'));
   assert.equal(preset(q).cuff_mirror,true);
   assert.deepEqual(geometry(fromPreset(preset(q))).job,b.job);
   assert.deepEqual(JSON.parse(/section\s*=\s*(\[[\s\S]*?\]);/.exec(scad(q,b.job))[1]),b.job.path);
   for(const format of ['stl','obj','scad','json']){await save(q,b.job,format);assert.deepEqual(JSON.parse(capture[0]),b.job);assert.equal(capture[1],format);}
   const {vertices,faces,volume}=fallback(b.job),edges=new Map();
   assert.ok(volume>0);
   for(const f of faces)for(let i=0;i<3;i++){const x=f[i],y=f[(i+1)%3],pair=edges.get(Math.min(x,y)*vertices.length+Math.max(x,y))??[0,0];pair[x<y?0:1]++;edges.set(Math.min(x,y)*vertices.length+Math.max(x,y),pair);}
   for(const pair of edges.values())assert.deepEqual(pair,[1,1]);
   assert.equal(vertices.length-edges.size+faces.length,0);
   assert.deepEqual(geometry({...q,cuffMirror:false}).job,a.job);
   for(const [od,bed] of [[256,[256,256,256]],[320,[340,320,340]]]){
     assert.doesNotThrow(()=>assertBedFits(geometry({...q,id:od-6.5,dia_ext:od}),bed,'Printer'));
     assert.throws(()=>assertBedFits(geometry({...q,id:od-6.49,dia_ext:od+.01}),bed,'Printer'));
   }
  }
  assert.ok(!Object.hasOwn(preset({...defaults,cuffMirror:true}),'cuffMirror'));
  assert.ok(!Object.hasOwn(preset({...defaults,cuffMirror:true}),'cuff_mirror'));
  assert.deepEqual(geometry({...defaults,cuffMirror:true}).job,geometry(defaults).job);
  assert.throws(()=>geometry({...p,cuffMirror:'yes'}));
 }finally{if(initial===undefined)delete globalThis.window;else globalThis.window=initial}
});