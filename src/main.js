import {EXTRA_FEATURES} from './experience/flags.js';
import {viewpoints} from './experience/viewpoints.js';
import {eyeShell} from './experience/eye-shell.js';
import {Renderer} from './core/renderer.js';
import {OrbitCamera} from './core/camera.js';
import {LAYOUTS,getLayout} from './scene/layouts.js';
import {buildEditedScene,findWarnings} from './editor/transforms.js';
import {createEditorUI} from './editor/ui.js';
import {LightingUI} from './lighting/ui.js';
import {buildLighting} from './lighting/simulator.js';
import {closedBlinds} from './lighting/scene-mode.js';
const $=q=>document.querySelector(q);
const state={filter:'bedroom',selected:'B01',view:'3d',mode:'setup',detail:false,eye:'overview',comparing:false};
let featuredId='B01';
let renderer,camera,thumbnailRenderer,thumbCanvas,raf=0,dirty=true,editorUI=null,lightingUI=null;
let lightTransition=null,lastDisplayedDevices=[];
// 스위치 및 프리셋 전환에만 밝기와 색온도 보간 적용
// 슬라이더를 연속으로 조작할 때는 설정값 즉시 반영
const defaultKelvin={warm:2700,neutral:4000,cool:6000};
const lerp=(a,b,t)=>a+(b-a)*t;
const clamp01=t=>Math.max(0,Math.min(1,t));
const easeLighting=t=>t*t*(3-2*t);
const deviceKelvin=d=>Number.isFinite(d?.kelvin)?d.kelvin:(defaultKelvin[d?.color]||2700);
function beginLightingChange(reason){
 if(!state.detail||state.mode!=='test'||shouldReduce()||!lastDisplayedDevices.length){lightTransition=null;return;}
 if(['preset','apply','allclear'].includes(reason)){
  lightTransition={kind:'replace',start:performance.now(),duration:610,before:lastDisplayedDevices.map(d=>({...d}))};
 }else if(['toggle','alloff','quick'].includes(reason)){
  lightTransition={kind:'adjust',start:performance.now(),duration:420,before:lastDisplayedDevices.map(d=>({...d}))};
 }else lightTransition=null;
}
function renderedDevices(){
 const target=lightingUI?.renderDevices()||[];
 if(!lightTransition)return target;
 const progress=clamp01((performance.now()-lightTransition.start)/lightTransition.duration);
 if(progress>=1){lightTransition=null;return target;}
 const before=lightTransition.before;
 if(lightTransition.kind==='replace'){
  if(progress<.42){
   const fade=easeLighting(progress/.42);
   return before.map(d=>({...d,intensity:(d.on?d.intensity:0)*(1-fade),on:d.on&&fade<.998}));
  }
  const fade=easeLighting((progress-.42)/.58);
  return target.map(d=>({...d,intensity:(d.on?d.intensity:0)*fade,on:d.on&&fade>.002}));
 }
 const fade=easeLighting(progress),prior=new Map(before.map(d=>[d.id,d]));
 return target.map(d=>{
  const old=prior.get(d.id);
  if(!old)return {...d,intensity:(d.on?d.intensity:0)*fade,on:d.on};
  const intensity=lerp(old.on?old.intensity:0,d.on?d.intensity:0,fade);
  const kelvin=lerp(deviceKelvin(old),deviceKelvin(d),fade);
  return {...d,intensity,kelvin,on:intensity>.02};
 });
}
const sceneCache=new Map();
function sceneFor(id,selected=true){
 const target=(selected && state.detail && id===state.selected && editorUI?.showOutline)?editorUI.selectedId:null;
 const key=`${id}|${target||"none"}`;
 if(sceneCache.has(key))return sceneCache.get(key);
 const base=getLayout(id);
 const result=buildEditedScene(base,editorUI?.store.patches(id)||{},target,Boolean(target));
 sceneCache.set(key,result);return result;
}
function invalidate(room){
 if(room==='*')sceneCache.clear();
 else for(const key of sceneCache.keys())if(key.startsWith(`${room}|`))sceneCache.delete(key);
 if(state.detail && (room===state.selected||room==='*')){
  renderPlan(sceneFor(state.selected));
  // 새로 설치가 제한된 조명 위치를 설정 패널에 바로 반영
  lightingUI?.render();
 }
 dirty=true;
}
const thumbs=new Map();
const THUMB_CAMERA=Object.freeze({B01:[.50,.72,18],B02:[.50,.72,18],B03:[.50,.72,18],B04:[.50,.72,18],B05:[.50,.72,18],B06:[.50,.72,18],L01:[.50,.75,21.2],L02:[.50,.75,21.2],L03:[.50,.75,21.2],L04:[.50,.75,21.2],L05:[.50,.75,21.2],L06:[.50,.75,21.2]});
function configureThumb(cam,id){const [yaw,pitch,radius]=THUMB_CAMERA[id];cam.reset();cam.yaw=yaw;cam.pitch=pitch;cam.radius=radius;}
function setLightingMode(mode){
 if(state.comparing)closeComparison();
 state.mode=mode==='test'?'test':'setup';
 const test=state.mode==='test';
 document.querySelector('#mode-setup')?.classList.toggle('active',!test);
 document.querySelector('#mode-test')?.classList.toggle('active',test);
 for(const [id,on] of [['mode-setup',!test],['mode-test',test]])
  document.querySelector('#'+id)?.setAttribute('aria-pressed',String(on));
 const hint=document.querySelector('#drag-hint');
 if(hint)hint.textContent=test?'야간 조명 테스트 · ON/OFF · 밝기 · 색상 조절':'밝은 배치 화면 · 조명을 선택한 뒤 「조명 테스트」를 눌러주세요';
 const badge=document.querySelector('#viewer-badge');
 if(badge)badge.textContent=`${state.selected.startsWith('B')?'BEDROOM':'LIVING ROOM'} ${state.selected.slice(1)} · ${test?'NIGHT LIGHTING':'FURNITURE / PLACEMENT'}`;
 dirty=true;
}

