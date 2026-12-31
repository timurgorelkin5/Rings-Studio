import test from 'node:test';
import assert from 'node:assert/strict';
import {geometry,cuffTypeDefaults,automaticCuffDetails,defaults} from '../src/geometry/model.ts';
import {normalizeCuffProfile,migrateMirrorPreferences} from '../src/geometry/cuffMigration.ts';
import {preset,scad} from '../src/export/files.ts';
import {readFileSync} from 'node:fs';
test('Legacy seventh index migrates to Type 1 with inverted reflection and exactly preserved contour',()=>{
  const base=cuffTypeDefaults(1),d=automaticCuffDetails(base);
  for(const mirror of [false,true]) for(const edit of [{},{cuffHoodAngle:d.cuffHoodAngle-.5,cuffOuterAngle:4},{wall:.45,cuffBase:1.75,wall_ring:.72}]){
    const legacy={...base,...edit,cuffKind:7,cuffMirror:mirror},normalized=normalizeCuffProfile(legacy);
    assert.deepEqual(normalized,{...base,...edit,cuffKind:1,cuffMirror:!mirror});
    assert.deepEqual(geometry(normalized).job,geometry(legacy).job);
    assert.equal(preset(legacy).cuff_type,1);
    assert.equal(preset(legacy).cuff_mirror??false,!mirror);
    assert.deepEqual(preset(legacy),preset(normalized));
    assert.deepEqual(scad(legacy,geometry(legacy).job),scad(normalized,geometry(normalized).job));
    assert.equal(normalizeCuffProfile(normalized),normalized);
  }
  assert.throws(()=>normalizeCuffProfile({...base,cuffKind:7,cuffMirror:'yes'}));
  for(let k=0;k<7;k++){const p=cuffTypeDefaults(k);assert.equal(normalizeCuffProfile(p),p)}
  assert.equal(normalizeCuffProfile(defaults),defaults);
});
test('Stored orientations preserve Type1 preference and migrate latest legacy inward use',()=>{
 const old=[false,true,false,true,false,true,false,false];
 assert.deepEqual(migrateMirrorPreferences(old,[{cuff:true,cuffKind:1}]),old.slice(0,7));
 assert.equal(migrateMirrorPreferences(old,[{cuff:true,cuffKind:7}])[1],true);
 assert.equal(migrateMirrorPreferences([...old.slice(0,7),true],[{cuff:true,cuffKind:7}])[1],false);
 assert.deepEqual(migrateMirrorPreferences(old,[]),old.slice(0,7));
 assert.deepEqual(migrateMirrorPreferences(null,null),Array(7).fill(false));
});
test('Picker declares only seven labels, retaining original Type 1',()=>{
 const s=readFileSync(new URL('../src/ui/Inspector.tsx',import.meta.url),'utf8');
 const m=s.match(/export const cuffProfiles = \[([^\]]+)\]/);
 assert.equal(m[1].split(',').length,7);
 assert.match(m[1],/"Тип 1"/);assert.doesNotMatch(m[1],/Тип 1 внутрь/);
});