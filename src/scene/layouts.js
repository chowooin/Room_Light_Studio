import {ROOMS,rot,faceRot,vignette,bed,desk,wardrobe,shelf,nightstand,rug,plant,coffeeTable,sofa,armchair,tvConsole,cabinet,wallArt,diningChair,ottoman,sideTable,wallDisplay,flutedPanel,tallTree,mediaSideboard,galleryFrames,sculpturalBench,diningTable,roundPouf} from './models.js';

const specs=[
 {id:'B01',type:'bedroom',name:'창가 집중형',subtitle:'창가 책상 · 좌측 슈퍼싱글 침대',bed:'슈퍼싱글',description:'창가의 긴 작업 책상, 왼쪽 벽에 붙인 슈퍼싱글 침대, 오른쪽으로 이어지는 수납장.'},
 {id:'B02',type:'bedroom',name:'중앙 침대형',subtitle:'중앙 더블 침대 · 좌측 책상',bed:'더블',description:'창가 중앙에 더블 침대와 양옆 협탁, 측면 책상과 슬라이딩 옷장을 분리한 구성.'},
 {id:'B03',type:'bedroom',name:'가로 침대형',subtitle:'가로 더블 침대 · 우측 책상',bed:'더블',description:'상단 오른쪽 가로 더블침대와 오른쪽 업무 공간을 분리한 구성.'},
 {id:'B04',type:'bedroom',name:'우측 침대형',subtitle:'우측 슈퍼싱글 · 창가 책상',bed:'슈퍼싱글',description:'창가 메인 책상, 오른쪽 슈퍼싱글, 왼쪽 긴 수납과 러그 중심 구조.'},
 {id:'B05',type:'bedroom',name:'리딩 라운지형',subtitle:'가로 더블 침대 · 안락의자',bed:'더블',description:'가로 더블침대와 카펫을 바라보는 안락의자, 하단의 작은 책상으로 휴식 공간을 구성.'},
 {id:'B06',type:'bedroom',name:'ㄱ자 작업형',subtitle:'ㄱ자 책상 · 가로 슈퍼싱글',bed:'슈퍼싱글',description:'상단 왼쪽과 측면을 연결한 작업 공간, 오른쪽의 슈퍼싱글 침대, 벽면 수납.'},
 {id:'L01',type:'living',name:'기본형 거실',subtitle:'대형 ㄱ자 소파 · 넓은 테이블 · TV',description:'왼쪽 3인 소파와 오른쪽 TV를 마주 보게 배치한 한국 아파트의 기본 거실.'},
 {id:'L02',type:'living',name:'ㄷ자 소파형',subtitle:'넓은 ㄷ자 소파 · TV · 러그',description:'세 방향을 감싸는 대형 ㄷ자 좌석과 중앙 테이블, 원목 전시 선반.'},
 {id:'L03',type:'living',name:'대면형 소파',subtitle:'서로 마주 보는 소파 두 개',description:'위아래로 배치한 소파 두 개가 원형 테이블을 중심으로 마주 보는 공간.'},
 {id:'L04',type:'living',name:'라운지형',subtitle:'ㄱ자 소파 · 안락의자 두 개',description:'큰 소파와 두 개의 안락의자가 원형 커피 테이블을 에워싼 편안한 구성.'},
 {id:'L05',type:'living',name:'다이닝 결합형',subtitle:'ㄱ자 소파 · 창가 2인 식탁',description:'소파·TV 구역과 별도의 원목 다이닝 테이블을 갖춘 개방형 거실.'},
 {id:'L06',type:'living',name:'리딩 & 릴랙스형',subtitle:'독서 의자 · 책장 · 소파',description:'왼쪽 책장과 독서용 안락의자, 작은 소파와 원형 러그가 있는 거실.'}
];
function build(spec){
 const a=[];const footprints=[];const entities=[];const used={};let lastEntity=null;
 const makers={bed,desk,wardrobe,shelf,nightstand,rug,plant,coffeeTable,sofa,armchair,tvConsole,cabinet,wallArt,diningChair,ottoman,sideTable,wallDisplay,flutedPanel,tallTree,mediaSideboard,galleryFrames,sculpturalBench,diningTable,roundPouf};
 function put(kind,args){
  const start=a.length;
  const result=makers[kind](a,args);
  const n=(used[kind]||0)+1;used[kind]=n;
  const entity={id:`${kind}-${n}`,kind,label:{bed:'침대',desk:'책상',wardrobe:'옷장',shelf:'책장',nightstand:'협탁',rug:'러그',plant:'식물',coffeeTable:'테이블',sofa:'소파',armchair:'안락의자',tvConsole:'TV 콘솔',cabinet:'수납장',wallArt:'벽 액자',diningChair:'식탁 의자',ottoman:'오토만',sideTable:'사이드 테이블',wallDisplay:'벽 선반',flutedPanel:'원목 루버 패널',tallTree:'대형 실내 나무',mediaSideboard:'원목 사이드보드',galleryFrames:'벽 액자 세트',sculpturalBench:'패브릭 벤치',diningTable:'원목 식탁',roundPouf:'원형 푸프'}[kind],
   x:args.x, z:args.z, y:0, rotation:0, sx:1,sy:1,sz:1, visible:true, width:null,depth:null};
  // 기본 도형의 위치는 이미 월드 좌표이며 기본 변환에서는 V5 원본 모델 유지
  for(let j=start;j<a.length;j++)a[j].entityId=entity.id;
  entities.push(entity);lastEntity=entity;return result;
 }
 vignette(a,spec.type);const structurePartCount=a.length;
 const p=(name,x,z,w,d,extra={})=>{
  const entry={name,x,z,w,d,entityId:lastEntity?.id,...extra};footprints.push(entry);
  if(lastEntity){lastEntity.label=name;lastEntity.width=w;lastEntity.depth=d;}
 };
 // 배치 좌표는 월드 좌표계 기준이며 평면도의 위쪽은 -z 방향
 if(spec.id==='B01'){
  put('desk',{x:-.04,z:-3.99,w:3.55,dir:'N'});p('창가 책상',-.04,-3.99,3.55,.98);
  put('shelf',{x:-3.66,z:-3.30,w:1.85,h:2.95,d:.68,dir:'E'});p('책장',-3.66,-3.30,.68,1.85);
  put('bed',{x:-2.75,z:2.21,kind:'ss',head:'N'});p('슈퍼싱글 침대',-2.75,2.21,2.22,3.93);
  put('rug',{x:-.20,z:1.35,w:3.28,d:4.02});
  put('wardrobe',{x:3.69,z:.51,w:3.75,dir:'W'});p('미닫이 옷장',3.69,.51,1.02,3.75);
  put('nightstand',{x:-3.05,z:4.91,lamp:false});p('협탁',-3.05,4.91,.8,.8);
  put('plant',{x:-3.75,z:-1.51,scale:.42});
 }
 if(spec.id==='B02'){
  put('bed',{x:0,z:-2.56,kind:'double',head:'N',color:'#7d8388'});p('더블침대',0,-2.56,2.95,3.93);
  put('nightstand',{x:-2.02,z:-4.12});put('nightstand',{x:2.02,z:-4.12});
  put('desk',{x:-3.58,z:2.02,w:2.63,dir:'W'});p('측면 책상',-3.58,2.02,.98,2.63);
  put('wardrobe',{x:3.69,z:1.52,w:3.60,dir:'W'});p('옷장',3.69,1.52,1.03,3.60);
  put('rug',{x:.18,z:1.53,w:3.53,d:3.33});
  put('plant',{x:-3.28,z:4.35,scale:.46});
 }
 if(spec.id==='B03'){
  put('bed',{x:1.37,z:-3.06,kind:'double',head:'E',color:'#777f89'});p('가로 더블침대',1.37,-3.06,3.93,2.95);
  put('shelf',{x:-3.67,z:-3.07,w:2.78,dir:'E',h:2.95,d:.69});p('왼쪽 책장',-3.67,-3.07,.69,2.78);
  put('cabinet',{x:-3.70,z:2.93,w:2.20,dir:'E'});p('수납장',-3.70,2.93,.60,2.20);
  put('desk',{x:3.68,z:1.55,w:2.65,dir:'E'});p('오른쪽 책상',3.68,1.55,.99,2.65);
  put('rug',{x:-.17,z:.57,w:4.33,d:4.04});
  put('nightstand',{x:3.64,z:-1.66,lamp:false});
 }
 if(spec.id==='B04'){
  put('desk',{x:-1.15,z:-4.07,w:3.66,dir:'N'});p('창가 책상',-1.15,-4.07,3.66,.98);
  put('bed',{x:2.92,z:-2.25,kind:'ss',head:'N'});p('우측 침대',2.92,-2.25,2.22,3.93);
  put('shelf',{x:-3.69,z:-1.22,w:3.48,dir:'E',h:2.97,d:.70});p('왼쪽 책장',-3.69,-1.22,.70,3.48);
  put('cabinet',{x:-3.69,z:3.21,w:2.65,dir:'E'});p('왼쪽 하단 수납',-3.69,3.21,.62,2.65);
  put('cabinet',{x:1.10,z:4.61,w:1.89,dir:'N'});p('하단 수납',1.10,4.61,1.89,.65);
  put('rug',{x:-.60,z:1.22,w:3.40,d:3.52});
 }
 if(spec.id==='B05'){
  put('bed',{x:-1.22,z:-3.17,kind:'double',head:'W',color:'#7d8287'});p('가로 더블침대',-1.22,-3.17,3.93,2.95);
  put('wardrobe',{x:3.69,z:-2.43,w:3.63,dir:'W'});p('옷장',3.69,-2.43,1.02,3.63);
  put('nightstand',{x:-3.62,z:-4.25});
  put('armchair',{x:-2.73,z:.95,dir:'NE'});p('안락의자',-2.73,.95,1.35,1.25);
  // B05: 책상 의자와 겹치는 원형 테이블 제거
  put('desk',{x:-2.00,z:4.47,w:2.55,dir:'S'});p('하단 작업대',-2.00,4.47,2.55,.98);
  put('shelf',{x:1.48,z:3.84,w:2.27,dir:'N',h:1.52,d:.52});p('작은 책장',1.48,3.84,2.27,.52);
  put('rug',{x:.22,z:.64,w:3.55,d:3.42});
 }
 if(spec.id==='B06'){
  put('desk',{x:-2.43,z:-4.03,w:2.55,dir:'N'});p('상단 책상',-2.43,-4.03,2.55,.98);
  put('desk',{x:-3.69,z:-1.42,w:2.00,dir:'W',chair:false});p('ㄱ자 보조 책상',-3.69,-1.42,.98,2.00);
  put('bed',{x:1.65,z:-3.47,kind:'ss',head:'E'});p('가로 슈퍼싱글',1.65,-3.47,3.93,2.22);
  put('shelf',{x:3.65,z:.76,w:3.27,h:2.95,d:.67,dir:'W'});p('오른쪽 책장',3.65,.76,.67,3.27);
  put('cabinet',{x:-3.64,z:3.47,w:2.04,dir:'E'});p('왼쪽 수납',-3.64,3.47,.66,2.04);
  put('rug',{x:.02,z:1.15,w:3.81,d:3.94});
 }
 if(spec.id==='L01'){
  put('rug',{x:0,z:.10,w:5.5,d:5.50});
  put('sofa',{x:-4.43,z:0,w:4.65,dir:'E'});p('대형 소파',-4.43,0,1.42,4.65,{group:'seating-L01'});
  put('tvConsole',{x:4.79,z:.0,dir:'W',w:3.72});p('TV',4.79,0,.86,3.72);
  put('coffeeTable',{x:.10,z:.10});put('plant',{x:4.56,z:-2.91,scale:.54});put('plant',{x:-4.72,z:3.15,scale:.57});
 }
 if(spec.id==='L02'){
  put('rug',{x:-.10,z:.12,w:5.45,d:5.35});
  put('sofa',{x:-4.43,z:-.62,w:4.70,dir:'E',omitLeftArm:true});p('L 소파 긴 변',-4.43,-.62,1.42,4.70,{group:'Lsofa'});
  put('sofa',{x:-2.85,z:2.25,w:3.45,dir:'N',omitRightArm:true});p('L 소파 짧은 변',-2.85,2.25,3.45,1.42,{group:'Lsofa'});
  put('tvConsole',{x:4.79,z:.22,dir:'W',w:3.72});p('TV',4.79,.22,.86,3.72);
  put('coffeeTable',{x:.35,z:.18});put('plant',{x:-4.85,z:-3.20,scale:1.02});
 }
 if(spec.id==='L03'){
  put('rug',{x:0,z:.10,w:5.45,d:5.70});
  put('sofa',{x:0,z:-2.75,w:4.30,dir:'S'});p('상단 소파',0,-2.75,4.30,1.42);
  put('sofa',{x:0,z:2.63,w:4.30,dir:'N'});p('하단 소파',0,2.63,4.30,1.42);
  put('tvConsole',{x:4.81,z:.03,dir:'W',w:3.72});p('TV',4.81,.03,.86,3.72);
  put('coffeeTable',{x:0,z:.16,round:true});put('plant',{x:-4.66,z:-3.12,scale:1.06});
 }
 if(spec.id==='L04'){
  put('rug',{x:0,z:.10,w:5.48,d:5.6});
  put('sofa',{x:-4.42,z:.08,w:4.35,dir:'E'});p('대형 소파',-4.42,.08,1.42,4.35,{group:'seating-L04'});
  put('armchair',{x:1.67,z:-2.46,dir:'SW'});p('상단 안락의자',1.67,-2.46,1.3,1.25);
  put('armchair',{x:1.70,z:2.40,dir:'NW'});p('하단 안락의자',1.70,2.4,1.3,1.25);
  put('tvConsole',{x:4.80,z:.20,dir:'W',w:3.70});p('TV',4.80,.20,.86,3.70);
  put('coffeeTable',{x:-.1,z:.25,round:true});put('plant',{x:-4.72,z:3.20,scale:.62});
 }
 if(spec.id==='L05'){
  put('rug',{x:-1.25,z:.75,w:4.10,d:4.45});
  put('sofa',{x:-4.46,z:.55,w:4.10,dir:'E'});p('대형 소파',-4.46,.55,1.42,4.10,{group:'seating-L05'});
  put('tvConsole',{x:4.82,z:1.0,dir:'W',w:3.55});p('TV',4.82,1,.86,3.55);
  put('coffeeTable',{x:-.80,z:.65});
  put('diningTable',{x:2.34,z:-2.67,w:2.00,d:1.15});p('다이닝 테이블',2.34,-2.67,2.00,1.15);
  put('diningChair',{x:1.18,z:-2.67,dir:'E'});put('diningChair',{x:3.49,z:-2.67,dir:'W'});
  put('cabinet',{x:-4.60,z:-3.10,w:1.24,dir:'E',h:.78});put('plant',{x:-4.67,z:3.31,scale:.65});
 }
 if(spec.id==='L06'){
  put('rug',{x:.12,z:.45,w:5.78,d:5.88});
  put('sofa',{x:-3.82,z:1.33,w:3.70,dir:'E'});p('대형 소파',-3.82,1.33,1.42,3.70);
  put('armchair',{x:-2.26,z:-2.69,dir:'SE'});p('독서 안락의자',-2.26,-2.69,1.35,1.25);
  put('shelf',{x:-5.10,z:-1.60,w:3.32,dir:'E',h:2.96,d:.67});p('벽 책장',-5.10,-1.60,.67,3.32);
  put('tvConsole',{x:4.83,z:.23,dir:'W',w:3.68});p('TV',4.83,.23,.86,3.68);
  put('coffeeTable',{x:.40,z:.54,round:true});put('plant',{x:4.46,z:-3.22,scale:1.20});
 }
 // V6 초기 북유럽풍 공간 디자인 및 부드러운 건축 형태
 // 침실 6개와 거실 6개의 기본 평면 배치 차이 유지
 // 벽면 재질, 개방형 원목 선반, 쿠션 스툴 및 키가 큰 화분 추가
 // 침실과 거실의 용도 차이를 유지하고 창문을 가리는 불필요한 객체 배치 방지
 const placedDecor = (kind,opts,label)=>{
  put(kind,opts);if(label)lastEntity.label=label;
 };
 if(spec.type==='bedroom'){
  // 전구색 계열 액자와 수공예풍 목재 패널을 장식 요소로 배치
  // 상단 벽의 유리 개구부는 가리지 않음
  if(spec.id==='B01'){
   placedDecor('flutedPanel',{x:-4.155,z:2.22,w:2.10,h:2.96},'침대 옆 세로 원목 패널');
   placedDecor('roundPouf',{x:1.55,z:3.13,size:.78},'미니 패브릭 푸프');
   placedDecor('tallTree',{x:2.90,z:-3.27,scale:.64},'창가 화분 나무');
  }
  if(spec.id==='B02'){
   placedDecor('wallDisplay',{x:-4.045,z:-2.57,w:1.50,dir:'E',height:1.95},'짧은 월넛 선반');
   placedDecor('galleryFrames',{x:-4.07,z:-.02,dir:'E',height:2.32,count:2},'미니멀 액자 2점');
   placedDecor('roundPouf',{x:1.35,z:3.25,size:.84},'침실 베이지 푸프');
   placedDecor('tallTree',{x:-2.91,z:4.05,scale:.50},'침실 올리브 화분');
  }
  if(spec.id==='B03'){
   placedDecor('galleryFrames',{x:-4.075,z:1.90,dir:'E',height:2.31,count:2},'내추럴 오브제 액자');
   placedDecor('roundPouf',{x:.55,z:3.26,size:.78},'원형 패브릭 푸프');
   placedDecor('tallTree',{x:-2.72,z:4.03,scale:.53},'독립형 대형 화분');
  }
  if(spec.id==='B04'){
   placedDecor('flutedPanel',{x:-4.14,z:-3.60,w:1.42,h:2.91},'원목 세로 포인트 벽');
   placedDecor('roundPouf',{x:1.02,z:2.23,size:.83},'크림 푸프');
   placedDecor('tallTree',{x:-2.87,z:-3.43,scale:.57},'창가 나무');
  }
  if(spec.id==='B05'){
   placedDecor('flutedPanel',{x:-4.14,z:-3.32,w:1.45,h:2.93},'침대 원목 패널');
   placedDecor('roundPouf',{x:1.10,z:2.38,size:.79},'라운지 푸프');
   placedDecor('tallTree',{x:2.92,z:1.04,scale:.59},'침실 포인트 화분');
  }
  if(spec.id==='B06'){
   placedDecor('flutedPanel',{x:-4.145,z:2.80,w:1.38,h:2.93},'세로 우드 포인트');
   placedDecor('galleryFrames',{x:-4.07,z:-3.33,dir:'E',height:2.24,count:2},'작업실 액자');
   placedDecor('roundPouf',{x:-1.28,z:2.71,size:.83},'베이지 좌석 푸프');
   placedDecor('tallTree',{x:-3.05,z:1.72,scale:.51},'작은 원목 화분');
  }
 }
 if(spec.type==='living'){
  const tableSpot={
   L01:{x:-3.38,z:-3.50}, L02:{x:-4.74,z:3.59},
   L03:{x:-3.38,z:3.50}, L04:{x:-4.55,z:-3.49},
   L05:{x:-4.57,z:3.56}, L06:{x:-3.82,z:3.66}
  }[spec.id];
  if(tableSpot)put('sideTable',tableSpot);
  const secondSpot={
   L01:{x:2.80,z:3.53}, L02:{x:3.11,z:3.59},
   L03:{x:3.25,z:3.55}, L04:{x:3.09,z:3.47},
   L05:{x:2.95,z:3.50}, L06:{x:3.32,z:3.55}
  }[spec.id];
  if(secondSpot)put('sideTable',secondSpot);
  // 모듈형 소파는 각각 독립적인 쿠션 부품으로 구성
  // 평면 배치의 특징을 유지하며 안쪽 모서리는 의도적으로 맞닿게 배치
  if(spec.id==='L01'){
   put('sofa',{x:-2.77,z:2.45,w:2.75,dir:'N',omitLeftArm:true});
   p('ㄱ자 확장 좌석',-2.77,2.45,2.75,1.42,{group:'seating-L01'});
  }
  if(spec.id==='L02'){
   put('sofa',{x:-2.95,z:-2.70,w:2.68,dir:'S',omitLeftArm:true});
   p('ㄷ자 확장 좌석',-2.95,-2.70,2.68,1.42,{group:'Lsofa'});
  }
  if(spec.id==='L04'){
   put('sofa',{x:-2.94,z:2.38,w:2.40,dir:'N',omitLeftArm:true});
   p('ㄱ자 라운지 좌석',-2.94,2.38,2.40,1.42,{group:'seating-L04'});
  }
  if(spec.id==='L05'){
   put('sofa',{x:-2.95,z:2.43,w:2.67,dir:'N',omitRightArm:true});
   p('ㄱ자 다이닝 라운지 좌석',-2.95,2.43,2.67,1.42,{group:'seating-L05'});
  }
  // 후면의 전면 높이 유리창은 가리지 않고 선반은 기존 왼쪽 벽에 배치
  // 이후 벽면 간접 조명 테스트가 가능한 위치 사용
  if(spec.id==='L01'){
   placedDecor('wallDisplay',{x:-5.36,z:-.15,w:5.65,dir:'E',height:1.78},'소파 뒤 긴 원목 선반');
   placedDecor('tallTree',{x:3.38,z:-3.27,scale:1.10},'창가 큰 나무');
   placedDecor('roundPouf',{x:1.40,z:2.69,size:.87},'보조 소프트 푸프');
   placedDecor('sculpturalBench',{x:2.25,z:-2.26,w:1.17,dir:'S'},'라운지 벤치');
  }
  if(spec.id==='L02'){
   placedDecor('wallDisplay',{x:-5.36,z:.12,w:5.65,dir:'E',height:1.88},'ㄷ자 소파 뒤 선반');
   placedDecor('tallTree',{x:3.29,z:-3.28,scale:1.15},'파노라마 창 화분');
   placedDecor('roundPouf',{x:2.22,z:2.56,size:.92},'원형 라운지 푸프');
  }
  if(spec.id==='L03'){
   placedDecor('wallDisplay',{x:-5.36,z:.07,w:4.84,dir:'E',height:1.86},'대면형 거실 전시 선반');
   placedDecor('tallTree',{x:3.13,z:-3.25,scale:1.09},'대형 관엽 화분');
   placedDecor('sculpturalBench',{x:-3.10,z:.09,w:1.10,dir:'E'},'대화 공간 작은 벤치');
  }
  if(spec.id==='L04'){
   placedDecor('wallDisplay',{x:-5.36,z:-.04,w:5.48,dir:'E',height:1.83},'라운지 원목 벽선반');
   placedDecor('tallTree',{x:3.25,z:-3.34,scale:1.07},'소파 근처 실내 나무');
   placedDecor('roundPouf',{x:-.14,z:2.90,size:.88},'포근한 오토만');
  }
  if(spec.id==='L05'){
   placedDecor('wallDisplay',{x:-5.37,z:.32,w:5.34,dir:'E',height:1.81},'거실 서재형 선반');
   placedDecor('tallTree',{x:4.33,z:-3.33,scale:1.04},'다이닝 창가 화분');
   placedDecor('roundPouf',{x:1.12,z:2.95,size:.87},'보조 라운지 푸프');
   placedDecor('galleryFrames',{x:-5.42,z:-3.38,dir:'E',height:2.27,count:2},'거실 아트 액자');
  }
  if(spec.id==='L06'){
   placedDecor('wallDisplay',{x:-5.36,z:2.72,w:2.68,dir:'E',height:1.98},'독서 코너 추가 선반');
   placedDecor('tallTree',{x:3.18,z:-3.35,scale:1.05},'대형 올리브나무');
   placedDecor('roundPouf',{x:2.38,z:2.75,size:.86},'리딩 소프트 푸프');
   placedDecor('sculpturalBench',{x:1.40,z:-2.45,w:1.20,dir:'S'},'독서용 벤치');
  }
 }
 // 아파트 방의 깊이를 조금 줄이되 기존 200cm 기준 침대 모델 유지
 if(spec.type==='bedroom'){
  for(let i=structurePartCount;i<a.length;i++)a[i].position[2]*=.87;
  for(const f of footprints)f.z*=.87;
  for(const entity of entities)entity.z*=.87;
 }
 return {...spec,objects:a,entities,footprints,room:ROOMS[spec.type]};
}
export const LAYOUTS=specs.map(build);
export const getLayout=id=>LAYOUTS.find(v=>v.id===id)||LAYOUTS[0];
