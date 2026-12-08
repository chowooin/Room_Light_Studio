import {Renderer} from '../core/renderer.js';
import {OrbitCamera} from '../core/camera.js';
import {CATALOG,VERDICT_LABEL,CATEGORY_LABEL,referenceUrl} from './catalog.js';
import {makeLamp} from './models.js';
const $=s=>document.querySelector(s);
const canvas=$('#lamp-canvas');
const state={id:new URL(location.href).searchParams.get('id')||'t01',category:'all',verdict:'all'};
let renderer,camera,objects=[];
const ground=[{mesh:'cube',position:[0,-.095,0],scale:[5.3,.18,4.5],color:'#e5ddd0',mat:0},{mesh:'cylinder',position:[0,.018,0],scale:[1.56,.05,1.56],color:'#cfbba4',mat:1}];
function drawScene(){if(renderer&&camera)renderer.render({objects},camera,{evening:false})}
const updateView=()=>{
 const item=CATALOG.find(q=>q.id===state.id)||CATALOG[0];state.id=item.id;
 const model=makeLamp(item);
 objects=[...ground,...model.objects];
 camera.target=[0,item.category==='floor'?1.58:.73,0];
 camera.yaw=.23;camera.pitch=.18;camera.radius=item.category==='floor'?7.8:item.category==='wall'?4.25:4.25;
 if(item.id==='f10'){camera.target=[.5,1.48,0];camera.radius=8.4}
 $('#model-title').textContent=item.model;
 $('#brand').textContent=`${item.brand} · ${CATEGORY_LABEL[item.category]} · ${item.id.toUpperCase()}`;
 $('#badge').textContent=VERDICT_LABEL[item.verdict];
 $('#partCount').textContent=`직접 제작한 메시 부품 ${model.objects.length}개`;
 $('#judge').textContent=VERDICT_LABEL[item.verdict];$('#judge').className=`judge ${item.verdict}`;
 $('#rationale').textContent=item.reason;
 const link=$('#reference');if(item.brand==='IKEA'){link.href=referenceUrl(item);link.textContent='이케아 공식 사이트에서 실제품 검색 ↗';link.hidden=false}else{link.hidden=true;}
 document.querySelectorAll('.tile').forEach(el=>el.classList.toggle('active',el.dataset.id===item.id));
 drawScene();
};
function visible(){return CATALOG.filter(q=>(state.category==='all'||q.category===state.category)&&(state.verdict==='all'||q.verdict===state.verdict))}
function renderTiles(){const tiles=$('#tiles');tiles.innerHTML='';const subset=visible();$('#count').textContent=`${subset.length} / 64종`;
 for(const item of subset){const tile=document.createElement('button');tile.className='tile';tile.dataset.id=item.id;tile.type='button';
 const path=`/assets/lamps/${item.id}.png`;
 tile.innerHTML=`<img src="${path}" loading="lazy" alt="${item.model} WebGL 직접 제작 미리보기"><div class="tile-desc"><span class="num">${item.id.toUpperCase()} · ${CATEGORY_LABEL[item.category]}</span><strong>${item.model}</strong><span class="grade">${VERDICT_LABEL[item.verdict]}</span></div>`;
 tile.querySelector('img').onerror=()=>{const ph=document.createElement('div');ph.className='img-placeholder';ph.textContent='실시간 모델';tile.querySelector('img')?.replaceWith(ph)};
 tile.onclick=()=>{state.id=item.id;updateView()};tiles.append(tile)}
 updateView();}
function stats(){const boxes=[['64','3D 모델 제작'],[String(CATALOG.filter(q=>q.verdict==='candidate').length),'형태 재현 유망'],[String(CATALOG.filter(q=>q.verdict==='review').length),'보완·대조 필요'],[String(CATALOG.filter(q=>q.verdict==='exclude').length),'현재 제외']];$('#stats').innerHTML=boxes.map(([n,s])=>`<div class="stat"><strong>${n}</strong><span>${s}</span></div>`).join('')}
function filters(){document.querySelectorAll('[data-category]').forEach(b=>b.onclick=()=>{state.category=b.dataset.category;document.querySelectorAll('[data-category]').forEach(q=>q.classList.toggle('selected',q===b));if(!visible().some(q=>q.id===state.id))state.id=visible()[0]?.id||'t01';renderTiles()});document.querySelectorAll('[data-verdict]').forEach(b=>b.onclick=()=>{state.verdict=b.dataset.verdict;document.querySelectorAll('[data-verdict]').forEach(q=>q.classList.toggle('selected',q===b));if(!visible().some(q=>q.id===state.id))state.id=visible()[0]?.id||'t01';renderTiles()})}
async function init(){
 const shader=await Promise.all(['scene.vert.glsl','scene.frag.glsl'].map(async n=>{const response=await fetch(`/src/shaders/${n}`);if(!response.ok)throw Error(n);return response.text()}));
 renderer=new Renderer(canvas,...shader);camera=new OrbitCamera(canvas);stats();filters();renderTiles();
 $('#reset-view').onclick=updateView;
 window.__lampLab={choose(id){if(!CATALOG.some(q=>q.id===id))throw Error(`unknown id ${id}`);state.id=id;updateView();return {id,partCount:objects.length}},get chosen(){return state.id},get renderOK(){return canvas.width>0&&canvas.height>0}};
 function frame(){drawScene();requestAnimationFrame(frame)}frame();
}
init().catch(e=>{console.error(e);document.querySelector('#model-title').textContent=`초기화 오류: ${e.message}`});
