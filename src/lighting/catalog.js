// 실제 제품을 참고한 조명 시제품, 제조사 메시나 텍스처는 포함하지 않음
// 'candidate': 형태가 단순하고 특징이 뚜렷하여 참고 사진 검토가 필요한 모델
// 'review': 근사 모델이며 80~90%의 정확도가 입증되지 않은 상태
// 'exclude': 추가 자료나 검증된 이미지 없이는 일치도 또는 제품 식별이 불확실한 모델
const t=(id,model,family,verdict='review',reason='',brand='IKEA')=>({id,model,family,verdict,reason,brand,category:'table'});
const f=(id,model,family,verdict='review',reason='')=>({id,model,family,verdict,reason,brand:'IKEA',category:'floor'});
const d=(id,model,family,verdict='review',reason='')=>({id,model,family,verdict,reason,brand:'IKEA',category:'desk'});
const w=(id,model,family,verdict='review',reason='')=>({id,model,family,verdict,reason,brand:'IKEA',category:'wall'});
export const CATALOG=[
// 최초 테이블 램프 후보 18개, 한샘 제품은 미검증 조사 기록으로 유지하되 제외
 t('t01','FADO','globe','candidate','구체+낮은 받침'),
 t('t02','TOKABO','mushroom','candidate','둥근 유리 갓+짧은 몸체'),
 t('t03','DEJSA','mushroom','candidate','유백색 돔+실린더 받침'),
 t('t04','BLÅSVERK','dish','candidate','넓은 반구형 갓+기둥'),
 t('t05','SPETSBOJ','mushroom','review','갓·몸체 곡률 사진 대조 필요'),
 t('t06','TÄRNABY','lantern','review','유리 랜턴과 내부 전구 표현 한계'),
 t('t07','LAMPAN','cone','candidate','깔끔한 원뿔대형 실루엣'),
 t('t08','ÅRSTID (table)','pleated','review','플리츠 텍스처와 갓 비율 보정 필요'),
 t('t09','TÄLLBYN (table)','glassbell','review','유리 갓 굴곡 사진 대조 필요'),
 t('t10','STORSEGEL','wood','review','목재 부품과 갓 사진 대조 필요'),
 t('t11','VINDKAST','cloud','exclude','구름형 패브릭의 불규칙한 주름 재현 부족'),
 t('t12','VARMBLIXT (table)','donut','candidate','특유의 오렌지 고리 실루엣'),
 t('t13','BLIDVÄDER','ceramic','review','세라믹·직물 질감 단순화'),
 t('t14','STOCKHOLM 2025 (table)','textile','review','실제 텍스타일 실루엣 확인 필요'),
 t('t15','VARPTROSS (table)','bamboo','exclude','대나무 격자 섬유 디테일 재현 부족'),
 t('t16','Olivia Mini','classic','exclude','특정 한샘 제품명·형태 검증 불충분','Hanssem?'),
 t('t17','Philip','cone','exclude','특정 한샘 제품명·형태 검증 불충분','Hanssem?'),
 t('t18','HEPTA','cube','exclude','브랜드·정확한 제품 식별 불충분','Hanssem?'),
// 플로어 스탠드 후보 17개
 f('f01','TÅGARP','uplight','candidate','상향식 반사갓+직선 기둥'),
 f('f02','ISJAKT','uplitReading','review','상향+독서 이중 헤드 구조'),
 f('f03','LERSTA','reading','candidate','간결한 줄기와 회전식 갓'),
 f('f04','ÅRSTID (floor)','fabric','review','주름진 직물 갓 사실감 부족'),
 f('f05','TÄLLBYN (floor)','glassbell','review','유리갓 유광 디테일 부족'),
 f('f06','BARLAST','fabric','candidate','긴 일자 기둥+원통형 갓'),
 f('f07','RÖDFLIK','retro','review','관절과 금속 갓 비율 검증 필요'),
 f('f08','NYMÅNE (3 spots)','triple','review','3개 스폿 및 헤드 기울기 재현'),
 f('f09','RINGSTA/SKAFTET','fabric','candidate','클래식 긴 기둥과 큰 드럼 갓'),
 f('f10','SKOTTORP/SKAFTET','arc','review','곡선 기둥을 직선 분절로 근사'),
 f('f11','VIDJA','column','candidate','키 큰 원통형 확산갓'),
 f('f12','UPPVIND','sculptural','review','조형적 곡면 정밀도 필요'),
 f('f13','SJÖMAKT (2 spots)','dual','review','두 발광부의 형상·구조 대조 필요'),
 f('f14','VICKLEBY','column','review','패브릭 종이 갓 주름 구현 부족'),
 f('f15','STRÅLA (floor)','wood','exclude','기존 조명 제품 특정 어려움'),
 f('f16','LAUTERS','tripod','candidate','삼각대 다리+큰 갓'),
 f('f17','IKEA PS 2026 uplighter','uplight','review','해당 컬렉션 실제 외형 대조 필요'),
// 데스크 램프 후보 14개
 d('d01','TERTIAL','articulated','review','관절·스프링 단순화'),
 d('d02','FORSÅ','articulated','review','금속 관절 디테일 보정 필요'),
 d('d03','NÄVLINGE (desk)','slim','candidate','원형 받침·가늘고 긴 LED 헤드'),
 d('d04','NÄVLINGE (clip)','clip','candidate','집게 구조+슬림 헤드'),
 d('d05','LÄKTRA','modern','review','제품 사진 대조 필요'),
 d('d06','SVALLET','bent','candidate','특유의 간결한 굽은 목'),
 d('d07','BRUNBÅGE','storage','review','수납 결합 형상 단순화'),
 d('d08','RANARP (desk)','industrial','review','복잡한 관절과 디테일 부족'),
 d('d09','SKURUP (desk)','industrial','review','실제품 각도 비율 확인 필요'),
 d('d10','SJÖMAKT (desk)','wood','review','재료 구조와 광원 위치 확인 필요'),
 d('d11','FLOTTILJ','clip','review','집게형 구조 대조 필요'),
 d('d12','ISNÅLEN','slim','review','가늘고 단순한 형태'),
 d('d13','RÖDFLIK (desk)','retro','review','레트로 곡률·갓 비율 보정 필요'),
 d('d14','KRUX','novelty','exclude','캐릭터성 외형이 기본 도형만으로 부족'),
// 벽 조명 후보 15개
 w('w01','NYMÅNE (up/down)','updown','candidate','원통형 본체와 상하 2방향 발광'),
 w('w02','HEKTAR (wall)','spot','review','갓 형태와 암 디테일 보정 필요'),
 w('w03','ÅRSTID (wall)','fabric','review','패브릭 갓 주름 묘사 부족'),
 w('w04','VARMBLIXT (wall)','donut','candidate','시그니처 둥근 오렌지 발광 링'),
 w('w05','NÄVLINGE (wall)','slim','candidate','가느다란 조절식 LED 헤드'),
 w('w06','RANARP (wall)','spot','review','관절형 외형 대조 필요'),
 w('w07','HAVSDUN','glass','review','유백 유리와 원형 벽받침'),
 w('w08','RORKULT','ribbed','review','유리 세로 줄무늬 질감 부족'),
 w('w09','LEDSJÖ','bar','candidate','LED 수평 바와 직각 암'),
 w('w10','FRIHULT','classic','candidate','둥근 유리갓과 금속 브래킷'),
 w('w11','MUSIK','bulbs','candidate','복수 전구 배치 막대'),
 w('w12','SOLKLINT','ornate','review','유리 패턴·금속 장식 디테일 부족'),
 w('w13','AKTERSPRING','glass','review','오팔 글로브형 유리+황동'),
 w('w14','MÅNALG','woven','exclude','짚짜임 재현 부족'),
 w('w15','VARPTROSS (wall)','woven','exclude','대나무 짜임 재현 부족')
];
export const CATEGORY_LABEL={table:'테이블 램프',floor:'플로어 스탠드',desk:'데스크 램프',wall:'벽 조명'};
export const VERDICT_LABEL={candidate:'형태 재현 유망',review:'보완·대조 필요',exclude:'현재 제외'};
export function referenceUrl(item){return `https://www.ikea.com/kr/ko/search/?q=${encodeURIComponent(item.model.split(' (')[0].split('/')[0])}`;}
