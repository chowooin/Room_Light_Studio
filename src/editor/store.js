import {entityValues,FIELDS} from './transforms.js';

export const STORAGE_KEY='room-light-studio:v5.1-editor:rooms';
export const FORMAT='room-light-studio-edit-v1';
const copy=x=>JSON.parse(JSON.stringify(x));
const limits={x:[-8,8],y:[-2,4],z:[-8,8],rotation:[-360,360],sx:[.25,3],sy:[.25,3],sz:[.25,3]};
const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);

export class EditorStore{
 constructor(scenes,storage){
  this.scenes=scenes;this.storage=storage;
  this.index=new Map(scenes.map(s=>[s.id,new Map(s.entities.map(e=>[e.id,e]))]));
  this.saved={};this.current={};this.undoStack=[];this.redoStack=[];this.activeStart=null;
  try{
   const raw=storage?.getItem(STORAGE_KEY);
   if(raw){const parsed=this.parse(raw);this.saved=parsed.rooms;this.current=copy(this.saved);}
  }catch(err){this.loadError=`저장된 설정을 읽을 수 없어 기본 배치로 시작했어: ${err.message}`;}
 }
 parse(input){
  const data=typeof input==='string'?JSON.parse(input):input;
  if(!data||data.format!==FORMAT||!data.rooms||typeof data.rooms!=='object'||Array.isArray(data.rooms))throw new Error('Room Light Studio V5.1 설정 파일이 아니야.');
  const clean={};
  for(const [room,patches] of Object.entries(data.rooms)){
   const entities=this.index.get(room);if(!entities||!patches||typeof patches!=='object'||Array.isArray(patches))throw new Error(`알 수 없는 방: ${room}`);
   for(const [id,patch] of Object.entries(patches)){
    if(!entities.has(id))continue; // V6 디자인 변경 시 기존 가구 편집 설정 유지 및 삭제된 장식 그룹 제외
    if(!patch||typeof patch!=='object'||Array.isArray(patch))throw new Error(`잘못된 가구 설정: ${room}/${id}`);
    const entity=entities.get(id),valid={};
    for(const [field,value] of Object.entries(patch)){
     if(!FIELDS.includes(field))throw new Error(`알 수 없는 속성: ${field}`);
     if(field==='visible'){if(typeof value!=='boolean')throw new Error(`잘못된 표시 설정: ${id}`);}
     else if(typeof value!=='number'||!Number.isFinite(value)||value<limits[field][0]||value>limits[field][1])throw new Error(`범위를 벗어난 값: ${id}/${field}`);
     if(value!==entityValues(entity)[field])valid[field]=value;
    }
    if(Object.keys(valid).length)(clean[room]??={})[id]=valid;
   }
  }
  return {format:FORMAT,rooms:clean};
 }
 get(room,id){return entityValues(this.index.get(room).get(id),this.current[room]?.[id]);}
 patches(room){return this.current[room]||{};}
 begin(){if(this.activeStart===null)this.activeStart=copy(this.current);}
 update(room,id,field,value){
  if(!this.index.get(room)?.has(id)||!FIELDS.includes(field))throw new Error('편집 대상이 존재하지 않아.');
  if(field==='visible'){if(typeof value!=='boolean')throw new Error('표시 값 오류');}
  else if(!Number.isFinite(value)||value<limits[field][0]||value>limits[field][1])throw new Error('허용 범위를 벗어난 숫자야.');
  const base=this.index.get(room).get(id),defaultValue=entityValues(base)[field];
  const old=this.current[room]?.[id]||{};const patch={...old};
  if(value===defaultValue)delete patch[field];else patch[field]=value;
  if(!this.current[room])this.current[room]={};
  if(Object.keys(patch).length)this.current[room][id]=patch;
  else delete this.current[room][id];
  if(!Object.keys(this.current[room]).length)delete this.current[room];
 }
 commit(){
  if(this.activeStart===null)return false;
  const before=this.activeStart;this.activeStart=null;
  if(same(before,this.current))return false;
  this.undoStack.push(before);if(this.undoStack.length>60)this.undoStack.shift();this.redoStack=[];return true;
 }
 transaction(fn){this.commit();this.begin();fn();this.commit();}
 undo(){this.commit();if(!this.undoStack.length)return false;this.redoStack.push(copy(this.current));this.current=this.undoStack.pop();return true;}
 redo(){this.commit();if(!this.redoStack.length)return false;this.undoStack.push(copy(this.current));this.current=this.redoStack.pop();return true;}
 resetObject(room,id){this.transaction(()=>{if(this.current[room]){delete this.current[room][id];if(!Object.keys(this.current[room]).length)delete this.current[room];}});}
 resetRoom(room){this.transaction(()=>{delete this.current[room];});}
 resetAll(){this.transaction(()=>{this.current={};});}
 restoreSaved(){this.transaction(()=>{this.current=copy(this.saved);});}
 import(text){const parsed=this.parse(text);this.transaction(()=>{this.current=parsed.rooms;});return Object.keys(parsed.rooms).length;}
 save(){
  this.commit();const value=JSON.stringify({format:FORMAT,rooms:this.current});
  if(!this.storage)throw new Error('브라우저 저장소를 사용할 수 없어.');
  this.storage.setItem(STORAGE_KEY,value);
  this.saved=copy(this.current);return Object.keys(this.saved).length;
 }
 exportText(){this.commit();return JSON.stringify({format:FORMAT,exportedAt:new Date().toISOString(),rooms:this.current},null,2)+'\n';}
 get dirty(){return !same(this.current,this.saved);}
 get canUndo(){return this.undoStack.length>0;}
 get canRedo(){return this.redoStack.length>0;}
}
