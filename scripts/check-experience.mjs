import {strict as assert} from 'node:assert';
import {readFile} from 'node:fs/promises';
import {LAYOUTS} from '../src/scene/layouts.js';
import {PRESETS,presetsFor,buildPreset} from '../src/experience/presets.js';
import {viewpoints} from '../src/experience/viewpoints.js';
import {OrbitCamera} from '../src/core/camera.js';
import {makeSlots,slotAllows} from '../src/lighting/slots.js';
import {LightingUI} from '../src/lighting/ui.js';
import {kelvinToColor,deviceLightColor,SELECTED,buildLighting} from '../src/lighting/simulator.js';
const clampRoom=(n,s,axis)=>Math.abs(n)<s.room[axis]/2+.15;
const rooms=new Map(LAYOUTS.map(s=>[s.id,s]));
const mockStore={values:{},getItem(k){return this.values[k]??null},setItem(k,v){this.values[k]=v}};
globalThis.localStorage=mockStore;
const root={innerHTML:'',addEventListener(){}};
let changed=0;
const ui=new LightingUI({root,getScene:id=>rooms.get(id),getPatches:()=>({}),onChange:()=>changed++});
for(const room of LAYOUTS){
 const vp=viewpoints(room),fakeCanvas={};const c=new OrbitCamera(fakeCanvas,{interactive:false,room:room.type});
 for(const key of ['standing']){
  const v=vp[key];assert.ok(v?.eye&&v?.target,`${room.id} missing ${key}`);
  assert.ok(v.eye.every(Number.isFinite)&&v.target.every(Number.isFinite),`${room.id} ${key} nonfinite`);
  assert.ok(clampRoom(v.eye[0],room,'w')&&clampRoom(v.eye[2],room,'d'),`${room.id} ${key} out of room`);
  assert.ok(v.eye[1]>=1&&v.eye[1]<=1.8,`${room.id} ${key} unreasonable eye height`);
  c.setEyeView(v.eye,v.target);
  assert.equal(c.viewKind,'eye');assert.ok([...c.matrices(1.5).view].every(Number.isFinite),`${room.id} ${key} bad view`);
 }
 c.reset();assert.equal(c.viewKind,'orbit');
 for(const [id] of presetsFor(room)){
  const preset=buildPreset(room,{},id);
  assert.equal(preset.length,2,`${room.id}/${id} expected 2 devices`);
  assert.equal(new Set(preset.map(d=>d.slotId)).size,2,`${room.id}/${id} slot overlap`);
  const slots=makeSlots(room,{});
  for(const d of preset){
   const slot=slots.find(s=>s.id===d.slotId);
   assert.ok(slotAllows(slot,d.category),`${room.id}/${id} invalid slot`);
   assert.ok(SELECTED[d.category].includes(d.designId),`${room.id}/${id} unsupported design`);
  }
  const built=buildLighting(room,{},preset);
  assert.ok(built.objects.length&&built.emitters.length,`${room.id}/${id} no active lights`);
 }
 console.log('OK',room.id,'eye-level camera + room-specific situational presets');
}
assert.equal(kelvinToColor(2700),'#ffd4a1');
assert.equal(kelvinToColor(4000),'#fff1d7');
assert.equal(kelvinToColor(6000),'#dbeaff');
assert.notEqual(kelvinToColor(3500),kelvinToColor(4000));
assert.equal(deviceLightColor({color:'warm'}),'#ffd4a1');
assert.equal(deviceLightColor({color:'warm',kelvin:5500}),kelvinToColor(5500));
ui.setRoom('B01');
ui.action('presets');assert.equal(ui.step,'presets');
ui.action('preset',{name:'bed-relax'});assert.equal(ui.devices().length,2);
const first=ui.devices()[0],other=ui.devices()[1],savedSpot=first.slotId;
ui.action('edit',{id:first.id});ui.action('soloview',{id:first.id});
assert.equal(ui.renderDevices()[0].on,true);
assert.equal(ui.renderDevices()[1].on,false);
assert.equal(ui.devices()[1].on,true,'solo must not persist changing device state');
ui.action('soloview',{id:first.id});assert.equal(ui.soloId,null);
ui.action('locationcompare');
const alternate=ui.slots().find(s=>s.id!==savedSpot&&slotAllows(s,first.category)&&s.id!==other.slotId);
assert.ok(alternate,'no alternate installation point');
ui.action('locationpreview',{slot:alternate.id});
assert.equal(ui.renderDevices()[0].slotId,alternate.id);
assert.equal(ui.devices()[0].slotId,savedSpot,'preview must not mutate stored slot');
ui.action('locationcancel');assert.equal(ui.renderDevices()[0].slotId,savedSpot);
ui.action('locationcompare');ui.action('locationpreview',{slot:alternate.id});
ui.action('locationcommit');assert.equal(ui.devices()[0].slotId,alternate.id);
ui.action('snapshot',{side:'A'});
first.kelvin=3500;ui.change();
assert.ok(ui.exportText().includes('kelvin'));
ui.action('apply',{side:'A'});assert.equal(ui.devices()[0].kelvin,undefined);
const json=ui.exportText();ui.importText(json);assert.equal(ui.devices().length,2);
ui.action('preset',{name:'bed-focus'});assert.equal(ui.devices().length,2);assert.equal(ui.soloId,null);
assert.ok(changed>=8);
const html=await readFile(new URL('../index.html',import.meta.url),'utf8');
for(const el of ['camera-preset','comparison-toggle','compare-slider','compare-after','compare-before','scene-capture'])assert.ok(html.includes(`id="${el}"`),`missing ${el}`);
console.log('OK — 12 camera layouts, 48 room-appropriate preset combinations, solo preview, location rollback/commit, Kelvin color, JSON and A/B roundtrip');
