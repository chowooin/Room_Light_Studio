// WebGL2 기본 도형과 회전체 및 고리 형태를 이용해 생성한 조명 시제품 64개
// 제조사 CAD 모델이 아닌 전시용 근사 모델이며 외형만 검토
const P={white:'#f3eee6',warm:'#ffdb9c',opal:'#fff1db',gold:'#b69461',chrome:'#9fa8ad',black:'#33363b',beige:'#d3bd9c',cream:'#ece5d9',pink:'#cf9c9b',orange:'#ffad50',red:'#bc6146',wood:'#ae815c',dark:'#726c65',green:'#8a9b7d',grey:'#aeb3b4'};
export function makeLamp(item){
 const o=[];
 const push=(mesh,x,y,z,w,h,d,color=P.white,mat=0,rotZ=0,rotX=0,rotation=0)=>o.push({mesh,position:[x,y,z],scale:[w,h,d],color,mat,rotZ,rotX,rotation});
 const box=(x,y,z,w,h,d,c=P.cream,mat=0)=>push('cube',x,y,z,w,h,d,c,mat);
 const round=(x,y,z,w,h,d,c=P.white,mat=0)=>push('round',x,y,z,w,h,d,c,mat);
 const sphere=(x,y,z,w,h,d,c=P.opal,mat=10)=>push('sphere',x,y,z,w,h,d,c,mat);
 const cyl=(x,y,z,r,h,c=P.gold,mat=4)=>push('cylinder',x,y,z,r,h,r,c,mat);
 const shape=(mesh,x,y,z,w,h,d,c=P.cream,mat=0,rz=0,rx=0)=>push(mesh,x,y,z,w,h,d,c,mat,rz,rx);
 const rod=(x0,y0,x1,y1,r=.045,c=P.chrome,z=0)=>{
  const dx=x1-x0,dy=y1-y0;
  push('cylinder',(x0+x1)/2,(y0+y1)/2,z,r,Math.hypot(dx,dy),r,c,4,-Math.atan2(dx,dy));
 };
 const base=(r=.46,h=.09,c=P.dark)=>{cyl(0,h/2,0,r,h,c,4)};
 const foot=(y=.9,c=P.chrome)=>{base(.42,.07,c);cyl(0,y/2+.035,0,.055,y,c,4)};
 const shade=(k,x,y,r,h,c=P.white,mat=0)=>shape(k,x,y,0,r*2,h,r*2,c,mat);
 const bulb=(x,y,z=0,size=.29)=>sphere(x,y,z,size,size,size,P.opal,10);
 const lampshade=(k,y,r=.52,h=.43,col=P.white)=>{shade(k,0,y,r,h,col);sphere(0,y-h*.31,0,r*.64,.06,r*.64,P.opal,10)};
 const wallplate=(c=P.chrome)=>{box(0,.7,-.31,.42,.42,.09,c,4)};
 const wallstem=(a=0)=>{wallplate();cyl(0,.7,-.20,.10,.08,P.gold,4);box(0,.69,-.03,.09,.08,.41,P.gold,4)};
 const corner=(c=P.chrome)=>{base(.44,.085,c);rod(0,.085,0,2.65,.042,c)};
 const id=item.id;
 if(item.category==='table'){
  switch(id){
   case 't01': base(.30,.09,P.black);sphere(0,.51,0,.95,.94,.95,P.opal,10);break;
   case 't02': cyl(0,.24,0,.45,.46,P.opal,10);shape('mushroom',0,.66,0,.72,.53,.72,P.opal,10);break;
   case 't03': cyl(0,.27,0,.53,.52,P.beige,3);shape('dome',0,.78,0,1.00,.49,1.00,P.opal,10);break;
   case 't04': base(.39,.065,P.beige);cyl(0,.46,0,.075,.80,P.beige,4);shape('lowerBowl',0,.99,0,.86,.43,.86,P.opal,10);shape('dome',0,1.17,0,.91,.39,.91,P.beige);break;
   case 't05': base(.34,.12,P.orange);cyl(0,.34,0,.28,.38,P.orange,0);shape('dome',0,.68,0,.86,.38,.86,P.orange);bulb(0,.56,0,.21);break;
   case 't06': base(.36,.095,P.beige);cyl(0,.22,0,.32,.28,P.gold);shape('lantern',0,.66,0,.76,.69,.76,'#e6d1a5',10);bulb(0,.63,0,.20);cyl(0,1.03,0,.34,.065,P.beige);for(const xx of [-.21,.21])rod(xx,.31,xx,.97,.022,P.gold);break;
   case 't07': shape('lampanBase',0,.35,0,.72,.68,.72,P.white);shape('frustum',0,.92,0,1.05,.56,1.05,P.white);bulb(0,.70,0,.16);break;
   case 't08': foot(.65,P.gold);shape('pleat',0,.99,0,.95,.56,.95,P.white);bulb(0,.80,0,.24);break;
   case 't09': foot(.58,P.chrome);shape('bell',0,.94,0,.93,.64,.93,P.opal,10);break;
   case 't10': base(.31,.08,P.wood);box(0,.41,0,.15,.74,.15,P.wood,1);rod(0,.75,.25,1.01,.07,P.wood);shade('coneDown',.25,1.02,.52,.46,P.white);break;
   case 't11': base(.28,.06,P.cream);cyl(0,.31,0,.07,.57,P.gold);for(const [x,y,z,r] of [[-.18,.77,0,.57],[.12,.89,0,.51],[.1,.75,.2,.47],[-.18,1.04,0,.40]])sphere(x,y,z,r,r*.77,r,P.white,10);break;
   case 't12': base(.18,.06,P.orange);shape('torus',0,.73,0,1.20,1.20,.59,P.orange,10);break;
   case 't13': shape('vase',0,.39,0,.60,.74,.60,P.cream,3);shape('drum',0,.96,0,.98,.55,.98,P.beige,2);bulb(0,.78,0,.20);break;
   case 't14': foot(.55,P.gold);shape('lantern',0,1.02,0,1.02,.80,1.02,'#eee0a7',10);break;
   case 't15': base(.31,.08,P.wood);cyl(0,.31,0,.06,.50,P.wood,1);shape('lantern',0,.83,0,.98,.72,.98,P.beige);for(let k=0;k<12;k++){let a=k*Math.PI/6;box(Math.cos(a)*.42,.83,Math.sin(a)*.42,.018,.70,.018,P.wood,1)}break;
   case 't16': foot(.60,P.gold);shape('pleat',0,.95,0,.88,.52,.88,P.white,2);break;
   case 't17': base(.30,.07,P.dark);cyl(0,.38,0,.075,.69,P.chrome);shape('coneDown',0,.88,0,.89,.48,.89,P.white);break;
   case 't18': base(.38,.09,P.wood);box(0,.39,0,.66,.61,.58,P.cream,10);break;
  }
 }
 if(item.category==='floor'){
  const standard=(k='drum',c=P.cream)=>{foot(2.35,P.chrome);shape(k,0,2.72,0,1.13,.68,1.13,c,k==='drum'?2:0);bulb(0,2.40,0,.22)};
  switch(id){
   case 'f01':corner(P.black);shape('bowl',0,2.81,0,.96,.33,.96,P.white);bulb(0,2.80,0,.19);break;
   case 'f02':corner(P.chrome);shape('bowl',0,2.85,0,1.06,.31,1.06,P.white);rod(0,1.65,.52,1.36,.035,P.chrome);shade('coneDown',.54,1.34,.35,.37,P.gold);bulb(.54,1.19,0,.12);break;
   case 'f03':base(.38,.09,P.chrome);rod(0,.09,0,2.04,.05,P.chrome);rod(0,2.04,.50,2.42,.05,P.chrome);shape('coneDown',.55,2.33,0,.68,.60,.68,P.chrome,4,-.40);bulb(.54,2.09,0,.14);break;
   case 'f04':standard('pleat',P.cream);break;
   case 'f05':foot(2.30,P.chrome);shape('bell',0,2.68,0,1.05,.73,1.05,P.opal,10);break;
   case 'f06':standard('drum','#efebe5');break;
   case 'f07':base(.42,.09,P.gold);rod(0,.10,0,2.26,.05,P.gold);rod(0,2.26,.32,2.45,.038,P.gold);shape('bell',.39,2.36,0,.76,.59,.76,P.beige,0,-.3);bulb(.40,2.10,0,.18);break;
   case 'f08':corner(P.white);for(let i=0;i<3;i++){const xx=i%2===0?.37:-.37,yy=1.45+i*.57;rod(0,yy,xx,yy+.18,.035,P.white);shape('coneDown',xx,yy+.2,0,.50,.38,.50,P.white,0,i===0?.37:-.24);bulb(xx,yy+.05,0,.12)}break;
   case 'f09':standard('drum',P.white);break;
   case 'f10':base(.52,.10,P.black);for(let i=0;i<20;i++){const a=i/20,b=(i+1)/20;rod(Math.sin(a*1.75)*1.73,a*3.17,Math.sin(b*1.75)*1.73,b*3.17,.06,P.chrome)}shape('drum',1.73,2.77,0,1.20,.59,1.20,P.cream,2);bulb(1.73,2.47,0,.25);break;
   case 'f11':base(.37,.09,P.white);shape('drum',0,1.60,0,.80,2.95,.80,P.opal,10);break;
   case 'f12':base(.37,.075,P.wood);cyl(0,1.15,0,.075,2.20,P.black);shape('stacked',0,2.47,0,.94,.80,.94,P.white,10);break;
   case 'f13':corner(P.black);for(const [x,y] of [[-.30,2.50],[.34,1.83]]){rod(0,y-.15,x,y,.038,P.chrome);shape('coneDown',x,y,0,.66,.45,.66,P.gold,4);bulb(x,y-.16,0,.14)}break;
   case 'f14':base(.37,.08,P.white);shape('pleat',0,1.63,0,.89,3.03,.89,P.white,10);break;
   case 'f15':base(.42,.10,P.wood);for(const dx of [-.22,.22])rod(dx,.08,dx,2.62,.08,P.wood);box(0,2.63,0,.80,.17,.40,P.white,10);break;
   case 'f16':rod(-.58,.07,0,2.32,.075,P.wood,.13);rod(.58,.07,0,2.32,.075,P.wood,.13);rod(0,.07,0,2.32,.070,P.wood,-.39);cyl(0,2.39,0,.07,.27,P.wood,1);shape('drum',0,2.72,0,1.10,.70,1.10,P.cream,2);bulb(0,2.47,0,.22);break;
   case 'f17':base(.44,.085,P.red);cyl(0,1.35,0,.055,2.60,P.red,4);shape('dish',0,2.80,0,1.22,.39,1.22,P.red);bulb(0,2.69,0,.20);break;
  }
 }
 if(item.category==='desk'){
  const deskBase=(c=P.black)=>base(.33,.085,c);
  const ledhead=(x,y,c=P.white)=>{shape('disk',x,y,0,.54,.21,.54,c,4,-.52);sphere(x,y-.11,.03,.30,.05,.29,P.opal,10)};
  const arm=(c=P.chrome)=>{deskBase(c);rod(0,.10,-.27,.76,.054,c);cyl(-.27,.76,0,.17,.13,c);rod(-.27,.76,.28,1.28,.054,c);cyl(.28,1.28,0,.14,.13,c);shape('coneDown',.42,1.29,0,.61,.42,.61,c,4,-.45);bulb(.43,1.10,0,.17)};
  switch(id){
   case 'd01':arm(P.dark);for(let i=0;i<5;i++)rod(-.27+i*.04,.84,-.22+i*.04,.91,.014,P.chrome);break;
   case 'd02':arm(P.chrome);rod(-.24,.70,.26,1.33,.012,P.gold);break;
   case 'd03':deskBase(P.white);rod(0,.10,0,1.04,.036,P.white);for(let i=0;i<8;i++){let a=i/8,b=(i+1)/8;rod(-.56*a*a,1.04+.35*Math.sin(a*Math.PI*.78),-.56*b*b,1.04+.35*Math.sin(b*Math.PI*.78),.030,P.white)}shape('coneDown',-.56,1.13,0,.26,.28,.26,P.white,0,-.65);bulb(-.56,.99,0,.10);break;
   case 'd04':box(0,.08,0,.32,.15,.32,P.dark);box(0,.17,0,.32,.04,.24,P.chrome);rod(0,.18,0,1.02,.033,P.white);for(let i=0;i<7;i++){let a=i/7,b=(i+1)/7;rod(-.42*a*a,1.02+.24*Math.sin(a*Math.PI),-.42*b*b,1.02+.24*Math.sin(b*Math.PI),.028,P.white)}shape('coneDown',-.43,1.03,0,.25,.27,.25,P.white,0,-.45);bulb(-.43,.91,0,.10);break;
   case 'd05':deskBase(P.white);rod(0,.09,.19,1.24,.04,P.white);shape('disk',.18,1.23,0,.70,.18,.70,P.white,4,-.33);bulb(.23,1.15,0,.12);break;
   case 'd06':deskBase(P.white);rod(0,.08,-.34,1.03,.083,P.white);rod(-.34,1.03,.16,1.11,.09,P.white);shape('coneDown',.19,1.10,0,.57,.32,.57,P.white);bulb(.19,.97,0,.13);break;
   case 'd07':box(0,.17,0,.59,.35,.43,P.beige);rod(0,.33,.07,1.18,.035,P.chrome);ledhead(.06,1.18,P.white);break;
   case 'd08':arm(P.cream);shape('bell',.47,1.23,0,.69,.47,.69,P.white);break;
   case 'd09':arm(P.black);break;
   case 'd10':deskBase(P.wood);rod(0,.08,0,1.03,.08,P.wood);rod(0,1.03,.39,1.29,.06,P.wood);shape('coneDown',.44,1.26,0,.69,.44,.69,P.cream);bulb(.44,1.12,0,.15);break;
   case 'd11':box(0,.10,0,.30,.18,.32,P.white);rod(0,.19,-.12,1.06,.045,P.white);shape('coneDown',-.14,1.08,0,.54,.37,.54,P.white);bulb(-.14,.91,0,.13);break;
   case 'd12':deskBase(P.white);rod(0,.1,.12,1.19,.034,P.white);ledhead(.13,1.23,P.white);break;
   case 'd13':deskBase(P.gold);rod(0,.09,.16,1.1,.053,P.gold);shape('dome',.19,1.12,0,.72,.43,.72,P.beige);bulb(.18,.95,0,.16);break;
   case 'd14':deskBase(P.cream);box(0,.37,0,.44,.53,.35,P.orange);sphere(0,.78,0,.48,.41,.44,P.white,10);for(const xx of [-.2,.2])sphere(xx,.78,.22,.10,.10,.08,P.black,0);break;
  }
 }
 if(item.category==='wall'){
  switch(id){
   case 'w01':wallplate(P.white);cyl(0,.70,-.08,.49,.77,P.white,0);sphere(0,1.12,-.07,.33,.04,.33,P.opal);sphere(0,.29,-.07,.33,.04,.33,P.opal);break;
   case 'w02':wallstem();shape('coneDown',0,.72,.40,.74,.53,.74,P.black,4,-.62);bulb(.04,.52,.43,.15);break;
   case 'w03':wallstem();shape('pleat',0,.84,.30,.75,.48,.75,P.white,2);bulb(0,.65,.35,.20);break;
   case 'w04':box(0,.71,-.3,.23,.23,.12,P.orange);shape('torus',0,.73,.04,1.02,1.02,.43,P.orange,10);break;
   case 'w05':wallstem();rod(0,.70,.28,1.05,.04,P.white);shape('disk',.31,1.09,.13,.52,.25,.52,P.white,4,-.40);bulb(.32,.98,.15,.14);break;
   case 'w06':wallstem();rod(0,.72,.32,.91,.058,P.chrome);shape('coneDown',.39,.94,.12,.72,.48,.72,P.cream,4,-.34);bulb(.39,.76,.12,.16);break;
   case 'w07':wallplate(P.gold);sphere(0,.73,.20,.78,.76,.75,P.opal,10);break;
   case 'w08':wallplate(P.chrome);shape('pleat',0,.75,0,.78,.71,.78,P.opal,10);break;
   case 'w09':box(0,.70,-.29,.22,.22,.11,P.chrome,4);box(0,.72,-.06,.13,.10,.41,P.chrome,4);box(0,.74,.19,1.24,.085,.15,P.chrome,4);box(0,.71,.28,1.16,.045,.055,P.opal,10);break;
   case 'w10':wallstem();sphere(0,.75,.31,.79,.74,.74,P.opal,10);break;
   case 'w11':box(0,.72,-.27,1.66,.20,.12,P.chrome,4);for(let i=-2;i<=2;i++){const x=i*.34;cyl(x,.74,-.03,.07,.11,P.chrome);sphere(x,.74,.15,.26,.28,.26,P.opal,10)}break;
   case 'w12':wallstem();shape('lantern',0,.74,0,.78,.72,.78,P.opal,10);cyl(0,1.11,0,.41,.05,P.gold);break;
   case 'w13':wallplate(P.gold);sphere(0,.75,.25,.72,.72,.72,P.opal,10);break;
   case 'w14':wallstem();shape('pleat',0,.75,.27,.99,.80,.99,P.beige,0);for(let i=0;i<9;i++){let x=(i-4)*.09;box(x,.76,.73,.018,.66,.018,P.wood,1)}break;
   case 'w15':wallstem();shape('drum',0,.75,.2,.94,.65,.94,P.wood,1);for(let i=0;i<9;i++){let x=(i-4)*.08;box(x,.75,.70,.018,.59,.018,P.beige,1)}break;
  }
 }
 return {objects:o,height:item.category==='floor'?3.3:item.category==='desk'?1.6:item.category==='wall'?1.6:1.5};
}
