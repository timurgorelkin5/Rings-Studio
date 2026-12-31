/** Export contract for cuff kinds 1..3 and legacy compatibility.
 * Optional native/CAD: OPENSCAD_BIN and RINGS_SAMPLE_BIN.
 * Run: node --test tests/cuff-types-exports.mjs
 */
import test from "node:test";
import assert from "node:assert/strict";
import {spawnSync} from "node:child_process";
import {mkdtempSync,writeFileSync,readFileSync,readdirSync,unlinkSync,rmdirSync} from "node:fs";
import {resolve,join} from "node:path";
import {tmpdir} from "node:os";
import {pathToFileURL} from "node:url";
import {geometry,cuff,defaults,cuffTypeDefaults} from "../src/geometry/model.ts";
import {scad,preset,save} from "../src/export/files.ts";
const cad=process.env.OPENSCAD_BIN,sample=process.env.RINGS_SAMPLE_BIN;
const kinds=[1,2,3];
const baselineModel=process.env.RINGS132_MODEL??process.env.RINGS130_MODEL;
const fromJson=(p)=>({
  ...cuffTypeDefaults(p.cuff_type), id:p.dia_int,dia_ext:p.dia_ext,h:p.height,wall:p.wall,
  wall_ring:p.wall_ring??cuffTypeDefaults(p.cuff_type).wall_ring, cuffBase:p.cuff_base,cuffFillet:p.cuff_fillet,nx:p.nx,ny:p.ny,gap:p.gap,
});
function scratch(cb){
 const dir=mkdtempSync(join(tmpdir(),"rings-cuff-types-"));
 try{return cb(dir)}
 finally{for(const f of readdirSync(dir,{withFileTypes:true}))if(f.isFile())unlinkSync(join(dir,f.name));rmdirSync(dir)}
}
function run(file,args,cwd,input){
 const r=spawnSync(resolve(file),args,{cwd,input,encoding:"utf8",windowsHide:true,timeout:60000});
 if(r.error)throw r.error;const log=(r.stdout??"")+(r.stderr??"");assert.equal(r.status,0,log);return log;
}
function stl(dir,name){
 const b=readFileSync(join(dir,name)),n=b.readUInt32LE(80);assert.equal(b.length,84+50*n);
 return Array.from({length:n},(_,t)=>Array.from({length:3},(_,v)=>Array.from({length:3},(_,k)=>b.readFloatLE(84+50*t+12+12*v+4*k))));
}
function obj(dir){
 const v=[],f=[];
 for(const line of readFileSync(join(dir,"Quad-Ring.obj"),"utf8").split(/\r?\n/)){
   const [c,...parts]=line.trim().split(/\s+/);if(c==="v")v.push(parts.map(x=>Math.fround(Number(x))));
   if(c==="f")f.push(parts.map(x=>v[Number(x)-1]));
 }
 return f;
}
function manifold(triangles) {
 const edges=new Map();let volume=0;
 for(const f of triangles){
   const [a,b,c]=f;
   volume+=(a[0]*(b[1]*c[2]-b[2]*c[1])+a[1]*(b[2]*c[0]-b[0]*c[2])+a[2]*(b[0]*c[1]-b[1]*c[0]))/6;
   for(let i=0;i<3;i++){
     const a=f[i].join(","),b=f[(i+1)%3].join(",");assert.notEqual(a,b);
     const k=a<b?a+";"+b:b+";"+a, pair=edges.get(k)??[0,0];pair[a<b?0:1]++;edges.set(k,pair);
   }
 }
 assert.ok(volume>0);
 for(const [a,b] of edges.values())assert.ok(a===1&&b===1,"nonmanifold edge or inconsistent winding");
 return volume;
}
function embeddedProfile(code){
 const m=/section\s*=\s*(\[[\s\S]*?\]);/.exec(code);
 assert.ok(m,"SCAD must contain the authoritative sampled contour");
 return JSON.parse(m[1]);
}
function variations(kind){
 const p=cuffTypeDefaults(kind);
 return [["default",p],["edited",{...p,id:p.id+0.13,dia_ext:p.dia_ext+0.73,h:p.h+0.17,wall:p.wall+0.02,wall_ring:p.wall_ring+0.04,cuffBase:p.cuffBase+0.03,cuffFillet:p.cuffFillet+0.01}]];
}
test("Legacy cuff and O-ring JSON schemas remain backward-compatible",()=>{
 assert.deepEqual(Object.keys(preset(cuff)),["dia_int","dia_ext","height","wall","wall_ring","lip_start","nx","ny","gap"]);
 assert.equal(scad(cuff,geometry(cuff).job).includes("lip_start = "+cuff.lip_start+";"),true);
 for(const k of ["cuffKind","cuffBase","cuffFillet"])assert.ok(!Object.hasOwn(preset(defaults),k));
 assert.equal(preset(defaults).shape,defaults.shape);
});
// A 1.3.0 preset had no independent radial-base field. Retain its dimensions,
// cap, axial rise and fillet while supplying the new profile's default base.
test("Import 1.3.0 new cuff presets without wall_ring",()=>{
 for(const k of kinds){
   const old={cuff_type:k,dia_int:31.4,dia_ext:37.9,height:k===2?5.5:k===3?5.2:4.2,
     wall:0.8,cuff_base:k===1?1.9:1.2,cuff_fillet:k===3?0.45:0.35,nx:1,ny:1,gap:4};
   assert.equal(cuffTypeDefaults(k).wall_ring,0.8,"default support for presets predating the independent field");
   const migrated=fromJson(old),json=preset(migrated),expected={...old,wall_ring:cuffTypeDefaults(k).wall_ring};
   assert.deepEqual(json,expected);
   assert.deepEqual(fromJson(JSON.parse(JSON.stringify(json))),migrated);
   assert.ok(geometry(migrated).job.path.length>=3);
 }
});
// Optional independent check against the previous unchanged source archive.
test("Legacy cuff and all rings byte-identical; tapered cuffs retain envelopes",{skip:!baselineModel&&"set RINGS132_MODEL to archived model.ts"},async()=>{
 const old=await import(pathToFileURL(resolve(baselineModel)).href);
 assert.deepEqual(geometry(cuff).job,old.geometry(old.cuffTypeDefaults(0)).job,"legacy cuff unchanged");
 for(const k of kinds){
   const p=cuffTypeDefaults(k),prior=old.cuffTypeDefaults(k),prev=old.geometry(prior).job,now=geometry(p).job;
   assert.deepEqual([p.id,p.dia_ext,p.h,p.wall_ring],[prior.id,prior.dia_ext,prior.h,prior.wall_ring],"nominal dimensions of cuff "+k);
   const limits=path=>[Math.min(...path.map(x=>x[0])),Math.max(...path.map(x=>x[0])),Math.min(...path.map(x=>x[1])),Math.max(...path.map(x=>x[1]))];
   assert.deepEqual(limits(now.path),limits(prev.path),"finished envelope of cuff "+k);
   assert.notDeepEqual(now.path,prev.path,"taper intentionally corrects cuff "+k);
   assert.deepEqual(embeddedProfile(scad(p,now)),now.path);
   // Explicit previous values must roundtrip, rather than silently taking the new defaults.
   const migrated=fromJson({cuff_type:k,dia_int:prior.id,dia_ext:prior.dia_ext,height:prior.h,wall:prior.wall,wall_ring:prior.wall_ring,cuff_base:prior.cuffBase,cuff_fillet:prior.cuffFillet,nx:1,ny:1,gap:4});
   assert.equal(migrated.wall,prior.wall);assert.equal(migrated.cuffFillet,prior.cuffFillet);
   assert.deepEqual(geometry(fromJson(preset(migrated))).job,geometry(migrated).job);
 }
 for(let shape=0;shape<5;shape++)
   assert.deepEqual(geometry({...defaults,shape}).job,old.geometry({...old.defaults,shape}).job,"ring "+shape);
});
for(const k of kinds)for(const [name,p] of variations(k)){
 test("JSON and exact SCAD outline, cuff "+k+" "+name,()=>{
   const job=geometry(p).job,code=scad(p,job),json=preset(p),roundtrip=fromJson(JSON.parse(JSON.stringify(json)));
   assert.deepEqual(Object.keys(json),["cuff_type","dia_int","dia_ext","height","wall","wall_ring","cuff_base","cuff_fillet","nx","ny","gap"]);
   assert.equal(json.cuff_type,k);
    assert.equal(json.wall_ring,p.wall_ring);
   assert.deepEqual(geometry(roundtrip).job,job);
   assert.deepEqual(embeddedProfile(code),job.path);
   assert.match(code,new RegExp("\\$fn = "+job.segments));
 });
 test("Native STL/OBJ exact contour, cuff "+k+" "+name,{skip:!sample&&"set RINGS_SAMPLE_BIN"},()=>{
   scratch(dir=>{
     const {job}=geometry(p);
     run(sample,[],dir,JSON.stringify(job));
     const triangles=stl(dir,"Quad-Ring.stl");
     assert.equal(triangles.length,2*job.path.length*job.segments*job.nx*job.ny);
     assert.deepEqual(obj(dir),triangles);
     manifold(triangles);
     for(const [x,y,z] of triangles.flat()){
       const radius=Math.hypot(x,y);
       assert.ok(job.path.some(([r,h])=>Math.abs(radius-r)<0.00006&&Math.abs(z-h)<0.00006),"unexpected native vertex");
     }
   });
 });
 test("OpenSCAD and native STL/OBJ, cuff "+k+" "+name,{skip:!(cad&&sample)&&"set OPENSCAD_BIN and RINGS_SAMPLE_BIN"},()=>{
   scratch(dir=>{
     const {job}=geometry(p),code=scad(p,job);
     writeFileSync(join(dir,"part.scad"),code);
     const log=run(cad,["--export-format","binstl","-o","cad.stl","part.scad"],dir);
     assert.doesNotMatch(log,/ERROR:|WARNING:/);
     run(sample,[],dir,JSON.stringify(job));
     const a=stl(dir,"cad.stl"),b=stl(dir,"Quad-Ring.stl"),o=obj(dir);
     assert.equal(b.length,2*job.path.length*job.segments*job.nx*job.ny);
     assert.deepEqual(o,b,"OBJ and STL share every triangle");
     const av=manifold(a),bv=manifold(b);
     assert.ok(Math.abs(av-bv)/bv<0.00005,"CAD/native volumes differ "+av+" vs "+bv);
     for(const set of [a,b])for(const [x,y,z] of set.flat()){
       const radius=Math.hypot(x,y);
       assert.ok(job.path.some(([r,h])=>Math.abs(radius-r)<0.00006&&Math.abs(z-h)<0.00006),"unexpected 3D vertex");
     }
   });
 });
}
test("Android bridge receives exact contours and preset payloads for all four cuff types and O-ring",async()=>{
 const old=globalThis.window;
 try {
   let sent;globalThis.window={RingsAndroid:{save:(...a)=>sent=a}};
   for(const p of [defaults,cuff,...kinds.map(cuffTypeDefaults)]){
     const {job}=geometry(p);
     for(const format of ["stl","obj","scad","json"]){
       assert.equal(await save(p,job,format),null);assert.deepEqual(JSON.parse(sent[0]),job);assert.equal(sent[1],format);
       assert.equal(sent[2],format==="json"?JSON.stringify(preset(p),null,2):format==="scad"?scad(p,job):"");
     }
   }
 }finally{if(old===undefined)delete globalThis.window;else globalThis.window=old}
});
test("Array geometry and CSG use the same physical cuff spacing",{skip:!(cad&&sample)&&"set OPENSCAD_BIN and RINGS_SAMPLE_BIN"},()=>{
 scratch(dir=>{
   const p={...cuffTypeDefaults(3),nx:2,ny:2,gap:2.5},job=geometry(p).job;
   writeFileSync(join(dir,"array.scad"),scad(p,job));
   run(cad,["-o","array.csg","array.scad"],dir);
   const csg=readFileSync(join(dir,"array.csg"),"utf8");
   assert.equal((csg.match(/rotate_extrude/g)||[]).length,4);
   run(sample,[],dir,JSON.stringify(job));
   const b=stl(dir,"Quad-Ring.stl");assert.equal(b.length,8*job.path.length*job.segments);assert.deepEqual(obj(dir),b);manifold(b);
 });
});
