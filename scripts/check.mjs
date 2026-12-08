import {LAYOUTS} from '../src/scene/layouts.js';
import {strict as assert} from 'node:assert';
assert.equal(LAYOUTS.length,12);
assert.equal(LAYOUTS.filter(x=>x.type==='bedroom').length,6);
assert.equal(LAYOUTS.filter(x=>x.type==='living').length,6);
for(const scene of LAYOUTS){
 assert.ok(scene.objects.length>150,`${scene.id}: too few components ${scene.objects.length}`);
 assert.ok(scene.room.w>0&&scene.room.d>0);
 for(const o of scene.objects){
  assert.ok(['cube','round','sphere','cylinder','leaf'].includes(o.mesh),`${scene.id}: unknown mesh`);
  assert.ok([...o.position,...o.scale].every(Number.isFinite),`${scene.id}: invalid geometry`);
  assert.ok(o.scale.every(n=>n>0),`${scene.id}: invalid scale`);
  assert.ok(/^#[0-9a-fA-F]{6}$/.test(o.color),`${scene.id}: invalid color: ${o.color}`);
 }
 // 동서남북 바닥 경계를 직사각형으로 구성
 for(const f of scene.footprints){
   assert.ok(Math.abs(f.x)<scene.room.w/2+.1&&Math.abs(f.z)<scene.room.d/2+.1,`${scene.id}: footprint center out of bounds ${f.name}`);
 }
 // 오른쪽 아래 입구 영역 확보: x는 W-1.4~W, z는 D-1.38~D
 if(scene.type==='bedroom'){
  const X=scene.room.w/2,Z=scene.room.d/2;
  for(const f of scene.footprints){
   const xOverlap=Math.min(f.x+f.w/2,X)-Math.max(f.x-f.w/2,X-1.4);
   const zOverlap=Math.min(f.z+f.d/2,Z)-Math.max(f.z-f.d/2,Z-1.38);
   assert.ok(!(xOverlap>.10&&zOverlap>.10),`${scene.id}: door arc blocked by ${f.name}`);
  }
 }
 // 의도하지 않은 대형 가구 충돌 검사, L자 소파의 두 부품은 맞닿을 수 있음
 for(let i=0;i<scene.footprints.length;i++)for(let j=i+1;j<scene.footprints.length;j++){
  const a=scene.footprints[i],b=scene.footprints[j];
  if(a.group&&b.group&&a.group===b.group)continue;
  const xx=Math.min(a.x+a.w/2,b.x+b.w/2)-Math.max(a.x-a.w/2,b.x-b.w/2);
  const zz=Math.min(a.z+a.d/2,b.z+b.d/2)-Math.max(a.z-a.d/2,b.z-b.d/2);
  assert.ok(!(xx>.18&&zz>.18),`${scene.id}: furniture collision ${a.name} / ${b.name}`);
 }
 console.log(`${scene.id} ${scene.name}: ${scene.objects.length} draw parts, ${scene.footprints.length} primary furniture footprints`);
}
console.log('OK — 12 scenes, geometry, bed types, door clearance checks passed.');
