import test from 'node:test';
import assert from 'node:assert/strict';
import {geometry,cuffTypeDefaults,cuffProfile,automaticCuffDetails,fallback,defaults} from '../src/geometry/model.ts';
import {supportedCuffDetails,cuffAdvancedDefaults,readCuffDetails,cuffDetailValues} from '../src/geometry/cuffDetails.ts';
import {assertBedFits} from '../src/geometry/bedLimits.ts';
import {preset,scad,save} from '../src/export/files.ts';
import {spawnSync} from 'node:child_process';
import {mkdtempSync,readFileSync,readdirSync,unlinkSync,rmdirSync} from 'node:fs';
import {join,resolve} from 'node:path';import {tmpdir} from 'node:os';
const envelope=(m,p)=>{assert.ok(m.area>0);assert.ok(Math.abs(m.d-p.dia_ext)<1e-6);assert.ok(Math.abs(m.height-p.h)<1e-6);assert.ok(Math.abs(Math.min(...m.job.path.map(v=>v[0]))-p.id/2)<1e-6);assert.equal(Math.min(...m.job.path.map(v=>v[1])),0)};
const variation=(key,v)=>key==='cuffShoulderRadius'?.25:v===0?.025:v*.95;
const profileFrom=(p)=>({...cuffTypeDefaults(p.cuff_type),id:p.dia_int,dia_ext:p.dia_ext,h:p.height,wall:p.wall,wall_ring:p.wall_ring,cuffBase:p.cuff_base,cuffFillet:p.cuff_fillet,nx:p.nx,ny:p.ny,gap:p.gap,...readCuffDetails(p.cuff_advanced,p.cuff_type)});
test('Seven selectable profiles, no rejected geometries or cuff-only O-ring preset fields',()=>{
 assert.equal(new Set(Array.from({length:7},(_,k)=>JSON.stringify(geometry(cuffTypeDefaults(k)).job.path))).size,7);
 for(const key of Object.keys(cuffAdvancedDefaults))assert.ok(!Object.hasOwn(preset(defaults),key));
 for(const k of [-1,99,999,2.1])assert.throws(()=>cuffTypeDefaults(k));
 const p={...cuffTypeDefaults(4),cuffFillet:0},a=cuffProfile(p),b=cuffProfile({...p,cuffKind:5});
 assert.equal(a.length,b.length);
 for(let i=0;i<a.length;i++){assert.ok(Math.abs(a[i][0]+b[a.length-1-i][0]-(p.id+p.dia_ext)/2)<1e-9);assert.equal(a[i][1],b[a.length-1-i][1]);}
});
for(let k=4;k<7;k++){
 test('Type '+k+': all added dimensions independently change exact contour and Auto resets',()=>{
   const p=cuffTypeDefaults(k),auto=automaticCuffDetails(p),base=geometry(p),fields=supportedCuffDetails(k);assert.equal(fields.length,[9,9,17][k-4]);
   for(const field of fields){
     const q={...p,[field]:variation(field,auto[field])},m=geometry(q);
     envelope(m,p);assert.notDeepEqual(m.job.path,base.job.path,field);
     assert.deepEqual(geometry({...q,[field]:-1}).job,base.job,field+' Auto');
     assert.deepEqual(geometry({...q,...cuffAdvancedDefaults}).job,base.job);
     for(const value of [-.01,Infinity,NaN,999])assert.throws(()=>geometry({...p,[field]:value}),field+': bad '+value);
   }
   for(const q of [{...p,wall:p.wall*.9},{...p,wall_ring:p.wall_ring*.95},{...p,cuffBase:p.cuffBase*.95},{...p,cuffFillet:p.cuffFillet*1.1},{...p,id:p.id+.2,dia_ext:p.dia_ext+.6,h:p.h+.4}]){const m=geometry(q);envelope(m,q);assert.notDeepEqual(m.job,base.job)}
   const sharp=cuffProfile({...p,cuffFillet:0}),thinner=cuffProfile({...p,cuffFillet:0,wall:p.wall*.9});
   assert.deepEqual(sharp.filter(v=>v[1]===0),thinner.filter(v=>v[1]===0),'tip thickness does not change bottom heel');
 });
 test('Type '+k+': exact JSON/SCAD/Android bridge, two independent values, bed validation',async()=>{
   const p=cuffTypeDefaults(k),a=automaticCuffDetails(p),q={...p,cuffShoulderOffset:a.cuffShoulderOffset*.95,cuffTipRadius:.04},m=geometry(q),data=preset(q);
   assert.deepEqual(data.cuff_advanced,cuffDetailValues(q));assert.deepEqual(geometry(profileFrom(data)).job,m.job);
   assert.deepEqual(JSON.parse(/section\s*=\s*(\[[\s\S]*?\]);/.exec(scad(q,m.job))[1]),m.job.path);
   assert.throws(()=>readCuffDetails({cuffFlangeWidth:1},k));
   const initial=globalThis.window;
   let capture;
   try{globalThis.window={RingsAndroid:{save:(...x)=>capture=x}};
     for(const format of ['stl','obj','scad','json']){await save(q,m.job,format);assert.deepEqual(JSON.parse(capture[0]),m.job);assert.equal(capture[1],format);}
   }finally{if(initial===undefined)delete globalThis.window;else globalThis.window=initial}
   for(const [od,bed] of [[256,[256,256,256]],[320,[340,320,340]]]){
     assert.doesNotThrow(()=>assertBedFits(geometry({...q,id:od-6.5,dia_ext:od}),bed,'Printer'));
     assert.throws(()=>assertBedFits(geometry({...q,id:od-6.49,dia_ext:od+.01}),bed,'Printer'));
   }
 });
 test('Type '+k+': manifold lathe topology on default and edited cross-section',()=>{
   const p=cuffTypeDefaults(k),a=automaticCuffDetails(p);
   for(const q of [p,{...p,cuffShoulderOffset:a.cuffShoulderOffset*.95,cuffTipRadius:.05}]){
     const mesh=fallback(geometry(q).job),edges=new Map();
     assert.ok(mesh.volume>0);
     for(const [x,y,z] of mesh.faces)for(const [a,b] of [[x,y],[y,z],[z,x]]){
       const key=Math.min(a,b)*mesh.vertices.length+Math.max(a,b),pair=edges.get(key)??[0,0];pair[a<b?0:1]++;edges.set(key,pair);
     }
     for(const pair of edges.values())assert.deepEqual(pair,[1,1]);
     assert.equal(mesh.vertices.length-edges.size+mesh.faces.length,0);
   }
 });
 test('Type '+k+': native STL and OBJ mirror source contour',{skip:!process.env.RINGS_SAMPLE_BIN},()=>{
   const p=cuffTypeDefaults(k),job=geometry(p).job,dir=mkdtempSync(join(tmpdir(),'rings-compact-cuff-'));
   try{
     const r=spawnSync(resolve(process.env.RINGS_SAMPLE_BIN),[],{cwd:dir,input:JSON.stringify(job),encoding:'utf8',timeout:60000,windowsHide:true});
     assert.equal(r.status,0,r.stdout+r.stderr);const stl=readFileSync(join(dir,'Quad-Ring.stl'));const n=stl.readUInt32LE(80);
     assert.equal(n,2*job.path.length*job.segments);assert.equal(stl.length,84+n*50);
     const mesh=readFileSync(join(dir,'Quad-Ring.obj'),'utf8'),vs=[],fs=[];
     for(const line of mesh.split(/\r?\n/)){const [k,...a]=line.trim().split(/\s+/);if(k==='v')vs.push(a.map(x=>Math.fround(Number(x))));if(k==='f')fs.push(a.map(x=>vs[Number(x)-1]));}
     assert.equal(fs.length,n);const edges=new Map();
     for(let i=0;i<n;i++)for(let v=0;v<3;v++){
       const point=[0,1,2].map(j=>stl.readFloatLE(84+50*i+12+12*v+4*j));assert.deepEqual(point,fs[i][v]);
       assert.ok(job.path.some(([r,h])=>Math.abs(Math.hypot(point[0],point[1])-r)<.00006&&Math.abs(point[2]-h)<.00006));
       const a=fs[i][v].join(','),b=fs[i][(v+1)%3].join(','),key=a<b?a+';'+b:b+';'+a,pair=edges.get(key)??[0,0];pair[a<b?0:1]++;edges.set(key,pair);
     }
     for(const pair of edges.values())assert.deepEqual(pair,[1,1]);
   }finally{for(const f of readdirSync(dir,{withFileTypes:true}))if(f.isFile())unlinkSync(join(dir,f.name));rmdirSync(dir)}
 });
}