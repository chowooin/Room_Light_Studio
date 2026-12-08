import {strict as assert} from 'node:assert';
import {LAYOUTS} from '../src/scene/layouts.js';
import {makeSlots,slotAllows} from '../src/lighting/slots.js';
import {buildLighting,SELECTED} from '../src/lighting/simulator.js';
import {LightingUI} from '../src/lighting/ui.js';
const cats=['table','floor','desk','wall'];
const allChoices=Object.values(SELECTED).flat();
assert.equal(allChoices.length,32,'32 candidate lamp models');
assert.equal(new Set(allChoices).size,32,'no duplicate models');
const indexed=new Map(LAYOUTS.map(scene=>[scene.id,scene]));
const devices=[];
for(const scene of LAYOUTS){
 const slots=makeSlots(scene,{}),counts=Object.fromEntries(cats.map(c=>[c,slots.filter(s=>slotAllows(s,c)).length]));
 assert.ok(counts.table>=2,`${scene.id}: too few table locations`);
 assert.ok(counts.floor>=2,`${scene.id}: too few floor locations`);
 assert.ok(counts.wall>=1,`${scene.id}: no wall installation`);
 if(scene.type==='bedroom')assert.ok(counts.desk>=2,`${scene.id}: no desk slots`);
 assert.equal(new Set(slots.map(s=>s.id)).size,slots.length,`${scene.id}: slot IDs duplicate`);
 // 기존 가구 장면에는 설치된 조명기구가 없는지 확인
 assert.ok(!scene.entities.some(e=>e.kind==='lampFloor'),`${scene.id}: installed decorative floor lamp still exists`);
 for(const [cat,ids] of Object.entries(SELECTED)){
  const target=slots.find(s=>slotAllows(s,cat));if(!target)continue;
  for(const id of ids){
   const d={id:`test-${id}`,slotId:target.id,category:cat,designId:id,on:true,color:'warm',intensity:70,spread:38,tilt:20,yaw:0,wallMode:'both'};
   const result=buildLighting(scene,{},[d]);
   assert.ok(result.objects.length>0&&result.emitters.length>0,`${scene.id}/${id}: geometry or emitters missing`);
   for(const o of result.objects)assert.ok([...o.position,...o.scale].every(Number.isFinite),`${scene.id}/${id}: nonfinite geom`);
   for(const e of result.emitters)assert.ok([...e.position,...e.direction,e.intensity,e.range].every(Number.isFinite),`${scene.id}/${id}: invalid light`);
   const off=buildLighting(scene,{},[{...d,on:false}]);
   assert.equal(off.emitters.length,0,`${scene.id}/${id}: off still emits`);
   assert.equal(off.objects.length,result.objects.length,`${scene.id}/${id}: off erased model`);
  }
 }
 console.log(scene.id,'locations',counts);
}
// UI 검증: 설치, 색상, 밝기, 디자인 변경, A/B 복원 및 공간별 설정 분리
const mockStorage={store:{},getItem(k){return this.store[k]||null},setItem(k,v){this.store[k]=v}};
globalThis.localStorage=mockStorage;
const root={innerHTML:'',addEventListener(){}};
let changes=0;
const ui=new LightingUI({root,getScene:id=>indexed.get(id),getPatches:()=>({}),onChange:()=>changes++});
ui.action('add');assert.equal(ui.step,'slot');
const slot=ui.slots().find(s=>slotAllows(s,'table'));
ui.action('slot',{slot:slot.id});
if(ui.step==='category')ui.action('category',{category:'table'});
assert.equal(ui.step,'design');
ui.action('create',{design:SELECTED.table[0]});
assert.equal(ui.devices().length,1);
ui.action('quick',{key:'color',val:'cool'});
ui.action('redesign');ui.action('replace',{design:SELECTED.table[1]});
assert.equal(ui.devices()[0].designId,SELECTED.table[1]);
assert.equal(ui.devices()[0].color,'cool');
ui.action('snapshot',{side:'A'});
ui.action('toggle',{id:ui.devices()[0].id});ui.action('snapshot',{side:'B'});
ui.action('apply',{side:'A'});assert.equal(ui.devices()[0].on,true);
ui.action('apply',{side:'B'});assert.equal(ui.devices()[0].on,false);
ui.setRoom('L01');assert.equal(ui.devices().length,0);
ui.setRoom('B01');assert.equal(ui.devices().length,1);
assert.ok(changes>4);
assert.ok(root.innerHTML.includes('LIGHTING CONTROL'));
console.log('OK — 12 rooms, 32 lamps, off/on emitter tests, installation slots, state, A/B snapshots and room isolation');
