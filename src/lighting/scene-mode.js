// 기존 주간 창문을 유지하는 가역적 야간 모드
// 테스트 모드에서만 가벼운 베네시안 블라인드 표시
import {box} from '../scene/models.js';
const blindsCache=new Map();
export function closedBlinds(scene){
 const key=scene.type;
 if(blindsCache.has(key))return blindsCache.get(key);
 const a=[];
 const bedroom=scene.type==='bedroom';
 const width=bedroom?5.2:8.60;
 const low=bedroom?.64:.27,hi=bedroom?2.99:3.12;
 const z=-scene.room.d/2+.34;
 const span=hi-low;
 // 블라인드 틈으로 야간 도시 배경이 드러나지 않도록 차단층 추가
 box(a,0,(low+hi)/2,z-.035,width-.08,span-.05,.035,'#a69f96');
 // 여러 개의 좁은 가로 띠를 이용해 내려온 블라인드 형태 표현
 // 복잡한 투명 텍스처나 창문 기하 구조 변경 없이 구현
 const count=bedroom?27:32;
 for(let i=0;i<count;i++){
  const y=low+(i+.5)*span/count;
  box(a,0,y,z+.036,width-.07,span/count*.84,.080,i%2===0?'#c0b8ad':'#b6aea3');
 }
 box(a,0,hi-.035,z+.055,width+.11,.10,.15,'#bdb4a8');
 box(a,0,low+.025,z+.055,width+.11,.055,.10,'#a89d8d');
 blindsCache.set(key,a);return a;
}
