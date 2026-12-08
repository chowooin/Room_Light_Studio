// 모든 장면 객체는 자체 WebGL 기본 도형으로 구성하며 외부 3D 에셋 미사용
// x축은 오른쪽, z축은 입구 방향, y축은 높이
export const C={oak:'#c4a37e',oakLite:'#e0c5a2',oakDeep:'#907158',cream:'#eee9e2',ivory:'#faf8f3',wall:'#e8e0d6',linen:'#eee7dd',blue:'#96a1a4',coal:'#454847',stone:'#ddd2c4',rug:'#e8ded0',frame:'#d1b9a1',pot:'#c8b4a2',leaf:'#6f8870'};
export const ROOMS={bedroom:{w:8.6,d:9.4,h:3.25},living:{w:11.2,d:9.0,h:3.35}};
const mtype={plain:0,wood:1,fabric:2,ceramic:3,metal:4,rug:5,shadow:7,sky:8,screen:9,foliage:11,tvscreen:12};
export const box=(a,x,y,z,w,h,d,color,mat='plain',angle=0)=>a.push({mesh:'cube',position:[x,y,z],scale:[w,h,d],color,mat:mtype[mat]||0,rotation:angle});
export const soft=(a,x,y,z,w,h,d,color,mat='fabric',angle=0)=>a.push({mesh:'round',position:[x,y,z],scale:[w,h,d],color,mat:mtype[mat]||0,rotation:angle});
export const ball=(a,x,y,z,w,h,d,color,mat='plain')=>a.push({mesh:'sphere',position:[x,y,z],scale:[w,h,d],color,mat:mtype[mat]||0,rotation:0});
export const cyl=(a,x,y,z,w,h,d,color,mat='plain')=>a.push({mesh:'cylinder',position:[x,y,z],scale:[w,h,d],color,mat:mtype[mat]||0,rotation:0});
// 식물의 잎은 구체 대신 양면으로 구성한 곡면 메시 사용
export function leaf(out,x,y,z,width,length,angle,lean,color){
 out.push({mesh:'leaf',position:[x,y,z],scale:[width,length,1],color,mat:11,rotation:angle,rotZ:lean});
}
// 두 끝점의 중간에 기울어진 원기둥 형태의 줄기 배치
export function stem(out,x,y,z,radius,length,azimuth,lean,color='#85745b'){
 out.push({mesh:'cylinder',position:[x,y,z],scale:[radius,length,radius],color,mat:1,rotation:azimuth,rotZ:lean});
}
export const shadow=(a,x,z,w,d,alpha=.32)=>a.push({mesh:'sphere',position:[x,.073,z],scale:[w,.007,d],color:'#34291f',mat:7,alpha,rotation:0});
export const rot={N:0,E:-Math.PI/2,S:Math.PI,W:Math.PI/2};
export const faceRot={N:Math.PI,E:Math.PI/2,S:0,W:-Math.PI/2,NE:3*Math.PI/4,NW:-3*Math.PI/4,SE:Math.PI/4,SW:-Math.PI/4};
export function inGroup(out,x,z,angle,fn){
 const c=Math.cos(angle),s=Math.sin(angle);
 const w=(u,y,v)=>[x+u*c+v*s,y,z-u*s+v*c];
 const at=(u,y,v,a,b,d,color,mat='plain',delta=0,rounded=false)=>{const p=w(u,y,v);(rounded?soft:box)(out,...p,a,b,d,color,mat,angle+delta)};
 const orb=(u,y,v,a,b,d,color,mat='plain')=>ball(out,...w(u,y,v),a,b,d,color,mat);
 const circle=(u,y,v,a,b,d,color,mat='plain')=>cyl(out,...w(u,y,v),a,b,d,color,mat);
 fn({at,orb,circle,world:w});
}
function seam(out,x,y,z,w,d,color,dir=0){soft(out,x,y,z,w,.015,d,color,'fabric',dir)}
export function bed(out,{x,z,kind='ss',head='N',color=C.blue}){
 const w=kind==='double'?2.95:2.22,l=3.93,ang=rot[head];
 inGroup(out,x,z,ang,({at,orb})=>{
  at(0,.245,0,w+.18,.43,l+.16,C.oak,'wood',0,true);
  at(0,.505,0,w+.05,.19,l+.02,C.ivory,'fabric',0,true);
  at(0,.65,.06,w,.22,l-.20,C.linen,'fabric',0,true);
  at(0,.73,.58,w-.03,.18,l*.60,color,'fabric',0,true);
  at(0,.825,l*.27,w-.17,.035,.45,'#e8ddcc','fabric',0,true);
  at(0,.82,l*.345,w-.09,.035,.42,'#eee6db','fabric',0,true);
  at(0,.97,-l/2-.025,w+.22,.84,.20,'#e7d7c5','fabric',0,true);
  // 이불의 접힌 부분, 테두리와 겹쳐진 베개
  at(0,.65,-l*.28,w-.06,.04,.065,'#f2eee8','fabric',0,true);
  if(kind==='double'){
   for(const dx of [-w*.248,w*.248]){
    at(dx,.90,-l*.35,w*.43,.19,.68,'#f9f5ec','fabric',0,true);
    at(dx,.96,-l*.35,w*.37,.025,.50,'#eee7dd','fabric',0,true);
   }
  }else{
   at(0,.90,-l*.35,w*.75,.19,.69,'#f9f5ec','fabric',0,true);
   at(0,.96,-l*.35,w*.59,.024,.54,'#eee7dd','fabric',0,true);
  }
  for(const xx of [-w*.43,w*.43]){
   at(xx,.11,-l*.38,.18,.20,.19,C.oakDeep,'wood');at(xx,.11,l*.38,.18,.20,.19,C.oakDeep,'wood');
  }
  for(let i=0;i<3;i++)at(0,.813,.34+i*.32,w*.92,.013,.009,'#e5dcd1','fabric');
 });
 const horizontal=Math.abs(Math.sin(ang))>.5;shadow(out,x,z,horizontal?4.3:w+.37,horizontal?w+.45:4.2,.29);
 return {w,l};
}
export function nightstand(out,{x,z,dir='S',lamp=false}){
 inGroup(out,x,z,faceRot[dir],({at,circle,orb})=>{
  at(0,.36,0,.80,.72,.78,C.oakLite,'wood',0,true);
  at(0,.74,0,.87,.07,.86,'#dfbc95','wood',0,true);
  for(const y of [.31,.58]){at(0,y,.402,.67,.026,.02,'#eee1cf');at(0,y+.01,.419,.17,.023,.02,C.oakDeep,'metal')}
  // 조명을 배치할 수 있도록 테이블 상판을 비워 둠
 });shadow(out,x,z,1.0,.96,.22);
}
export function wardrobe(out,{x,z,w=2.6,h=2.93,dir='W',d=.94}){
 inGroup(out,x,z,faceRot[dir],({at})=>{
  at(0,h/2,0,w,h,d,'#e8e0d6','wood',0,true);
  at(0,h-.035,0,w+.07,.09,d+.06,'#d8c3ad','wood');
  const count=w>2.05?3:2;
  for(let i=0;i<count;i++){
   const xx=-w/2+(i+.5)*w/count;
   at(xx,h/2,d/2+.026,w/count-.055,h-.17,.035,'#efece5','plain',0,true);
   const side=(i%2===0? .25:-.25);
   at(xx+side*w/count,h*.50,d/2+.065,.024,.32,.034,'#ad8e72','metal',0,true);
  }
  at(0,.085,d/2+.02,w,.09,.06,'#cbb69f','wood');
 }); shadow(out,x,z,w+.4,d+.4,.2);
}
export function shelf(out,{x,z,w=1.10,h=2.85,d=.60,dir='E',open=true}){
 // 선반, 책 및 측면 부품은 연결형 수납장 내부에 배치
 // 전체 벽을 활용하는 긴 선반에서 판이 분리되거나 떠 보이지 않도록 구성
 const colors=['#e8dfd3','#cdbda8','#9da49e','#f4eee3','#b7a088','#d4c4ae','#8f9b94'];
 inGroup(out,x,z,faceRot[dir],({at,orb,circle})=>{
  const left=-w/2, right=w/2, interior=w-.18;
  at(0,h/2,-d/2+.055,w-.07,h-.14,.095,'#ab8667','wood');
  at(0,.075,0,w,.15,d,C.oakDeep,'wood');
  at(0,h-.06,0,w+.035,.12,d+.04,C.oakLite,'wood');
  for(const sign of [-1,1])at(sign*(w/2-.052),h/2,0,.105,h-.10,d,C.oak,'wood');
  // 선반 판은 전체 깊이로 구성하고 양쪽 측면 패널과 조금 겹쳐 틈 방지
  const tierCount=h<1.8?2:h<2.35?3:5;
  for(let tier=0;tier<=tierCount;tier++){
   const yy=.24+tier*(h-.43)/tierCount;
   at(0,yy,0,w-.09,.095,d-.035,C.oakLite,'wood');
   if(tier===0){
    // 하부에 낮은 닫힌 수납장을 배치하여 위쪽에 무게감이 집중되지 않도록 구성
    const doors=Math.max(2,Math.round(w/.66));
    for(let k=0;k<doors;k++){
     const dw=interior/doors;
     const xx=-interior/2+(k+.5)*dw;
     at(xx,.48,d/2+.012,dw-.025,.42,.028,'#e9ddd0','plain',0,true);
     at(xx,.49,d/2+.038,.10,.014,.012,'#a68b72','metal');
    }
   }else if(tier<tierCount){
    const n=Math.max(5,Math.floor((w-.27)/.15));
    const bookH=Math.min(.31,(h-.43)/tierCount-.15);
    for(let k=0;k<n;k++){
     // 일부 선반 칸을 비워 복잡해 보이지 않도록 구성
     if(k%13===8 || k%13===9)continue;
     const xx=-interior/2+(k+.5)*interior/n;
     const ht=Math.max(.085,bookH-(k%4)*.018);
     at(xx,yy+.047+ht/2,.055,.075+(k%3)*.009,ht,.18,colors[(k+tier)%colors.length],'plain',0,true);
    }
    if(w>2.0){
     const clusterX=interior*.28;
     at(clusterX,yy+.15,-.015,.36,.20,.30,'#d4b799','plain',0,true);
    }
   }
  }
  // 내부 칸막이는 선반과 같은 중심 위치에 배치하고 앞으로 돌출시키지 않음
  const partitions=Math.max(0,Math.round(w/1.25)-1);
  for(let k=1;k<=partitions;k++){
   const xx=-interior/2+k*interior/(partitions+1);
   at(xx,(h+.24)/2,0,.063,h-.42,d-.04,'#af8b67','wood');
  }
  // 수납장 밖으로 튀어나오지 않는 크기의 작은 잎 화분 배치
  circle(Math.min(w*.31,w/2-.20),h+.03,.015,.19,.09,.19,C.pot,'ceramic');
  orb(Math.min(w*.31,w/2-.20),h+.19,.015,.27,.28,.27,C.leaf);
 });
 shadow(out,x,z,dir==='E'||dir==='W'?d+.20:w+.18,dir==='E'||dir==='W'?w+.18:d+.20,.22);
}