const displayError=e=>{console.error(e);const box=$('#error');box.hidden=false;box.textContent=`실행 오류: ${e.message}`};
const setText=(id,txt)=>{$('#'+id).textContent=txt};
function showFeature(id){
 const scene=getLayout(id);if(!scene)return;
 featuredId=id;
 const visible=LAYOUTS.filter(s=>state.filter==='all'||s.type===state.filter);
 const position=visible.findIndex(s=>s.id===id)+1;
 const image=$('#feature-image');image.src=thumbs.get(id)||`./assets/gallery/${id}.webp`;image.alt=`${scene.name} 3D 모델`;
 setText('feature-number',`TYPE ${id.slice(1)}`);
 setText('feature-title',`${scene.type==='bedroom'?'BEDROOM':'LIVING ROOM'} TYPE ${id.slice(1)}`);
 setText('feature-name',scene.name);setText('feature-description',scene.description);
 setText('gallery-count',`${String(position).padStart(2,'0')} / ${String(visible.length).padStart(2,'0')}`);
 document.querySelectorAll('.room-card').forEach(card=>{const selected=card.dataset.id===id;card.classList.toggle('active',selected);card.setAttribute('aria-pressed',String(selected));});
}
function refreshFilters(){
 document.querySelectorAll('[data-filter]').forEach(b=>{const yes=b.dataset.filter===state.filter;b.classList.toggle('active',yes);b.setAttribute('aria-pressed',String(yes))});
 const visible=LAYOUTS.filter(s=>state.filter==='all'||s.type===state.filter);
 document.querySelectorAll('.room-card').forEach(el=>el.classList.toggle('hidden',!visible.some(s=>s.id===el.dataset.id)));
 setText('gallery-title',state.filter==='all'?'ROOM COLLECTION':state.filter==='bedroom'?'BEDROOM COLLECTION':'LIVING ROOM COLLECTION');
 setText('gallery-subtitle',state.filter==='all'?'전체 공간 컬렉션':`${state.filter==='bedroom'?'침실':'거실'} 공간 컬렉션 · 6가지 스타일`);
 showFeature(visible.some(s=>s.id===featuredId)?featuredId:visible[0].id);
}
function makeCards(){
 const el=$('#gallery'),nav=$('#quick-nav');
 for(const s of LAYOUTS){
  const card=document.createElement('button');card.type='button';card.className='room-card';card.dataset.id=s.id;
  const image=document.createElement('div');image.className='thumb';const img=document.createElement('img');img.alt=`${s.name} 3D 모델링 미리보기`;img.loading='lazy';img.src=`./assets/gallery/${s.id}.webp`;img.dataset.thumb=s.id;image.append(img);
  const tag=document.createElement('span');tag.className='thumb-badge';tag.textContent=`${s.type==='bedroom'?'BEDROOM':'LIVING'} ${s.id.slice(1)}`;image.append(tag);
  const more=document.createElement('span');more.className='thumb-expand';more.textContent='3D 자세히 보기 ↗';image.append(more);
  const content=document.createElement('div');content.className='card-content';const t=document.createElement('div');const h=document.createElement('h4');h.textContent=`${s.id} · ${s.name}`;const p=document.createElement('p');p.textContent=s.subtitle;t.append(h,p);content.append(t);const arrow=document.createElement('span');arrow.className='card-arrow';arrow.textContent='↗';content.append(arrow);
  card.append(image,content);card.onclick=()=>showFeature(s.id);el.append(card);
  const b=document.createElement('button');b.type='button';b.textContent=s.id;b.dataset.scene=s.id;b.onclick=()=>select(s.id);nav.append(b);
 }
 document.querySelectorAll('[data-filter]').forEach(b=>b.onclick=()=>{state.filter=b.dataset.filter;refreshFilters()});
 refreshFilters();
}
function renderPlan(s){
 const c=$('#plan-canvas'),ctx=c.getContext('2d'),W=820,H=650;c.width=W;c.height=H;
 ctx.clearRect(0,0,W,H);ctx.fillStyle='#f9f5ee';ctx.fillRect(0,0,W,H);
 const pad=56,scale=Math.min((W-2*pad)/s.room.w,(H-2*pad)/s.room.d);
 const sx=x=>W/2+x*scale,sz=z=>H/2+z*scale;
 const b=(x,z,w,d,color,stroke='#a99b8d')=>{ctx.fillStyle=color;ctx.fillRect(sx(x-w/2),sz(z-d/2),w*scale,d*scale);ctx.strokeStyle=stroke;ctx.lineWidth=1.5;ctx.strokeRect(sx(x-w/2),sz(z-d/2),w*scale,d*scale)};
 b(0,0,s.room.w,s.room.d,'#e6d1b4','#776b60');
 ctx.strokeStyle='#d6c0a4';ctx.lineWidth=.6;for(let x=-s.room.w/2;x<s.room.w/2;x+=.30){ctx.beginPath();ctx.moveTo(sx(x),sz(-s.room.d/2));ctx.lineTo(sx(x),sz(s.room.d/2));ctx.stroke()}
 for(const f of s.footprints.filter(f=>f.visible && s.originalFootprints.some(q=>q.entityId===f.entityId))){
  const bed=f.name.includes('침대'),desk=f.name.includes('책상')||f.name.includes('작업'),sofa=f.name.includes('소파');
  b(f.x,f.z,f.w,f.d,bed?'#9ca9ad':desk?'#d3a574':sofa?'#f7efe4':'#d5bf9e',editorUI?.selectedId===f.entityId?'#c87329':'#a99b8d');
  ctx.fillStyle=bed?'#fff':'#4b4038';ctx.textAlign='center';ctx.textBaseline='middle';ctx.font='bold 12px system-ui';
  ctx.fillText(f.name,sx(f.x),sz(f.z),Math.max(42,f.w*scale-8));
 }
 // 주요 가구 영역이 없어도 편집한 장식 객체를 강조 표시
 const focus=s.footprints.find(f=>f.entityId===editorUI?.selectedId);
 if(focus?.visible){ctx.strokeStyle='#b6793b';ctx.lineWidth=3.5;ctx.strokeRect(sx(focus.x-focus.w/2),sz(focus.z-focus.d/2),focus.w*scale,focus.d*scale);}
 // 침실 입구는 오른쪽 아래, 거실은 전면 개방
 const x0=sx(-s.room.w/2),x1=sx(s.room.w/2),z0=sz(-s.room.d/2),z1=sz(s.room.d/2);
 ctx.strokeStyle='#62584e';ctx.lineWidth=13;ctx.lineCap='square';
 ctx.beginPath();ctx.moveTo(x0,z0);ctx.lineTo(x0,z1);ctx.moveTo(x0,z0);ctx.lineTo(x1,z0);ctx.moveTo(x1,z0);ctx.lineTo(x1,z1);ctx.stroke();
 ctx.beginPath();ctx.moveTo(x0,z1);if(s.type==='bedroom')ctx.lineTo(x1-1.35*scale,z1);ctx.stroke();
 if(s.type==='bedroom'){
  const centerX=x1-.14*scale,r=1.05*scale;
  ctx.strokeStyle='#967458';ctx.lineWidth=2;ctx.beginPath();ctx.arc(centerX,z1,r,Math.PI,1.5*Math.PI);ctx.stroke();
  ctx.beginPath();ctx.moveTo(centerX,z1);ctx.lineTo(centerX,z1-r);ctx.stroke();
 }
 const winW=s.type==='bedroom'?4.9:6.55;
 ctx.strokeStyle='#9fcedd';ctx.lineWidth=10;ctx.beginPath();ctx.moveTo(sx(-winW/2),z0);ctx.lineTo(sx(winW/2),z0);ctx.stroke();
 ctx.textAlign='left';ctx.font='700 14px system-ui';ctx.fillStyle='#806d5a';ctx.fillText(`${s.id}  ${s.name}   ·   위쪽 = 창문`,20,24);
}
async function select(id,originCard=null){
 if(navigating)return;
 try{await prepareSimulator();}catch{return;}
 closeComparison();state.eye='overview';document.querySelector('#camera-preset').value='overview';
 const thumbnail=originCard?.querySelector('.thumb img');
 const entryBounds=originCard?.querySelector('.thumb')?.getBoundingClientRect();
 const entrySrc=thumbnail?.src;
 state.selected=id;state.detail=true;state.view='3d';lightTransition=null;lastDisplayedDevices=[];
 document.body.classList.remove('ui-hidden');const s=getLayout(id);
 document.querySelector('#current-room-label').textContent=id; // 새 화면의 스냅샷에서만 헤더 표시
 document.querySelector('#dock-view-label').textContent=s.type==='living'?'소파 시점':'서 있는 시점';
 // View Transition에서 갤러리를 캡처할 때까지 기존 화면 유지
 // 전환 갱신 과정에서 setPage('studio')로 갤러리를 한 번에 숨김
 setText('detail-category',`${s.type==='bedroom'?'BEDROOM':'LIVING ROOM'} / ${id}`);
 $('#camera-preset').options[1].textContent=s.type==='living'?'소파에서 TV 보기':'서 있는 시점';
 setText('detail-title',s.name);setText('detail-subtitle',s.subtitle);setText('detail-description',s.description);
 setText('viewer-badge',`${s.type==='bedroom'?'BEDROOM':'LIVING ROOM'} ${id.slice(1)} · FURNITURE / PLACEMENT`);
 setText('info-type',s.type==='bedroom'?'아파트 침실':'개방형 거실');setText('info-size',`${s.room.w.toFixed(1)} × ${s.room.d.toFixed(1)} 모델 단위`);
 setText('info-parts',`${s.objects.length}개 기하학 부품`);setText('info-bed',s.bed||'—');setText('info-door',s.type==='bedroom'?'우측 아래, 벽 방향으로 열림':'앞쪽 개방형 (문짝 없음)');
 document.querySelectorAll('[data-scene]').forEach(b=>b.classList.toggle('active',b.dataset.scene===id));
 if(editorUI)editorUI.setRoom(id);
 if(lightingUI)lightingUI.setRoom(id);
 setLightingMode('setup');setView('3d');camera.room=s.type;camera.reset();renderPlan(sceneFor(id));dirty=true;
 await enterStudio(originCard,entryBounds,entrySrc);
}
function setView(view){if(view==='plan')closeComparison();state.view=view;$('#view-3d').classList.toggle('active',view==='3d');$('#view-plan').classList.toggle('active',view==='plan');$('#plan-stage').classList.toggle('hidden',view!=='plan');$('#scene-canvas').classList.toggle('hidden',view==='plan');$('#drag-hint').classList.toggle('hidden',view==='plan');$('#reset').classList.toggle('hidden',view==='plan');dirty=true}
let activePage='home';
let navigating=false;
const shouldReduce=()=>window.matchMedia?.('(prefers-reduced-motion: reduce)').matches===true;
const pageNodes={home:'#landing',types:'#space-types',gallery:'#gallery-view',studio:'#detail'};
const animationOptions=(duration,delay=0)=>({duration,delay,easing:'cubic-bezier(.45,0,.55,1)',fill:'both'});
function animateMotion(el,keys,duration,delay=0){
 if(!el)return null;
 return el.animate(keys,animationOptions(duration,delay));
}
function contentParts(page){
 if(page==='types')return ['#space-types .selector-heading','#space-types h2',...document.querySelectorAll('#space-types .type-card')].map(x=>typeof x==='string'?$(x):x).filter(Boolean);
 if(page==='gallery')return ['#gallery-view .gallery-heading','#gallery-view .collection-feature',...document.querySelectorAll('#gallery-view .room-card:not(.hidden)')].map(x=>typeof x==='string'?$(x):x).filter(Boolean);
 return [];
}
function setPage(page){
 activePage=page;
 document.body.classList.remove('page-home','page-types','page-gallery','page-studio');
 document.body.classList.add('page-'+page);
 $('#landing').classList.toggle('hidden',page!=='home');
 $('#space-types').classList.toggle('hidden',page!=='types');
 $('#gallery-view').classList.toggle('hidden',page!=='gallery');
 $('#detail').classList.toggle('hidden',page!=='studio');
 window.scrollTo({top:0,behavior:'instant'});
}
// 공유 요소 전환에서 기존 화면의 마지막 프레임 유지
// 새 화면의 첫 프레임과 이어지는 연속적인 전환 구성
// 브라우저가 두 스냅샷을 보관하는 동안에만 실제 페이지 교체
async function connectedViewTransition(to,fromEl,toEl){
 if(navigating)return;
 navigating=true;
 document.body.classList.add('journey-moving');
 document.documentElement.classList.add('v91-view-transition');
 if(fromEl)fromEl.style.viewTransitionName='space-choice';
 if(toEl)toEl.style.viewTransitionName='space-choice';
 try{
  const transition=document.startViewTransition(()=>setPage(to));
  await transition.finished;
 }catch(error){console.warn('Smooth transition fallback',error);setPage(to);}
 finally{
  if(fromEl)fromEl.style.viewTransitionName='';
  if(toEl)toEl.style.viewTransitionName='';
  document.documentElement.classList.remove('v91-view-transition');
  document.body.classList.remove('journey-moving');
  navigating=false;
 }
}
// View Transition이 스튜디오를 캡처하기 전에 실제 WebGL 첫 프레임 렌더링
// 장면이 준비되기 전에는 임시 이미지를 제거하지 않음
function paintStudioFirstFrame(){
 if(!renderer||!camera||!state.detail)return;
 const scene=sceneFor(state.selected),patches=editorUI?.store.patches(state.selected)||{};
 const devices=lightingUI?.renderDevices()||[];
 const light=buildLighting(getLayout(state.selected),patches,devices);
 renderer.render({...scene,objects:[...scene.objects,...light.objects.map(o=>({...o,emission:0}))]},camera,{evening:false,lights:[],background:[1,1,1,1]});
}
async function enterStudio(originCard,bounds,src){
 const fromThumb=originCard?.querySelector('.thumb');
 const stage=$('#viewer-stage');
 if(!originCard||activePage==='studio'||shouldReduce()){
  setPage('studio');document.body.classList.add('detail-active');$('#header-current').hidden=false;paintStudioFirstFrame();return;
 }
 if(typeof document.startViewTransition==='function'&&fromThumb&&stage){
  navigating=true;
  document.documentElement.classList.add('v91-view-transition','v91-studio-transition');
  fromThumb.style.viewTransitionName='studio-preview';
  stage.style.viewTransitionName='studio-preview';
  try{
   const transition=document.startViewTransition(async()=>{
    setPage('studio');document.body.classList.add('detail-active');$('#header-current').hidden=false;
    paintStudioFirstFrame();
    // 새 스냅샷을 찍기 전에 WebGL 버퍼 크기와 레이아웃 안정화
    await new Promise(resolve=>requestAnimationFrame(resolve));
    paintStudioFirstFrame();
   });
   await transition.finished;
  }catch(error){console.warn('Studio hand-off fallback',error);setPage('studio');document.body.classList.add('detail-active');$('#header-current').hidden=false;paintStudioFirstFrame();}
  finally{
   fromThumb.style.viewTransitionName='';stage.style.viewTransitionName='';
   document.documentElement.classList.remove('v91-view-transition','v91-studio-transition');
   navigating=false;
  }
  return;
 }
 // 구형 브라우저에서는 전환 과정 전체에 실제 미리보기 이미지 유지
 // 이미지가 목표 위치에 도달한 후 실제 프레임으로 교차 전환
 const pending=animateStudioEntry(bounds,src,()=>{
  setPage('studio');document.body.classList.add('detail-active');$('#header-current').hidden=false;paintStudioFirstFrame();
 });
 await pending;
}
// 문서, 고정 배경 및 헤더는 이동하지 않음
// 고정된 화면 위에서 건축 모형과 다음 화면의 내부 요소를 개별 전환
async function transitionPage(to,selectedType=null){
 if(activePage===to||navigating)return;
 if(to==='studio'||shouldReduce()){setPage(to);return;}
 const from=activePage;
 if(from==='studio'&&typeof document.startViewTransition==='function'){
  navigating=true;
  document.documentElement.classList.add('v91-view-transition','v91-studio-transition');
  const stage=$('#viewer-stage');
  const destination=to==='gallery'?$('#gallery-view .feature-model .thumb'):null;
  if(destination){stage.style.viewTransitionName='studio-preview';destination.style.viewTransitionName='studio-preview';}
  try{
   const transition=document.startViewTransition(()=>{
    setPage(to);
    document.body.classList.remove('detail-active','ui-hidden','panel-collapsed');
    $('#header-current').hidden=true;
   });
   await transition.finished;
  }catch(error){console.warn('Return transition fallback',error);setPage(to);document.body.classList.remove('detail-active','ui-hidden','panel-collapsed');$('#header-current').hidden=true;}
  finally{
   stage.style.viewTransitionName='';if(destination)destination.style.viewTransitionName='';
   document.documentElement.classList.remove('v91-view-transition','v91-studio-transition');navigating=false;
  }
  return;
 }
 if(((from==='types'&&to==='gallery')||(from==='gallery'&&to==='types')) && typeof document.startViewTransition==='function'){
  const roomId=featuredId;
  const typeCard=document.querySelector(`[data-type="${state.filter}"]`);
  const roomCard=$('#gallery-view .feature-model');
  // 선택한 카드 자체의 형태를 전환하여 확대 후 새 페이지가 갑자기 나타나는 현상 방지
  const first=from==='types'?typeCard:roomCard;
  const next=to==='gallery'?roomCard:typeCard;
  await connectedViewTransition(to,first,next);
  return;
 }
 navigating=true;
 const oldView=$(pageNodes[from]),newView=$(pageNodes[to]);
 newView.classList.remove('hidden');
 newView.style.zIndex='11';
 oldView.style.zIndex='12';
 document.body.classList.add('journey-moving');
 const animations=[];
 const add=(element,keyframes,duration,delay=0)=>{const a=animateMotion(element,keyframes,duration,delay);if(a)animations.push(a);};
 const desktop=window.innerWidth>690;
 const contentBase=desktop?'translateY(-33%)':'none';
 const moveContent=x=>desktop?`translateY(-33%) translateX(${x}px)`:`translateX(${x}px)`;
 if(from==='home'){
   // 공통 배경과 헤더 위치 고정, 각 첫 화면 요소는 개별 방향으로 이동
   // 투명해지는 기존 화면 뒤에서 다음 카드 표시
   add($('.art-gallery'),[{translate:'0 0',opacity:1},{translate:'-92px 0',opacity:0}],660,0);
   add($('.hero-wording'),[{translate:'0 0',opacity:1},{translate:'0 92px',opacity:0}],660,35);

 }else{
   const parts=contentParts(from);
   parts.forEach((el,i)=>{
     const chosen=selectedType&&el.matches?.(`[data-type="${selectedType}"]`);
     add(el,[{opacity:1,transform:'translate3d(0,0,0) scale(1)'},{opacity:chosen?.72:0,transform:`translate3d(-${chosen?13:28}px,0,0) scale(${chosen?1.024:0.995})`}],chosen?420:320,Math.min(i,4)*18);
   });
 }
 if(to==='home'){
   add($('.art-gallery'),[{translate:'-92px 0',opacity:0},{translate:'0 0',opacity:1}],600,80);
   add($('.hero-wording'),[{translate:'0 65px',opacity:0},{translate:'0 0',opacity:1}],580,135);

 }else{
   // 들어오는 화면과 기존 건축 모형의 겹침은 짧게 유지
   const parts=contentParts(to);
   parts.forEach((el,i)=>{
     const delay=to==='gallery'?200+Math.min(i,7)*33:(from==='home'?240+i*48:260+i*65);
     add(el,[{opacity:0,translate:'52px 0'},{opacity:1,translate:'0 0'}],to==='gallery'?460:540,delay);
   });
 }
 try{await Promise.allSettled(animations.map(a=>a.finished));}
 finally{
   animations.forEach(a=>a.cancel());
   oldView.style.zIndex='';newView.style.zIndex='';
   setPage(to);
   document.body.classList.remove('journey-moving');
   navigating=false;
 }
}
function animateStudioEntry(bounds,src,onHandoff=()=>{}){
 if(shouldReduce()||!src){onHandoff();return Promise.resolve();}
 const overlay=document.createElement('div');overlay.className='studio-entry-ghost';
 const img=document.createElement('img');img.src=src;img.alt='';overlay.append(img);
 document.body.append(overlay);
 const stage=$('#viewer-stage');
 // 실제 목표 사각 영역을 기준으로 미리보기 크기 변경
 // 전체 화면으로 확대된 뒤 작은 WebGL 영역으로 갑자기 줄어드는 현상 방지
 const target=stage.getBoundingClientRect();
 const finalRect={left:target.left||0,top:target.top||0,width:target.width||innerWidth,height:target.height||innerHeight};
 const a=({left:bounds.left+'px',top:bounds.top+'px',width:bounds.width+'px',height:bounds.height+'px',borderRadius:'13px',opacity:1});
 const b={left:finalRect.left+'px',top:finalRect.top+'px',width:finalRect.width+'px',height:finalRect.height+'px',borderRadius:'0px',opacity:1};
 const zoom=animateMotion(overlay,[a,b],600);
 return new Promise(resolve=>{
  let handed=false;
  function handoff(){if(handed)return;handed=true;onHandoff();}
  zoom.finished.catch(()=>{}).then(()=>{
   handoff();
   const fade=animateMotion(overlay,[{opacity:1},{opacity:0}],330);
   fade.finished.catch(()=>{}).then(()=>{overlay.remove();resolve();});
  });
 });
}

