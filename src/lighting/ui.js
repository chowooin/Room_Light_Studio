import {EXTRA_FEATURES} from '../experience/flags.js';
import {PRESETS,buildPreset,presetsFor} from '../experience/presets.js';
import {CHOICES,SELECTED,findLamp,LIGHT_COLORS,wallModesFor,kelvinToColor} from './simulator.js';
import {makeSlots,slotAllows,CATEGORY_LABELS} from './slots.js';
const KEY='room-light-studio:v7:lighting:v1';
const clone=o=>JSON.parse(JSON.stringify(o));
const escape=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const card=(title,description='')=>`<div class="light-header"><strong>${title}</strong><span>${description}</span></div>`;
const button=(op,title,extra='',cls='')=>`<button class="light-btn ${cls}" type="button" data-op="${op}" ${extra}>${title}</button>`;
export class LightingUI{
 constructor({root,getScene,getPatches,onChange}){
  this.root=root;this.getScene=getScene;this.getPatches=getPatches;this.onChange=onChange;
  this.data={format:'room-light-studio-lighting-v1',rooms:{},snapshots:{}};
  try{const saved=JSON.parse(localStorage.getItem(KEY)||'null');if(saved?.format===this.data.format&&saved.rooms&&saved.snapshots)this.data=saved;}catch{}
  this.room='B01';this.step='home';this.slotId=null;this.category=null;this.editId=null;this.status='';this._nextId=1;this.soloId=null;this.previewSlotId=null;
  root.addEventListener('click',e=>{const el=e.target.closest('[data-op]');if(el)this.action(el.dataset.op,el.dataset);});
  root.addEventListener('change',e=>{
   const el=e.target;
   if(el.id==='light-import-file' && el.files?.[0]){
    el.files[0].text().then(text=>this.importText(text)).catch(err=>{this.status=`불러오기 실패: ${err.message}`;this.render();});
    return;
   }
   const key=el.dataset.setting;if(!key)return;
   const device=this.selected();if(!device)return;
   device[key]=el.type==='range'?Number(el.value):el.value;
   this.change();this.render();
  });
  root.addEventListener('input',e=>{
   const el=e.target;if(el.type!=='range'||!el.dataset.setting)return;
   const d=this.selected();if(!d)return;
   d[el.dataset.setting]=Number(el.value);
   const out=root.querySelector(`[data-value="${el.dataset.setting}"]`);if(out)out.textContent=el.value;
   this.change();
  });
  this.render();
 }
 setRoom(id){this.room=id;this.step='home';this.slotId=null;this.category=null;this.editId=null;this.soloId=null;this.previewSlotId=null;this.render();this.onChange();}
 devices(){return this.data.rooms[this.room]||[];}
 // 임시 조명 설정은 확인하기 전까지 저장하지 않음
 renderDevices(){return this.devices().map(d=>{
  let result=d;
  if(this.previewSlotId&&d.id===this.editId)result={...result,slotId:this.previewSlotId};
  if(this.soloId&&d.id!==this.soloId)result={...result,on:false};
  return result;
 });}

