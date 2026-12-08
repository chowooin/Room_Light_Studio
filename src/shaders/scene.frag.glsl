#version 300 es
precision highp float;
in vec3 vWorld;
in vec3 vNormal;
in vec3 vLocal;
out vec4 fragColor;
uniform vec3 uColor;
uniform int uMat;
uniform float uMood;
uniform float uOpacity;
uniform float uEmission;
uniform vec3 uCameraPos;
uniform float uCinema;
uniform int uLightCount;
uniform vec4 uLightPos[10];
uniform vec4 uLightColor[10];
uniform vec4 uLightSpec[10];
uniform vec4 uLightDir[10];
float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453123);}
float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);}
void main(){
 if(uMat==7){
   float d=length(vLocal.xz*2.);
   float a=pow(max(0.,1.-d),2.5)*uOpacity;
   fragColor=vec4(vec3(.08,.065,.058),a);return;
 }
 if(uMat==10){
   // 해당 조명이 켜진 경우에만 확산판 재질의 발광 효과 적용
   vec3 onColor=1.0-exp(-uColor*(.85+uEmission*1.50));
   // 조명이 꺼진 유리는 밝은 배치 모드에서는 옅은 색상으로 표시
   // 야간 테스트에서는 조명을 켜기 전까지 어둡게 유지
   vec3 offColor=mix(uColor*.83,uColor*.012,clamp(uMood,0.,1.));
   vec3 col=mix(offColor,onColor,clamp(uEmission*.91,0.,1.));
   fragColor=vec4(col,uOpacity);return;
 }
 vec3 n=normalize(vNormal);
 if(uMat==11 && !gl_FrontFacing)n=-n;
 vec3 c=uColor;
 if(uMat==1){
   float grain=sin(vLocal.x*94.+sin(vLocal.z*25.)*2.2);
   float fig=noise(vec2(vLocal.x*22.,vLocal.z*2.5));
   c*=.945+.055*grain+.10*fig;
 }
 if(uMat==2 || uMat==5){
   float weave=noise(vWorld.xz*145.)-.5;
   float thread=sin(vWorld.x*230.)*sin(vWorld.z*225.);
   c*=1.0+weave*.055+thread*(uMat==5?.07:.025);
 }
 if(uMat==3){ c*=.975+.05*noise(vWorld.xz*43.); }
 if(uMat==11){ // 얇은 식물 잎에 미세한 색상 변화를 적용하고 광택이 강한 구체 형태는 피함
  c*=.88+.17*noise(vLocal.xy*6.0+vWorld.xz*1.7);
 }
 if(uMat==4){ c*=.87+.08*max(n.y,0.); }
 if(uMat==8){
  float h=clamp(vLocal.y+.5,0.,1.);
  vec3 sky=mix(vec3(.68,.80,.88),vec3(.36,.57,.73),h);
  sky=mix(sky,vec3(.035,.055,.10),uMood*.95);
  fragColor=vec4(sky,1.);return;
 }
 if(uMat==9 || uMat==12){ // 불투명한 파란색 평면 대신 모니터 및 TV 유리 재질 표현
  vec3 base=mix(vec3(.013,.017,.021),vec3(.035,.043,.050),clamp(vLocal.y+.5,0.,1.));
  float reflection=pow(clamp(1.-abs(vLocal.x*.9+vLocal.y*.28),0.,1.),8.)*.024;
  vec3 col=mix(base*3.0,base,uMood)+vec3(reflection)*(1.-uMood*.65);
  if(uMat==12 && uMood>.5){
   vec3 normal=normalize(vNormal),viewer=normalize(uCameraPos-vWorld);
   for(int j=0;j<10;j++){
    if(j>=uLightCount)break;
    vec3 L=uLightPos[j].xyz-vWorld;float dist=length(L);
    vec3 ld=L/max(dist,.001);
    float glossy=pow(max(dot(reflect(-ld,normal),viewer),0.),38.);
    col+=uLightColor[j].rgb*uLightSpec[j].x*.065*glossy/(1.+dist*.40);
   }
  }
  if(uMat==12 && uCinema>.5 && uMood>.5){
   float shimmer=.5+.5*noise(vLocal.xy*5.4);
   col+=vec3(.018,.028,.038)*(.8+.3*shimmer);
  }
  fragColor=vec4(col,1.);return;
 }
 vec3 key=normalize(vec3(-.58,.93,.56));
 vec3 fill=normalize(vec3(.65,.65,-.2));
 float k=max(dot(n,key),0.);
 float f=max(dot(n,fill),0.);
 float top=.5+.5*n.y;
 vec3 daylight=vec3(.47,.43,.40)+vec3(.44,.405,.355)*k+vec3(.20,.24,.29)*f+vec3(.09,.085,.07)*top;
 // 야간 환경의 기본 밝기는 가구의 윤곽을 구분할 수 있는 정도로 낮게 설정
 // 푸른 회색의 기본 밝기와 개별 광원의 영향은 분리하여 계산
 // 블라인드를 닫은 야간에는 방향을 확인할 수 있는 정도의 미세한 밝기 유지
 // ON/OFF 밝기 차이가 줄어들지 않도록 과도한 회색 기본 밝기 방지
 vec3 night=vec3(.0030,.0038,.0050)+vec3(.0032,.0030,.0032)*k+vec3(.0015,.0019,.0024)*f;
 vec3 light=mix(daylight,night,clamp(uMood,0.,1.));
 vec3 reflections=vec3(0.);
 vec3 viewDir=normalize(uCameraPos-vWorld);
 // 조명별 전체 밝기를 시각적으로 조정하며 일반 실내 조명 갓의 특성 고려
 // 넓은 경계 영역과 약한 비방향성 확산 성분 적용
 for(int i=0;i<10;i++){
  if(i>=uLightCount)break;
  vec3 toLight=uLightPos[i].xyz-vWorld;
  float dist=length(toLight);
  vec3 ld=toLight/max(.001,dist);
  vec4 info=uLightSpec[i];
  float nd=max(dot(n,ld),0.);
  // 실내 공간의 크기를 고려한 근사 거리 감쇠 계수
  float atten=1.0/(1.0+.16*dist*dist);
  float reach=1.0-smoothstep(info.y*.78,info.y*1.24,dist);
  float kind=uLightDir[i].w; // 0: 점 광원, 1: 집중광, 2: 확산형 집중광, 3: 반사광 근사용 가상 광원
  float beam=1.;
  if(kind>.5 && kind<2.5){
   float angle=dot(normalize(-ld),normalize(uLightDir[i].xyz));
   // 외부 조사 각도는 기준 조사 각도보다 넓게 설정
   // 중심의 밝은 영역에서 약한 주변 확산광으로 점진적으로 감소
   float core=smoothstep(info.w,info.z,angle);
   float spill=kind>1.5?.15:.065;
   beam=spill+(1.-spill)*core;
  }
  float incident=(kind>2.5) ? (.28+.72*nd) : (.14+.86*nd);
  float localEnergy=info.x*4.10*atten*reach*beam;
  light+=uLightColor[i].rgb*localEnergy*incident;
  // 재질별 정반사 성분을 작게 설정하고 금속은 뚜렷한 반사 표현
  // 도자기는 부드러운 반사, 직물과 거친 목재는 확산 반사 중심으로 표현
  float glossy=uMat==4?.25:uMat==3?.09:uMat==1?.018:uMat==11?.008:.006;
  float power=uMat==4?46.:uMat==3?28.:12.;
  float highlight=pow(max(dot(reflect(-ld,n),viewDir),0.),power);
  reflections+=uLightColor[i].rgb*localEnergy*glossy*highlight*nd;
 }
 // 가구가 떠 보이지 않도록 접촉 부분에 약한 음영 적용
 // 조명이 바닥 인접 표면에도 반영될 수 있도록 음영 강도 제한
 float contact=1.-.06*exp(-max(vWorld.y-.05,0.)*5.);
 vec3 lin=(pow(max(c,vec3(.0001)),vec3(2.2))*light*contact+reflections)*(uMood>.5?1.10:1.22);
 // 밝은 영역에서도 원목과 직물의 색상을 유지하도록 밝기값 보정
 // 흰색으로 잘리는 현상을 줄이고 조명기구 2~3개를 함께 사용하는 경우에도 적용
 vec3 mapped=lin/(lin+vec3(1.15));
 mapped=clamp(mapped,0.,1.);
 fragColor=vec4(pow(mapped,vec3(1./2.2)),uOpacity);
}
