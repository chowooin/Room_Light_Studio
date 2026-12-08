// 공간별 눈높이 고정 관측 시점 설정, 기존 전체 공간 Orbit Camera 유지
const clamp=(v,lo,hi)=>Math.max(lo,Math.min(hi,v));
export function viewpoints(scene){
 const W=scene.room.w,D=scene.room.d;
 if(scene.type==='bedroom'){
  return {standing:{label:'서 있는 시점',eye:[0,1.65,clamp(D*.28,.9,2.7)],target:[0,1.30,-D*.26]}};
 }
 const footprints=(scene.footprints||[]).filter(f=>f.visible!==false);
 const sofas=footprints.filter(f=>f.name.includes('소파'));
 const tv=footprints.find(f=>f.name.includes('TV'));
 // 거실 다섯 곳은 긴 소파가 왼쪽 벽에 배치되어 TV를 향함
 // 대면형 소파 공간(L03)은 앞쪽에 별도의 착석 관측 위치 설정
 let sofa=sofas.find(s=>s.w<s.d)||sofas[0];
 if(scene.id==='L03')sofa=sofas.find(s=>s.z<0)||sofas[0];
 if(!sofa||!tv)return {standing:{label:'소파에서 TV 보기',eye:[-W*.22,1.20,D*.10],target:[W*.30,1.30,0]}};
 const eye=scene.id==='L03'
  ? [clamp(sofa.x+.52,-W/2+.55,W/2-.55),1.18,clamp(sofa.z+.45,-D/2+.55,D/2-.55)]
  : [clamp(sofa.x+sofa.w/2+.16,-W/2+.55,W/2-.55),1.18,clamp(sofa.z,-D/2+.55,D/2-.55)];
 return {standing:{label:'소파에서 TV 보기',eye,target:[tv.x,1.34,tv.z]}};
}