// 작은 장식 그룹은 기존 V5.1 편집 기능에서 독립적으로 조작 가능
export function ottoman(out,{x,z,w=.88,d=.86,color='#ece0d2'}={}){
 soft(out,x,.37,z,w,.60,d,color,'fabric');
 soft(out,x,.70,z,w-.035,.10,d-.03,'#f6f0e9','fabric');
 for(const dx of [-w*.36,w*.36])for(const dz of [-d*.35,d*.35])box(out,x+dx,.095,z+dz,.08,.16,.08,C.oakDeep,'wood');
 shadow(out,x,z,w+.2,d+.2,.20);
}
export function sideTable(out,{x,z,w=.76,d=.67}={}){
 soft(out,x,.57,z,w,.10,d,C.oakLite,'wood');
 for(const dx of [-w*.36,w*.36])for(const dz of [-d*.33,d*.33])box(out,x+dx,.29,z+dz,.075,.55,.075,C.oakDeep,'wood');
 // 해당 설치 위치에 선택한 조명을 놓을 수 있도록 상판의 장식 객체 제외
 shadow(out,x,z,w+.15,d+.15,.19);
}
export function wallDisplay(out,{x,z,w=2.2,dir='E',height=2.20}={}){
 // 얇은 검은색 지지대를 갖춘 긴 벽면 모듈형 원목 선반
 // 거실에서는 바닥 근처부터 벽 상단까지 배치
 inGroup(out,x,z,faceRot[dir],({at,circle,orb})=>{
  const long=w>3.4;
  const tiers=long?[.58,1.07,1.56,2.06,2.58]:[height,height+.47];
  if(long){
   const posts=Math.max(3,Math.round(w/1.10));
   for(let i=0;i<posts;i++){
    const xx=-w/2+i*w/(posts-1);
    at(xx,1.53,-.035,.035,2.75,.13,'#514c45','metal');
   }
  }
  for(let k=0;k<tiers.length;k++){
   const yy=tiers[k];
   at(0,yy,0,w,.075,long?.31:.27,'#d9b48e','wood');
   const n=Math.max(4,Math.floor(w/(long?.26:.24)));
   for(let j=0;j<n;j++){
    const xx=-w/2+(j+.5)*w/n;
    // 일부 선반 칸을 비워 책이 과도하게 빽빽해 보이지 않도록 구성
    if((j+2*k)%6===4 || (j+2*k)%6===5)continue;
    if(j%8===3){
     at(xx,yy+.15,-.01,.16,.19,.14,'#d5c5b0','ceramic',0,true);
    }else{
     at(xx,yy+.15,-.01,.085,.22+(j%3)*.023,.15,['#d7c8b8','#eee6d9','#a9b0a4','#c8b299'][j%4],'plain',0,true);
    }
   }
  }
 });
}
export function desk(out,{x,z,w=2.8,dir='N',chair=true,deskLamp=false}){
 inGroup(out,x,z,rot[dir],({at,orb,circle})=>{
  at(0,.75,0,w,.11,.96,C.oakLite,'wood',0,true);
  for(const xx of [-w/2+.12,w/2-.12])for(const zz of [-.36,.37])at(xx,.38,zz,.10,.70,.10,C.oakDeep,'wood',0,true);
  at(w/2-.40,.40,.15,.61,.67,.66,'#eee8dd','plain',0,true);
  for(const h of [.27,.49]){at(w/2-.40,h,.495,.47,.024,.029,'#ccb99e');at(w/2-.40,h+.03,.522,.15,.016,.018,C.oakDeep,'metal')}
  at(-.03,1.12,-.32,1.09,.66,.058,'#282b2c','metal',0,true);
  at(-.03,1.12,-.280,1.015,.586,.010,'#192125','screen');
  at(-.03,.857,-.34,.105,.18,.095,'#54595a','metal');at(-.03,.824,-.31,.39,.030,.24,'#989b99','metal',0,true);
  // 키보드 본체와 키, 마우스, 노트, 필기구 꽂이
  at(-.05,.825,.15,1.00,.024,.29,'#e3dacc','plain',0,true);
  for(let r=0;r<4;r++)for(let i=0;i<12;i++)at(-.48+i*.077,.842,.045+r*.064,.055,.010,.040,i%6===0?'#c5bbb0':'#f7f4ee');
  orb(.61,.836,.18,.15,.042,.23,'#a7a29b');
  for(let k=0;k<3;k++)at(-w/2+.37,.812,-.27+k*.10,.45,.025,.26,['#ece5db','#dfd1c1','#e5e2dc'][k]);
  if(deskLamp){circle(w/2-.31,.835,-.22,.23,.075,.23,C.oakDeep,'metal');circle(w/2-.31,.97,-.22,.044,.24,.044,C.oak,'wood');orb(w/2-.31,1.14,-.23,.35,.27,.35,'#fff1d6','ceramic');}
  circle(-w/2+.22,.83,-.28,.17,.11,.17,C.pot,'ceramic');orb(-w/2+.22,1.00,-.28,.30,.32,.3,'#688665');
  if(chair){
   at(0,.45,.97,.78,.20,.72,'#b5b0a7','fabric',0,true);
   at(0,.91,1.29,.78,.91,.18,'#b8b5ad','fabric',0,true);
   at(0,.82,1.18,.63,.44,.035,'#c8c4be','fabric',0,true);
   for(const xx of [-.36,.36])at(xx,.67,.98,.08,.26,.54,'#8b8178','metal');
   circle(0,.22,.98,.10,.32,.10,'#5d5f62','metal');
   for(let i=0;i<5;i++){
    const a=2*Math.PI*i/5,xx=Math.sin(a)*.37,zz=Math.cos(a)*.37;
    at(xx/2,.11,.98+zz/2,.08,.05,.45,'#56595d','metal',a);
    orb(xx,.065,.98+zz,.13,.11,.13,'#494b4f','metal');
   }
  }
 });shadow(out,x,z,w+.3,1.22,.23);
}
export function rug(out,{x=0,z=0,w=3.8,d=3.7,color='#d8cbbb'}){
 soft(out,x,.068,z,w,.058,d,color,'rug');
 // 러그 테두리와 어두운 직물 무늬
 for(const side of [-1,1]){box(out,x+side*w*.475,.097,z,.022,.008,d*.94,'#cbbbA7','rug');box(out,x,.097,z+side*d*.47,w*.92,.008,.022,'#cbbbA7','rug');}
}
export function plant(out,{x,z,scale=1}){
 // 화분, 흙, 중앙 줄기 및 잎으로 구성된 작은 가지형 활엽 식물
 // 모든 부품을 메시로 구성하여 소파의 사선 관측 시 구체 모음처럼 보이지 않도록 표현
 const S=scale;
 cyl(out,x,.22*S,z,.43*S,.44*S,.43*S,C.pot,'ceramic');
 cyl(out,x,.446*S,z,.37*S,.022*S,.37*S,'#73624d','plain');
 stem(out,x,.73*S,z,.047*S,.62*S,0,0,'#866d52');
 const greens=['#607a57','#75916b','#4e7052','#8ca17a','#6b8960'];
 for(let i=0;i<19;i++){
  const theta=i*2.399963+0.3;
  const reach=(.25+(i%5)*.055)*S;
  const y=(.68+(i%6)*.115)*S;
  const dx=Math.cos(theta)*reach,dz=-Math.sin(theta)*reach;
  stem(out,x+dx*.44,y-.12*S,z+dz*.44,.012*S,Math.hypot(reach,y-.58*S)*.94,theta,-.74, '#6d7952');
  leaf(out,x+dx*.80,y,z+dz*.80,(.25+(i%3)*.05)*S,(.44+(i%4)*.035)*S,theta,-(0.75+(i%4)*.15),greens[i%greens.length]);
  if(i%3===0)leaf(out,x+dx*.50,y+.13*S,z+dz*.50,.23*S,.38*S,theta+1.2,-.94,greens[(i+2)%greens.length]);
 }
 shadow(out,x,z,.70*S,.70*S,.18);
}
export function coffeeTable(out,{x,z,round=false,w=2.65,d=1.38}){
 if(round){
  cyl(out,x,.49,z,1.80,.16,1.80,'#dbbe99','wood');
  cyl(out,x,.24,z,.22,.40,.22,C.oakDeep,'wood');
  cyl(out,x,.075,z,.83,.09,.83,C.oakDeep,'wood');
 }else{
  soft(out,x,.47,z,w,.13,d,'#d9bb96','wood');
  for(const xx of [-w*.41,w*.41])for(const zz of [-d*.38,d*.38])box(out,x+xx,.23,z+zz,.11,.44,.11,C.oakDeep,'wood');
  soft(out,x,.32,z,w*.75,.045,d*.70,'#dfc8ab','wood');
 }
 // 개별 장식 객체는 러그 위에 떠 있지 않도록 테이블 상판에 배치
 const top=.56;
 cyl(out,x+.28,top+.025,z-.22,.20,.045,.20,'#eadfcd','ceramic');
 soft(out,x-.46,top+.035,z+.23,.43,.055,.30,'#f2eae0','plain');
 cyl(out,x+.03,top+.075,z+.23,.16,.13,.16,C.pot,'ceramic');
 ball(out,x+.03,top+.28,z+.23,.24,.26,.24,C.leaf);
 shadow(out,x,z,round?1.88:w+.23,round?1.88:d+.25,.20);
}
export function sofa(out,{x,z,w=3.20,dir='E',corner=false,color='#e9e3db',omitLeftArm=false,omitRightArm=false}){
 // Room Light Studio 자체 모델인 부드러운 곡면의 모듈형 패브릭 소파
 inGroup(out,x,z,faceRot[dir],({at,orb})=>{
  const D=1.42;
  at(0,.34,0,w,.56,D,'#ccc2b7','fabric',0,true);
  at(0,.62,.09,w-.11,.25,D-.18,'#f3eee7','fabric',0,true);
  at(0,.98,-.55,w,.88,.30,color,'fabric',0,true);
  for(const side of [-1,1]){
   if((side===-1&&omitLeftArm)||(side===1&&omitRightArm))continue;
   at(side*(w/2-.14),.70,.01,.28,.88,D-.05,color,'fabric',0,true);
   at(side*(w/2-.14),1.07,-.06,.23,.11,.89,'#f0ebe5','fabric',0,true);
   // 팔걸이 끝에 타원체를 배치하여 사선 관측에서 각진 형태 완화
   orb(side*(w/2-.13),.77,.25,.29,.37,.72,'#eee8e0','fabric');
  }
  const n=Math.max(2,Math.round(w/1.23));
  for(let i=0;i<n;i++){
   const xx=-w/2+(i+.5)*w/n;
   at(xx,.73,.17,w/n-.075,.15,.93,'#f7f2eb','fabric',0,true);
   at(xx,1.16,-.40,w/n-.09,.40,.25,'#ede5db','fabric',0,true);
   if(i%2===0)at(xx+.05,1.23,-.26,.28,.25,.17,i%4===0?'#c8b9a5':'#ddd0bd','fabric',0,true);
  }
  // 어두운 이음새와 얇은 테두리로 개별 쿠션의 음영 표현
  for(let i=1;i<n;i++){
   const xx=-w/2+i*w/n;
   at(xx,.806,.19,.012,.010,.84,'#d1c8bd','fabric');
   at(xx,1.22,-.262,.012,.24,.009,'#c9beb0','fabric');
  }
  at(0,.802,.617,w-.45,.018,.018,'#e0d8ce','fabric');
  for(const xx of [-w/2+.23,w/2-.23])for(const zz of [-.47,.42])at(xx,.085,zz,.11,.17,.13,C.oakDeep,'wood');
 });
 const horizontal=dir==='E'||dir==='W';
 shadow(out,x,z,horizontal?1.75:w+.4,horizontal?w+.4:1.75,.22);
}
export function armchair(out,{x,z,dir='SW',color='#e3dbcf'}){
 inGroup(out,x,z,faceRot[dir],({at})=>{
  at(0,.45,0,1.04,.26,1.00,'#f1ebe3','fabric',0,true);
  at(0,.91,-.36,1.05,.90,.23,color,'fabric',0,true);
  for(const side of [-1,1])at(side*.47,.68,0,.17,.70,.92,'#c2b8ab','fabric',0,true);
  at(0,.61,.10,.83,.12,.72,'#f1ece4','fabric',0,true);
  at(.08,1.01,-.18,.45,.35,.11,'#cfc2b1','fabric',0,true);
  for(const xx of [-.37,.37])for(const zz of [-.34,.34])at(xx,.17,zz,.09,.30,.10,C.oakDeep,'wood');
 });shadow(out,x,z,1.4,1.30,.24);
}
export function tvConsole(out,{x,z,dir='W',w=3.65}){
 inGroup(out,x,z,faceRot[dir],({at})=>{
  // 연결형 TV 수납장에 세로 홈이 있는 전면, 하부 받침 및 상판 턱 구성
  at(0,.09,0,w-.20,.18,.57,'#8b735c','wood',0,true);
  at(0,.38,0,w,.58,.67,'#c2a07c','wood',0,true);
  at(0,.705,0,w+.10,.070,.77,'#e1c6a4','wood',0,true);
  for(let i=0;i<4;i++){
   const xx=-w/2+(i+.5)*w/4,doorW=w/4-.036;
   at(xx,.37,.350,doorW,.51,.026,'#bd9a77','wood',0,true);
   for(let j=0;j<7;j++){
    const ridge=xx-doorW/2+(j+.5)*doorW/7;
    at(ridge,.36,.375,.016,.42,.025,j%2===0?'#d8b590':'#ad8866','wood',0,true);
   }
   at(xx+doorW/4,.44,.397,.09,.018,.015,'#66513e','metal');
  }
  // 반사가 약한 패널, 얇은 프레임 및 모서리가 둥근 외부 패널과 턱 구성
  const screenW=Math.min(w*.91,3.52), screenH=1.65;
  at(0,1.59,-.16,screenW,screenH,.070,'#23262a','metal',0,true);
  at(0,1.59,-.114,screenW-.055,screenH-.055,.014,'#12191b','tvscreen');
  at(0,2.425,-.10,screenW-.06,.012,.025,'#55595a','metal');
  at(0,.825,-.15,.09,.16,.11,'#414447','metal');
  at(0,.75,-.11,.54,.028,.22,'#4e5355','metal',0,true);
  // TV 수납장 상판 중앙에 사운드바를 배치하고 상판 관통 방지
  at(0,.768,.205,screenW*.55,.065,.115,'#3a3b3a','metal',0,true);
  at(-w*.40,.787,.12,.18,.09,.15,'#e2d4c1','ceramic',0,true);
  at(w*.38,.786,.12,.15,.105,.13,'#d8c6b3','ceramic',0,true);
 });shadow(out,x,z,w+.15,.98,.17);
}
export function cabinet(out,{x,z,w=1.8,dir='N',h=.90}){
 inGroup(out,x,z,faceRot[dir],({at})=>{
  at(0,h*.5,0,w,h,.58,C.oak,'wood',0,true);
  at(0,h+.035,0,w+.08,.08,.66,C.oakLite,'wood',0,true);
  for(let i=0;i<2;i++){
   const xx=(i-.5)*w/2;
   at(xx,h*.45,.305,w/2-.07,h*.73,.025,'#e9e5dd','plain',0,true);
   at(xx+(.11*(i? -1:1)),h*.49,.331,.023,.20,.031,C.oakDeep,'metal');
  }
 });shadow(out,x,z,w+.15,.85,.2)
}
export function lampFloor(out,{x,z}){
 cyl(out,x,.07,z,.53,.09,.53,'#a37d58','metal');cyl(out,x,.90,z,.055,1.70,.055,'#75604c','metal');
 cyl(out,x,1.92,z,.68,.56,.68,'#eee3ce','fabric');ball(out,x,2.13,z,.30,.21,.30,'#f8ebd5','ceramic')
}
export function diningChair(out,{x,z,dir='N',color='#e5dbcf'}){
 inGroup(out,x,z,faceRot[dir],({at})=>{
  at(0,.48,0,.64,.15,.59,color,'fabric',0,true);
  at(0,.90,-.28,.65,.79,.14,'#d0c2b1','fabric',0,true);
  for(const xx of [-.25,.25])for(const zz of [-.20,.20])at(xx,.24,zz,.072,.44,.073,C.oakDeep,'wood');
 });shadow(out,x,z,.85,.80,.17)
}
export function wallArt(out,{x,y,z,dir='S',count=3}){
 inGroup(out,x,z,faceRot[dir],({at})=>{
  for(let i=0;i<count;i++){
   const xx=(i-(count-1)/2)*.59;
   at(xx,y+(i%2)*.10,0,.43,.54,.045,'#8f735d','wood',0,true);
   at(xx,y+(i%2)*.10,.031,.36,.47,.011,['#e4d8c9','#ded2c4','#eae2d5'][i%3]);
   at(xx-.03,y+.02+(i%2)*.10,.040,.20,.12,.008,'#b8a998');
  }
 });
}
// V6 북유럽풍 디오라마 구성: 독립적으로 편집 가능한 객체 그룹
// 각 그룹은 월드 좌표의 기하 정보이며 layouts.js를 통해 편집 객체 하나와 연결
export function flutedPanel(out,{x,z,dir='E',w=2.3,h=2.95}={}){
 inGroup(out,x,z,faceRot[dir],({at})=>{
  at(0,h/2,-.03,w,h,.10,'#d9bea1','wood');
  const count=Math.max(7,Math.round(w/.14));
  for(let i=0;i<count;i++){
   const xx=-w/2+(i+.5)*w/count;
   at(xx,h/2,.05,.045,h-.06,.06,i%3===0?'#e9d1b1':'#caa982','wood');
  }
 });
}
export function tallTree(out,{x,z,scale=1}={}){
 const S=scale;
 cyl(out,x,.30*S,z,.58*S,.60*S,.58*S,'#c7b2a0','ceramic');
 cyl(out,x,.60*S,z,.48*S,.025*S,.48*S,'#695f4f','plain');
 stem(out,x,1.40*S,z,.075*S,1.65*S,0,0,'#90765d');
 const greens=['#637c5d','#88a17b','#587351','#718f67','#94a884'];
 for(let i=0;i<36;i++){
  const angle=i*2.39996;
  const height=(1.54+(i%8)*.165)*S;
  const radial=(.34+(i%6)*.095)*S;
  const dx=Math.cos(angle)*radial, dz=-Math.sin(angle)*radial;
  stem(out,x+dx*.5,height-.18*S,z+dz*.5,.017*S,.46*S,angle,-.9,'#88755b');
  leaf(out,x+dx,height,z+dz,(.31+(i%4)*.045)*S,(.49+(i%3)*.07)*S,angle,-(.80+(i%4)*.10),greens[i%greens.length]);
  if(i%3===0)leaf(out,x+dx*.74,height+.10*S,z+dz*.74,.26*S,.48*S,angle+1.6,-.65,greens[(i+2)%greens.length]);
 }
 shadow(out,x,z,1.05*S,1.05*S,.20);
}
export function mediaSideboard(out,{x,z,dir='N',w=2.65,h=.77}={}){
 inGroup(out,x,z,faceRot[dir],({at,circle,orb})=>{
  at(0,h/2,0,w,h,.58,'#d1b28f','wood',0,true);
  at(0,h+.035,0,w+.05,.08,.66,'#e8d1b2','wood',0,true);
  for(let i=0;i<Math.max(2,Math.floor(w/.53));i++){
   const n=Math.max(2,Math.floor(w/.53));const xx=-w/2+(i+.5)*w/n;
   at(xx,h*.45,.31,w/n-.05,h*.74,.03,'#e8d9c4','wood',0,true);
   at(xx,h*.47,.35,.12,.022,.018,'#9e8a75','metal');
  }
  circle(-w*.30,h+.15,-.05,.20,.22,.20,'#efece5','ceramic');
  orb(-w*.30,h+.40,-.05,.24,.29,.24,'#69846d');
  at(w*.22,h+.14,.02,.42,.15,.28,'#f8f5ef','plain',0,true);
 });
 shadow(out,x,z,w+.13,.83,.16);
}
export function galleryFrames(out,{x,z,dir='E',height=2.18,count=2}={}){
 inGroup(out,x,z,faceRot[dir],({at})=>{
  const n=Math.max(1,count),step=.60;
  for(let i=0;i<n;i++){
   const xx=(i-(n-1)/2)*step;
   at(xx,height+(i%2)*.09,0,.45,.63,.041,'#b69271','wood',0,true);
   at(xx,height+(i%2)*.09,.031,.37,.54,.015,'#f9f3e8','plain');
   at(xx-.035,height-.07+(i%2)*.09,.040,.23,.15,.009,['#c9b49d','#c5bdad','#aebba8'][i%3]);
   at(xx+.07,height+.09+(i%2)*.09,.042,.08,.20,.009,'#d9c8b0');
  }
 });
}
export function sculpturalBench(out,{x,z,w=1.25,dir='N'}={}){
 inGroup(out,x,z,rot[dir],({at})=>{
  at(0,.39,0,w,.24,.61,'#eae1d7','fabric',0,true);
  at(0,.24,0,w-.13,.22,.48,'#d2b18b','wood',0,true);
  for(const xx of [-w*.32,w*.32])at(xx,.13,0,.12,.21,.45,'#a98666','wood',0,true);
 });
 shadow(out,x,z,w+.1,.75,.18);
}
export function diningTable(out,{x,z,w=2.15,d=1.16,dir='N'}={}){
 inGroup(out,x,z,rot[dir],({at,circle})=>{
  at(0,.77,0,w,.12,d,'#dfbd97','wood',0,true);
  for(const xx of [-w*.39,w*.39])for(const zz of [-d*.32,d*.32])at(xx,.37,zz,.095,.7,.09,'#a98768','wood',0,true);
  circle(-.30,.875,.06,.19,.09,.19,'#efe7d7','ceramic');
 });
 shadow(out,x,z,w+.1,d+.1,.18);
}
export function roundPouf(out,{x,z,size=.88,color='#efe6dc'}={}){
 cyl(out,x,.33,z,size,.64,size,color,'fabric');
 soft(out,x,.66,z,size*.81,.06,size*.81,'#f8f1e7','fabric');
 shadow(out,x,z,size+.15,size+.15,.17);
}
export function vignette(out,type){const {w,d,h}=ROOMS[type],W=w/2,D=d/2;
 box(out,0,-.23,0,w+.43,.36,d+.43,'#e3dad0');
 box(out,0,-.014,0,w,.07,d,'#dfc5a4','wood');
 const boardColors=['#e5ccac','#e8d0b2','#e2c9a9','#ead2b3','#e5ccaf'];
 for(let i=0;i<Math.ceil(w/.32);i++){
  const bw=w/Math.ceil(w/.32),xx=-W+(i+.5)*bw;
  box(out,xx,.024,0,bw-.014,.027,d-.07,boardColors[i%boardColors.length],'wood');
 }
 // 카메라를 향한 열린 벽에 낮은 턱을 배치하고 바닥 영역은 직사각형으로 유지
 box(out,0,.12,D,w,.24,.12,'#eee6dd');
 // 평평한 배경 대신 실제 개구부를 가진 후면 벽 구성
 const windowW=type==='bedroom'?5.2:8.60,low=type==='bedroom'?.64:.27,hi=type==='bedroom'?2.99:3.12,side=(w-windowW)/2;
 for(const sign of [-1,1])box(out,sign*(windowW/2+side/2),h/2,-D-.035,side,h,.14,C.wall);
 box(out,0,low/2,-D-.035,windowW,low,.14,C.wall);
 box(out,0,(h+hi)/2,-D-.035,windowW,h-hi,.14,C.wall);
 box(out,0,(hi+low)/2,-D-.30,windowW-.08,hi-low,.04,'#b4d2d6','sky');
 // 창문 바깥쪽에 도시 배경 배치
 for(let k=0;k<9;k++){
  const xx=-windowW/2+.30+k*(windowW-.6)/9;
  const bh=.26+(k%4)*.13;
  box(out,xx,low+bh/2,-D-.21,(windowW-.6)/10,bh,.045,['#9ba9b0','#8798a4','#8197a2'][k%3]);
  if(k%2===0)box(out,xx,low+bh*.65,-D-.175,.045,.045,.009,'#d8c49e');
 }
 for(const xx of [-windowW/2,-windowW/4,0,windowW/4,windowW/2])box(out,xx,(hi+low)/2,-D+.075,.095,hi-low+.08,.14,'#f7f3ec');
 for(const yy of [low,hi])box(out,0,yy,-D+.075,windowW+.12,.09,.13,'#f7f2ec');
 box(out,0,low-.06,-D+.19,windowW+.18,.13,.43,'#eee7db');
 box(out,0,hi+.12,-D+.14,windowW+.60,.14,.25,'#e8ded1');
 // 묶어 둔 커튼으로 조명 테스트에 필요한 넓은 유리창 영역 확보
 for(let j=0;j<7;j++){
  const xx=-windowW/2+.07+j*.083,rr=windowW/2-.07-j*.083;
  for(const x of [xx,rr])soft(out,x,(low+hi)/2,-D+.24,.075,hi-low+.10,.13,j%2===0?'#eee9e1':'#e1d6c9','fabric');
 }
 // 창문 중앙 위에 커튼 레일 배치
 cyl(out,0,hi+.21,-D+.18,windowW+.45,.028,.028,'#b7a08a','metal');
 if(type==='living'){
  // 아파트 발코니의 얇은 난간은 실내가 아닌 유리창 바깥에 배치
  box(out,0,1.02,-D-.40,windowW,.055,.07,'#b5b7b2','metal');
  for(let k=0;k<14;k++){
   const xx=-windowW/2+.10+k*(windowW-.20)/13;
   box(out,xx,.60,-D-.40,.030,.82,.04,'#b5b7b2','metal');
  }
 }
 // 왼쪽 및 후면 벽은 전체 높이로 유지하고 오른쪽 벽은 가구가 보이도록 낮게 절개
 box(out,-W-.075,h/2,0,.14,h,d+.09,C.wall);
 box(out,W+.03,.12,0,.15,.24,d+.09,C.wall);
 box(out,0,.13,-D+.08,w-.18,.20,.13,'#d4c0af');
 box(out,-W+.08,.13,0,.13,.20,d-.16,'#d4c0af');
 box(out,0,h+.015,-D,.0+ w,.065,.20,'#f2ede6');
 box(out,-W,h+.015,0,.20,.065,d+.2,'#f2ede6');
 if(type==='bedroom'){
  // 오른쪽 아래 입구: 오른쪽 벽에 문틀을 배치하고 열린 문짝은 벽과 평행하게 설정
  const hingeX=W-.21;
  soft(out,hingeX,1.04,D-.63,.07,2.08,1.03,'#ba9270','wood');
  box(out,hingeX-.045,1.00,D-.53,.022,.14,.02,'#b4a18d','metal');
  box(out,W-.75,.033,D-.07,1.19,.038,.08,'#ede3d8');
 }
}