// V11 최초 진입 화면에서 조명 스위치를 켜기 전에는 진입 버튼 비활성화
// 기존 시뮬레이터는 변경하지 않음
let landingLit=false;
let landingMuted=false;
let switchSoundContext=null;
function playSwitchClick(){
 if(landingMuted||shouldReduce())return;
 try{
  const AudioCtx=window.AudioContext||window.webkitAudioContext;
  if(!AudioCtx)return;
  switchSoundContext ||= new AudioCtx();
  const ctx=switchSoundContext;
  if(ctx.state==='suspended')void ctx.resume();
  const rate=ctx.sampleRate,n=Math.round(rate*.042),buf=ctx.createBuffer(1,n,rate),data=buf.getChannelData(0);
  for(let i=0;i<n;i++){
   const env=Math.exp(-i/(rate*.006));
   data[i]=(Math.sin(i*1.93)*.42+Math.sin(i*.41)*.27+Math.sin(i*2.71)*.31)*env;
  }
  const src=ctx.createBufferSource(),gain=ctx.createGain();
  src.buffer=buf;gain.gain.value=.09;src.connect(gain);gain.connect(ctx.destination);src.start();
 }catch(e){console.debug('Switch audio unavailable',e)}
}
function setLandingLit(on,{sound=false}={}){
 landingLit=Boolean(on);
 const landing=$('#landing'),toggle=$('#intro-switch'),cta=$('#enter-space');
 if(!landing||!toggle||!cta)return;
 landing.classList.toggle('is-lit',landingLit);
 toggle.setAttribute('aria-checked',String(landingLit));
 toggle.setAttribute('aria-label',landingLit?'갤러리 조명 끄기':'갤러리 조명 켜기');
 $('#intro-hint').textContent=landingLit?'스위치를 눌러 조명을 끄세요':'스위치를 눌러 조명을 켜세요';
 toggle.querySelector('.switch-label').textContent=landingLit?'LIGHTS ON':'START';
 cta.disabled=!landingLit;
 cta.setAttribute('aria-hidden',String(!landingLit));
 if(sound)playSwitchClick();
}
function goHome(){
 closeComparison();state.detail=false;
 if(activePage!=='home')setLandingLit(false);
 if(activePage!=='studio'){document.body.classList.remove('detail-active','ui-hidden','panel-collapsed');$('#header-current').hidden=true;}
 void transitionPage('home');
}
function chooseTypes(){
 if(activePage==='home'&&!landingLit)return;
 closeComparison();state.detail=false;
 if(activePage!=='studio'){document.body.classList.remove('detail-active','ui-hidden','panel-collapsed');$('#header-current').hidden=true;}
 const switchView=transitionPage('types');
 // 진입 화면 전환을 방해하지 않도록 지연 로딩하고 공간 선택 전 시뮬레이터 사전 로딩
 void Promise.resolve(switchView).then(()=>new Promise(resolve=>setTimeout(resolve,65))).then(()=>prepareSimulator()).catch(()=>{});
}
function openGallery(type=state.filter){
 void prepareSimulator().catch(()=>{});
 closeComparison();if(editorUI && state.detail)refreshThumbnail(state.selected);
 const returning=activePage==='studio';
 state.detail=false;state.filter=type==='living'?'living':'bedroom';
 featuredId=returning&&getLayout(state.selected).type===state.filter?state.selected:(state.filter==='living'?'L01':'B01');
 $('#gallery').classList.remove('hidden');$('.gallery-heading').classList.remove('hidden');
 if(activePage!=='studio'){document.body.classList.remove('detail-active','ui-hidden','panel-collapsed');$('#header-current').hidden=true;}
 refreshFilters();
 void transitionPage('gallery',state.filter);
}
function gallery(){openGallery(getLayout(state.selected).type)}
function setCameraPreset(preset){
 closeComparison();state.eye=preset;setView('3d');
 if(preset==='overview')camera.reset();
 else{
  const positions=viewpoints(sceneFor(state.selected,false));const pose=positions[preset];
  if(!pose){camera.reset();state.eye='overview';}
  else camera.setEyeView(pose.eye,pose.target);
 }
 $('#camera-preset').value=state.eye;$('#dock-view-label').textContent=state.eye==='overview'?(getLayout(state.selected).type==='living'?'소파 시점':'서 있는 시점'):'전체 보기';dirty=true;
}
function closeComparison(){
 state.comparing=false;
 const overlay=$('#comparison-view');if(overlay)overlay.hidden=true;
 const b=$('#comparison-toggle');if(b)b.textContent='◐ ON/OFF 비교';
}
// 동일한 카메라로 두 번 렌더링하며 한 번은 설치된 조명을 모두 끔
// 일반 이미지로 저장하며 두 번째 실시간 WebGL Canvas나 색상 히트맵은 사용하지 않음
function captureFrame(lightsOverride=null){
 if(!state.detail||state.view!=='3d')return null;
 const scene=sceneFor(state.selected),patches=editorUI?.store.patches(state.selected)||{};
 const devices=lightsOverride??(lightingUI?.renderDevices()||[]);
 const lights=buildLighting(getLayout(state.selected),patches,devices);
 renderer.render({...scene,objects:[...scene.objects,...lights.objects,...closedBlinds(scene),...(camera.viewKind==='eye'?eyeShell(scene):[])]},camera,{evening:true,lights:lights.emitters,cinema:lights.cinema});
 return $('#scene-canvas').toDataURL('image/png');
}
function toggleComparison(){
 if(!EXTRA_FEATURES)return;
 if(state.comparing){closeComparison();return;}
 if(state.view!=='3d')setView('3d');
 if(lightingUI?.markersVisible())lightingUI.action('home');
 if(state.mode!=='test')setLightingMode('test');
 const active=lightingUI?.renderDevices()||[];
 const off=active.map(x=>({...x,on:false}));
 try{
  const before=captureFrame(off),after=captureFrame(active);
  if(!before||!after)throw Error('비교할 장면을 만들 수 없어.');
  $('#compare-before').src=before;$('#compare-after').src=after;
  $('#compare-slider').value=50;$('#compare-after').style.clipPath='inset(0 0 0 50%)';
  $('#comparison-view').hidden=false;state.comparing=true;
  $('#comparison-toggle').textContent='✕ 비교 닫기';
 }catch(e){console.warn(e);closeComparison();}
}
function downloadScene(){
 if(!EXTRA_FEATURES)return;
 if(!state.detail||state.view!=='3d')return;
 const canvas=$('#scene-canvas');
 // 선택한 배치·테스트 환경으로 캡처 직전에 다시 렌더링
 const scene=sceneFor(state.selected),patches=editorUI?.store.patches(state.selected)||{};
 const lights=buildLighting(getLayout(state.selected),patches,lightingUI?.renderDevices()||[]);
 const night=state.mode==='test';
 renderer.render({...scene,objects:[...scene.objects,...lights.objects.map(o=>night?o:{...o,emission:0}),...(night?closedBlinds(scene):[]),...(camera.viewKind==='eye'?eyeShell(scene):[])]},camera,{evening:night,lights:night?lights.emitters:[],cinema:night&&lights.cinema});
 const a=document.createElement('a');a.href=canvas.toDataURL('image/png');a.download=`RoomLightStudio_${state.selected}_${night?'night':'placement'}_${state.eye}.png`;a.click();
}
function updatePanelButton(){const closed=document.body.classList.contains('panel-collapsed');$('#panel-toggle').setAttribute('aria-expanded',String(!closed));$('#panel-toggle').innerHTML=closed?'◫ <span>설정 열기</span>':'◫ <span>설정 접기</span>';}
function attach(){
 if(!EXTRA_FEATURES){$('#comparison-toggle').hidden=true;$('#scene-capture').hidden=true;}
 $('#camera-preset').addEventListener('change',e=>setCameraPreset(e.target.value));
 $('#comparison-toggle').onclick=toggleComparison;
 $('#compare-close').onclick=closeComparison;
 $('#compare-slider').addEventListener('input',e=>{$('#compare-after').style.clipPath=`inset(0 0 0 ${Number(e.target.value)}%)`;});
 $('#scene-capture').onclick=downloadScene;
 $('#scene-canvas').addEventListener('pointerdown',()=>{if(state.comparing)closeComparison();});

 $('#mode-setup').onclick=()=>setLightingMode('setup');$('#mode-test').onclick=()=>setLightingMode('test');
 $('#back').onclick=gallery;$('#header-collection').onclick=chooseTypes;$('#header-home').onclick=goHome;$('#header-current').onclick=gallery;
 $('.identity').addEventListener('click',e=>{e.preventDefault();goHome()});
 $('#intro-switch').onclick=()=>setLandingLit(!landingLit,{sound:true});
 $('#intro-sound').onclick=()=>{landingMuted=!landingMuted;const b=$('#intro-sound');b.textContent=landingMuted?'소리 꺼짐':'소리 켜짐';b.setAttribute('aria-pressed',String(landingMuted));b.setAttribute('aria-label',landingMuted?'스위치 소리 켜기':'스위치 소리 끄기');b.title=landingMuted?'클릭음 꺼짐':'클릭음 켜짐';};
 $('#enter-space').onclick=chooseTypes;$('#types-back').onclick=goHome;
 $('#collection-back').onclick=chooseTypes;
 $('#feature-enter').onclick=()=>select(featuredId,$('.feature-model'));
 $('#gallery').addEventListener('keydown',e=>{if(!['ArrowLeft','ArrowRight','Home','End'].includes(e.key))return;const cards=[...$('#gallery').querySelectorAll('.room-card:not(.hidden)')];const index=cards.findIndex(b=>b.dataset.id===featuredId);const next=e.key==='Home'?0:e.key==='End'?cards.length-1:(index+(e.key==='ArrowRight'?1:-1)+cards.length)%cards.length;e.preventDefault();showFeature(cards[next].dataset.id);cards[next].focus();});
 $('#select-bedroom').onclick=()=>openGallery('bedroom');$('#select-living').onclick=()=>openGallery('living');
 $('#dock-add').onclick=()=>{setLightingMode('setup');lightingUI?.action('add');document.body.classList.remove('panel-collapsed','ui-hidden');updatePanelButton();};
 $('#dock-presets').onclick=()=>{lightingUI?.action('presets');document.body.classList.remove('panel-collapsed','ui-hidden');updatePanelButton();};
 $('#dock-view').onclick=()=>setCameraPreset(state.eye==='overview'?'standing':'overview');
 $('#dock-compare').onclick=toggleComparison;
 $('#dock-focus').onclick=()=>document.body.classList.toggle('ui-hidden');
 $('#restore-ui').onclick=()=>document.body.classList.remove('ui-hidden');
 $('#panel-toggle').onclick=()=>{document.body.classList.toggle('panel-collapsed');updatePanelButton();};$('#view-3d').onclick=()=>setView('3d');$('#view-plan').onclick=()=>setView('plan');
 $('#reset').onclick=()=>setCameraPreset('overview');
 const move=d=>{const i=LAYOUTS.findIndex(s=>s.id===state.selected);select(LAYOUTS[(i+d+12)%12].id)};
 $('#prev').onclick=()=>move(-1);$('#next').onclick=()=>move(1);
 $('#plan-canvas').addEventListener('click',event=>{
  if(!state.detail||state.view!=='plan'||!editorUI)return;
  const s=sceneFor(state.selected),rect=event.currentTarget.getBoundingClientRect();
  const u=(event.clientX-rect.left)/rect.width,v=(event.clientY-rect.top)/rect.height;
  const W=820,H=650,scale=Math.min((W-112)/s.room.w,(H-112)/s.room.d);
  const x=(u*W-W/2)/scale,z=(v*H-H/2)/scale;
  const hits=s.footprints.filter(f=>f.visible && x>=f.x-f.w/2&&x<=f.x+f.w/2&&z>=f.z-f.d/2&&z<=f.z+f.d/2);
  if(hits.length){hits.sort((a,b)=>a.w*a.d-b.w*b.d);editorUI.choose(hits[0].entityId);}
 });
 document.addEventListener('keydown',e=>{if(e.target instanceof HTMLInputElement)return;if(e.key==='Escape'&&state.detail){if(document.querySelector('.catalog-screen')){lightingUI?.action('back');}else gallery();}if(e.key==='ArrowRight'&&state.detail)move(1);if(e.key==='ArrowLeft'&&state.detail)move(-1);if((e.key==='r'||e.key==='R')&&state.detail)setCameraPreset('overview')});
}
// 모델의 배치가 일정하도록 이미지의 투명 여백 제거
function trimmedThumbnail(canvas){
 const c=document.createElement('canvas');c.width=canvas.width;c.height=canvas.height;
 const ctx=c.getContext('2d',{willReadFrequently:true});ctx.drawImage(canvas,0,0);
 const data=ctx.getImageData(0,0,c.width,c.height).data;
 let left=c.width,right=-1,top=c.height,bottom=-1;
 for(let y=0;y<c.height;y++)for(let x=0;x<c.width;x++)if(data[(y*c.width+x)*4+3]>12){left=Math.min(left,x);right=Math.max(right,x);top=Math.min(top,y);bottom=Math.max(bottom,y);}
 if(right<left||bottom<top)return canvas.toDataURL('image/png');
 const out=document.createElement('canvas');out.width=right-left+1;out.height=bottom-top+1;
 out.getContext('2d').drawImage(c,left,top,out.width,out.height,0,0,out.width,out.height);
 return out.toDataURL('image/png');
}
function updateThumbnail(id,url){
 thumbs.set(id,url);
 document.querySelectorAll(`[data-thumb="${id}"],[data-type-thumb="${id}"]`).forEach(img=>img.src=url);
 if(featuredId===id)$('#feature-image').src=url;
}
function refreshThumbnail(id){
 if(!thumbnailRenderer||!thumbCanvas)return;
 const s=getLayout(id),tCam=new OrbitCamera(thumbCanvas,{interactive:false,room:s.type});
 configureThumb(tCam,id);
 thumbnailRenderer.render(sceneFor(id,false),tCam,{background:[0,0,0,0]});
 updateThumbnail(id,trimmedThumbnail(thumbCanvas));
}
// 월드 좌표의 설치 위치를 Canvas 위의 클릭 가능한 HTML 요소로 표시
const markerMap=new Map();
function clipPoint(point,view,projection){
 const mult=(m,v)=>[0,1,2,3].map(r=>m[r]*v[0]+m[4+r]*v[1]+m[8+r]*v[2]+m[12+r]*v[3]);
 const v=mult(projection,mult(view,[...point,1]));
 return v[3]>.001?[v[0]/v[3],v[1]/v[3],v[2]/v[3]]:null;
}
function clearMarkers(){for(const el of markerMap.values())el.remove();markerMap.clear();}
function renderMarkers(slots){
 const overlay=$('#slot-markers');
 if(!overlay||state.mode!=='setup'||!lightingUI?.markersVisible()){clearMarkers();return;}
 const used=new Set(lightingUI.devices().map(d=>d.slotId));
 const valid=slots.filter(q=>!used.has(q.id));
 const keep=new Set(valid.map(q=>q.id));
 for(const [id,el] of markerMap)if(!keep.has(id)){el.remove();markerMap.delete(id);}
 const canvas=$('#scene-canvas'),rect=canvas.getBoundingClientRect();
 const mats=camera.matrices(rect.width/Math.max(1,rect.height));
 for(const slot of valid){
  let el=markerMap.get(slot.id);
  if(!el){el=document.createElement('button');el.type='button';el.className='slot-pin';el.textContent='+';el.title=slot.label;el.setAttribute('aria-label',slot.label);el.dataset.slot=slot.id;el.onclick=()=>lightingUI.chooseMarker(slot.id);overlay.append(el);markerMap.set(slot.id,el);}
  const ndc=clipPoint([slot.x,slot.y+.16,slot.z],mats.view,mats.projection);
  if(!ndc||Math.abs(ndc[0])>1.03||Math.abs(ndc[1])>1.03){el.style.display='none';continue;}
  el.style.display='block';el.style.left=`${(ndc[0]*.5+.5)*100}%`;el.style.top=`${(-ndc[1]*.5+.5)*100}%`;
 }
}
let engineReady=null;
function prepareSimulator(){
 if(!engineReady) engineReady=startSimulator().catch(error=>{engineReady=null;displayError(error);throw error;});
 return engineReady;
}
async function startSimulator(){
 const sources=await Promise.all(['scene.vert.glsl','scene.frag.glsl'].map(async name=>{const res=await fetch(new URL(`./shaders/${name}`,import.meta.url));if(!res.ok)throw new Error(name+' 셰이더 파일을 읽을 수 없습니다.');return res.text()}));
 renderer=new Renderer($('#scene-canvas'),...sources);camera=new OrbitCamera($('#scene-canvas'));
 editorUI=createEditorUI({layouts:LAYOUTS,onSceneChange:invalidate,onSelectionChange:invalidate,
  onSave:(room)=>{refreshThumbnail(room)},getWarnings:()=>findWarnings(sceneFor(state.selected,false))});
 lightingUI=new LightingUI({root:$('#lighting-panel'),getScene:getLayout,getPatches:id=>editorUI?.store.patches(id)||{},onChange:(reason)=>{if(state.comparing)closeComparison();beginLightingChange(reason);dirty=true;}});
 // 브라우저의 WebGL 컨텍스트 수 제한을 고려해 하나의 별도 Canvas에서 12개 미리보기 생성
 thumbCanvas=document.createElement('canvas');thumbCanvas.width=720;thumbCanvas.height=460;
 thumbnailRenderer=new Renderer(thumbCanvas,...sources,{transparent:true});
 for(const s of LAYOUTS){
  const tCam=new OrbitCamera(thumbCanvas,{interactive:false,room:s.type});configureThumb(tCam,s.id);
  thumbnailRenderer.render(sceneFor(s.id,false),tCam,{background:[0,0,0,0]});
  updateThumbnail(s.id,trimmedThumbnail(thumbCanvas));
  await new Promise(resolve=>setTimeout(resolve,0));
 }
 function frame(){if(state.detail&&state.view==='3d'){
   if(state.comparing){raf=requestAnimationFrame(frame);return;}
   const scene=sceneFor(state.selected),patches=editorUI?.store.patches(state.selected)||{};
   // 설치 위치의 기준 좌표는 원본 배치를 기준으로 한 번만 계산
   // 이미 편집된 장면을 전달하면 가구 편집 설정이 중복 적용됨
   const visualDevices=renderedDevices();
   const lights=buildLighting(getLayout(state.selected),patches,visualDevices);
   lastDisplayedDevices=visualDevices.map(d=>({...d}));
   // 설치 위치를 선택할 때 밝은 배치 보기로 전환
   if(lightingUI?.markersVisible()&&state.mode==='test')setLightingMode('setup');
   const test=state.mode==='test';
   const lampObjects=test?lights.objects:lights.objects.map(o=>({...o,emission:0}));
   renderer.render({...scene,objects:[...scene.objects,...lampObjects,...(test?closedBlinds(scene):[]),...(camera.viewKind==='eye'?eyeShell(scene):[])]},camera,{evening:test,lights:test?lights.emitters:[],cinema:test&&lights.cinema,background:test?undefined:[1,1,1,1]});
   renderMarkers(lights.slots);
  }else clearMarkers();raf=requestAnimationFrame(frame)}
 raf=requestAnimationFrame(frame);
}
function run(){makeCards();attach();}
run();
