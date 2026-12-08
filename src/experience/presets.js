// 공간의 용도에 맞는 조명 프리셋 구성: 침실과 영화 감상 공간 구분
// 기존 32개 디자인, 안전한 설치 위치 및 V7 조명 설정 유지
import {makeSlots,slotAllows} from '../lighting/slots.js';
import {SELECTED} from '../lighting/simulator.js';

export const PRESETS = Object.freeze({
 'bed-relax': {type:'bedroom',name:'편안한 휴식',desc:'협탁 주변에 따뜻하고 은은한 빛',specs:[['table','t01',34,'warm'],['floor','f09',23,'warm']]},
 'bed-focus': {type:'bedroom',name:'공부·작업',desc:'책상에는 집중광, 주변에는 약한 보조광',specs:[['desk','d03',76,'neutral'],['table','t03',26,'warm']]},
 'bed-read': {type:'bedroom',name:'잠들기 전 독서',desc:'책을 읽기 좋은 작업광과 부드러운 주변광',specs:[['desk','d01',55,'warm'],['table','t02',26,'warm']]},
 'bed-sleep': {type:'bedroom',name:'취침 준비',desc:'숙면을 방해하지 않도록 매우 낮은 따뜻한 빛',specs:[['table','t01',18,'warm'],['wall','w01',12,'warm']]},
 'living-relax': {type:'living',name:'거실 휴식',desc:'소파와 주변 벽에 부드럽게 퍼지는 따뜻한 조명',specs:[['floor','f09',46,'warm'],['table','t01',31,'warm']]},
 'living-movie': {type:'living',name:'영화 감상',desc:'TV 뒤 은은한 바이어스 조명과 최소한의 주변광',specs:[['wall','w04',15,'warm'],['floor','f11',10,'warm']]},
 'living-social': {type:'living',name:'대화·손님맞이',desc:'소파·테이블·벽면을 골고루 밝히는 조명',specs:[['table','t02',80,'neutral'],['floor','f09',78,'warm']]},
 'living-read': {type:'living',name:'거실 독서',desc:'소파 옆 집중광과 낮은 주변 조도',specs:[['desk','d03',88,'neutral'],['floor','f03',15,'warm']]}
});

export function presetsFor(scene){
 const room=typeof scene==='string'?scene:scene?.id;
 const type=typeof scene==='string'?(scene.startsWith('B')?'bedroom':'living'):scene?.type;
 return Object.entries(PRESETS).filter(([,p])=>p.type===type&&(!p.only||p.only.includes(room)));
}

export function buildPreset(scene,patches={},id='bed-relax'){
 const p=PRESETS[id];
 if(!p||!presetsFor(scene).some(([key])=>key===id))return [];
 const slots=makeSlots(scene,patches),used=new Set(),out=[];
 // 공간별 프리셋은 각 종류의 첫 번째 설치 가능 조명만 선택하지 않도록 구성
 // 소파 관측 시 TV 벽의 서로 다른 영역을 확인할 수 있도록 설정
 // 조명 상황에 따라 거실 가구에 나타나는 밝기 차이 표현
 const footprints=scene.footprints||[];
 const tv=footprints.find(f=>f.name.includes('TV'));
 const sofa=footprints.find(f=>f.name.includes('소파'));
 const sqdist=(a,b)=>b?(a.x-b.x)**2+(a.z-b.z)**2:0;
 function placementScore(slot,category){
  if(p.type!=='living')return 0;
  if(id==='living-movie')return category==='wall'?-sqdist(slot,tv):category==='floor'?-sqdist(slot,tv):0;
  if(id==='living-relax')return category==='floor'?-sqdist(slot,tv):category==='table'?-sqdist(slot,sofa):0;
  if(id==='living-social')return (category==='table'||category==='floor')?-sqdist(slot,tv):0;
  if(id==='living-read')return (category==='desk'||category==='floor')?-sqdist(slot,sofa):0;
  return 0;
 }
 const fallback=p.type==='bedroom'?[['table','t01',26,'warm'],['floor','f09',20,'warm'],['wall','w01',16,'warm']]:[['table','t01',26,'warm'],['floor','f09',25,'warm'],['wall','w01',18,'warm']];
 for(const [category,designId,intensity,color] of [...p.specs,...fallback]){
  if(out.length>=2)break;
  const slot=slots.filter(s=>slotAllows(s,category)&&!used.has(s.id)).sort((a,b)=>placementScore(b,category)-placementScore(a,category))[0];
  if(!slot||!SELECTED[category]?.includes(designId))continue;
  used.add(slot.id);
  out.push({id:`preset-${id}-${out.length+1}`,slotId:slot.id,category,designId,on:true,color,intensity,yaw:0,tilt:22,spread:42,wallMode:'both'});
 }
 return out;
}
