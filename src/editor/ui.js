import {EditorStore} from './store.js';
import {FIELDS} from './transforms.js';
const $=q=>document.querySelector(q);
const sensible=v=>Number.isFinite(v)?Number(v.toFixed(3)):v;

export function createEditorUI({layouts,onSceneChange,onSelectionChange,onSave,getWarnings}){
 let storage;
 try{storage=window.localStorage;}catch{storage=null;}
 const store=new EditorStore(layouts,storage);
 let room='B01',selectedId=null,showOutline=true;
 const selected=()=>store.index.get(room)?.get(selectedId);
 const feedback=(message,error=false)=>{
  const node=$('#editor-message');node.textContent=message;node.classList.toggle('error',error);
 };
 function refreshStatus(){
  const node=$('#editor-save-state');node.textContent=store.dirty?'저장하지 않은 변경':'저장된 상태';node.classList.toggle('unsaved',store.dirty);
  $('#editor-undo').disabled=!store.canUndo;
  $('#editor-redo').disabled=!store.canRedo;
 }
 function refreshWarning(){
  const warnings=getWarnings();const div=$('#editor-warning');div.classList.toggle('show',warnings.length>0);
  div.textContent=warnings.length?`⚠ 배치 확인 · ${warnings.slice(0,3).join(' / ')}${warnings.length>3?` 외 ${warnings.length-3}건`:''}`:'';
 }
 function syncFields(){
  const base=selected();if(!base)return;
  const vals=store.get(room,selectedId);
  $('#editor-selected').textContent=`${room} / ${base.id}  ·  ${base.label}  ·  원본은 보존돼요`;
  for(const field of FIELDS){
   if(field==='visible')continue;
   const input=$(`[data-edit-field="${field}"]`);
   if(input)input.value=String(sensible(vals[field]));
   const slide=$(`[data-edit-slider="${field}"]`);
   if(slide)slide.value=String(vals[field]);
  }
  $('#editor-visible').checked=vals.visible;
  refreshStatus();refreshWarning();
 }
 function afterChange(message=''){
  onSceneChange(room);refreshStatus();refreshWarning();
  if(message)feedback(message);
 }
 function choose(id){
  store.commit();selectedId=id;$('#editor-object').value=id;syncFields();onSelectionChange(room);
 }
 function setRoom(next){
  store.commit();room=next;
  const layout=layouts.find(s=>s.id===room);
  const select=$('#editor-object');select.replaceChildren();
  for(const e of layout.entities){
   const option=document.createElement('option');option.value=e.id;option.textContent=`${e.label}  ·  ${e.id}`;select.append(option);
  }
  choose(layout.entities.find(e=>e.kind===(layout.type==='bedroom'?'bed':'sofa'))?.id||layout.entities[0]?.id);
  feedback(store.loadError||'가구를 선택하고 값을 조절해 봐. 화면은 저장 전에도 바로 반영돼.');
 }
 function onNumeric(field,value,control){
  const num=Number(value);
  if(value.trim()===''){return;}
  if(!Number.isFinite(num)||!control.validity.valid){feedback('유효한 숫자를 입력해 줘. 설정 범위를 벗어난 값은 적용되지 않아.',true);return;}
  try{
   store.begin();store.update(room,selectedId,field,num);
   const other=control.matches('[data-edit-slider]')?$(`[data-edit-field="${field}"]`):$(`[data-edit-slider="${field}"]`);
   if(other)other.value=String(sensible(num));
   afterChange('실시간 적용 중 · 마음에 들면 설정 저장을 눌러줘.');
  }catch(e){feedback(e.message,true);}
 }
 function bind(){
  const select=$('#editor-object');select.addEventListener('change',()=>choose(select.value));
  for(const node of document.querySelectorAll('[data-edit-field],[data-edit-slider]')){
   const field=node.dataset.editField||node.dataset.editSlider;
   node.addEventListener('focus',()=>store.begin());
   node.addEventListener('pointerdown',()=>store.begin());
   node.addEventListener('input',()=>onNumeric(field,node.value,node));
   node.addEventListener('change',()=>{store.commit();refreshStatus();});
   node.addEventListener('blur',()=>{store.commit();refreshStatus();});
  }
  $('#editor-visible').addEventListener('change',e=>{
   store.transaction(()=>store.update(room,selectedId,'visible',e.target.checked));
   afterChange(e.target.checked?'가구를 다시 표시했어.':'가구를 임시로 숨겼어.');
  });
  $('#editor-highlight').addEventListener('change',e=>{showOutline=e.target.checked;onSelectionChange(room)});
  $('#editor-undo').addEventListener('click',()=>undo());
  $('#editor-redo').addEventListener('click',()=>redo());
  $('#editor-save').addEventListener('click',()=>{
   try{const count=store.save();refreshStatus();feedback(`설정이 브라우저에 저장됐어. 수정된 방 ${count}개 · 다음 실행 때 자동 복원돼.`);onSave(room)}
   catch(err){feedback(`저장 실패: ${err.message}. JSON 내보내기로 백업해 줘.`,true);}
  });
  $('#editor-reset-object').addEventListener('click',()=>{
   store.resetObject(room,selectedId);syncFields();afterChange('선택한 가구를 V5 원래 위치·방향·크기로 되돌렸어.');
  });
  $('#editor-reset-room').addEventListener('click',()=>{
   if(!window.confirm(`${room}의 모든 가구 수정값을 초기화할까? (다른 방은 그대로 유지돼)`))return;
   store.resetRoom(room);syncFields();afterChange(`${room} 방 전체를 V5 기본 배치로 초기화했어.`);
  });
  $('#editor-export').addEventListener('click',()=>{
   const text=store.exportText(),blob=new Blob([text],{type:'application/json'}),url=URL.createObjectURL(blob);
   const anchor=document.createElement('a');anchor.href=url;anchor.download='room-light-studio-v5.1-edits.json';document.body.append(anchor);anchor.click();anchor.remove();
   setTimeout(()=>URL.revokeObjectURL(url),1000);refreshStatus();feedback('현재 편집값 12개 방 전체를 JSON으로 내보냈어.');
  });
  $('#editor-import').addEventListener('click',()=>$('#editor-import-file').click());
  $('#editor-import-file').addEventListener('change',async e=>{
   const file=e.target.files?.[0];if(!file)return;
   try{
    if(file.size>2_000_000)throw new Error('파일이 너무 커. 최대 2MB 설정 파일만 지원해.');
    const count=store.import(await file.text());syncFields();onSceneChange('*');refreshWarning();refreshStatus();feedback(`JSON 불러오기 완료 · 수정된 방 ${count}개. 저장 버튼을 누르면 브라우저에 보관돼.`);
   }catch(err){feedback(`불러오기 실패: ${err.message}`,true);}finally{e.target.value='';}
  });
  document.addEventListener('keydown',e=>{
   if((e.metaKey||e.ctrlKey)&&e.key.toLowerCase()==='z'){
    if(!document.querySelector('#detail')||document.querySelector('#detail').classList.contains('hidden'))return;
    e.preventDefault();if(e.shiftKey)redo();else undo();
   }
  });
 }
 function undo(){if(store.undo()){syncFields();onSceneChange('*');refreshWarning();refreshStatus();feedback('이전 배치로 되돌렸어.')}else feedback('더 되돌릴 기록이 없어.');}
 function redo(){if(store.redo()){syncFields();onSceneChange('*');refreshWarning();refreshStatus();feedback('다음 배치로 다시 실행했어.')}else feedback('다시 실행할 기록이 없어.');}
 bind();
 return {store,setRoom,choose,refreshWarning,refreshStatus,
  get room(){return room},get selectedId(){return selectedId},get showOutline(){return showOutline}};
}
