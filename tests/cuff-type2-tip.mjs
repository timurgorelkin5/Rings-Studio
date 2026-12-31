import {test} from 'node:test';
import assert from 'node:assert/strict';
import {geometry,cuffTypeDefaults,cuffProfile,type2UninclinedProfile,automaticCuffDetails} from '../src/geometry/model.ts';
import {type2InnerTipDrop} from '../src/geometry/cuffDetails.ts';
const p=cuffTypeDefaults(2), alt=automaticCuffDetails(p);
test('Type 2 inner cap has a short downward sloping face toward open groove',()=>{
 for(const q of [
   p,
   {...p,wall:.44},
   {...p,id:30.2,dia_ext:38.2,h:5.8,wall:.39,wall_ring:.75,cuffBase:1.35},
   {...p,cuffHoodHeight:alt.cuffHoodHeight*.99},
   {...p,cuffTipFace:alt.cuffTipFace*.9},
   {...p,cuffGrooveDepth:alt.cuffGrooveDepth*.97},
   {...p,cuffHoodHeight:alt.cuffHoodHeight*.99,cuffTipFace:alt.cuffTipFace*.9,cuffGrooveDepth:alt.cuffGrooveDepth*.97}
 ]){
  const sharp=type2UninclinedProfile({...q,cuffFillet:0});
  const actual=cuffProfile({...q,cuffFillet:0});
  assert.equal(sharp.length,12);
  const [a,b]=[sharp[0],sharp[11]], root=sharp[10][1], land=sharp[0][1]-sharp[1][1];
  assert.deepEqual(actual[0],a);assert.deepEqual(actual.at(-1),b);
  const drop=a[1]-b[1],width=b[0]-a[0];
  assert.ok(drop>0 && drop<land);
  assert.ok(Math.abs(drop-type2InnerTipDrop(width,land,a[1]-root))<1e-10);
  const model=geometry(q);
  assert.equal(model.d,q.dia_ext);
  assert.ok(Math.abs(model.height-q.h)<1e-6);
  assert.equal(Math.min(...model.job.path.map(v=>v[0])),q.id/2);
  assert.equal(Math.min(...model.job.path.map(v=>v[1])),0);
  assert.ok(model.area>0);
 }
});
test('Default type 2 0.35 mm lip has 22 degree slope and remains inside the requested envelope',()=>{
 const path=cuffProfile({...p,cuffFillet:0});
 const [a,b]=[path[0],path.at(-1)];
 const angle=Math.atan2(a[1]-b[1],b[0]-a[0])*180/Math.PI;
 assert.ok(Math.abs(angle-22)<1e-8);
 assert.ok(Math.abs(b[0]-a[0]-p.wall)<1e-8);
 assert.ok(Math.abs(Math.max(...path.map(v=>v[1]))-p.h)<1e-8);
});