import {strict as assert} from 'node:assert';
import {readFile} from 'node:fs/promises';
import {LAYOUTS} from '../src/scene/layouts.js';
import {PRESETS,presetsFor,buildPreset} from '../src/experience/presets.js';
import {viewpoints} from '../src/experience/viewpoints.js';
import {eyeShell} from '../src/experience/eye-shell.js';
import {makeSlots} from '../src/lighting/slots.js';
for(const s of LAYOUTS){
 const options=presetsFor(s);
 assert.equal(options.length,4,`${s.id} wrong number of contextual presets`);
 assert.ok(options.every(([,p])=>p.type===s.type));
 for(const [id] of options){const devices=buildPreset(s,{},id);assert.equal(devices.length,2,`${s.id}/${id}`);const slots=makeSlots(s);assert.equal(new Set(devices.map(x=>x.slotId)).size,2);assert.ok(devices.every(x=>slots.some(q=>q.id===x.slotId)));}
 assert.equal(buildPreset(s,{},s.type==='bedroom'?'living-movie':'bed-sleep').length,0,'cross-room preset leaked');
 const pose=viewpoints(s).standing;
 assert.ok(pose?.eye&&pose?.target);
 if(s.type==='living'){
   const tv=s.footprints.find(f=>f.name.includes('TV'));
   assert.ok(Math.abs(pose.target[0]-tv.x)<.01&&Math.abs(pose.target[2]-tv.z)<.01,'sofa camera must face TV');
   assert.ok(pose.eye[1]<1.3,'sofa must be seated eye-level');
 }else assert.ok(pose.eye[1]>1.5);
 const shell=eyeShell(s);assert.ok(shell.length>=3);assert.ok(shell.some(o=>o.position[0]>s.room.w/2));assert.ok(shell.some(o=>o.position[1]>s.room.h));
}
const src=await readFile(new URL('../src/core/renderer.js',import.meta.url),'utf8');
assert.ok(src.includes('this.offscreenSize[0]'),'thumbnail size must stay based on logical pixels');
const main=await readFile(new URL('../src/main.js',import.meta.url),'utf8');
assert.ok(main.includes('configureThumb(tCam,s.id)'));
assert.ok(main.includes("camera.viewKind==='eye'?eyeShell(scene)"));
console.log('OK V7.7: thumbnails fixed, room presets (48), sofa TV gaze, optional scene shell');
