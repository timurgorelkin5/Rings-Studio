import test from 'node:test';
import assert from 'node:assert/strict';
import {geometry,cuffTypeDefaults,cuffProfile,type2UninclinedProfile,automaticCuffDetails,fallback} from '../src/geometry/model.ts';
import {preset,scad} from '../src/export/files.ts';
import {readCuffDetails} from '../src/geometry/cuffDetails.ts';
const cases=[
 {k:0,key:'cuffHoodAngle',outer:'right',knee:3,land:4,root:7,tip:[4,5,6],heel:2,innerTip:6},
 {k:1,key:'cuffHoodAngle',outer:'right',knee:3,land:4,root:7,tip:[4,5,6],heel:2,innerTip:6},
 {k:2,key:'cuffHoodAngle',outer:'left',knee:2,land:1,root:10,tip:[0,1,11],heel:3,innerTip:11},
 {k:2,key:'cuffOuterAngle',outer:'right',knee:5,land:6,root:9,tip:[6,7,8],heel:4,innerTip:8},
 {k:3,key:'cuffHoodAngle',outer:'left',knee:2,land:1,root:16,tip:[0,1,17],heel:3,innerTip:17},
 {k:3,key:'cuffOuterAngle',outer:'right',knee:9,land:10,root:13,tip:[10,11,12],heel:8,innerTip:12},
];
function radialSlice(path,z){const hits=[];for(let i=0;i<path.length;i++){const [x0,z0]=path[i],[x1,z1]=path[(i+1)%path.length];if((z0>z)!==(z1>z))hits.push(x0+(x1-x0)*(z-z0)/(z1-z0));}return hits.sort((a,b)=>a-b);}
function pair(path,z,side){const p=radialSlice(path,z);assert.ok(p.length>=4,'two separate flanks at '+z);return side==='left'?p.slice(0,2):p.slice(-2);}
const close=(a,b,tol=1e-8)=>assert.ok(Math.abs(a-b)<tol,'expected '+a+' ≈ '+b);
const has=(path,[r,z])=>path.some(([x,y])=>Math.abs(x-r)<1e-8&&Math.abs(y-z)<1e-8);
const fromPreset=data=>({...cuffTypeDefaults(data.cuff_type??0),id:data.dia_int,dia_ext:data.dia_ext,h:data.height,wall:data.wall,wall_ring:data.wall_ring,
 ...((data.cuff_type??0)>0?{cuffBase:data.cuff_base,cuffFillet:data.cuff_fillet}:{lip_start:data.lip_start}),nx:data.nx,ny:data.ny,gap:data.gap,cuffMirror:data.cuff_mirror===true,...readCuffDetails(data.cuff_advanced,data.cuff_type??0)});
