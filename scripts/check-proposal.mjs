// V7.2 조명을 변경하지 않고 나머지 제안서 요구사항이 작동하는지 확인
import {strict as assert} from 'node:assert';
import {LAYOUTS,getLayout} from '../src/scene/layouts.js';
import {makeSlots,slotAllows} from '../src/lighting/slots.js';
import {buildLighting,wallModesFor,SELECTED} from '../src/lighting/simulator.js';
import {LightingUI} from '../src/lighting/ui.js';

for(const room of LAYOUTS){
 const original=makeSlots(room,{});
 const wall=original.filter(s=>slotAllows(s,'wall'));
 const desk=original.filter(s=>slotAllows(s,'desk'));
 assert.ok(wall.length>=2,`${room.id}: wall lamp needs at least 2 selectable positions`);
 assert.ok(desk.length>=2,`${room.id}: desk light needs at least 2 positions including living reading tables`);
 assert.equal(new Set(original.map(s=>s.id)).size,original.length,room.id+': duplicate slots');
 for(const slot of original.filter(s=>s.id.startsWith('wall-rear'))){
   const win=room.type==='bedroom'?5.2:8.6;
   assert.ok(Math.abs(slot.x)>win/2+.10,room.id+': wall sconce overlaps glass');
   assert.ok(slot.z< -room.room.d/2+.50,room.id+': rear wall mount is not on rear wall');
 }
 if(room.type==='living'){
  const surface=original.find(s=>slotAllows(s,'desk')&&slotAllows(s,'table'));
  assert.ok(surface?.anchorId?.startsWith('sideTable'),room.id+': missing living-room side table reading task light');
  const demo={id:'reading',category:'desk',designId:'d03',slotId:surface.id,on:true,intensity:65,color:'warm',yaw:0,tilt:22,spread:42,wallMode:'both'};
  const result=buildLighting(room,{},[demo]);
  assert.ok(result.objects.length&&result.emitters.length,room.id+': reading task lamp missing geometry/emitter');
 }
 // 가구 설정이 그대로이거나 정규화된 경우 저장된 설치 위치가 누락되지 않는지 확인
 const anchor=room.entities.find(e=>e.kind==='bed'||e.kind==='sofa');
 const noop=makeSlots(room,{[anchor.id]:{x:anchor.x,z:anchor.z,rotation:0,sx:1,sy:1,sz:1,visible:true}});
 assert.deepEqual(noop.map(s=>s.id),original.map(s=>s.id),room.id+': noop patch changed slot IDs');
}
const living=getLayout('L01');
const starting=makeSlots(living);
const side=living.entities.find(e=>e.kind==='sideTable');
const sideSlot=starting.find(s=>s.anchorId===side.id);
const translated=makeSlots(living,{[side.id]:{x:side.x+.3,z:side.z+.1}}).find(s=>s.id===sideSlot.id);
assert.ok(translated,'moving an unobstructed reading table must preserve its lamp slot');
assert.ok(Math.abs(translated.x-sideSlot.x-.3)<1e-7,'reading slot did not follow table in x');
assert.ok(Math.abs(translated.z-sideSlot.z-.1)<1e-7,'reading slot did not follow table in z');
const floor=starting.find(s=>s.category==='floor');
const sofa=living.entities.find(e=>e.kind==='sofa');
const nowBlocked=makeSlots(living,{[sofa.id]:{x:floor.x,z:floor.z}});
assert.ok(!nowBlocked.find(s=>s.id===floor.id),'floor lamp remains available inside moved sofa');
// 막힌 설치 위치에 저장된 조명이 장애물 내부에서 발광하거나 표시되지 않는지 확인
const occupied=buildLighting(living,{[sofa.id]:{x:floor.x,z:floor.z}},[
 {id:'blocked',slotId:floor.id,category:'floor',designId:'f01',on:true,color:'warm',intensity:65}
]);
assert.equal(occupied.emitters.length,0,'blocked lamp still contributes light');

