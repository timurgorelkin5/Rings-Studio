
import test from 'node:test';
import assert from 'node:assert/strict';
import {geometry,cuffProfile,cuffTypeDefaults,automaticCuffDetails,fallback,defaults} from '../src/geometry/model.ts';
import {readCuffDetails} from '../src/geometry/cuffDetails.ts';
import {preset,scad} from '../src/export/files.ts';
const hits=(p,z)=>p.flatMap(([x,y],i)=>{const [u,v]=p[(i+1)%p.length];return (y>z)===(v>z)?[]:[x+(u-x)*(z-y)/(v-y)]}).sort((x,y)=>x-y);
const close=(a,b,tol=1e-8)=>assert.ok(Math.abs(a-b)<tol,'expected '+a+' ≈ '+b);
const rootIndex=[7,8,10,16];
for(const k of [0,1,2,3,7])test('Two actual whole walls independently inclined in profile '+k,()=>{
 const p={...cuffTypeDefaults(k),cuffFillet:0},d=automaticCuffDetails(p),base=cuffProfile(p);
 let count=0;
 for(const dh of [-2,-1,.5,1,2])for(const d2 of [.5,1,2,3,5]){
  const h=d.cuffHoodAngle+dh,s=d.cuffOuterAngle+d2;if(h<0||s<0)continue;
  const q={...p,cuffHoodAngle:h,cuffOuterAngle:s},a={...p,cuffHoodAngle:h};let first,second,mesh;
  try{first=cuffProfile(a);second=cuffProfile(q);mesh=geometry(q);}catch{continue}
  assert.notDeepEqual(first,second);
  // Compare to first-wall-only result: the second wall changes by the
  // same displacement at both faces and the first wall remains untouched.
  const actualKind=k===7?1:k;
  let canonical=k===7?cuffProfile({...p,cuffKind:1}):base,root=canonical[rootIndex[actualKind]][1];
  let cap=actualKind<=1?canonical[5][1]:actualKind===2?canonical[1][1]:canonical[1][1];
  let n=0;
  for(const f of [.15,.28,.44,.60,.77,.89]){
    const z=root+(cap-root)*f,x=hits(first,z),y=hits(second,z);
    if(x.length!==4||y.length!==4)continue;
    const secondLeft=actualKind<=1&&k!==7;
    const i=secondLeft?0:2,j=secondLeft?2:0;
    close(y[i+1]-y[i],x[i+1]-x[i]);close(y[i]-x[i],y[i+1]-x[i+1]);
    close(x[j],y[j]);close(x[j+1],y[j+1]);
    if(Math.abs(y[i]-x[i])>1e-5)n++;
  }
  assert.ok(n>=3,'both faces moved together, other wall unchanged '+k);
  close(mesh.d,p.dia_ext,1e-6);close(mesh.height,p.h,1e-6);
  assert.deepEqual(geometry({...q,cuffOuterAngle:-1}).job,geometry(a).job);
  assert.deepEqual(geometry({...q,cuffHoodAngle:-1,cuffOuterAngle:-1}).job,geometry(p).job);
  assert.deepEqual(readCuffDetails(preset(q).cuff_advanced,k),{cuffHoodAngle:h,cuffOuterAngle:s});
  assert.deepEqual(JSON.parse(/section\s*=\s*(\[[\s\S]*?\]);/.exec(scad(q,mesh.job))[1]),mesh.job.path);
  count++;
 }
 assert.ok(count>=5,'at least five feasible independent settings '+k+' found '+count);
 console.log('feasible paired settings',k,count);
 for(const key of ['cuffHoodAngle','cuffOuterAngle'])assert.throws(()=>geometry({...p,[key]:90}));
});
test('Legacy inward Type1 is migrated on export without losing independent settings',()=>{
 const p=cuffTypeDefaults(1),q=cuffTypeDefaults(7),d=automaticCuffDetails(p);
 assert.equal(preset(q).cuff_type,1);
 assert.equal(preset(q).cuff_mirror,true);
 assert.deepEqual(automaticCuffDetails(p),automaticCuffDetails(q));
 for(const edit of [{},{cuffHoodAngle:d.cuffHoodAngle-.5,cuffOuterAngle:4},{wall:.45,cuffBase:1.75,wall_ring:.72}]){
   assert.deepEqual(geometry({...q,...edit}).job,geometry({...p,...edit,cuffMirror:true}).job);
   assert.deepEqual(geometry({...q,...edit,cuffMirror:true}).job,geometry({...p,...edit}).job);
 }
});
