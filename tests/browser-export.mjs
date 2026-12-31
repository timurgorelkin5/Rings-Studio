import test from 'node:test';
import assert from 'node:assert/strict';
import {geometry,cuffTypeDefaults,defaults,type2HoodAngleRange} from '../src/geometry/model.ts';
import {browserMesh,browserExport} from '../src/export/browserMesh.ts';
test('Offline browser writer exports every ring/cuff shape and reflected cuff shape',async()=>{
 const profiles=[...Array.from({length:5},(_,shape)=>({...defaults,shape})),...Array.from({length:7},(_,k)=>cuffTypeDefaults(k)),...Array.from({length:7},(_,k)=>({...cuffTypeDefaults(k),cuffMirror:true}))];
 const p=cuffTypeDefaults(2),r=type2HoodAngleRange(p);
 for(const angle of [r.min,r.max])profiles.push({...p,cuffHoodAngle:angle},{...p,cuffHoodAngle:angle,cuffMirror:true});
 for(const p of profiles) {
  const job=geometry({...p,nx:2,ny:1,segments:64}).job,mesh=browserMesh(job),stl=await browserExport(job,'stl').arrayBuffer(),obj=await browserExport(job,'obj').text(),view=new DataView(stl);
  assert.ok(mesh.volume>0);const n=view.getUint32(80,true);assert.equal(n,mesh.faces.length*2);assert.equal(stl.byteLength,84+50*n);
  const verts=[],faces=[];
  for(const s of obj.trim().split('\n')){const [k,...a]=s.split(' ');if(k==='v')verts.push(a.map(Number));if(k==='f')faces.push(a.map(i=>verts[Number(i)-1]));}
  assert.equal(verts.length,mesh.vertices.length*2);assert.equal(faces.length,n);
  for(let i=0;i<n;i++)for(let j=0;j<3;j++)for(let k=0;k<3;k++)assert.equal(view.getFloat32(84+50*i+12+12*j+4*k,true),faces[i][j][k]);
  assert.throws(()=>browserMesh({...job,path:job.path.slice().reverse()}));
 }
});
