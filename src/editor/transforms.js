// 가구 편집 시 V5의 원본 기하 구조는 수정하지 않음
// 각 편집 객체는 layouts.js에서 생성한 WebGL 기본 도형의 그룹이며 고정 ID 사용
const RAD=Math.PI/180;
export const FIELDS=['x','y','z','rotation','sx','sy','sz','visible'];
export const DEFAULTS={y:0,rotation:0,sx:1,sy:1,sz:1,visible:true};
const categoryColors={bed:'#8295a3',desk:'#c99e70',sofa:'#f0e5d7',armchair:'#eee5d7',rug:'#e5d8ba',wardrobe:'#ded4ca',shelf:'#b38c66'};

export function entityValues(base,patch={}){
 return {x:base.x,y:0,z:base.z,rotation:0,sx:1,sy:1,sz:1,visible:true,...patch};
}

export function transformPoint(x,z,anchor,edit){
 const c=Math.cos(edit.rotation*RAD),s=Math.sin(edit.rotation*RAD);
 const u=(x-anchor.x)*edit.sx,v=(z-anchor.z)*edit.sz;
 return [edit.x+u*c+v*s,edit.z-u*s+v*c];
}

export function footprintOf(entity,scene,patch={}){
 const vals=entityValues(entity,patch);
 const known=scene.footprints.find(f=>f.entityId===entity.id);
 // 주요 가구의 바닥 점유 영역은 V5 설계 기준 사용
 // 작은 장식 객체의 점유 영역은 기본 3D 도형을 기준으로 근사
 let source=known;
 if(!source){
  const items=scene.objects.filter(o=>o.entityId===entity.id && o.mat!==7);
  if(items.length){
   let lx=Infinity,ux=-Infinity,lz=Infinity,uz=-Infinity;
   for(const o of items){
    const co=Math.abs(Math.cos(o.rotation||0)),si=Math.abs(Math.sin(o.rotation||0));
    const dx=(co*o.scale[0]+si*o.scale[2])/2;
    const dz=(si*o.scale[0]+co*o.scale[2])/2;
    lx=Math.min(lx,o.position[0]-dx);ux=Math.max(ux,o.position[0]+dx);
    lz=Math.min(lz,o.position[2]-dz);uz=Math.max(uz,o.position[2]+dz);
   }
   source={x:(lx+ux)/2,z:(lz+uz)/2,w:ux-lx,d:uz-lz};
  }else{source={x:entity.x,z:entity.z,w:.45,d:.45};}
 }
 const [x,z]=transformPoint(source.x,source.z,entity,vals);
 const a=vals.rotation*RAD,c=Math.abs(Math.cos(a)),s=Math.abs(Math.sin(a));
 const ww=source.w*vals.sx,dd=source.d*vals.sz;
 return {...source,entityId:entity.id,name:entity.label,x,z,w:ww*c+dd*s,d:ww*s+dd*c,
   angle:vals.rotation,visible:vals.visible,edited:Boolean(Object.keys(patch).length)};
}

function outline(footprint){
 const {x,z,w,d}=footprint,stroke='#f0be72',t=.035,h=.022,y=.125;
 return [
  {mesh:'cube',position:[x,y,z-d/2],scale:[w,h,t],color:stroke,mat:0,rotation:0},
  {mesh:'cube',position:[x,y,z+d/2],scale:[w,h,t],color:stroke,mat:0,rotation:0},
  {mesh:'cube',position:[x-w/2,y,z],scale:[t,h,d],color:stroke,mat:0,rotation:0},
  {mesh:'cube',position:[x+w/2,y,z],scale:[t,h,d],color:stroke,mat:0,rotation:0}
 ];
}

export function buildEditedScene(scene,patches={},selectedId=null,showOutline=true){
 const maps=new Map(scene.entities.map(entity=>[entity.id,{base:entity,patch:patches[entity.id]||{}}]));
 const objects=[];
 for(const o of scene.objects){
  if(!o.entityId){objects.push(o);continue;}
  const data=maps.get(o.entityId);if(!data){objects.push(o);continue;}
  const edit=entityValues(data.base,data.patch);
  if(!edit.visible)continue;
  // 변경 사항이 없으면 재질과 법선을 포함한 V5 원본 모델 부품 재사용
  if(Object.keys(data.patch).length===0){objects.push(o);continue;}
  const [x,z]=transformPoint(o.position[0],o.position[2],data.base,edit);
  objects.push({...o,
   position:[x,edit.y+o.position[1]*edit.sy,z],
   scale:[o.scale[0]*edit.sx,o.scale[1]*edit.sy,o.scale[2]*edit.sz],
   rotation:(o.rotation||0)+edit.rotation*RAD
  });
 }
 const footprints=scene.entities.map(entity=>footprintOf(entity,scene,patches[entity.id]||{}));
 if(selectedId && showOutline){
  const selected=footprints.find(f=>f.entityId===selectedId);
  if(selected?.visible)objects.push(...outline(selected));
 }
 return {...scene,objects,footprints,originalFootprints:scene.footprints};
}

export function findWarnings(scene){
 const warnings=[];
 const important=scene.footprints.filter(f=>f.visible && scene.originalFootprints?.some(q=>q.entityId===f.entityId));
 // 주요 가구에만 확정적인 충돌 경고 적용
 // 작은 장식과 러그는 침대, 테이블 등 주변 객체와 의도적으로 겹칠 수 있음
 for(const f of important){
  const W=scene.room.w/2,D=scene.room.d/2,eps=.08;
  if(f.x-f.w/2 < -W-eps || f.x+f.w/2>W+eps || f.z-f.d/2 < -D-eps || f.z+f.d/2>D+eps){
   warnings.push(`${f.name}: 방 경계 밖으로 나갔어.`);
  }
  if(scene.type==='bedroom'){
   const a=Math.min(f.x+f.w/2,W)-Math.max(f.x-f.w/2,W-1.40);
   const b=Math.min(f.z+f.d/2,D)-Math.max(f.z-f.d/2,D-1.38);
   if(a>.12&&b>.12)warnings.push(`${f.name}: 오른쪽 아래 출입문 열림 영역과 겹쳐.`);
  }
 }
 for(let i=0;i<important.length;i++)for(let j=i+1;j<important.length;j++){
  const a=important[i],b=important[j];
  const origA=scene.originalFootprints.find(q=>q.entityId===a.entityId);
  const origB=scene.originalFootprints.find(q=>q.entityId===b.entityId);
  if(origA?.group && origA.group===origB?.group)continue;
  const u=Math.min(a.x+a.w/2,b.x+b.w/2)-Math.max(a.x-a.w/2,b.x-b.w/2);
  const v=Math.min(a.z+a.d/2,b.z+b.d/2)-Math.max(a.z-a.d/2,b.z-b.d/2);
  if(u>.18&&v>.18)warnings.push(`${a.name} · ${b.name}: 주요 가구가 겹쳐.`);
 }
 return [...new Set(warnings)];
}

export const colorForEntity=kind=>categoryColors[kind]||'#d5c5ad';
