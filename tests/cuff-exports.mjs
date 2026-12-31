/** Native export parity. Set OPENSCAD_BIN and RINGS_SAMPLE_BIN for the full check.
 * cargo build --release --example sample --manifest-path src-tauri/Cargo.toml
 * node --test tests/cuff-exports.mjs
 */
import test from "node:test";
import assert from "node:assert/strict";
import {spawnSync} from "node:child_process";
import {mkdtempSync, writeFileSync, readFileSync, readdirSync, unlinkSync, rmdirSync} from "node:fs";
import {resolve, join} from "node:path";
import {tmpdir} from "node:os";
import {geometry, cuff} from "../src/geometry/model.ts";
import {scad} from "../src/export/files.ts";

const cases = [
  ["legacy", {lip_start: 0}, 3200],
  ["new cuff", {lip_start: 2}, 3600],
  ["hundredths", {lip_start: 0.01}, 3600],
  ["thinnest lip", {lip_start: 2, wall: 0.4}, 3200],
];
const cad = process.env.OPENSCAD_BIN, sample = process.env.RINGS_SAMPLE_BIN;
const baseline = new URL("../examples/Cuff.scad", import.meta.url);

function inScratch(cb) {
  const dir = mkdtempSync(join(tmpdir(), "rings-export-test-"));
  try { return cb(dir); }
  finally {
    for (const f of readdirSync(dir, {withFileTypes:true})) {
      if (f.isFile()) unlinkSync(join(dir, f.name));
    }
    rmdirSync(dir);
  }
}
function run(file, args, cwd, input) {
  const r = spawnSync(resolve(file), args, {cwd, input, encoding:"utf8", windowsHide:true, timeout:30000});
  if (r.error) throw r.error;
  return {status:r.status, log:r.stdout+r.stderr};
}
function readStl(dir, name) {
  const b=readFileSync(join(dir,name));
  const n=b.readUInt32LE(80);
  assert.equal(b.length,84+50*n);
  return Array.from({length:n}, (_,t) => Array.from({length:3},(_,v) =>
    Array.from({length:3},(_,k) => b.readFloatLE(84+50*t+12+12*v+4*k))));
}
function readObj(dir) {
  const verts=[], faces=[];
  for(const line of readFileSync(join(dir,"Quad-Ring.obj"),"utf8").split(/\r?\n/)){
    const [cmd,...a]=line.split(/\s+/);
    if(cmd==="v") verts.push(a.map(v=>Math.fround(Number(v))));
    if(cmd==="f") faces.push(a.map(i=>verts[Number(i)-1]));
  }
  return faces;
}
function closedVolume(tri) {
  const edges=new Map();
  let volume=0;
  for(const f of tri){
    const [a,b,c]=f;
    volume += (a[0]*(b[1]*c[2]-b[2]*c[1])+a[1]*(b[2]*c[0]-b[0]*c[2])+a[2]*(b[0]*c[1]-b[1]*c[0]))/6;
    for(let i=0;i<3;i++){
      const v=f[i].join(","), w=f[(i+1)%3].join(",");
      assert.notEqual(v,w,"zero-length edge");
      const key=v<w?v+";"+w:w+";"+v;
      const e=edges.get(key)??[0,0];
      e[v<w?0:1]++; edges.set(key,e);
    }
  }
  for(const [a,b] of edges.values()) assert.ok(a===1&&b===1,"non-manifold edge or inconsistent face orientation");
  assert.ok(volume>0);
  return volume;
}
for(const [name, overrides, n] of cases){
  test("Cuff SCAD + native STL/OBJ: "+name,{skip:!(cad&&sample)&&"set OPENSCAD_BIN and RINGS_SAMPLE_BIN"},()=>{
    inScratch(dir=>{
      const p={...cuff,...overrides}, {job}=geometry(p);
      writeFileSync(join(dir,"part.scad"),scad(p,job));
      const args=["--export-format","binstl","-o","cad.stl","part.scad"];
      const c=run(cad,args,dir); assert.equal(c.status,0,c.log); assert.doesNotMatch(c.log,/ERROR:|WARNING:/);
      const r=run(sample,[],dir,JSON.stringify(job)); assert.equal(r.status,0,r.log);
      const a=readStl(dir,"cad.stl"), b=readStl(dir,"Quad-Ring.stl");
      assert.equal(a.length,n); assert.equal(b.length,n);
      assert.deepEqual(readObj(dir),b,"OBJ serializes the same float32 vertices and faces as STL");
      const av=closedVolume(a), bv=closedVolume(b);
      assert.ok(Math.abs(av-bv)/bv<0.00002,"SCAD and native volumes differ");
      for(const set of [a,b]){
        for(const [x,y,z] of set.flat()) {
          const radius=Math.hypot(x,y);
          assert.ok(job.path.some(([r,h])=>Math.abs(radius-r)<0.00004&&Math.abs(z-h)<0.00004),"unexpected radial/height vertex");
        }
      }
      if(name==="legacy"){
        writeFileSync(join(dir,"old.scad"),readFileSync(baseline));
        const old=run(cad,["--export-format","binstl","-o","old.stl","old.scad"],dir);
        assert.equal(old.status,0,old.log);
        assert.deepEqual(readFileSync(join(dir,"cad.stl")),readFileSync(join(dir,"old.stl")),"0 mm must preserve version 1.1's nominal geometry");
      }
    });
  });
}
test("OpenSCAD refuses an edited profile with a sub-0.002 mm edge",{skip:!cad&&"set OPENSCAD_BIN"},()=>{
  inScratch(dir=>{
    const p={...cuff}, {job}=geometry(p);
    writeFileSync(join(dir,"part.scad"),scad(p,job));
    const r=run(cad,["--export-format","binstl","-o","bad.stl","-D","lip_start=0.001","part.scad"],dir);
    assert.match(r.log,/ERROR: Assertion.*shorter than 0.002/);
    assert.notEqual(r.status,0);
  });
});
