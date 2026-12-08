// WebGL2에서 모델링 및 조명 계산을 수행하는 미니멀 건축 모형
// 이미지나 영상 스프라이트 없이 6면 기하 구조, 법선, 원근 투영 및 깊이 검사 사용
import {multiply,translation,rotationY,perspective,lookAt} from '../core/math.js';
const VERT=`#version 300 es
precision highp float;
in vec3 aPos;
in vec3 aNormal;
in vec3 aColor;
in float aGlow;
uniform mat4 uMVP;
uniform mat4 uModel;
out vec3 vNormal;
out vec3 vColor;
out float vGlow;
void main(){gl_Position=uMVP*vec4(aPos,1.);vNormal=mat3(uModel)*aNormal;vColor=aColor;vGlow=aGlow;}`;
const FRAG=`#version 300 es
precision highp float;
in vec3 vNormal;
in vec3 vColor;
in float vGlow;
uniform float uTime;
out vec4 outColor;
void main(){
 vec3 n=normalize(vNormal);
 float key=max(dot(n,normalize(vec3(-.56,.86,.64))),0.0);
 float fill=max(dot(n,normalize(vec3(.68,.47,-.24))),0.0);
 float lighting=.47+.47*key+.15*fill;
 vec3 albedo=vColor*lighting;
 float pulse=1.0+.045*sin(uTime*.65);
 vec3 warm=vec3(1.0,.64,.31)*vGlow*pulse;
 vec3 result=albedo+warm;
 result=pow(result,vec3(.93));
 outColor=vec4(result,1.);
}`;
const rgb=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16)/255);
function geometry(){
 const verts=[];
 function face(p,n,c,g=0){const idx=[0,1,2,0,2,3],col=rgb(c);for(const k of idx)verts.push(...p[k],...n,...col,g);}
 function box(x,y,z,w,h,d,c,g=0){
  const X=x-w/2,XX=x+w/2,Y=y-h/2,YY=y+h/2,Z=z-d/2,ZZ=z+d/2;
  face([[X,YY,ZZ],[XX,YY,ZZ],[XX,Y,ZZ],[X,Y,ZZ]],[0,0,1],c,g);
  face([[XX,YY,Z],[X,YY,Z],[X,Y,Z],[XX,Y,Z]],[0,0,-1],c,g);
  face([[XX,YY,ZZ],[XX,YY,Z],[XX,Y,Z],[XX,Y,ZZ]],[1,0,0],c,g);
  face([[X,YY,Z],[X,YY,ZZ],[X,Y,ZZ],[X,Y,Z]],[-1,0,0],c,g);
  face([[X,YY,Z],[XX,YY,Z],[XX,YY,ZZ],[X,YY,ZZ]],[0,1,0],c,g);
  face([[X,Y,ZZ],[XX,Y,ZZ],[XX,Y,Z],[X,Y,Z]],[0,-1,0],c,g);
 }
 const white='#F0F1EB',whiteSoft='#E4E7DE',plaster='#E8EAE4',warmStone='#BDB7A8',dark='#363C37',frame='#6A736E',oak='#C6A882',glass='#9CB2AE',glassWarm='#E3B78A',sand='#D6D0C3';
 // 지면과 공중에 띄운 건축 모형 받침대
 box(0,-.60,0,17,.24,13,'#D6D9CE');
 box(0,-.43,0,16.5,.16,12.5,'#E5E6DF');
 box(0,-.32,0,15.8,.08,11.8,'#E5E7DD');
 // 마당의 테라조 바닥, 진입로 및 입구 바닥판
 box(.9,-.27,4.45,11.2,.12,3.2,'#CACCC3');
 box(-4.6,-.22,4.45,3.1,.13,2.6,'#E6DDD0');
 for(let k=0;k<4;k++)box(-5.2+k*.9,-.15,5.15,.6,.04,.5,'#D4CBBB');
 box(-4.6,-.18,-3.2,5.2,.09,2.3,'#C2BDAF');
 // 1층 구조, 중앙 후면 벽 및 측면 벽
 box(.45,1.29,-1.5,12.7,2.88,5.8,whiteSoft);
 box(-6.0,1.29,1.4,.33,2.88,4.7,white);
 box(6.34,1.29,1.40,.35,2.88,4.7,white);
 box(.40,1.22,3.62,12.5,.19,.35,dark);
 box(.4,2.72,3.62,12.6,.32,.49,white);
 // 유리 외벽의 프레임과 조명이 켜진 실내 공간 표현
 for(let i=0;i<7;i++){
  const bx=-5.1+i*1.78;
  box(bx,1.36,3.70,1.66,2.58,.10,(i===0||i===6)?glass:glassWarm,(i%3===0?.15:.27));
  box(bx+.87,1.35,3.79,.063,2.82,.10,frame);
 }
 box(.34,1.38,3.80,12.8,.074,.09,frame);
 box(.34,2.30,3.80,12.8,.07,.10,frame);
 box(.34,.08,3.76,12.8,.095,.15,dark);
 // 현관으로 연결되는 주 출입구
 box(-4.25,1.35,3.88,1.35,2.63,.085,'#728883',.13);
 box(-3.59,1.2,3.96,.045,.6,.09,'#DDD2BE');
 // 유리 너머로 보이는 가구의 입체 형태 표현
 box(.15,.36,2.50,3.3,.48,1.04,'#D2CABD');
 box(-.92,.70,2.39,.48,.70,1.05,'#C0BBB0');
 box(1.15,.70,2.39,.48,.70,1.05,'#C0BBB0');
 box(3.15,.39,2.62,1.2,.34,.73,'#8C755E');
 box(3.15,.75,2.62,.11,.43,.73,'#998773');
 // 깊이가 있는 목재 측면 루버로 회전 시 시차 효과 표현
 for(let i=0;i<8;i++)box(6.58,1.46,-3.6+i*.67,.14,2.5,.10,oak);
 // 돌출된 주 지붕 및 노출된 하부 면
 box(.39,3.02,.44,14.4,.25,9.4,'#F7F7F2');
 box(.39,2.83,1.35,13.8,.10,7.1,'#D2B89B');
 box(.39,3.10,.44,14.5,.13,9.45,white);
 // 2층의 비대칭 구조와 오른쪽 전면의 안쪽 테라스
 box(-1.05,4.33,-1.2,8.30,2.4,5.5,plaster);
 box(-.95,4.39,1.58,7.50,1.88,.13,glass,.18);
 for(let i=0;i<5;i++)box(-4.10+i*1.61,4.34,1.70,.10,2.23,.14,frame);
 box(-1.1,5.36,1.64,8.3,.16,.35,white);
 box(-1.1,3.18,1.62,8.3,.10,.30,dark);
 // 오른쪽 테라스 유리 및 난간
 box(4.58,3.33,.99,5.2,.22,3.1,'#DBD4C7');
 box(6.69,3.95,1.06,.085,1.06,3.3,glass);
 box(4.54,3.95,2.57,4.50,.95,.10,glass);
 for(let x of [2.28,3.42,4.55,5.68,6.79])box(x,3.96,2.67,.07,1.12,.13,frame);
 box(4.58,4.47,2.62,5,.07,.12,frame);
 box(4.8,3.51,.17,1.8,.28,.88,'#C6B5A2');
 box(5.28,3.73,.05,.22,.33,1.0,'#D1C3B4');
 // 상부 지붕판과 난간의 모서리를 겹쳐 부드러운 형태 표현
 box(-1.07,5.62,-1.15,9.05,.28,6.33,'#FCFCF7');
 box(-1.07,5.79,-1.15,9.1,.10,6.38,'#E5E8E0');
 // 장식용 가로 원목 패널과 안쪽으로 들어간 현관 차양
 box(-5.32,1.51,4.03,1.20,2.42,.10,'#B99D7D');
 for(let k=0;k<8;k++)box(-5.83+k*.15,1.50,4.11,.055,2.40,.11,'#92785F');
 box(-4.55,2.67,4.23,2.8,.13,1.14,dark);
 box(-4.55,2.58,4.23,2.6,.055,1.05,'#D5BBA1');
 // 장식을 과도하게 늘리지 않고 벽면에 작은 전구색 조명 배치
 for(const x of [-5.90,5.98]){box(x,2.05,3.87,.11,.29,.13,'#E4BE8D',.62);}
 // 정원 경계, 연못 및 식물 윤곽으로 크기감 표현
 box(-6.65,-.19,.15,.65,.25,3.7,'#A7B3A0');
 box(-6.65,.09,.15,.52,.38,2.2,'#7E927D');
 box(6.45,-.18,-3.0,1.8,.22,1.2,'#A3A991');
 box(6.4,.06,-3.0,.9,.31,.9,'#72856D');
 // 360도 회전 시 후면에서도 세부 형태가 보이도록 얇은 구조물 배치
 for(let i=0;i<5;i++)box(-5+i*2.6,1.40,-4.54,.14,2.61,.15,'#AFB7AE');
 for(let i=0;i<4;i++)box(-3.8+i*2.5,4.33,-4.07,1.72,1.55,.10,'#96ADA6',.07);
 box(-1.0,5.32,-4.13,8.3,.12,.17,dark);
 // 상부 측면 창문 및 프레임
 for(let i=0;i<2;i++){box(-5.24,4.25,-2.1+i*1.85,.08,1.55,1.45,glass,.06);}
 return new Float32Array(verts);
}
function shader(gl,type,source){const sh=gl.createShader(type);gl.shaderSource(sh,source);gl.compileShader(sh);if(!gl.getShaderParameter(sh,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(sh));return sh;}
export class HomeHouse{
 constructor(canvas){
  this.canvas=canvas;this.gl=canvas.getContext('webgl2',{antialias:true,alpha:true,powerPreference:'high-performance'});
  if(!this.gl)throw Error('3D 하우스를 표시하려면 WebGL2 지원 브라우저가 필요합니다.');
  const gl=this.gl,p=gl.createProgram();gl.attachShader(p,shader(gl,gl.VERTEX_SHADER,VERT));gl.attachShader(p,shader(gl,gl.FRAGMENT_SHADER,FRAG));gl.linkProgram(p);
  if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(p));
  this.program=p;this.mesh=geometry();this.count=this.mesh.length/10;
  this.buffer=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,this.buffer);gl.bufferData(gl.ARRAY_BUFFER,this.mesh,gl.STATIC_DRAW);
  this.aPos=gl.getAttribLocation(p,'aPos');this.aNormal=gl.getAttribLocation(p,'aNormal');this.aColor=gl.getAttribLocation(p,'aColor');this.aGlow=gl.getAttribLocation(p,'aGlow');
  this.uMVP=gl.getUniformLocation(p,'uMVP');this.uModel=gl.getUniformLocation(p,'uModel');this.uTime=gl.getUniformLocation(p,'uTime');
  this.angle=-.55;this.pitch=.36;this.distance=20.5;this.dragging=false;this.hovered=false;this.active=true;this.reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;this.last=0;this.frameId=0;
  canvas.addEventListener('pointerenter',()=>this.hovered=true);canvas.addEventListener('pointerleave',()=>this.hovered=false);
  canvas.addEventListener('pointerdown',e=>{this.dragging=true;this.lastX=e.clientX;this.lastY=e.clientY;canvas.setPointerCapture(e.pointerId);canvas.style.cursor='grabbing';});
  canvas.addEventListener('pointermove',e=>{if(!this.dragging)return;const scale=1/Math.max(420,canvas.clientWidth);this.angle+=(e.clientX-this.lastX)*scale*3;this.pitch=Math.max(.16,Math.min(.72,this.pitch+(e.clientY-this.lastY)*scale*2));this.lastX=e.clientX;this.lastY=e.clientY;});
  const release=()=>{this.dragging=false;canvas.style.cursor='grab';};canvas.addEventListener('pointerup',release);canvas.addEventListener('pointercancel',release);
  canvas.addEventListener('wheel',e=>{e.preventDefault();this.distance=Math.max(16.5,Math.min(32,this.distance+e.deltaY*.014));},{passive:false});
  this.visibility=()=>{this.active=!document.hidden;};document.addEventListener('visibilitychange',this.visibility);
  this.animate=this.animate.bind(this);this.frameId=requestAnimationFrame(this.animate);
 }
 setActive(active){this.active=active;}
 animate(ts){this.frameId=requestAnimationFrame(this.animate);if(!this.active)return;
  const gl=this.gl,canvas=this.canvas;const dt=this.last?Math.min((ts-this.last)/1000,.05):0;this.last=ts;
  if(!this.dragging&&!this.reduced)this.angle+=dt*(this.hovered?.045:.13);
  const ratio=Math.min(2,window.devicePixelRatio||1),w=Math.round(canvas.clientWidth*ratio),h=Math.round(canvas.clientHeight*ratio);
  if(w<2||h<2)return;if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h;}
  gl.viewport(0,0,w,h);gl.enable(gl.DEPTH_TEST);gl.depthFunc(gl.LEQUAL);gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
  gl.useProgram(this.program);gl.bindBuffer(gl.ARRAY_BUFFER,this.buffer);
  const attrs=[this.aPos,this.aNormal,this.aColor,this.aGlow];for(let i=0;i<4;i++){const a=attrs[i];gl.enableVertexAttribArray(a);gl.vertexAttribPointer(a,i===3?1:3,gl.FLOAT,false,40,i===3?36:i*12);}
  const aspect=w/h,model=multiply(translation(0,-.15,0),rotationY(this.angle));
  const eye=[Math.sin(.4)*this.distance,7.4+Math.sin(this.pitch)*3,Math.cos(.4)*this.distance];
  const target=[0,2.0,0];const vp=multiply(perspective(Math.PI/4.9,aspect,.1,100),lookAt(eye,target));
  gl.uniformMatrix4fv(this.uModel,false,model);gl.uniformMatrix4fv(this.uMVP,false,multiply(vp,model));gl.uniform1f(this.uTime,ts/1000);
  gl.drawArrays(gl.TRIANGLES,0,this.count);
 }
 dispose(){cancelAnimationFrame(this.frameId);document.removeEventListener('visibilitychange',this.visibility);this.gl.deleteProgram(this.program);this.gl.deleteBuffer(this.buffer);}
}
