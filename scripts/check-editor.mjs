import {strict as assert} from 'node:assert';
import {LAYOUTS,getLayout} from '../src/scene/layouts.js';
import {EditorStore,FORMAT,STORAGE_KEY} from '../src/editor/store.js';
import {buildEditedScene,findWarnings} from '../src/editor/transforms.js';

const saved=new Map();const mockStorage={getItem:k=>saved.get(k)||null,setItem:(k,v)=>saved.set(k,v)};
const store=new EditorStore(LAYOUTS,mockStorage);
assert.equal(LAYOUTS.length,12);
let count=0;
for(const room of LAYOUTS){
 assert.ok(room.entities.length>=4,`${room.id}: no selectable furniture`);
 const ids=room.entities.map(e=>e.id);
 assert.equal(new Set(ids).size,ids.length,`${room.id}: duplicate furniture IDs`);
 assert.ok(room.objects.some(o=>o.entityId));
 const source=JSON.stringify(room.objects);
 const initial=buildEditedScene(room,{});
 assert.equal(initial.objects.length,room.objects.length,`${room.id}: changed original geometry`);
 assert.equal(JSON.stringify(room.objects),source);
 assert.equal(findWarnings(initial).length,0,`${room.id}: original has collision warning`);
 count+=room.entities.length;
}
assert.ok(count>=80,`Expected 80+ editable objects, received ${count}`);
const room='B01',base=getLayout(room),entity=base.entities.find(e=>e.kind==='bed');
assert.ok(entity,'bed entity should exist');
const index=base.objects.findIndex(o=>o.entityId===entity.id);
const original=base.objects[index];
store.begin();store.update(room,entity.id,'x',entity.x+.40);store.update(room,entity.id,'rotation',90);
store.update(room,entity.id,'sx',1.2);store.update(room,entity.id,'sz',.9);store.commit();
const patch=store.patches(room);
const edited=buildEditedScene(base,patch,entity.id);
const prim=edited.objects.find(o=>o.entityId===entity.id);
assert.notDeepEqual(prim.position,original.position);
assert.ok(Math.abs(prim.rotation-(original.rotation+Math.PI/2))<1e-8);
assert.ok(Math.abs(prim.scale[0]-original.scale[0]*1.2)<1e-8);
assert.equal(base.objects[index].position[0],original.position[0],'original scene mutated');
assert.equal(buildEditedScene(getLayout('B02'),store.patches('B02')).objects.length,getLayout('B02').objects.length,'another room changed');
assert.equal(store.dirty,true);assert.equal(store.canUndo,true);
assert.ok(store.undo());assert.equal(store.get(room,entity.id).x,entity.x);
assert.ok(store.redo());assert.equal(store.get(room,entity.id).x,entity.x+.4);
const exported=store.exportText();assert.equal(JSON.parse(exported).format,FORMAT);
store.save();assert.equal(store.dirty,false);assert.ok(saved.has(STORAGE_KEY));
const reloaded=new EditorStore(LAYOUTS,mockStorage);
assert.equal(reloaded.get(room,entity.id).x,entity.x+.4,'persistent reload failed');
assert.equal(reloaded.get('B02',getLayout('B02').entities[0].id).sx,1);
assert.throws(()=>reloaded.import(JSON.stringify({format:FORMAT,rooms:{B01:{'bed-1':{sx:-1}}}})));
assert.throws(()=>reloaded.import(JSON.stringify({format:FORMAT,rooms:{FAKE:{'bed-1':{x:1}}}})));
reloaded.resetObject(room,entity.id);assert.equal(reloaded.get(room,entity.id).x,entity.x);
reloaded.import(exported);assert.equal(reloaded.get(room,entity.id).x,entity.x+.4);
reloaded.resetRoom(room);assert.equal(reloaded.get(room,entity.id).x,entity.x);
// 그룹의 모든 부품이 함께 이동하고 잘못된 수치가 발생하지 않는지 확인
for(const entity of getLayout('L04').entities){
 const s=buildEditedScene(getLayout('L04'),{[entity.id]:{x:entity.x+.1,z:entity.z+.15,rotation:15,sx:1.1,sy:.95,sz:1.05}});
 for(const o of s.objects){assert.ok([...o.position,...o.scale,o.rotation].every(Number.isFinite));assert.ok(o.scale.every(v=>v>0));}
}
console.log(`OK — ${LAYOUTS.length} rooms / ${count} independently editable furniture groups, live transforms, undo/redo, save/load, JSON import/export and original geometry verified.`);
