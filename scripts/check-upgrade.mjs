import {strict as assert} from 'node:assert';
import {LAYOUTS,getLayout} from '../src/scene/layouts.js';
import {buildEditedScene} from '../src/editor/transforms.js';

const expected={B01:'ss',B02:'double',B03:'double',B04:'ss',B05:'double',B06:'ss'};
for(const s of LAYOUTS){
  assert.ok(s.entities.length >= 6,`${s.id}: missing furniture groups`);
  const unique=new Set(s.entities.map(e=>e.id));
  assert.equal(unique.size,s.entities.length,`${s.id}: duplicated IDs`);
  for(const e of s.entities){
    const members=s.objects.filter(o=>o.entityId===e.id);
    assert.ok(members.length>0,`${s.id}/${e.id}: empty editable group`);
  }
  const primary=s.footprints;
  for(const f of primary){
    // 러그는 다른 가구 아래에 배치하고 연결 부품은 서로 맞닿도록 구성
    assert.ok(f.w>0&&f.d>0,`${s.id}: invalid furniture footprint`);
    const lim=s.room.w/2+.15, zlim=s.room.d/2+.15;
    assert.ok(f.x-f.w/2>=-lim && f.x+f.w/2<=lim && f.z-f.d/2>=-zlim && f.z+f.d/2<=zlim,`${s.id}: furniture extends outside room ${f.name}`);
  }
  if(s.type==='bedroom'){
    const bed=s.entities.find(e=>e.kind==='bed');
    assert.ok(bed,`${s.id}: bed missing`);
    assert.equal(s.bed,expected[s.id]==='ss'?'슈퍼싱글':'더블');
    const main=s.entities.filter(e=>e.kind==='shelf');
    assert.ok(main.length>0 || s.entities.some(e=>e.kind==='wallDisplay'),`${s.id}: wall storage missing`);
  }else{
    const sky=s.objects.find(o=>o.mat===8);
    assert.ok(sky?.scale[0]>=8.5,`${s.id}: panoramic window missing`);
    const tv=s.footprints.find(f=>f.name==='TV');
    assert.ok(tv?.d>=3.5,`${s.id}: TV not enlarged`);
    assert.ok(s.entities.filter(e=>['plant','tallTree'].includes(e.kind)).length>=2,`${s.id}: not enough green decor`);
  }
  // 부품이 늘어난 모델에도 기존 V5.1 가구 편집 설정 적용
  const e=s.entities.find(e=>e.kind==='sofa'||e.kind==='shelf'||e.kind==='bed');
  assert.ok(e);
  const next=buildEditedScene(s,{[e.id]:{x:e.x+.10,rotation:10,sx:1.06}});
  assert.ok(next.objects.every(o=>o.scale.every(v=>Number.isFinite(v)&&v>0)));
}
assert.ok(getLayout('L02').entities.filter(e=>e.kind==='sofa').length>=3,'U sofa needs 3 modular segments');
console.log('OK — V6 Scandinavian interior groups, distinct bedrooms/living rooms, large windows and editor transforms verified.');