 selected(){return this.devices().find(d=>d.id===this.editId);}
 slots(){return makeSlots(this.getScene(this.room),this.getPatches(this.room));}
 emptySlots(){const used=new Set(this.devices().map(d=>d.slotId));return this.slots().filter(s=>!used.has(s.id));}
 persist(){try{localStorage.setItem(KEY,JSON.stringify(this.data));}catch{this.status='브라우저 저장공간을 사용할 수 없어 현재 탭에서만 유지돼.';}}
 change(){this.persist();this.onChange(this._motionAction||'direct');}
 reset(){this.data.rooms[this.room]=[];this.step='home';this.soloId=null;this.previewSlotId=null;this.change();this.render();}
 exportText(){return JSON.stringify({...this.data,exportedAt:new Date().toISOString()},null,2)+'\n';}
 importText(text){
  try{
   const value=JSON.parse(text);
   if(value?.format!=='room-light-studio-lighting-v1'||!value.rooms||typeof value.rooms!=='object'||!value.snapshots)throw Error('조명 설정 JSON 형식이 아니야.');
   const rooms={},snapshots={};
   const validate=(id,list)=>{
    if(!Array.isArray(list)||list.length>3)throw Error(`${id}: 조명 개수 오류`);
    const taken=new Set(),slots=makeSlots(this.getScene(id),this.getPatches(id));
    return list.map((raw,n)=>{
     if(!raw||typeof raw!=='object'||!SELECTED[raw.category]?.includes(raw.designId))throw Error(`${id}: 알 수 없는 조명 디자인`);
     const slot=slots.find(s=>s.id===raw.slotId);
     if(!slot||!slotAllows(slot,raw.category)||taken.has(slot.id))throw Error(`${id}: 잘못된 설치 위치`);
     taken.add(slot.id);
     const intensity=Number(raw.intensity);
     if(!Number.isFinite(intensity)||intensity<0||intensity>100)throw Error(`${id}: 밝기 범위 오류`);
     const fields=['yaw','tilt','spread'];const safe={};
     for(const key of fields){const n=Number(raw[key]);if(!Number.isFinite(n)||Math.abs(n)>180)throw Error(`${id}: ${key} 범위 오류`);safe[key]=n;}
     if(!['warm','neutral','cool'].includes(raw.color)||!['up','down','both'].includes(raw.wallMode))throw Error(`${id}: 색상/방향 오류`);
     if(raw.kelvin!==undefined&&(!Number.isFinite(Number(raw.kelvin))||raw.kelvin<2700||raw.kelvin>6500))throw Error(`${id}: 색온도 오류`);
     return {id:`import-${id}-${n}`,slotId:slot.id,category:raw.category,designId:raw.designId,on:Boolean(raw.on),color:raw.color,intensity,wallMode:raw.wallMode,...safe,...(raw.kelvin!==undefined?{kelvin:Number(raw.kelvin)}:{})};
    });
   };
   for(const [id,list] of Object.entries(value.rooms)){
    if(!this.getScene(id))throw Error(`알 수 없는 방 ${id}`);
    rooms[id]=validate(id,list);
   }
   for(const [id,group] of Object.entries(value.snapshots)){
    if(!this.getScene(id)||typeof group!=='object')throw Error(`알 수 없는 비교 정보 ${id}`);
    snapshots[id]={};for(const name of ['A','B'])if(group[name])snapshots[id][name]=validate(id,group[name]);
   }
   this.data={format:'room-light-studio-lighting-v1',rooms,snapshots};this.editId=null;this.step='home';this.soloId=null;this.previewSlotId=null;this.status='조명 설정을 불러왔어.';this.change();this.render();
  }catch(err){this.status=`불러오기 실패: ${err.message}`;this.render();}
 }
 action(op,data={}){
  this._motionAction=op;
  const devices=this.devices();
  if(op==='home'){this.step='home';this.slotId=null;this.category=null;this.previewSlotId=null;}
  if(op==='add'){if(devices.length<3){this.step='slot';this.status='';}}
  if(op==='slot'){
   const slot=this.emptySlots().find(s=>s.id===data.slot);if(!slot)return;
   this.slotId=slot.id;const categories=slot.category.split(',');this.category=categories.length===1?categories[0]:null;this.step=this.category?'design':'category';
  }
  if(op==='category'){this.category=data.category;this.step='design';}
  if(op==='back'){if(this.step==='locationcompare'){this.step='edit';this.previewSlotId=null;this.change();}else if(this.step==='redesign'||this.step==='relocate'){this.step='edit';}else{this.step=this.step==='design'?'category':this.step==='category'?'slot':'home';if(this.step==='category'&&this.category)this.step='slot';}}
  if(op==='create'){
   const designId=data.design;
   if(!this.slotId||!SELECTED[this.category]?.includes(designId)||devices.length>=3)return;
   const slot=this.emptySlots().find(s=>s.id===this.slotId);if(!slot||!slotAllows(slot,this.category))return;
   const d={id:`lamp-${Date.now()}-${this._nextId++}`,slotId:slot.id,category:this.category,designId,on:true,color:'warm',intensity:65,yaw:0,tilt:22,spread:42,wallMode:'both'};
   (this.data.rooms[this.room]??=[]).push(d);this.editId=d.id;this.step='edit';this.change();
  }
  if(op==='edit'){if(devices.some(x=>x.id===data.id)){this.editId=data.id;this.step='edit';}}
  if(op==='toggle'){const d=devices.find(x=>x.id===data.id);if(d){d.on=!d.on;this.change();}}
  if(op==='delete'){this.soloId=null;this.previewSlotId=null;
   this.data.rooms[this.room]=devices.filter(d=>d.id!==data.id);this.editId=null;this.step='home';this.change();
  }
  if(op==='redesign'){this.step='redesign';}
  if(op==='replace'){
   const d=this.selected();if(d&&SELECTED[d.category].includes(data.design)){d.designId=data.design;this.step='edit';this.change();}
  }
  if(op==='relocate'){this.step='relocate';}
  if(op==='soloview'){this.soloId=this.soloId===data.id?null:data.id;this.change();}
  if(op==='presets'){this.step='presets';}
  if(op==='preset'){
   const next=buildPreset(this.getScene(this.room),this.getPatches(this.room),data.name);
   if(next.length){this.data.rooms[this.room]=next;this.soloId=null;this.previewSlotId=null;this.editId=null;this.step='home';this.status=`${PRESETS[data.name]?.name||'선택'} 프리셋을 적용했어. 기존 설치 조명은 변경됐어.`;this.change();}
   else this.status='이 방에 설치할 수 있는 조명 자리를 찾지 못했어.';
  }
  if(op==='locationcompare'){this.previewSlotId=null;this.step='locationcompare';}
  if(op==='locationpreview'){
   const d=this.selected(),slot=this.slots().find(s=>s.id===data.slot);
   if(d&&slot&&slotAllows(slot,d.category)&&!this.devices().some(x=>x.id!==d.id&&x.slotId===slot.id)){
    this.previewSlotId=slot.id;this.change();
   }
  }
  if(op==='locationcommit'){
   const d=this.selected(),slot=this.slots().find(s=>s.id===this.previewSlotId);
   if(d&&slot&&slotAllows(slot,d.category)) {d.slotId=slot.id;this.previewSlotId=null;this.step='edit';this.change();}
  }
  if(op==='locationcancel'){this.previewSlotId=null;this.step='edit';this.change();}
  if(op==='move'){
   const d=this.selected(),s=this.slots().find(s=>s.id===data.slot);
   if(d&&s&&slotAllows(s,d.category)&&!this.devices().some(x=>x.id!==d.id&&x.slotId===s.id)){d.slotId=s.id;this.step='edit';this.change();}
  }
  if(op==='compare'){this.step='compare';}
  if(op==='snapshot'){
   const name=data.side;if(name!=='A'&&name!=='B')return;
   (this.data.snapshots[this.room]??={})[name]=clone(devices);this.status=`${name} 설정 저장 완료`;this.change();
  }
  if(op==='apply'){
   const saved=this.data.snapshots[this.room]?.[data.side];if(!saved){this.status='먼저 해당 설정을 저장해 줘.';}
   else{this.data.rooms[this.room]=clone(saved);this.soloId=null;this.previewSlotId=null;this.editId=null;this.status=`${data.side} 설정 적용됨`;this.change();}
  }
  if(op==='export'){
   const url=URL.createObjectURL(new Blob([this.exportText()],{type:'application/json'}));
   const a=document.createElement('a');a.href=url;a.download='RoomLightStudio_V7_lighting_settings.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
  }
  if(op==='import'){this.root.querySelector('#light-import-file')?.click();}
  if(op==='alloff'){for(const d of devices)d.on=false;this.change();}
  if(op==='allclear'){this.reset();return;}
  if(op==='quick'){
   const d=this.selected();if(!d)return;
   const key=data.key,val=data.val;if(key==='color'&&LIGHT_COLORS[val]){d.color=val;delete d.kelvin;}
   else if(key==='wallMode'&&wallModesFor(d.designId).includes(val))d.wallMode=val;
   else return;this.change();
  }
  this.render();
  this._motionAction=null;
 }
 markersVisible(){return this.step==='slot';}
 chooseMarker(id){this.action('slot',{slot:id});}
 render(){
  const slots=this.slots(),devices=this.devices(),slot=slots.find(s=>s.id===this.slotId),d=this.selected();
  const activeTab=['presets'].includes(this.step)?'presets':this.step==='compare'?'compare':'home';
  const tabs=`<div class="inspector-tabs" role="navigation" aria-label="조명 제어 메뉴"><button type="button" class="${activeTab==='home'?'active':''}" data-op="home">조명 제어</button><button type="button" class="${activeTab==='presets'?'active':''}" data-op="presets">프리셋</button><button type="button" class="${activeTab==='compare'?'active':''}" data-op="compare">A/B 비교</button></div>`;
  const toolbar=`${tabs}<div class="light-brand"><div><span class="tiny-heading">LIGHTING CONTROL</span><h3>${activeTab==='presets'?'상황별 프리셋':activeTab==='compare'?'조명 설정 비교':'조명 컨트롤'}</h3></div><span class="light-count">${devices.length} / 3</span></div>`;
  const back=(op='home')=>`<button class="light-back" type="button" data-op="${op}">← 돌아가기</button>`;
  let body='',modal='';
  if(this.step==='home'){
   body=card('설치된 조명','최대 3개 · 개별 ON/OFF');
   if(!devices.length)body+=`<div class="light-empty"><span>✧</span><strong>아직 설치한 조명이 없어요</strong><p>위치를 선택해 첫 조명을 설치해보세요.<br/>밝은 배치 보기에서 설치한 뒤 야간 테스트로 비교해요.</p></div>`;
   if(devices.some(item=>!slots.some(s=>s.id===item.slotId))){body+=`<p class="light-status">가구 위치 변경으로 일부 조명 자리가 막혔어요. 해당 조명의 ‘조절 → 위치 변경’에서 안전한 곳을 다시 골라주세요.</p>`;}
   for(const item of devices){
    const s=slots.find(v=>v.id===item.slotId),lamp=findLamp(item.designId);
    body+=`<div class="device"><img src="./assets/lamps/${item.designId}.png" alt="" loading="lazy"/><button type="button" class="device-open" data-op="edit" data-id="${item.id}" aria-label="${escape(lamp?.model||item.designId)} 조명 설정 열기"><strong>${escape(lamp?.model||item.designId)}</strong><small>${escape(s?.label||'설치 위치 변경 필요')} · ${item.intensity}%</small></button><button class="light-switch ${item.on?'is-on':''}" type="button" data-op="toggle" data-id="${item.id}" role="switch" aria-checked="${item.on}" aria-label="${escape(lamp?.model||item.designId)} ${item.on?'끄기':'켜기'}"><span></span></button></div>`;
   }
   body+=button('add','＋ 조명 추가',devices.length>=3?'disabled':'','primary wide');
   
   if(devices.length)body+=`<div class="light-foot-actions light-foot-soft">${button('alloff','모두 끄기','','small')}${button('allclear','전체 제거','','small')}</div>`;
   body+=`<p class="inspector-tip">조명을 선택하면 밝기와 색상을 조절하고, 디자인이나 설치 위치를 바꿀 수 있어요.</p>`;
  }else if(this.step==='slot'){
   body=back()+card('어디에 설치할까요?','3D 화면의 위치 표시를 누르거나 아래 목록에서 골라주세요.');
   for(const cat of ['table','floor','desk','wall']){
    const ss=this.emptySlots().filter(s=>s.category.split(',').includes(cat));
    if(!ss.length)continue;
    body+=`<div class="slot-group"><h4>${CATEGORY_LABELS[cat]} 위치 <small>${ss.length}</small></h4><div class="slot-list">${ss.map(s=>button('slot',escape(s.label),`data-slot="${s.id}"`,'slot-button')).join('')}</div></div>`;
   }
  }else if(this.step==='category'){
   body=back('slot')+card('조명 종류 선택',escape(slot?.label||''));
   for(const cat of slot?.category.split(',')||[])body+=button('category',CATEGORY_LABELS[cat],`data-category="${cat}"`,'category-button wide');
  }else if(this.step==='design'){
   body=back()+card('디자인을 선택해주세요',`${escape(slot?.label||'')}에 배치할 조명을 고르는 중`)+`<p class="inspector-tip">큰 조명 카탈로그에서 원하는 디자인을 고르면 방에 바로 적용돼요.</p>`;
   modal=`<div class="catalog-screen" role="presentation"><button class="catalog-backdrop" type="button" data-op="back" aria-label="디자인 선택 닫기"></button><section class="catalog-dialog" role="dialog" aria-modal="true" aria-label="조명 디자인 선택"><div class="catalog-topline"><span>DESIGN LIBRARY / ${escape(CATEGORY_LABELS[this.category])}</span><button type="button" data-op="back" class="catalog-close" aria-label="닫기">✕</button></div><div class="catalog-title"><div><h2>어울리는 조명을 찾아보세요.</h2><p>${escape(slot?.label||'선택한 위치')} · 실제 조명을 참고해 직접 모델링한 디자인</p></div><span class="catalog-count">${(CHOICES[this.category]||[]).length} DESIGNS</span></div><div class="design-grid">${(CHOICES[this.category]||[]).map(a=>`<button data-op="create" data-design="${a.id}" class="design-choice"><span class="design-photo"><img src="./assets/lamps/catalog/${a.id}.webp" alt="${escape(a.model)} 조명 디자인" loading="lazy"/></span><span class="design-info"><strong>${escape(a.model)}</strong><small>선택하기 ↗</small></span></button>`).join('')}</div></section></div>`;
  }else if(this.step==='edit'&&d){
   const selectedSlot=slots.find(s=>s.id===d.slotId),lamp=findLamp(d.designId);
   const setting=(key,label,min,max,step=1)=>`<div class="light-setting"><div><label for="light-${key}">${label}</label><strong><span data-value="${key}">${d[key]}</span>${key==='intensity'?'%':'°'}</strong></div><input id="light-${key}" type="range" data-setting="${key}" min="${min}" max="${max}" step="${step}" value="${d[key]}"></div>`;
   body=back()+`<div class="edit-selected"><img src="./assets/lamps/${d.designId}.png" alt=""/><div><span class="tiny-heading">${CATEGORY_LABELS[d.category]}</span><h3>${escape(lamp?.model||d.designId)}</h3><p>${escape(selectedSlot?.label||'⚠ 가구와 겹치는 설치 위치 · 위치 변경 필요')}</p></div><button class="light-switch ${d.on?'is-on':''}" type="button" data-op="toggle" data-id="${d.id}" role="switch" aria-checked="${d.on}" aria-label="조명 ${d.on?'끄기':'켜기'}"><span></span></button></div>`;
   body+=`<div class="light-button-row">${button('redesign','디자인 변경','','small')}${button('relocate','위치 변경','','small')}</div>`;
   body+=`<p class="light-label">빛 색상</p><div class="light-colors">${Object.entries(LIGHT_COLORS).map(([id,c])=>button('quick',`<i style="background:${c.rgb}"></i>${c.label}`,`data-key="color" data-val="${id}"`,'light-color '+(d.color===id?'selected':''))).join('')}</div>`;
   body+=setting('intensity','밝기',0,100,1);
   if(EXTRA_FEATURES)body+=`<details ${d.kelvin!==undefined?'open':''} class="temperature-details"><summary>세부 색온도 조절 (선택)</summary><div class="light-setting"><div><label for="light-kelvin">색온도 · 2700~6500K</label><strong><span data-value="kelvin">${d.kelvin??({warm:2700,neutral:4000,cool:6000}[d.color]||2700)}</span>K</strong></div><input id="light-kelvin" type="range" data-setting="kelvin" min="2700" max="6500" step="100" value="${d.kelvin??({warm:2700,neutral:4000,cool:6000}[d.color]||2700)}"/><p class="light-hint">3가지 기본 색상은 그대로 사용 가능해요. 세밀한 색은 이 슬라이더에서 조절해요.</p></div></details>`;
   body+=`<details class="lighting-more"><summary>고급 조명 도구 <span>＋</span></summary><div class="lighting-more-body">${button('soloview',this.soloId===d.id?'단독 보기 해제':'이 조명만 켜서 보기',`data-id="${d.id}"`,'subtle wide')}${button('locationcompare','같은 조명의 위치 비교','','subtle wide')}</div></details>`;
   if(d.category==='desk'){
    body+=`<p class="light-subhead">데스크 램프 방향</p>`+setting('yaw','좌우 회전',-75,75,1)+setting('tilt','기울기',0,65,1)+setting('spread','빛 확산각',15,70,1);
   }
   if(d.category==='wall'){
    // 조사 방향이 고정된 벽 조명에는 효과가 없는 조절 기능을 표시하지 않음
    if(wallModesFor(d.designId).length){
     body+=`<p class="light-subhead">벽 조명 조사 방향</p><div class="light-colors">${[['up','위쪽'],['down','아래쪽'],['both','위·아래']].filter(([k])=>wallModesFor(d.designId).includes(k)).map(([k,v])=>button('quick',v,`data-key="wallMode" data-val="${k}"`,'light-color '+(d.wallMode===k?'selected':''))).join('')}</div>`;
    }else{
     body+=`<p class="light-hint">이 조명은 실제 디자인의 고정된 조사 방향을 사용해요. 위·아래 조사 비교는 NYMÅNE 업다운 벽등에서 가능해요.</p>`;
    }
   }
   body+=`<div class="light-foot-actions">${button('delete','이 조명 제거',`data-id="${d.id}"`,'danger small')}${button('home','조명 목록으로','','small')}</div>`;
  }else if(this.step==='redesign'&&d){
   body=back()+card('다른 디자인 선택','조명의 위치·밝기·색상은 그대로 유지돼요.');
   modal=`<div class="catalog-screen" role="presentation"><button class="catalog-backdrop" type="button" data-op="back" aria-label="디자인 변경 닫기"></button><section class="catalog-dialog" role="dialog" aria-modal="true" aria-label="조명 디자인 변경"><div class="catalog-topline"><span>DESIGN LIBRARY / ${escape(CATEGORY_LABELS[d.category])}</span><button type="button" data-op="back" class="catalog-close" aria-label="닫기">✕</button></div><div class="catalog-title"><div><h2>같은 자리, 다른 분위기.</h2><p>위치·밝기·색상을 유지한 채 디자인만 바꿔보세요.</p></div><span class="catalog-count">${CHOICES[d.category].length} DESIGNS</span></div><div class="design-grid">${CHOICES[d.category].map(a=>`<button data-op="replace" data-design="${a.id}" class="design-choice ${a.id===d.designId?'chosen':''}"><span class="design-photo"><img src="./assets/lamps/catalog/${a.id}.webp" alt="${escape(a.model)} 조명 디자인" loading="lazy"/></span><span class="design-info"><strong>${escape(a.model)}</strong><small>${a.id===d.designId?'현재 사용 중':'선택하기 ↗'}</small></span></button>`).join('')}</div></section></div>`;
  }else if(this.step==='presets'){
   body=back()+card(this.room.startsWith('B')?'침실 조명 프리셋':'거실 조명 프리셋','이 공간의 생활 방식에 맞는 빛을 골라보세요. 기존 조명은 교체됩니다.');
   for(const [key,preset] of presetsFor(this.getScene(this.room))){
    body+=`<div class="preset-card"><div><strong>${escape(preset.name)}</strong><small>${escape(preset.desc)}</small></div>${button('preset','적용',`data-name="${key}"`,'small')}</div>`;
   }
   body+=`<p class="light-hint">프리셋을 적용한 후에도 디자인·설치 위치·밝기·색상을 모두 변경할 수 있어요. 현재 배치를 보관하려면 먼저 A/B 설정 또는 JSON으로 저장해 주세요.</p>`;
  }else if(this.step==='locationcompare'&&d){
   const current=this.previewSlotId||d.slotId;
   body=back()+card('같은 조명의 설치 위치 비교','디자인 · 색상 · 밝기는 고정되고 설치 위치만 미리 바뀝니다.');
   const options=slots.filter(s=>slotAllows(s,d.category)&&!devices.some(x=>x.id!==d.id&&x.slotId===s.id));
   body+=`<div class="slot-list">${options.map(s=>button('locationpreview',escape(s.label)+(s.id===d.slotId?' · 원래 위치':''),`data-slot="${s.id}"`,'slot-button '+(s.id===current?'picked':''))).join('')}</div>`;
   body+=`<div class="light-foot-actions">${button('locationcommit','이 위치로 확정',this.previewSlotId?'':'disabled','primary small')}${button('locationcancel','원래 위치로 복귀','','small')}</div>`;
  }else if(this.step==='relocate'&&d){
   body=back()+card('위치 바꾸기','조명의 디자인과 설정을 유지해요.');
   const targetSlots=slots.filter(s=>slotAllows(s,d.category)&&!devices.some(q=>q.id!==d.id&&q.slotId===s.id));
   body+=`<div class="slot-list">${targetSlots.map(s=>button('move',escape(s.label)+(s.id===d.slotId?' · 현재 위치':''),`data-slot="${s.id}"`,'slot-button')).join('')}</div>`;
  }else if(this.step==='compare'){
   const snaps=this.data.snapshots[this.room]||{};
   body=back()+card('A/B 조명 비교','동일한 카메라 시점에서 조명 조합을 바꿔 보세요.');
   for(const side of ['A','B']){
    const ss=snaps[side];
    body+=`<div class="compare-card"><div><strong>${side} 설정</strong><small>${ss?`${ss.length}개 조명 저장됨`:'아직 저장하지 않음'}</small></div><div>${button('snapshot','현재 저장',`data-side="${side}"`,'small')}${button('apply','적용',`data-side="${side}" ${!ss?'disabled':''}`,'small')}</div></div>`;
   }
   body+=`<p class="light-hint">디자인·설치 위치·켜짐·색상·밝기·조사 방향이 함께 저장돼요. A/B 전환 시 카메라 위치는 유지됩니다.</p>`;
   body+=`<div class="light-foot-actions">${button('export','조명 설정 JSON 내보내기','','small')}${button('import','JSON 불러오기','','small')}</div>`;
  }
  // 모달은 document.body 포털로 배치
  // 검사 패널의 backdrop-filter와 overflow-y:auto에 의해 고정 카탈로그가 350px로 잘리는 현상 방지
  if(typeof document!=='undefined') document.getElementById('lighting-catalog-portal')?.remove();
  this.root.innerHTML=`<div class="lighting-control">${toolbar}${body}<input id="light-import-file" class="hidden" type="file" accept=".json,application/json"/>${this.status?`<p class="light-status">${escape(this.status)}</p>`:''}<p class="light-disclaimer">빛의 분포는 WebGL 광원 근사이며 실제 조도(lux)를 예측하지 않아요.</p></div>`;
  if(modal && typeof document!=='undefined'){
   const portal=document.createElement('div');portal.id='lighting-catalog-portal';
   portal.innerHTML=modal;
   portal.addEventListener('click',event=>{
    const element=event.target.closest('[data-op]');
    if(element) this.action(element.dataset.op,element.dataset);
   });
   document.body.appendChild(portal);
   portal.querySelector('.catalog-close')?.focus({preventScroll:true});
  }
 }
}
