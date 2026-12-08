// 눈높이 관측 모드에서만 사용하는 임시 건축 구조
// 기존 12개 공간, 가구 및 조명 셰이더는 변경하지 않음
const cube=(x,y,z,w,h,d,color)=>({mesh:'cube',position:[x,y,z],scale:[w,h,d],color,mat:0,rotation:0});
export function eyeShell(scene){
 const {w,d,h}=scene.room,W=w/2,D=d/2;
 const color='#e8e0d6',edge='#f2ede6',a=[];
 // 기본 모드의 오른쪽 벽은 24cm 높이로 절개되어 있으며 실내 관측 시에만 벽을 완성
 a.push(cube(W+.04,h/2,0,.14,h,d+.12,color));
 // 기존 디오라마의 열린 전면은 실내 관측 시에만 닫음
 if(scene.type==='bedroom'){
  const doorW=1.27,doorH=2.18;
  a.push(cube(-doorW/2,h/2,D+.04,w-doorW,h,.14,color));
  a.push(cube(W-doorW/2,(h+doorH)/2,D+.04,doorW,h-doorH,.14,color));
  a.push(cube(W-doorW,doorH/2,D+.005,.085,doorH,.16,edge));
  a.push(cube(W-.025,doorH/2,D+.005,.07,doorH,.16,edge));
  a.push(cube(W-doorW/2,doorH,D+.008,doorW,.10,.18,edge));
 }else{
  a.push(cube(0,h/2,D+.04,w,h,.14,color));
 }
 // 실내 관측 시 위를 바라볼 때 빈 공간이 드러나지 않도록 천장 추가
 // 기본 3D 디오라마 모드에는 천장을 표시하지 않음
 a.push(cube(0,h+.065,0,w+.12,.12,d+.12,'#efeae3'));
 return a;
}
