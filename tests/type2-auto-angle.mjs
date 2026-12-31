
import test from 'node:test';
import assert from 'node:assert/strict';
import {geometry,cuffProfile,cuffTypeDefaults,automaticCuffDetails,type2UninclinedProfile,type2HoodAngleRange} from '../src/geometry/model.ts';
import {preset,scad} from '../src/export/files.ts';
const close=(a,b,tol=1e-8)=>assert.ok(Math.abs(a-b)<tol,'expected '+a+' ≈ '+b);
function radialSlice(path,z){const hits=[];for(let i=0;i<path.length;i++){const [x0,z0]=path[i],[x1,z1]=path[(i+1)%path.length];if((z0>z)!==(z1>z))hits.push(x0+(x1-x0)*(z-z0)/(z1-z0));}return hits.sort((a,b)=>a-b);}
function actualAngle(path,p){
 const z=p.cuffBase,tip=path[1]; // unchanged exterior contact land
 const lower=radialSlice(path,z+1e-7)[0];
 return Math.atan2(lower-tip[0],tip[1]-z-1e-7)*180/Math.PI;
}
test('Type2 automatic hood gains 9 degrees while maintaining both wall faces and original 22 degree bevel',()=>{
 const p={...cuffTypeDefaults(2),cuffFillet:0},old=type2UninclinedProfile(p),current=cuffProfile(p),a=automaticCuffDetails(p);
 const before=actualAngle(old,p),after=actualAngle(current,p);
 close(after-before,9,1e-5);close(after,a.cuffHoodAngle,1e-5);close(a.cuffInnerBevelAngle,22,1e-8);
 assert.deepEqual(current[0],old[0]);assert.deepEqual(current[1],old[1]);assert.deepEqual(current.at(-1),old.at(-1));
 for(const f of [.01,.1,.25,.5,.75,.9,.99]){
   const z=p.cuffBase+(Math.min(old[1][1],old.at(-1)[1])-p.cuffBase)*f,x=radialSlice(old,z),y=radialSlice(current,z);
   assert.equal(x.length,4);assert.equal(y.length,4);
   close(y[0]-x[0],y[1]-x[1]);close(y[1]-y[0],x[1]-x[0]);
   close(y[2],x[2]);close(y[3],x[3]);
 }
 for(const v of old.filter(v=>v[1]===0))assert.ok(current.some(q=>q[0]===v[0]&&q[1]===v[1]));
 assert.deepEqual(geometry({...p,cuffHoodAngle:a.cuffHoodAngle}).job,geometry(p).job);
 console.log('Actual measured Type2 inclination before',before,'after',after,'end bevel',a.cuffInnerBevelAngle);
});
test('Type2 feasible angle slider range is physically valid and narrows with thicker lip',()=>{
 const p=cuffTypeDefaults(2),a=type2HoodAngleRange(p),thick=type2HoodAngleRange({...p,wall:1});
 assert(a&&thick);assert(a.min<=.1&&a.max>=19&&a.max<20);assert(thick.max>12&&thick.max<a.max);
 for(const q of [p,{...p,wall:.65},{...p,wall:1},{...p,id:4,dia_ext:10.5,cuffOuterAngle:5}]){
   const b=type2HoodAngleRange(q);assert.ok(b);
   for(const v of [b.min,(b.min+b.max)/2,b.max])assert.doesNotThrow(()=>geometry({...q,cuffHoodAngle:v}));
   assert.throws(()=>geometry({...q,cuffHoodAngle:89}));
   assert.ok(automaticCuffDetails(q).cuffHoodAngle<=b.max+.1);
 }
 const q={...p,cuffHoodAngle:17,cuffOuterAngle:4},n=geometry(q),mirror=geometry({...q,cuffMirror:true});
 assert.equal(n.d,p.dia_ext);assert.equal(mirror.d,p.dia_ext);close(n.height,p.h);close(mirror.height,p.h);
 assert.equal(preset(q).cuff_advanced.cuffHoodAngle,17);assert.equal(preset(q).cuff_advanced.cuffOuterAngle,4);
 assert.deepEqual(JSON.parse(/section\s*=\s*(\[[\s\S]*?\]);/.exec(scad(q,n.job))[1]),n.job.path);
});
