import assert from 'node:assert/strict';
import {CATALOG} from '../src/lighting/catalog.js';
import {lampMeshes} from '../src/lighting/shapes.js';
import {makeLamp} from '../src/lighting/models.js';
assert.equal(CATALOG.length,64);assert.equal(new Set(CATALOG.map(q=>q.id)).size,64);
for(const c of ['table','floor','desk','wall'])assert.ok(CATALOG.some(q=>q.category===c));
let total=0;
for(const item of CATALOG){
 const built=makeLamp(item);assert.ok(built.objects.length>0,`no geometry for ${item.id}`);
 for(const o of built.objects){
  assert.ok(['cube','round','sphere','cylinder',...Object.keys(lampMeshes)].includes(o.mesh),`unknown mesh: ${o.mesh}`);
  assert.ok(o.position.every(Number.isFinite) && o.scale.every(v=>Number.isFinite(v)&&v>0),`invalid ${item.id}`);
  total++;
 }
}
console.log(`64 lamp models checked — ${total} valid geometric parts; ${Object.keys(lampMeshes).length} new lamp meshes`);
