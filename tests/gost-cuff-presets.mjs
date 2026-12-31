import test from 'node:test';
import assert from 'node:assert/strict';
import {GOST_CUFF_PRESETS,gostCuffPresetParams,gostCuffPresets} from '../src/geometry/gostCuffs.ts';
import {cuffTypeDefaults,cuffProfile,automaticCuffDetails,geometry} from '../src/geometry/model.ts';
import {browserMesh,browserExport} from '../src/export/browserMesh.ts';
import {assertBedFits} from '../src/geometry/bedLimits.ts';
import {scad} from '../src/export/files.ts';
const close=(a,b,tol=1e-6)=>assert.ok(Math.abs(a-b)<tol,'expected '+a+' = '+b);
const rowParams=r=>({...cuffTypeDefaults(r.kind),...gostCuffPresetParams(r.kind,r.index)});
const hits=(p,z)=>p.flatMap(([x,y],i)=>{const [u,v]=p[(i+1)%p.length];return (y>z)===(v>z)?[]:[x+(u-x)*(z-y)/(v-y)]}).sort((x,y)=>x-y);

test('Selected table rows map nominal mating sizes to actual free-standing envelope',()=>{
  assert.equal(GOST_CUFF_PRESETS.length,59);
  for(const [kind,count,expected] of [
    [8,18,[4,12,2.5,13.5,6]], [9,8,[4,12,2.8,13.2,5]],
    [10,12,[6,14,4.8,15.2,4]], [11,21,[5,null,4,14,4]]
  ]){
    const rows=gostCuffPresets(kind);
    assert.equal(rows.length,count);
    assert.deepEqual([rows[0].nominalId,rows[0].nominalOd,rows[0].id,rows[0].od,rows[0].h],expected);
  }
  assert.equal(gostCuffPresets(9)[1].nominalOd,null);
  assert.throws(()=>gostCuffPresetParams(8,999));
});

test('All 59 reference sizes produce physical envelope and closed web STL/OBJ mesh in both radial orientations',async()=>{
  for(const r of GOST_CUFF_PRESETS){
    const p=rowParams(r);
    const original=geometry(p),mirror=geometry({...p,cuffMirror:true});
    for(const [q,model] of [[p,original],[{...p,cuffMirror:true},mirror]]){
      close(2*Math.min(...model.job.path.map(v=>v[0])),r.id);
      close(model.d,r.od);close(model.height,r.h);assert.ok(model.area>0);
      assertBedFits(model,[256,256,256],'A1');assertBedFits(model,[340,320,340],'H2S');
      const mesh=browserMesh(model.job);
      assert.ok(mesh.volume>0);
      const stl=await browserExport(model.job,'stl').arrayBuffer();
      assert.equal(new DataView(stl).getUint32(80,true),mesh.faces.length);
      const obj=await browserExport(model.job,'obj').text();
      assert.equal(obj.match(/^f /gm).length,mesh.faces.length);
      const section=JSON.parse(/section\s*=\s*(\[[\s\S]*?\]);/.exec(scad(q,model.job))[1]);
      assert.deepEqual(section,model.job.path);
    }
    const reflected=original.job.path.map(([x,z])=>[+( (p.id+p.dia_ext)/2-x ).toFixed(6),z]).reverse();
    assert.deepEqual(mirror.job.path,reflected);
  }
});
for(const k of [8,9,10,11])test('Independent angle edits move the corresponding two faces together in reference profile '+k,()=>{
  const p={...cuffTypeDefaults(k),cuffFillet:0,cuffRootRadius:0,cuffHeelRadius:0,cuffTipRadius:0,cuffOuterTipRadius:0};
  const d=automaticCuffDetails(p),orig=cuffProfile(p);
  assert.ok(d.cuffHoodAngle>0&&d.cuffOuterAngle>0);
  const top=Math.min(d.cuffHoodHeight-d.cuffTipFace,p.h-d.cuffOuterFace),floor=p.h-d.cuffGrooveDepth;
  let cases=0;
  for(const dl of [-3,-2,-1,.3,.5])for(const dr of [-3,-2,-1,.3,.5]){
    const a=d.cuffHoodAngle+dl,b=d.cuffOuterAngle+dr;
    if(a<0||b<0)continue;
    let left,both;
    try{left=cuffProfile({...p,cuffHoodAngle:a});both=cuffProfile({...p,cuffHoodAngle:a,cuffOuterAngle:b})}catch{continue}
    const model=geometry({...p,cuffHoodAngle:a,cuffOuterAngle:b});
    for(const f of [.2,.4,.6,.8]){
      const z=floor+(top-floor)*f,old=hits(orig,z),l=hits(left,z),r=hits(both,z);
      assert.equal(old.length,4);assert.equal(l.length,4);assert.equal(r.length,4);
      close(old[1]-old[0],l[1]-l[0]);close(old[2],l[2]);close(old[3],l[3]);
      close(l[1],r[1]);close(l[0],r[0]);close(l[3]-l[2],r[3]-r[2]);
    }
    close(model.d,p.dia_ext);close(model.height,p.h);cases++;
  }
  assert.ok(cases>=3,'valid combinations '+cases);
  assert.throws(()=>geometry({...p,cuffHoodAngle:85}));
  assert.throws(()=>geometry({...p,cuffOuterAngle:85}));
  console.log('Valid angle combinations',k,cases);
});
test('Custom dimensions remain editable, invalid profile and array dimensions rejected',()=>{
  for(const k of [8,9,10,11]){
    const p=cuffTypeDefaults(k);const model=geometry({...p,dia_ext:p.dia_ext+2,h:p.h+1});
    close(model.d,p.dia_ext+2);close(model.height,p.h+1);
    assert.throws(()=>geometry({...p,wall:99}));
    assert.throws(()=>geometry({...p,cuffGostSize:999}));
    const large=geometry({...p,nx:8,ny:8,gap:100});
    assert.throws(()=>assertBedFits(large,[256,256,256],'A1'));
    assert.throws(()=>assertBedFits(large,[340,320,340],'H2S'));
  }
});
