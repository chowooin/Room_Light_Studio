// 기본 도형을 이용한 조명 외형 라이브러리, 외부 저작권 3D 모델 미사용
function lathe(profile,segments=48,wave=0){
 const out=[];const pi=Math.PI;
 const P=(r,y,a)=>[r*Math.cos(a),y,r*Math.sin(a)];
 const push=(p,n)=>out.push(...p,...n);
 const tri=(a,b,c)=>{
  const ux=b[0]-a[0],uy=b[1]-a[1],uz=b[2]-a[2];
  const vx=c[0]-a[0],vy=c[1]-a[1],vz=c[2]-a[2];
  let n=[uy*vz-uz*vy,uz*vx-ux*vz,ux*vy-uy*vx];const l=Math.hypot(...n)||1;n=n.map(q=>q/l);
  push(a,n);push(b,n);push(c,n);
 };
 for(let j=0;j<profile.length-1;j++){
  const [r0,y0]=profile[j],[r1,y1]=profile[j+1];
  for(let i=0;i<segments;i++){
   const a=i*2*pi/segments,b=(i+1)*2*pi/segments;
   const f=t=>1+wave*Math.cos(t*18);
   const p0=P(r0*f(a),y0,a),p1=P(r1*f(a),y1,a),p2=P(r1*f(b),y1,b),p3=P(r0*f(b),y0,b);
   tri(p0,p1,p2);tri(p0,p2,p3);
  }
 }
 return new Float32Array(out);
}
function torus(R=.35,r=.12,segments=54,tube=12){
 const out=[],pi=Math.PI;
 for(let i=0;i<segments;i++)for(let j=0;j<tube;j++){
  const pt=(a,b)=>{const x=(R+r*Math.cos(b))*Math.cos(a),y=(R+r*Math.cos(b))*Math.sin(a),z=r*Math.sin(b);const nx=Math.cos(b)*Math.cos(a),ny=Math.cos(b)*Math.sin(a),nz=Math.sin(b);return [x,y,z,nx,ny,nz]};
  const a=i*2*pi/segments,an=(i+1)*2*pi/segments,b=j*2*pi/tube,bn=(j+1)*2*pi/tube;
  const p=pt(a,b),q=pt(an,b),r0=pt(an,bn),s=pt(a,bn);out.push(...p,...q,...r0,...p,...r0,...s)
 }
 return new Float32Array(out);
}
const shades={
 'cone':[[.22,-.5],[.32,-.32],[.45,.17],[.49,.49]],
 'coneDown':[[.50,-.5],[.37,-.35],[.28,.45],[.26,.5]],
 'frustum':[[.49,-.5],[.45,-.3],[.27,.50]],
 'drum':[[.43,-.5],[.45,-.4],[.45,.40],[.43,.5]],
 'flared':[[.50,-.5],[.45,-.35],[.29,.30],[.29,.50]],
 'bell':[[.49,-.5],[.48,-.43],[.42,-.33],[.30,-.10],[.22,.36],[.18,.5]],
 'dome':[[.48,-.5],[.49,-.4],[.47,-.20],[.42,0],[.30,.28],[.15,.44],[.005,.5]],
 'mushroom':[[.32,-.5],[.44,-.43],[.5,-.29],[.5,-.13],[.43,.12],[.28,.35],[.01,.5]],
 'bowl':[[.50,-.5],[.49,-.46],[.48,-.32],[.42,-.10],[.32,.12],[.14,.34],[.005,.5]],
 'cup':[[.34,-.5],[.42,-.30],[.43,.18],[.39,.41],[.30,.5]],
 'pleat':[[.49,-.5],[.47,-.35],[.29,.36],[.27,.5]],
 'lantern':[[.20,-.5],[.35,-.39],[.42,-.20],[.45,0],[.42,.21],[.32,.41],[.17,.5]],
 'lampanBase':[[.45,-.5],[.36,-.40],[.22,-.16],[.12,.16],[.105,.34],[.12,.50]],
 'lowerBowl':[[.08,-.5],[.33,-.42],[.47,-.21],[.50,0],[.47,.32],[.44,.50]],
 'vase':[[.28,-.5],[.40,-.35],[.43,-.12],[.32,.11],[.22,.31],[.22,.50]],
 'oval':[[.21,-.5],[.37,-.34],[.46,-.1],[.45,.15],[.36,.36],[.20,.5]],
 'dish':[[.50,-.5],[.46,-.44],[.37,-.37],[.20,-.30],[.10,-.21],[.04,0],[.04,.50]],
 'disk':[[.50,-.5],[.50,-.46],[.50,-.4],[.44,-.34],[.25,-.27],[.10,-.16],[.05,.5]],
 'teardrop':[[.1,-.5],[.26,-.32],[.42,-.10],[.40,.14],[.25,.40],[.05,.5]],
 'stacked':[[.33,-.5],[.45,-.40],[.49,-.26],[.39,-.11],[.43,.06],[.50,.21],[.38,.41],[.15,.5]],
};
export const lampMeshes={
 torus:torus(),
 torusThin:torus(.42,.065),
 ...Object.fromEntries(Object.entries(shades).map(([k,profile])=>[k,lathe(profile,48,k==='pleat'?.065:0)]))
};