function checkShift(c,p,q,base,after){
 const root=base[c.root][1],anchor=Math.min(base[c.land][1],base[c.innerTip][1]),kz=base[c.knee][1],tipZ=base[c.land][1],tipX=base[c.land][0],side=c.outer;
 assert.ok(anchor>root+.02);
 let nonzero=0;
 for(const f of [.003,.08,.23,.47,.71,.88,.97]){
   const z=root+(anchor-root)*f,b=pair(base,z,side),a=pair(after,z,side);
   const d0=a[0]-b[0],d1=a[1]-b[1];
   close(d0,d1,2e-8);close(a[1]-a[0],b[1]-b[0],2e-8);
   if(Math.abs(d0)>.00001&&Math.abs(d1)>.00001)nonzero++;
 }
 assert.ok(nonzero>=5,'both faces actually moved together');
 for(const i of c.tip)assert.ok(has(after,base[i]),'exact tip landmark retained');
 const bottom=base.filter(v=>v[1]===0);
 for(const v of bottom)assert.ok(has(after,v),'heel vertices unchanged');
 assert.ok(has(after,base[c.heel]),'heel transition anchor unchanged');
  const basis=c.k<=2?root:kz;
 const kneeTarget=tipX+(side==='left'?1:-1)*(tipZ-basis)*Math.tan(q[c.key]*Math.PI/180);
 if(c.k<=2)assert.ok(has(after,base[c.knee]),'lower heel corner retained exactly');
 assert.ok(has(after,[kneeTarget,basis]),'actual inclining flank reaches the exact requested angle');
 const g=geometry(q);
 close(g.d,p.dia_ext,1e-6);close(g.height,p.h,1e-6);close(Math.min(...g.job.path.map(v=>v[0])),p.id/2,1e-6);assert.ok(g.area>0);
 const mirror=geometry({...q,cuffMirror:true}),center=(p.id+p.dia_ext)/2;
 assert.equal(mirror.job.path.length,g.job.path.length);
 for(let i=0;i<g.job.path.length;i++){let [r,z]=g.job.path[i],v=mirror.job.path[g.job.path.length-1-i];close(v[0],center-r,1.1e-6);close(v[1],z,1e-7);}
 assert.ok(mirror.area>0);close(mirror.d,p.dia_ext,1e-6);close(mirror.height,p.h,1e-6);
 assert.deepEqual(geometry(fromPreset(preset(q))).job,g.job);
 assert.deepEqual(JSON.parse(/section\s*=\s*(\[[\s\S]*?\]);/.exec(scad(q,g.job))[1]),g.job.path);
}
for(const c of cases){
 test('Type '+c.k+' '+c.key+': scan feasible inclinations both ways, both flanks keep thickness at every section',()=>{
  const p={...cuffTypeDefaults(c.k),cuffFillet:0},base=c.k===2?type2UninclinedProfile(p):cuffProfile(p),auto=automaticCuffDetails(p)[c.key];
  const old=c.k===2?Math.atan2(base[2][0]-base[1][0],base[1][1]-base[2][1])*180/Math.PI:undefined;let up=0,down=0,rejected=0;
  for(const delta of [-15,-10,-6,-4,-2,-1,-.5,-.25,.25,.5,1,2,4,6,10,15]){
   const v=auto+delta;if(v<0)continue;const q={...p,...(c.k===2&&c.key==='cuffOuterAngle'?{cuffHoodAngle:old}:{}),[c.key]:v};let after;
   try{after=cuffProfile(q);geometry(q);}catch{rejected++;continue;}
   checkShift(c,p,q,base,after);if(delta>0)up++;else down++;
  }
  assert.ok(up>=2&&down>=2,'not a one-sided or inert control: '+up+'/'+down);
  for(const v of [-10,89,90,Infinity])assert.throws(()=>geometry({...p,[c.key]:v}));
  assert.deepEqual(geometry({...p,[c.key]:-1}).job,geometry(p).job);
  console.log('measured angle scan',c.k,c.key,up,'up',down,'down',rejected,'impossible');
 });
 test('Type '+c.k+' '+c.key+': rounded edited section stays manifold and actual manual dimensions preserved',()=>{
   let p=cuffTypeDefaults(c.k),auto=automaticCuffDetails(p);
   if(c.k===0)p={...p,cuffTipWidth:auto.cuffTipWidth*.95};
   else if(c.key==='cuffOuterAngle')p={...p,[c.k===2?'cuffSupportRoot':'cuffOuterRoot']:auto[c.k===2?'cuffSupportRoot':'cuffOuterRoot']*.95};
   else p={...p,cuffRootWidth:auto.cuffRootWidth*.95};
   const q={...p,[c.key]:auto[c.key]*.96};
   for(const pp of [q,{...q,cuffMirror:true}]){
     const m=geometry(pp),mesh=fallback(m.job),edges=new Map();
     assert.ok(m.area>0&&mesh.volume>0);
     for(const f of mesh.faces)for(let i=0;i<3;i++){const x=f[i],y=f[(i+1)%3],id=Math.min(x,y)*mesh.vertices.length+Math.max(x,y),pair=edges.get(id)??[0,0];pair[x<y?0:1]++;edges.set(id,pair);}
     for(const pair of edges.values())assert.deepEqual(pair,[1,1]);
     assert.equal(mesh.vertices.length-edges.size+mesh.faces.length,0);
     assert.deepEqual(geometry(fromPreset(preset(pp))).job,m.job);
   }
 });
}
test('Type2 end-face bevel and full hood inclination remain independent',()=>{
 const p={...cuffTypeDefaults(2),cuffFillet:0,cuffInnerBevelAngle:45},base=type2UninclinedProfile(p),c=cases[2];
 const a=automaticCuffDetails(p),q={...p,cuffHoodAngle:a.cuffHoodAngle+1},after=cuffProfile(q);
 checkShift(c,p,q,base,after);
 assert.ok(has(after,base[0])&&has(after,base[11]));
 const steep={...p,cuffHoodAngle:89};assert.throws(()=>geometry(steep));
});