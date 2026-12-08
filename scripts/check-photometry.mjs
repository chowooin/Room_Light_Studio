// GLSL의 확산 반사 및 거리 감쇠 계산을 근사하는 참고용 테스트
// 실제 브라우저의 시각적 검증을 대체하지 않으며 큰 동작 오류만 확인
import {strict as assert} from 'node:assert';
import {getLayout} from '../src/scene/layouts.js';
import {buildLighting,SELECTED} from '../src/lighting/simulator.js';
import {makeSlots,slotAllows} from '../src/lighting/slots.js';
import {closedBlinds} from '../src/lighting/scene-mode.js';
const rgb=x=>[1,3,5].map(i=>parseInt(x.slice(i,i+2),16)/255);
const dot=(a,b)=>a.reduce((s,x,i)=>s+x*b[i],0);
const length=a=>Math.hypot(...a);
const smooth=(l,r,x)=>{const y=Math.max(0,Math.min(1,(x-l)/(r-l)));return y*y*(3-2*y)};
const sample=(light,point,normal)=>{
 const vector=light.position.map((x,i)=>x-point[i]);
 const dist=length(vector);const ld=vector.map(x=>x/dist);
 const atten=1/(1+.16*dist*dist);
 const reach=1-smooth(light.range*.78,light.range*1.24,dist);
 let beam=1;
 if(light.kind==='spot'||light.kind==='softspot'){
  const cos=dot(ld.map(x=>-x),light.direction);
  const inner=Math.cos(light.spread*.50*Math.PI/180);
  const outer=Math.cos(Math.min(89,light.spread*1.55)*Math.PI/180);
  const spill=light.kind==='softspot'?.15:.065;
  beam=spill+(1-spill)*smooth(outer,inner,cos);
 }
 const incidence=light.kind==='bounce'?.28+.72*Math.max(0,dot(normal,ld)):.14+.86*Math.max(0,dot(normal,ld));
 return light.intensity*4.10*atten*reach*beam*incidence;
};
const luminance=(sceneLights,pt,base=[.75,.69,.63])=>{
 const amb=.0065;
 let total=amb;
 for(const l of sceneLights)total+=sample(l,pt,[0,1,0]) * (rgb(l.color)[0]*.21+rgb(l.color)[1]*.72+rgb(l.color)[2]*.07);
 const lin=Math.pow(base[1],2.2)*total*1.10;
 return Math.pow(lin/(lin+1.15),1/2.2);
};
const L01=getLayout('L01'),floorSlot=makeSlots(L01,{}).find(x=>slotAllows(x,'floor'));
const illumination=(id,level)=>buildLighting(L01,{},[{id:'f',category:'floor',slotId:floorSlot.id,designId:id,on:true,color:'warm',intensity:level,wallMode:'both',yaw:0,tilt:22,spread:42}]).emitters;
const a=[floorSlot.x+.76,.08,floorSlot.z+.68],b=[floorSlot.x+1.52,.08,floorSlot.z+1.40];
const off=luminance([],a);
for(const id of SELECTED.floor){
 const d=illumination(id,65),strong=illumination(id,100);
 assert.ok(d.length>0 && d.length<=10,id+': missing emitters');
 const near=luminance(d,a),max=luminance(strong,a),outer=luminance(strong,b);
 assert.ok(max>=near && near>=off-.00001,id+': failed monotonic brightness');
 assert.ok(max<.98,id+': overexposed furniture floor '+max.toFixed(2));
 assert.ok(near>off+.025,id+': lamp has no perceptible impact at 65%');
 console.log(id,`off ${off.toFixed(3)}, 65% near ${near.toFixed(3)}, 100% near ${max.toFixed(3)}, 100% farther ${outer.toFixed(3)}`);
}
for(const type of ['bedroom','living']){
 const scene=getLayout(type==='bedroom'?'B01':'L01');
 const blinds=closedBlinds(scene);
 assert.ok(blinds.length>=25,`${type}: no blind slats`);
 const width=type==='bedroom'?5.2:8.6;
 assert.ok(blinds.some(p=>p.scale[0]>width-.2&&p.scale[1]>1.5),`${type}: no privacy screen`);
}
const shader=await (await import('node:fs/promises')).readFile(new URL('../src/shaders/scene.frag.glsl',import.meta.url),'utf8');
assert.ok(shader.includes('vec3 mapped=lin/(lin+vec3(1.15))'));
assert.ok(shader.includes('float spill=kind>1.5?.15:.065'));
console.log('OK — floor lamp soft lighting, 65→100% monotonic response, ceiling-bounce simulation, non-overexposure, window blinds.');
