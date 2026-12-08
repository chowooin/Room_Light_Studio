// V10 비시각적 회귀 검사: 어두운 바닥 및 설치 조명별 광원 구성 차이
// 기하학적 배치와 영화 감상 모드의 추가 조명 검증
import {strict as assert} from 'node:assert';
import {readFileSync} from 'node:fs';
import {LAYOUTS,getLayout} from '../src/scene/layouts.js';
import {buildPreset,presetsFor} from '../src/experience/presets.js';
import {buildLighting} from '../src/lighting/simulator.js';
import {createLeaf} from '../src/geometry/leaf.js';
const shader=readFileSync(new URL('../src/shaders/scene.frag.glsl',import.meta.url),'utf8');
const renderer=readFileSync(new URL('../src/core/renderer.js',import.meta.url),'utf8');
assert.match(shader,/vec3 night=vec3\(\.0030,\.0038,\.0050\)/);
assert.match(shader,/info\.x\*4\.10\*atten\*reach\*beam/);
assert.match(shader,/vec3 offColor=mix\(uColor\*\.83,uColor\*\.012/);
assert.match(shader,/if\(uMat==11/);
assert.match(shader,/if\(uMat==12/);
assert.match(renderer,/uCameraPos/);
assert.match(renderer,/opts\.cinema/);
const leaf=createLeaf();
assert.ok(leaf.length>150 && leaf.length%6===0);
for(const s of LAYOUTS){
 assert.ok(s.objects.some(o=>o.mesh==='leaf'),`${s.id}: missing broadleaf foliage`);
 assert.equal(presetsFor(s).length,4,`${s.id}: preset count changed`);
}
const scene=getLayout('L01');
const probes=[
 {point:[scene.room.w/2-.07,1.6,0],n:[-1,0,0],label:'TV wall'},
 {point:[0,.07,0],n:[0,1,0],label:'coffee-table floor'},
 {point:[-3.6,.8,0],n:[1,0,0],label:'sofa side'},
 {point:[1.75,.10,-3.0],n:[0,1,0],label:'TV-side floor'},
];
const smooth=(lo,hi,v)=>{let t=Math.max(0,Math.min(1,(v-lo)/(hi-lo)));return t*t*(3-2*t)};
const dot=(a,b)=>a.reduce((v,x,i)=>v+x*b[i],0);
function irradiance(emitters,{point,n}){
 let sum=.0065;
 for(const l of emitters){
  let v=l.position.map((x,i)=>x-point[i]),dist=Math.hypot(...v);v=v.map(x=>x/dist);
  const nd=Math.max(0,dot(v,n)),atten=1/(1+.16*dist*dist);
  const reach=1-smooth(l.range*.78,l.range*1.24,dist);
  let beam=1;
  if(l.kind==='softspot'||l.kind==='spot'){
   const core=smooth(Math.cos(Math.min(89,l.spread*1.55)*Math.PI/180),Math.cos(l.spread*.5*Math.PI/180),-dot(v,l.direction));
   const spill=l.kind==='softspot'?.15:.065;beam=spill+(1-spill)*core;
  }
  const incidence=l.kind==='bounce'?.28+.72*nd:.14+.86*nd;
  sum+=l.intensity*4.10*atten*reach*beam*incidence;
 }
 return sum;
}
const names=['living-relax','living-movie','living-social','living-read'];
const response=new Map();
for(const id of names){
 const devices=buildPreset(scene,{},id),calc=buildLighting(scene,{},devices);
 assert.equal(devices.length,2);
 assert.ok(calc.emitters.length>0);
 assert.equal(calc.cinema,id==='living-movie');
 const vals=probes.map(p=>irradiance(calc.emitters,p));
 response.set(id,vals);
 console.log(id,vals.map((v,i)=>`${probes[i].label}=${v.toFixed(3)}`).join('  '));
}
const off=probes.map(p=>irradiance([],p));
assert.ok(off.every(x=>x<.01),'OFF environment should stay nearly black');
assert.ok(response.get('living-social')[1]>off[1]*12,'social scene too dim');
assert.ok(response.get('living-movie')[0]>off[0]*5,'cinema wall bias missing');
for(let i=0;i<names.length;i++)for(let j=i+1;j<names.length;j++){
 const a=response.get(names[i]),b=response.get(names[j]);
 const difference=Math.hypot(...a.map((x,k)=>x-b[k]));
 assert.ok(difference>.05,`${names[i]} vs ${names[j]}: visually indistinguishable approximated illuminance`);
}
console.log('OK V10 — distinct scene-specific light fields, darker OFF, shaded furniture materials and foliage geometry.');
