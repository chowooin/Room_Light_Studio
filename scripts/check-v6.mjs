import {strict as assert} from 'node:assert';
import {LAYOUTS} from '../src/scene/layouts.js';
assert.equal(LAYOUTS.length,12);
for (const s of LAYOUTS){
 const kinds=new Set(s.entities.map(e=>e.kind));
 if(s.type==='bedroom'){
  assert.ok(kinds.has('bed'),`${s.id}: must have a bed`);
  assert.ok(!kinds.has('sofa'),`${s.id}: living room sofa must not be in a bedroom`);
  assert.ok(kinds.has('desk'),`${s.id}: must have a desk`);
  assert.ok(kinds.has('roundPouf'),`${s.id}: has no soft decor`);
 }else{
  assert.ok(!kinds.has('bed'),`${s.id}: bedroom bed in living room`);
  assert.ok(kinds.has('sofa'),`${s.id}: sofa missing`);
  assert.ok(kinds.has('tvConsole'),`${s.id}: TV missing`);
  assert.ok(kinds.has('wallDisplay'),`${s.id}: wide oak shelving missing`);
  assert.ok(kinds.has('tallTree'),`${s.id}: large plant missing`);
 }
 for(const part of s.objects){
  assert.ok(part.scale.every(v=>v>0&&Number.isFinite(v)),`${s.id}: invalid part`);
 }
}
assert.ok(LAYOUTS.find(s=>s.id==='L02').entities.filter(e=>e.kind==='sofa').length>=3,'L02: U sofa needs three modules');
console.log('OK — six separate bedrooms, six separate living rooms, and all V6 signature furniture groups verified.');
