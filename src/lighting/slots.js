// 공간별 설치 위치 설정, 가구 편집 상태에 따라 상판 설치 위치 갱신
// 조명 종류와 설치 위치가 실제 배치에 적합한 조합만 표시
import {entityValues,transformPoint,footprintOf} from '../editor/transforms.js';
const inBounds=(x,z,s,margin=.45)=>Math.abs(x)<s.room.w/2-margin&&Math.abs(z)<s.room.d/2-margin;
const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
const labels={table:'테이블 램프',floor:'플로어 스탠드',desk:'데스크 램프',wall:'벽 조명'};
export const CATEGORY_LABELS=labels;
export const CATEGORY_ICONS={table:'◉',floor:'♧',desk:'⌁',wall:'▯'};
const named=e=>e.label||e.kind;

function makeBaseSlots(scene){
 const patches={};
 const output=[];const used=new Set();
 const add=(id,label,category,x,y,z,rotation=0,anchorId=null)=>{
  if(![x,y,z].every(Number.isFinite)||!inBounds(x,z,scene,.27)||used.has(id))return;
  used.add(id);output.push({id,label,category,x,y,z,rotation,anchorId});
 };
 const all=scene.entities.filter(e=>entityValues(e,patches[e.id]).visible);
 const footprints=all.map(e=>footprintOf(e,scene,patches[e.id]||{}));
 const anchor=(e,dx,dz)=>{
  const v=entityValues(e,patches[e.id]||{});
  return transformPoint(e.x+dx,e.z+dz,e,v);
 };
 const dims=e=>{
  const f=footprintOf(e,scene,patches[e.id]||{});
  return f.w>f.d?'horizontal':'vertical';
 };
 for(const e of all){
  if(e.kind==='desk'){
   const primary=scene.footprints.find(f=>f.entityId===e.id);
   const along=(primary?.w||0)>(primary?.d||0)?'x':'z';
   for(const [name,sign] of [['왼쪽',-1],['오른쪽',1]]){
    const q=anchor(e,along==='x'?sign*Math.min(1.05,(primary?.w||2.7)*.31):0,along==='z'?sign*Math.min(1.05,(primary?.d||2.7)*.31):0);
    add(`${e.id}-${name}`,`${named(e)} · ${name}`, 'table,desk',q[0],.845,q[1],0,e.id);
   }
  }
  if(e.kind==='nightstand'||e.kind==='sideTable'){
   const q=anchor(e,0,0);
   // 거실의 사이드 테이블에 독서용 소형 데스크 램프 설치 허용
   // 동일한 상판을 공유하므로 데스크 램프 선택 시 테이블 램프 교체
   add(`${e.id}-top`,`${e.kind==='nightstand'?'협탁':'사이드 테이블'} 위`, e.kind==='sideTable' && scene.type==='living'?'table,desk':'table',q[0],e.kind==='nightstand'?.81:.66,q[1],0,e.id);
  }
  if(e.kind==='cabinet'){
   const q=anchor(e,0,0);
   add(`${e.id}-top`,`${named(e)} 상판`, 'table',q[0],.98,q[1],0,e.id);
  }
 }

 // 대형 TV로 인해 공간이 부족한 TV 수납장에는 조명 설치 위치를 설정하지 않음
 const candidates=scene.type==='bedroom'
  ? [[-3.15,2.7],[3.15,-2.8],[2.35,2.05],[-1.55,2.9],[-2.4,-1.15],[2.5,-1.2],[-.35,3.5],[.85,-2.9],[-3.25,.65],[3.25,1.5],[1.45,3.0]]
  : [[-4.5,-3.45],[3.4,-3.45],[3.5,3.45],[-4.25,3.50],[-2.25,3.60],[1.70,-3.35],[2.7,2.75],[-3.7,-2.9],[.0,3.50]];
 let count=0;
 for(const [x,z] of candidates){
  if(!inBounds(x,z,scene,.48))continue;
  if(scene.type==='bedroom'&&x>scene.room.w/2-1.6&&z>scene.room.d/2-1.55)continue;
  // 주요 가구, 식물 및 사이드 테이블은 피하고 러그는 충돌 검사에서 제외
  const touching=footprints.some(f=>{
    const e=all.find(e=>e.id===f.entityId);
    if(!e||['rug','wallDisplay','flutedPanel','galleryFrames','wallArt'].includes(e.kind))return false;
    return Math.abs(x-f.x)<f.w/2+.39&&Math.abs(z-f.z)<f.d/2+.39;
  });
  if(touching||output.some(q=>q.category==='floor'&&Math.hypot(q.x-x,q.z-z)<1.3))continue;
  add(`floor-${count+1}`,`${scene.type==='bedroom'?'침실':'거실'} 바닥 ${count+1}`,'floor',x,.08,z);count++;
  if(count===3)break;
 }
 // 벽 조명의 설치판은 기존 왼쪽 벽에 배치
 // 벽이 없는 전면과 큰 후면 창문은 설치 대상에서 제외
 const wallX=-scene.room.w/2+.30;
 const cands=scene.type==='bedroom'?[-.70,2.65,-2.00,1.15,3.38,-3.20]:[.72,-.7,2.70,-2.65,1.45,3.65,-3.55];
 count=0;
 for(const z of cands){
  if(!inBounds(wallX,z,scene,.18))continue;
  const blocked=footprints.some(f=>{
   const e=all.find(q=>q.id===f.entityId);
   if(!e||!['shelf','wardrobe','flutedPanel','wallDisplay','galleryFrames'].includes(e.kind))return false;
   // 선반은 벽면 설치 공간을 막지만 소파 위는 조명 설치 가능
   return f.x-f.w/2<wallX+.4 && f.x+f.w/2>wallX-.25 && Math.abs(z-f.z)<f.d/2+.40;
  });
  if(blocked)continue;
  add(`wall-${count+1}`,`왼쪽 벽 · ${count+1}번`,'wall',wallX,1.34,z,Math.PI/2);count++;
  if(count>=3)break;
 }
 // 파노라마 창문 양옆에 남아 있는 두 개의 후면 벽 사용
 // 오른쪽 절개 벽과 달리 해당 벽에는 벽 조명 설치 가능
 const rearWindow=scene.type==='bedroom'?5.2:8.6;
 const band=(scene.room.w-rearWindow)/2;
 const wallZ=-scene.room.d/2+.38;
 for(const [key,sign] of [['left',-1],['right',1]]){
  const x=sign*(rearWindow/2+band/2);
  const touching=footprints.some(f=>{
   const e=all.find(q=>q.id===f.entityId);
   if(!e||!['shelf','wardrobe','wallDisplay','flutedPanel','tallTree','galleryFrames','wallArt'].includes(e.kind))return false;
   return Math.abs(x-f.x)<f.w/2+.38 && Math.abs(wallZ-f.z)<f.d/2+.38;
  });
  if(!touching)add(`wall-rear-${key}`,`창가 ${key==='left'?'왼쪽':'오른쪽'} 고정 벽`,'wall',x,1.36,wallZ,0);
 }
 return output;
}
// 설치 ID는 원본 배치를 기준으로 생성하며 가구 이동 시 다시 부여하지 않음
// V7/V7.2에 저장된 조명 설치 위치와 A/B JSON 호환성 유지
const baselineCache=new WeakMap();
const blockingKinds=new Set(['bed','sofa','armchair','wardrobe','shelf','desk','cabinet','nightstand','sideTable',
 'diningTable','diningChair','ottoman','coffeeTable','tvConsole','mediaSideboard','sculpturalBench','roundPouf',
 'plant','tallTree','wallDisplay','flutedPanel','galleryFrames','wallArt']);