const bedroom=getLayout('B01');
const back=makeSlots(bedroom).find(s=>s.id==='wall-rear-right');
assert.ok(back,'bedroom missing rear-right solid wall mounting');
const wardrobe=bedroom.entities.find(e=>e.kind==='wardrobe');
const blockedWall=makeSlots(bedroom,{[wardrobe.id]:{x:back.x,z:back.z}});
assert.ok(!blockedWall.find(s=>s.id===back.id),'rear-right lamp not blocked by repositioned tall wardrobe');
assert.ok(wallModesFor('w01').includes('up')&&wallModesFor('w01').includes('down')&&wallModesFor('w01').includes('both'));
for(const w of SELECTED.wall.filter(id=>id!=='w01'))assert.deepEqual(wallModesFor(w),[],`${w}: fixed lamp falsely claims adjustable wall directions`);
const fixed=makeSlots(bedroom).find(s=>s.category==='wall');
const device={id:'wall-test',slotId:fixed.id,category:'wall',designId:'w01',on:true,color:'warm',intensity:65,yaw:0,tilt:22,spread:42};
const up=buildLighting(bedroom,{},[{...device,wallMode:'up'}]).emitters;
const down=buildLighting(bedroom,{},[{...device,wallMode:'down'}]).emitters;
const both=buildLighting(bedroom,{},[{...device,wallMode:'both'}]).emitters;
assert.equal(up.length,1);assert.equal(down.length,1);assert.equal(both.length,2);
assert.ok(up[0].direction[1]>.5 && down[0].direction[1]<-.5,'up/down do not change actual light vectors');

// 기존 조명 JSON 형식과 A/B 스냅샷 지원 유지
// 공용 거실 독서용 설치 위치에 조명 두 개가 중복 배치되지 않는지 확인
globalThis.localStorage={getItem:()=>null,setItem:()=>{}};
const root={innerHTML:'',addEventListener(){}};
const ui=new LightingUI({root,getScene:getLayout,getPatches:()=>({}),onChange:()=>{}});
ui.setRoom('L01');ui.action('add');ui.action('slot',{slot:sideSlot.id});
assert.equal(ui.step,'category');ui.action('category',{category:'desk'});
ui.action('create',{design:'d03'});
assert.equal(ui.devices().length,1);
assert.equal(ui.emptySlots().filter(s=>s.id===sideSlot.id).length,0,'shared location can be double booked');
ui.action('snapshot',{side:'A'});
const exported=ui.exportText();
ui.action('toggle',{id:ui.devices()[0].id});
ui.action('snapshot',{side:'B'});
ui.action('apply',{side:'A'});assert.equal(ui.devices()[0].on,true);
ui.action('apply',{side:'B'});assert.equal(ui.devices()[0].on,false);
ui.importText(exported);assert.equal(ui.devices()[0].designId,'d03');
ui.setRoom('B01');
const wallSlot=ui.slots().find(s=>slotAllows(s,'wall'));
ui.action('add');ui.action('slot',{slot:wallSlot.id});ui.action('create',{design:'w01'});
assert.ok(root.innerHTML.includes('벽 조명 조사 방향'));
ui.action('quick',{key:'wallMode',val:'up'});assert.equal(ui.devices()[0].wallMode,'up');
ui.action('replace',{design:'w02'}); // 편집 상태에서 디자인 교체
assert.ok(root.innerHTML.includes('고정된 조사 방향'),'fixed wall fixture must hide the faux direction switch');
ui.action('quick',{key:'wallMode',val:'both'});assert.equal(ui.devices()[0].wallMode,'up','invalid mode control changed fixed fitting');
console.log('OK — 12 spaces x 4 lamp categories; living reading lights, physical rear wall sconces, V7 saved slot IDs, moving-furniture safety, up/down wall beams, fixed-model controls, JSON and A/B regression.');
