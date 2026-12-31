import test from 'node:test';
import assert from 'node:assert/strict';
import {defaults,cuffTypeDefaults,cuffProfile,geometry} from '../src/geometry/model.ts';
import {GOST_SPECIAL_REFERENCES,SPECIAL_CUFF_SIZES,specialCuffPresetParams} from '../src/geometry/gostSpecialSeals.ts';
test('reference catalog retains source-only entries, unique IDs, separate material warning',()=>{
  const keys=GOST_SPECIAL_REFERENCES.map(r=>r.key);
  assert.equal(new Set(keys).size,keys.length);
  assert.equal(GOST_SPECIAL_REFERENCES.filter(r=>r.params).length,16);
  for(const key of ['wiper-3','wiper-4','rotary-1','rotary-2','tu-nr','tu-r','tu-ur','chevron-pack']){
    const ref=GOST_SPECIAL_REFERENCES.find(r=>r.key===key);
    assert.ok(ref?.source.startsWith('https://'));
    assert.equal(ref.params,undefined);
  }
  for(const ref of GOST_SPECIAL_REFERENCES.filter(r=>r.params))assert.match(ref.note,/TPU/);
});
test('all documented geometry presets render via user geometry entry point and preserve envelope on mirroring',()=>{
  const eps=1e-5;
  for(const ref of GOST_SPECIAL_REFERENCES.filter(r=>r.params)){
    const p={...defaults,...ref.params};
    const s=SPECIAL_CUFF_SIZES[p.cuffKind][p.cuffGostSize];
    assert.deepEqual(specialCuffPresetParams(p.cuffKind,p.cuffGostSize),ref.params);
    assert.equal(cuffTypeDefaults(p.cuffKind).cuffKind,p.cuffKind);
    const a=geometry(p).job.path;
    const b=cuffProfile({...p,cuffMirror:true});
    assert.equal(a.length,b.length,ref.key);
    assert.ok(Math.abs(Math.min(...a.map(v=>v[0]))*2-s.id)<eps,ref.key+' bore');
    assert.ok(Math.abs(Math.max(...a.map(v=>v[0]))*2-s.dia_ext)<eps,ref.key+' outer');
    assert.ok(Math.abs(Math.max(...a.map(v=>v[1]))-s.h)<eps,ref.key+' height');
    for(let i=0;i<a.length;i++){
      assert.ok(Math.abs(a[i][0]+b[a.length-1-i][0]-(p.id+p.dia_ext)/2)<eps,ref.key);
      assert.ok(Math.abs(a[i][1]-b[a.length-1-i][1])<eps,ref.key);
    }
    assert.throws(()=>geometry({...p,dia_ext:p.id}));
  }
});
test('changing supported dimensions produces a changed section',()=>{
  for(const [kind,key,delta] of [[12,'wall',.1],[12,'cuffBase',.1],[13,'wall_ring',.1],[14,'cuffBase',.1],[15,'wall_ring',.1],[16,'cuffFillet',.1]]){
    const p=cuffTypeDefaults(kind);
    assert.notDeepEqual(cuffProfile(p),cuffProfile({...p,[key]:p[key]+delta}));
  }
});