const wallBlockers=new Set(['wardrobe','shelf','wallDisplay','flutedPanel','galleryFrames','wallArt','tallTree']);
// 높이의 보수적인 근사값만 캐시에 저장하고 메시와 광원 간 충돌은 계산하지 않음
const heightCache=new WeakMap();
function baseHeights(scene){
 if(!heightCache.has(scene)){
  const heights=new Map();
  for(const o of scene.objects){if(!o.entityId||o.mat===7)continue;
   heights.set(o.entityId,Math.max(heights.get(o.entityId)||0,o.position[1]+o.scale[1]/2));
  }
  heightCache.set(scene,heights);
 }
 return heightCache.get(scene);
}
export function makeSlots(scene,patches={}){
 let base=baselineCache.get(scene);
 if(!base){base=makeBaseSlots(scene);baselineCache.set(scene,base);}
 if(!Object.keys(patches).length)return base;
 const byId=new Map(scene.entities.map(e=>[e.id,e]));
 const heights=baseHeights(scene);
 const live=scene.entities.filter(e=>entityValues(e,patches[e.id]||{}).visible);
 const obstacles=live.filter(e=>blockingKinds.has(e.kind)).map(e=>{
  const vals=entityValues(e,patches[e.id]||{});
  return {id:e.id,kind:e.kind,f:footprintOf(e,scene,patches[e.id]||{}),
   original:footprintOf(e,scene,{}),top:vals.y+(heights.get(e.id)||0)*vals.sy};
 });
 return base.flatMap(s=>{
  let next=s;
  if(s.anchorId){
   const anchor=byId.get(s.anchorId);
   if(!anchor||!entityValues(anchor,patches[anchor.id]||{}).visible)return [];
   const vals=entityValues(anchor,patches[anchor.id]||{});
   const [x,z]=transformPoint(s.x,s.z,anchor,vals);
   next={...s,x,y:vals.y+s.y*vals.sy,z};
  }
  if(!inBounds(next.x,next.z,scene,next.category==='floor'?.46:.24))return [];
  const wall=next.category==='wall',floor=next.category==='floor';
  // 가구 편집으로 수납장이나 소파가 기존 조명 설치 위치를 막을 수 있음
  // 러그와 설치면 자체의 기준 객체는 의도된 겹침이므로 충돌 검사에서 제외
  const blocked=obstacles.some(o=>{
   if(o.id===next.anchorId)return false;
   if(wall && !wallBlockers.has(o.kind))return false;
   if(!wall && !floor && ['wallDisplay','galleryFrames','wallArt','flutedPanel'].includes(o.kind))return false;
   const pad=floor?.34:wall?.30:.20;
   const depth=(point,f)=>Math.min(f.w/2+pad-Math.abs(point.x-f.x),f.d/2+pad-Math.abs(point.z-f.z));
   const current=depth(next,o.f);
   if(current<=0)return false;
   // V7.2에서 유효했던 기존 설치 위치 유지
   // 보수적으로 계산한 직사각형 점유 영역이 주변 가구와 약간 겹치는 경우도 포함
   // 새롭게 발생하거나 크게 증가한 겹침만 설치 제한
   const original=depth(s,o.original);
   if(current<=Math.max(0,original)+.045)return false;
   // 협탁 상판은 벽면 장식 아래에 배치 가능
   return floor ? o.top>.32 : wall ? o.top>next.y+.10 : o.top>next.y+.12;
  });
  return blocked?[]:[next];
 });
}
export function slotAllows(slot,category){return !!slot&&slot.category.split(',').includes(category);}
export function categoriesAt(slot){return slot.category.split(',');}
