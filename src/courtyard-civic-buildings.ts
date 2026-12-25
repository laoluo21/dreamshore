import * as THREE from 'three';
import {StreetKit,feltRoof,courtyardMaterials,windowBand,rail,ac,steel,concrete,porcelain,type Finish} from './courtyard-kit.ts';

const ink='#954739',glass='#305a81',wood='#8f6f54',cream='#ded6c2';
const front: [number,number]=[-Math.PI/2,Math.PI/2];

// Sun-bleached paint on the table, paddle rubber, slide and canvas. World
// coordinates keep the grain continuous where plates or pipe segments meet.
export function civicSurfaces(shared:ReturnType<typeof courtyardMaterials>){
  const paint=shared.paint.clone();
  paint.onBeforeCompile=shader=>{
    shader.vertexShader='varying vec3 paintAt;\n'+shader.vertexShader.replace('#include <project_vertex>',`vec4 pt=vec4(transformed,1.);
      #ifdef USE_INSTANCING
      pt=instanceMatrix*pt;
      #endif
      paintAt=(modelMatrix*pt).xyz;
      #include <project_vertex>`);
    shader.fragmentShader=`varying vec3 paintAt;
      float civicGrain(vec3 p){return fract(sin(dot(p,vec3(41.7,17.1,93.3)))*4375.63);}
      float civicMottle(vec3 p){vec3 a=floor(p),u=fract(p);u=u*u*(3.-2.*u);
        return mix(mix(mix(civicGrain(a),civicGrain(a+vec3(1,0,0)),u.x),mix(civicGrain(a+vec3(0,0,1)),civicGrain(a+vec3(1,0,1)),u.x),u.z),
                   mix(mix(civicGrain(a+vec3(0,1,0)),civicGrain(a+vec3(1,1,0)),u.x),mix(civicGrain(a+vec3(0,1,1)),civicGrain(a+vec3(1)),u.x),u.z),u.y);}
      `+shader.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
        float wear=civicMottle(paintAt*2.3)*.51+civicMottle(paintAt*11.)*.32+civicMottle(paintAt*35.)*.17;
        diffuseColor.rgb *= .78 + .39*wear;
        diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.38,.31,.22),smoothstep(.59,.81,wear)*.63);`);
  };
  paint.customProgramCacheKey=()=>'courtyard-civic-paint';
  paint.userData.preserveShading=true;
  return {...shared,paint};
}

// Uprights follow the actual pane chords, so glazing wraps around the corners.
function bay(k:StreetKit,x:number,z:number,rx:number,rz:number,y:number,h:number){
  k.piece('post',x,y,z,rx,h,rz,porcelain,'tile');
  const angles=Array.from({length:13},(_,i)=>front[0]+i*Math.PI/12);
  for(let i=1;i<angles.length;i++){
    const a=angles[i-1],b=angles[i];
    const ax=x+rx*Math.sin(a),az=z+rz*Math.cos(a),bx=x+rx*Math.sin(b),bz=z+rz*Math.cos(b);
    const yaw=Math.atan2(az-bz,bx-ax),mx=(ax+bx)/2,mz=(az+bz)/2,w=Math.hypot(bx-ax,bz-az);
    k.box(mx,y,mz,w,.67*h,.10,glass,'glass',yaw);
    k.box(ax,y,az,.05,.69*h,.11,steel,'metal',yaw);
    for(const dy of [-.335,.15,.335])k.box(mx,y+h*dy,mz,w,.045,.14,'#889395','metal',yaw);
  }
}

export function bench(k:StreetKit,x:number,y:number,z:number,w:number){
  for(const dx of [-.37,.37]){
    k.box(x+dx*w,y+.27,z,.14,.52,.5,concrete);
    k.rod([x+dx*w,y+.39,z-.19],[x+dx*w,y+.95,z-.27],.035,steel);
  }
  for(const dz of [-.16,0,.16])k.box(x,y+.52,z+dz,w,.085,.145,wood);
  for(const dy of [.73,.90])k.box(x,y+dy,z-.25,w,.13,.06,wood);
}
export function plant(k:StreetKit,x:number,y:number,z:number,s=1){
  k.piece('post',x,y+s*.22,z,s*.27,s*.43,s*.27,'#a47e62','paving');
  k.piece('post',x,y+s*.44,z,s*.30,s*.085,s*.30,'#ae8c71');
  for(let i=0;i<7;i++){
    const a=i*2.4;
    k.rod([x,y+s*.42,z],[x+s*.15*Math.sin(a),y+s*(.67+.1*(i%3)),z+s*.15*Math.cos(a)],.014*s,'#727254');
    k.piece('leaf',x+s*.15*Math.sin(a),y+s*(.65+.1*(i%3)),z+s*.15*Math.cos(a),s*.31,s*.32,1,i%2?'#718158':'#828655','leaves',a,.29);
  }
}
export function sideWindow(k:StreetKit,side:number,x:number,y:number,z:number,w:number,h:number){
  k.box(x,y,z,.10,h,w,'#4d6a7a','glass');
  for(const dz of [-w/2,0,w/2])k.box(x+.07*side,y,z+dz,.05,h,.043,steel,'metal');
  k.box(x+.08*side,y+h*.20,z,.05,.043,w,steel,'metal');
  k.box(x+.11*side,y-h*.53,z,.27,.095,w+.12,concrete);
}
export function backWindows(k:StreetKit,w:number,d:number,rows:number){
  for(let f=0;f<rows;f++)for(let i=0;i<4;i++){
    const x=(i-1.5)*w*.23,y=1.35+2.6*f;
    k.box(x,y,-d/2-.035,w*.15,1.36,.08,'#627a83','glass');
    k.box(x,y,-d/2-.08,.045,1.38,.07,steel);
    k.box(x,y-.72,-d/2-.08,w*.16,.10,.22,concrete);
  }
}
function roundSlab(k:StreetKit,w:number,d:number,r:number,y:number,h:number,color:string,finish:Finish='tile'){
  const s=new THREE.Shape(),l=-w/2,b=-d/2,t=d/2,right=w/2;
  s.moveTo(l+r,b);s.lineTo(right-r,b);s.quadraticCurveTo(right,b,right,b+r);s.lineTo(right,t-r);
  s.quadraticCurveTo(right,t,right-r,t);s.lineTo(l+r,t);s.quadraticCurveTo(l,t,l,t-r);
  s.lineTo(l,b+r);s.quadraticCurveTo(l,b,l+r,b);
  const g=new THREE.ExtrudeGeometry(s,{depth:h,bevelEnabled:false,curveSegments:5}).rotateX(-Math.PI/2);
  return k.mesh(g,0,y,0,finish,color);
}
export function stairFlight(k:StreetKit,x:number,z:number,y:number,dir:number,n:number,run:number,rise:number,w:number){
  for(let i=0;i<n;i++)k.box(x,y+(i+1)*rise-.09,z+dir*i*run,w,.18,run+.035,concrete);
  for(const dx of [-w*.46,w*.46]){
    const side=x+dx,end=z+dir*(n-1)*run;
    k.rod([side,y+.8,z],[side,y+n*rise+.67,end],.037,steel);
    k.rod([side,y,z],[side,y+n*rise-.14,end],.08,concrete);
    for(let i=0;i<n;i+=3)k.rod([side,y+i*rise,z+dir*i*run],[side,y+i*rise+.80,z+dir*i*run],.027,steel);
  }
}

export function activityHall(k:StreetKit){
  // The shaded passage is open from front to back between two independent wings.
  for(const x of [-3.87,3.87]){
    k.box(x,2.68,-.42,3.95,5.32,4.98,porcelain,'tile');
    for(let f=0;f<2;f++){
      bay(k,x,1.94,1.98,.95,1.38+2.59*f,2.53);
      windowBand(k,x,1.38+2.59*f,-2.94,2.55,1.38,3);
      const vent=k.mesh(new THREE.BoxGeometry(.68,.62,.07),x+.52,1.46+2.59*f,2.92,'glass','#68879a');
      vent.rotation.x=-.30;
    }
  }
  for(const side of [-1,1])for(const z of [-1.85,.30])for(const y of [1.37,3.97])sideWindow(k,side,side*5.86,y,z,1.25,1.20);
  k.sign(['槐树里居委会','居民活动安排'],1.79,2.0,.40,2.0,.99,'#635a4e','#d1c8b2',-Math.PI/2);
  roundSlab(k,12.55,6.5,.65,5.30,.37,porcelain);
  roundSlab(k,12.34,6.31,.59,5.67,.065,'#637c8b','paint');
  for(const x of [-5.96,0,5.96])k.box(x,5.748,0,.055,.018,5.93,'#dbd8c7');
  for(const z of [-2.97,2.97])k.box(0,5.748,z,11.95,.018,.055,'#dbd8c7');
  for(const z of [-3.08,3.08])k.rod([0,5.69,z],[0,6.62,z],.055,steel);
  for(let i=0;i<=35;i++)k.box(0,6.16,-3.06+i*6.12/35,.023,.82,.021,'#535957','metal');
  for(let i=0;i<=6;i++)k.box(0,5.77+i*.135,0,.035,.027,6.2,i===6?cream:steel,'metal');
  for(const [x,z,yaw,col] of [[4.58,1.3,.7,'#a74f47'],[4.12,1.82,1.4,'#554d48']] as const){
    k.piece('ball',x,5.80,z,.31,.064,.42,col,'paint',yaw);
    k.box(x+.5*Math.sin(yaw),5.79,z+.5*Math.cos(yaw),.13,.09,.44,wood,'paint',yaw);
  }
  k.box(0,5.22,-.18,3.91,.15,5.72,'#8b8374');
  for(const z of [-2.45,-.43,1.60])k.box(0,5.04,z,3.92,.28,.20,'#a49a85');
  k.rod([.42,4.52,-.45],[.42,5.17,-.45],.035,steel);
  k.piece('ball',.42,3.38,-.45,1.17,1.17,1.17,'#cfc4ab');
  k.box(-1.85,2.0,.28,.09,1.28,2.72,'#755e49');
  for(let i=0;i<4;i++)k.box(-1.79,2.04+(i%2)*.11,-.63+i*.59,.035,.68,.42,i%2?'#d0bd99':'#b6b8a2');
  k.box(1.83,1.08,-.84,.08,1.92,1.0,'#59706c');
  k.sign(['社区活动室'],-3.87,2.67,2.95,3.50,.53,ink,'#00000000');
  k.sign(['社区宣传栏','文体活动　｜　乒乓球赛'], -1.86,2.13,-.55,2.2,.96,'#564c43','#d0bd9d',Math.PI/2);
  bench(k,-.91,0,-.85,1.53);
  for(const z of [-1.38,.83]){k.box(-1.76,2.62,z,.14,.11,.16,'#78796d');k.piece('ball',-1.59,2.53,z,.17,.10,.14,'#d7c5a4');}
  stairFlight(k,-6.57,2.81,0,-1,14,.31,.192,1.10);
  k.box(-6.57,2.60,-1.79,1.25,.22,1.39,concrete);
  k.box(-6.57,1.28,-2.31,.77,2.56,.19,'#b0a895','tile');
  rail(k,-6.57,2.71,-2.43,1.22);
  stairFlight(k,-6.57,-1.69,2.68,1,14,.31,.192,1.10);
  k.box(-6.02,5.32,2.66,2.18,.15,.79,porcelain,'tile');
  for(const x of [-5.25,3.06,4.84])plant(k,x,0,3.21,.95);
}

function star(k:StreetKit,x:number,y:number,z:number,r:number){
  const s=new THREE.Shape();
  for(let i=0;i<10;i++){const a=Math.PI/2+i*Math.PI/5,radius=i%2?r*.45:r;
    const px=Math.cos(a)*radius,py=Math.sin(a)*radius;if(!i)s.moveTo(px,py);else s.lineTo(px,py);}
  s.closePath();k.mesh(new THREE.ExtrudeGeometry(s,{depth:.08,bevelEnabled:false}),x,y,z,'paint',ink);
}
export function youthPalace(k:StreetKit){
  for(let f=0;f<3;f++){
    const y=f*2.55,w=11.3-f*.92,d=5.8-f*.40;
    k.box(0,y+1.28,0,w,2.55,d,porcelain,'tile');
    bay(k,-1.03,d/2-.16,1.85,.90,y+1.28,2.53);
    if(f>0)windowBand(k,2.47,y+1.33,d/2+.05,2.57,1.49,3);
    else {
      // A deep, framed opening lets the last bend be seen inside the ground floor.
      k.box(2.56,1.44,2.94,2.78,1.68,.07,'#343e41');
      for(const xx of [1.18,3.94])k.box(xx,1.44,3.07,.095,1.76,.34,'#58717b','metal');
      for(const yy of [.60,2.29])k.box(2.56,yy,3.07,2.85,.10,.34,'#8f9487','metal');
      k.box(1.61,1.44,3.13,.77,1.56,.075,glass,'glass');
    }
    windowBand(k,-3.72,y+1.33,d/2+.05,1.19,1.48,2);
    k.box(0,y+2.54,0,w+.19,.16,d+.19,cream,'tile');
    rail(k,0,y+2.63,-d/2,w);
    for(const side of [-1,1])for(const z of [-1.38,.63])sideWindow(k,side,side*(w/2+.01),y+1.31,z,1.07,1.21);
    if(f===2)for(const cx of [-3.40,3.26])rail(k,cx,y+2.63,d/2,2.06);
    ac(k,3.77,y+.60,d/2+.14);
  }
  for(let f=0;f<3;f++)for(const x of [-3.30,-1.10,1.10,3.30]){
    k.box(x,1.35+2.55*f,-(5.8-f*.4)/2-.04,1.38,1.39,.09,'#5a7782','glass');
    k.box(x,1.35+2.55*f,-(5.8-f*.4)/2-.10,.045,1.39,.05,steel,'metal');
  }
  const canopy=roundSlab(k,4.48,2.36,.76,2.39,.25,'#cfc6b3');canopy.position.x=-1.03;canopy.position.z=3.07;
  for(const x of [-2.7,.63])k.piece('post',x,1.22,3.76,.13,2.45,.13,cream,'tile');
  k.sign(['少 年 宫'],-1.03,2.91,4.04,3.45,.82,ink,'#00000000');star(k,-1.03,5.12,3.65,.45);
  // A barrel-vaulted playhouse at the head of the enclosed slide.
  k.box(.01,8.33,.15,1.95,1.35,1.73,'#d8ad58');
  for(const x of [-.85,.85])k.box(x,8.42,1.056,.14,1.35,.10,'#688a99');
  const arch=new THREE.Shape();arch.absarc(0,0,1.06,0,Math.PI,false);arch.lineTo(1.06,0);
  k.mesh(new THREE.ExtrudeGeometry(arch,{depth:1.95,bevelEnabled:false}),0,8.95,-.82,'paint','#b65346');
  k.piece('ball',.03,8.62,1.045,.65,.76,.04,'#4e5351');
  k.piece('post',-3.12,8.09,-.45,.52,.76,.52,cream,'tile');
  k.mesh(new THREE.ConeGeometry(.62,1.06,20),-3.12,9.0,-.45,'paint','#537598');
  k.rod([-3.12,9.48,-.45],[-3.12,10.16,-.45],.025,steel);
  k.box(-2.91,10.00,-.45,.42,.24,.035,'#ac5145');
  for(const x of [-2.12,-1.53])k.rod([x,7.63,1.90],[x,8.95,.88],.040,'#c5a858');
  for(let i=0;i<6;i++)k.rod([-2.12,7.68+i*.23,1.88-i*.17],[-1.53,7.68+i*.23,1.88-i*.17],.034,'#c5a858');
  const route=new THREE.CatmullRomCurve3([
    [.05,8.57,.91],[.42,8.25,2.06],[2.33,7.65,2.91],[4.36,7.18,2.78],
    [5.12,6.68,2.13],[5.38,6.04,1.16],[5.56,5.46,.71],[5.72,4.94,1.50],
    [5.28,4.42,2.81],[3.68,4.07,3.31],[1.96,3.74,3.35],[1.18,3.42,2.83],
    [1.13,3.13,2.10],[1.65,2.44,1.86],[2.30,1.79,2.45],[2.89,1.50,3.14],[3.40,1.24,2.80]
  ].map(p=>new THREE.Vector3(...p)));
  k.mesh(new THREE.TubeGeometry(route,88,.48,20,false),0,0,0,'paint','#6f92a1');
  const axis=new THREE.Vector3(0,0,1);
  for(const t of [.075,.20,.36,.49,.64,.78,.91]){
    const p=route.getPointAt(t),tangent=route.getTangentAt(t);
    const flange=k.mesh(new THREE.CylinderGeometry(.515,.515,.115,24),p.x,p.y,p.z,'metal','#778482');
    flange.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),tangent);
    const seam=k.mesh(new THREE.TorusGeometry(.512,.025,6,24),p.x,p.y,p.z,'metal','#b2aa93');
    seam.quaternion.setFromUnitVectors(axis,tangent);
  }
  for(const t of [.20,.45,.65]){
    const p=route.getPointAt(t),side=p.x>5;
    const wall=side?[5.02,p.y-1.10,p.z]:[p.x,p.y-1.0,2.58];
    k.rod(wall,[p.x,p.y-.48,p.z],.065,'#8b8374');
    k.box(wall[0],wall[1],wall[2],side?.09:.35,.33,side?.34:.11,'#817a69','metal');
  }
  for(let i=0;i<3;i++){
    const arc=new THREE.TorusGeometry(.78+i*.15,.08,5,22,Math.PI/1.45);
    k.mesh(arc,-4.62,1.71,2.96,'paint',['#7694a5','#d5b36a','#c4867d'][i]);
  }
  for(let i=0;i<3;i++){
    const x=-5.14+i*.35,y=1.29+(i%2)*.28;
    for(let petal=0;petal<5;petal++){const a=petal*Math.PI*.4;k.piece('ball',x+.075*Math.sin(a),y+.075*Math.cos(a),2.967,.054,.059,.013,i%2?'#a97b71':'#708791');}
  }
  k.sign(['少年宫活动表','绘画　舞蹈　合唱'],4.72,1.70,2.96,1.52,1.30,'#765f4e','#d5c5a1');
  const a=[2.28,.37,4.36],b=[4.59,.74,4.36];k.rod(a,b,.095,'#c4a14e');
  for(const x of [2.40,4.48])k.box(x,x<3?.40:.74,4.36,.59,.11,.38,'#c8a34e');
  k.piece('post',3.44,.29,4.36,.21,.54,.21,glass);
  for(let i=0;i<5;i++){const x=-.65+(i%2)*.42,z=4.05+i*.37;
    for(const dx of [-.22,.22])k.box(x+dx,.077,z,.027,.016,.36,cream);
    k.box(x,.077,z+.18,.45,.016,.025,cream);k.box(x,.077,z-.18,.45,.016,.025,cream);}
  for(const x of [-4.18,1.1]){k.box(x,.40,3.65,.47,.09,.41,ink);for(const dx of [-.16,.16])k.box(x+dx,.22,3.65,.065,.35,.34,ink);}
  plant(k,-4.88,0,3.64,1.22);
}

// Cross-sections of a spread: the leaf rises out of the gutter, levels off,
// and curls upwards where its fore-edge is free. The front edge also bows in plan.
function pageHeight(t:number){return .56*Math.sin(Math.PI*t)-.13*Math.sin(2*Math.PI*t)+.64*t**9;}
function pageFront(t:number){return 2.93+.48*Math.sin(2*Math.PI*t)-.25*t;}
function bookLeaf(k:StreetKit,side:number,span:number,level:number,offset:number,thickness:number,color:string,turn=0,base=false){
  const s=new THREE.Shape(),n=28;
  // Closed ribbon with the depth mapped independently at each cross-section.
  for(let i=0;i<=n;i++){const t=i/n;if(!i)s.moveTo(0,0);else s.lineTo(t*span,pageHeight(t)+turn*t*t);}
  for(let i=n;i>=0;i--){const t=i/n;s.lineTo(t*span,pageHeight(t)+turn*t*t-thickness);}
  s.closePath();
  const g=new THREE.ExtrudeGeometry(s,{depth:1,bevelEnabled:false});
  const pos=g.getAttribute('position');
  for(let i=0;i<pos.count;i++){
    const x=pos.getX(i),t=x/span;
    const front=base?5.48+.22*Math.sin(t*Math.PI*1.65):pageFront(t);
    const z=THREE.MathUtils.lerp(-2.98-.15*Math.sin(t*Math.PI),front,pos.getZ(i));
    pos.setXYZ(i,x,base?pos.getY(i)*.20:pos.getY(i),side*z);
  }
  // Reverse the winding where the front and back exchanged places.
  if(side<0){for(let i=0;i<pos.count;i+=3){const a=new THREE.Vector3().fromBufferAttribute(pos,i);pos.setXYZ(i,pos.getX(i+1),pos.getY(i+1),pos.getZ(i+1));pos.setXYZ(i+1,a.x,a.y,a.z);}}
  g.computeVertexNormals();
  k.mesh(g,side*.12,level+offset,0,'paint',color).rotation.y=side<0?Math.PI:0;
}

export function library(k:StreetKit){
  for(let f=0;f<3;f++){
    const span=6.10-f*.47,y=f*2.40;
    for(const side of [-1,1]){
      const w=span-.27;
      k.box(side*(w/2+.20),y+1.32,-.23,w,2.64,4.88,porcelain,'tile');
      for(let i=0;i<5;i++){
        const t0=i/5,t1=(i+1)/5,t=(t0+t1)/2;
        const x=side*(.12+t*w),z0=pageFront(t0)-.39,z1=pageFront(t1)-.39,dx=w/5;
        const yaw=-Math.atan2((z1-z0)*side,dx),midZ=(z0+z1)/2;
        k.box(x,y+1.33,midZ,Math.hypot(dx,z1-z0)+.07,2.66,.32,porcelain,'tile',yaw);
        const normalX=Math.sin(yaw),normalZ=Math.cos(yaw),yy=y+1.45+pageHeight(t)*.37;
        k.box(x+normalX*.19,yy,midZ+normalZ*.19,dx*.72,1.28,.08,glass,'glass',yaw);
        k.box(x+normalX*.235,yy,midZ+normalZ*.235,.035,1.28,.04,steel,'metal',yaw);
        k.box(x+normalX*.235,yy+.23,midZ+normalZ*.235,dx*.72,.035,.04,steel,'metal',yaw);
      }
      for(const [j,col] of ['#bdad96','#e1d8c2','#c9bda6','#ebe0c8'].entries()){
        bookLeaf(k,side,span+j*.08,y+2.41,j*.065,.079,col,j*(f===2?.11:.035));
      }
    }
  }
  for(const side of [-1,1]){
    for(let f=0;f<3;f++)for(const z of [-1.46,.54])sideWindow(k,side,side*(6.10-f*.47-.07),1.50+2.40*f,z,1.06,1.19);
    for(const [i,span] of [1.54,1.10,.69].entries())bookLeaf(k,side,span,7.43,.015*i,.055,'#e8dfcc',.23+i*.17);
    plant(k,side*4.37,8.00,1.06,.84);
  }
  backWindows(k,10.3,5.34,3);
  k.box(0,1.12,2.70,1.72,2.20,.26,glass,'glass');
  k.box(0,1.1,2.86,.055,2.16,.085,steel,'metal');
  const wine='#894555';
  k.box(0,4.99,3.01,.68,4.93,.14,wine);
  k.box(0,7.43,.07,.68,.12,5.96,wine);
  k.sign(['图 书 馆'],0,2.68,3.11,1.88,.52,'#693b37','#d5c9b7');
  // Page edges carry through the forecourt; the ribbon folds over the lip.
  for(const side of [-1,1])for(const [i,col] of ['#867664','#d1c2a7','#af9f87','#ded2bd'].entries()){
    bookLeaf(k,side,6.40+i*.03,.11+i*.047,0,.27,col,0,true);
  }
  k.box(0,.31,4.12,1.27,.06,2.78,wine);
  const cloth=new THREE.Shape();cloth.moveTo(-.635,0);cloth.lineTo(.635,0);cloth.lineTo(.68,-.28);
  cloth.lineTo(.02,-.16);cloth.lineTo(-.66,-.30);cloth.closePath();
  k.mesh(new THREE.ExtrudeGeometry(cloth,{depth:.035,bevelEnabled:false}),0,.33,5.51,'paint',wine).rotation.x=-.32;
  for(const side of [-1,1]){
    k.rod([side*.96,.82,2.95],[side*.96,.60,5.32],.036,steel);
    for(const z of [3.08,4.11,5.20])k.rod([side*.96,.10,z],[side*.96,.70,z],.029,steel);
    bench(k,side*4.46,0,3.32,1.85);
    plant(k,side*5.82,0,3.18,.95);plant(k,side*4.73,5.47,1.9,.78);
    k.sign(['读 者 园 地','新书与借阅规则'],side*4.37,1.60,2.38,1.20,.71,'#65574d','#d3c4a3');
  }
  k.box(2.01,.60,3.62,1.0,1.13,.73,'#a39e91','metal');
  k.sign(['还 书 箱'],2.01,.75,4.00,.84,.24,'#564e44','#c1b9aa');k.box(2.01,.96,4.0,.56,.08,.04,'#514d45');
  for(const y of [.22,.65,1.08]){
    k.box(-2.45,y,3.63,1.19,.075,.54,wood);
    if(y<1)for(let i=0;i<8;i++)k.box(-2.90+i*.125,y+.19,3.66,.10,.31+(i%3)*.024,.32,['#667e86','#a97560','#c3b68a','#818865'][i%4]);
  }
  for(const dx of [-.54,.54]){k.rod([-2.45+dx,.12,3.45],[-2.45+dx,1.20,3.45],.04,steel);k.piece('ball',-2.45+dx,.13,3.74,.09,.09,.09,'#56554d');}
  k.piece('post',-3.65,8.63,-1.35,.46,.98,.46,'#a7a595','metal');
  for(const y of [8.23,8.54,8.91])k.piece('post',-3.65,y,-1.35,.48,.04,.48,steel,'metal');
  for(const x of [1.6,3.87])k.rod([x,7.92,-.94],[x,8.97,-.94],.035,steel);
  k.rod([1.57,8.94,-.94],[3.90,8.94,-.94],.035,steel);
  for(let i=0;i<3;i++)k.sign(['县 城 晚 报','社区　｜　书讯'],1.99+i*.68,8.59,-.90,.62,.67,'#726e64','#dcd5c1');
}

const MARKET_DECK=1.44, TREAD=.30, RISERS=12, STAIR_START=.74;
const marketTop=STAIR_START+TREAD*RISERS;
export function marketFloor(x:number,z:number){
  if(x>=-5.64 && x<=5.58 && z>=2.60 && z<=4.32)return MARKET_DECK;
  if(z>4.32 && z<=5.60 && x>=STAIR_START && x<=5.58)
    return Math.min(RISERS,Math.floor((x-STAIR_START)/TREAD)+1)*MARKET_DECK/RISERS;
  return 0;
}
function marketUpper(k:StreetKit){
  const tile='#cec9b9';
  k.box(.84,3.21,-.28,9.60,6.39,4.94,tile,'tile');
  k.box(-3.67,3.22,-.43,3.36,6.40,3.94,tile,'tile');
  bay(k,-3.70,1.29,1.75,1.54,1.63,3.15);
  bay(k,-3.70,1.29,1.75,1.54,5.13,2.74);
  // Tiled fascia between the two storeys wraps the glass drum.
  k.mesh(new THREE.CylinderGeometry(1,1,1.05,48).scale(1.85,1,1.64),-3.70,3.48,1.29,'tile',tile);
  const chars=[...'副食商场'];chars.forEach((ch,i)=>{
    const a=(i-1.5)*.35;
    k.sign([ch],-3.70+1.88*Math.sin(a),3.49,1.29+1.68*Math.cos(a),.57,.68,ink,'#00000000',a);
  });
  k.piece('post',-3.70,6.47,1.29,1.83,.22,1.63,tile,'tile');
  k.box(.84,6.49,-.27,9.82,.21,5.10,'#a19c8f');
  feltRoof(k,.84,6.60,-.27,9.67,4.98);
  k.box(3.73,6.94,-1.53,1.35,.63,.90,'#aaa494','tile');
  k.piece('box',3.73,7.29,-1.53,1.56,.08,1.12,'#828a84','metal',0,-.07);
  k.box(-3.7,1.57,2.85,1.04,2.13,.12,'#535e61','glass');
  for(const y of [.59,1.62,2.58])k.box(-3.70,y,2.94,1.07,.055,.07,steel,'metal');
  for(let i=0;i<2;i++){
    windowBand(k,-.88+i*2.78,5.18,2.24,2.22,1.54,3);
    k.box(-.88+i*2.78,6.04,2.35,2.46,.14,.48,concrete);
  }
  backWindows(k,9,5.54,2);
  for(const z of [-1.65,.55])sideWindow(k,1,5.65,5.19,z,1.23,1.41);
  for(const dx of [-.45,.45])k.box(-3.70+dx,1.56,2.94,.055,2.09,.07,steel,'metal');
  k.box(-3.37,1.63,2.99,.055,.29,.07,'#b3a693','metal');
  k.sign(['营业时间','7:00—20:00'],-3.93,1.93,2.96,.36,.38,'#734a3a','#c9b7a0');
  k.sign(['冰棍　汽水'],5.70,3.88,-.43,2.05,.75,'#a06050','#00000000',Math.PI/2);
  for(const x of [1.26,2.77])k.rod([x,4.66,2.27],[x,5.25,3.08],.031,steel);
  k.rod([1.21,5.27,3.06],[2.84,5.27,3.06],.034,steel);
  for(let i=0;i<3;i++)k.box(1.51+i*.48,4.95,3.06,.35,.64,.05,['#c1ab9a','#b9b6a3','#b58385'][i]);
  for(const [x,y] of [[-4.64,4.95],[-2.86,1.77],[-1.36,5.32],[1.46,5.14]]){const a=(x+3.70)*.41;
    const round=x< -2;
    k.sign(['老 海 报'],round?-3.70+1.78*Math.sin(a):x,y,round?1.29+1.59*Math.cos(a):2.32,.36,.45,'#86776b','#bfb7a3',round?a:0);}

}
export function market(k:StreetKit){
  const upper=new StreetKit(k.group,'副食商场 · 上层门面',k.atlas,k.surfaces);
  upper.group.position.y=MARKET_DECK-.32;marketUpper(upper);upper.finish();
  const tile='#cec9b9',blueRail='#50798b';
  const left=-5.64,right=5.58;
  k.box(0,MARKET_DECK/2,-.10,11.23,MARKET_DECK,5.41,'#918879','paving');
  k.box((left+right)/2,.70,3.46,right-left,1.40,1.72,'#777365','paving');
  k.box((left+right)/2,1.39,3.46,right-left,.10,1.72,'#b6ae9b','paving');
  const stones=['#978c78','#8d8778','#a19a87','#878579','#a39883'];
  for(let row=0;row<4;row++)for(let i=0;i<17;i++){
    const x=left+.36+i*.73-(row%2)*.36;
    if(x<left+.30||x>right-.30||Math.abs(x+1.15)<.72)continue;
    k.box(x,.19+row*.34,4.335,.70,.32,.09,stones[(row*3+i*7)%5],'asphalt');
  }
  for(let i=0;i<5;i++){
    const x=left+.49+i*.96;k.box(x,1.443,4.23,.93,.06,.19,'#aaa595','paving');
  }
  for(const x of [-5.40,-4.14,-2.89])k.rod([x,1.45,4.21],[x,2.15,4.21],.04,blueRail);
  for(const y of [1.78,2.15])k.rod([-5.48,y,4.21],[-2.87,y,4.21],.045,blueRail);
  k.box(2.98,.40,-2.93,2.72,.80,.55,concrete);
  k.box(3.02,1.90,-2.82,1.55,2.27,.11,'#66736d','metal');
  for(const x of [2.15,3.89])k.box(x,3.12,-2.97,.08,.08,.64,steel);
  k.piece('box',3.02,3.21,-3.03,2.30,.09,1.02,'#87928e','metal',0,-.10);
  for(const x of [1.00,1.59])for(let tier=0;tier<2;tier++){
    k.box(x,.26+tier*.44,-3.20,.55,.42,.53,wood);
    k.box(x,.29+tier*.44,-3.48,.23,.055,.02,'#504c42');
  }
  for(const x of [1.75,4.35]){
    k.box(x,1.48,-2.89,.09,2.96,.11,steel,'metal');
    k.rod([x,2.90,-2.89],[x,2.49,-3.59],.038,steel);
  }
  k.piece('box',3.05,2.98,-3.33,3.09,.10,1.28,'#7c908a','metal',0,-.17);
  for(const x of [-3.55,2.90])k.box(x,.085,5.87,1.14,.045,.39,'#645f53','metal');
  for(const x of [-3.55,2.90])for(let i=0;i<8;i++)k.box(x-.49+i*.14,.113,5.87,.045,.018,.31,'#343a37');
  k.box(.49,3.07,2.24,4.95,1.70,.09,'#53686e','glass');
  // Sag and the scalloped, hanging valance give the canvas a distinct profile.
  const stripe=['#a65f55','#d3c4ac','#6b8194','#cbbca3'];
  for(let i=0;i<28;i++){
    const x=-2.04+(i+.5)*.224,col=stripe[i%4];
    k.piece('box',x,4.58,2.67,.226,.065,.99,col,'paint',0,.24);
    k.piece('box',x,4.27,3.47,.226,.065,.77,col,'paint',0,.54);
    k.box(x,3.99,3.78,.226,.24,.055,col);
    k.piece('ball',x,3.88,3.78,.113,.08,.031,col);
  }
  for(const x of [-1.95,4.12])k.rod([x,3.15,2.27],[x,4.05,3.76],.035,steel);
  k.box(.50,1.09,2.74,5.15,2.13,1.15,tile,'tile');
  k.box(.50,2.17,2.76,5.30,.14,1.32,wood);
  k.box(-1.18,.72,4.39,.97,.78,.08,'#4c4a3e');
  k.piece('box',-1.18,1.21,4.58,1.14,.08,.56,'#888c7c','metal',0,.28);
  // Timber soda crate, long-neck bottles, bundled newspapers and dial scale.
  for(const bx of [-1.43,2.32]){
    k.box(bx,2.29,2.83,.97,.13,.65,'#80694d');
    for(const y of [2.42,2.57])for(const z of [2.49,3.16])k.box(bx,y,z,1.0,.11,.06,wood);
    for(const dx of [-.46,.46])k.box(bx+dx,2.48,2.83,.07,.42,.74,wood);
  }
  for(let i=0;i<10;i++){const x=-1.80+(i%5)*.175,z=2.70+Math.floor(i/5)*.23;
    k.piece('post',x,2.62,z,.062,.39,.062,i%3?'#637c65':'#ac825a','glass');k.piece('post',x,2.88,z,.035,.16,.035,'#869780','glass');}
  for(let i=0;i<7;i++)k.box(-.37,2.27+i*.043,2.91,.82,.039,.65,i%2?'#b7ad99':'#d0c7b0','paint',i%3*.018);
  k.box(-.37,2.57,2.91,.036,.025,.66,wood);
  k.box(.91,2.48,2.87,.58,.46,.45,ink);k.piece('ball',.91,2.50,3.104,.189,.185,.018,'#d8caa4');
  k.rod([.91,2.50,3.132],[.85,2.61,3.132],.016,ink);
  k.piece('post',.91,2.78,2.87,.35,.065,.28,'#96978a','metal');
  for(let i=0;i<RISERS;i++){
    const x=STAIR_START+(i+.5)*TREAD,h=(i+1)*MARKET_DECK/RISERS;
    k.box(x,h/2,4.96,TREAD,h,1.28,'#938c7b','paving');
    k.box(x,h-.017,4.96,TREAD+.013,.034,1.31,'#aaa28e');
  }
  k.box((marketTop+right)/2,MARKET_DECK/2,4.96,right-marketTop,MARKET_DECK,1.28,'#98917f','paving');
  k.rod([STAIR_START,.84,5.55],[marketTop,2.21,5.55],.048,blueRail);
  k.rod([marketTop,2.21,5.55],[right,2.21,5.55],.048,blueRail);
  for(const i of [0,3,7,11]){const x=STAIR_START+(i+.5)*TREAD,y=(i+1)*MARKET_DECK/RISERS;
    k.rod([x,y,5.55],[x,y+.75,5.55],.038,blueRail);}
  k.sign(['冰镇汽水'], -1.43,2.43,3.206,.85,.23,ink,'#cab79a');
  bench(k,-1.07,0,4.83,1.1);
  k.piece('post',-2.43,.36,4.84,.28,.63,.28,'#665f52','metal');k.piece('post',-2.43,.70,4.84,.32,.07,.32,'#555447','metal');
  for(let i=0;i<7;i++)k.rod([-2.04+i*.06,.10,4.76],[-1.87,.55,4.54],.038,'#ae9467');
  k.rod([-1.87,.54,4.54],[-1.62,1.49,4.35],.034,wood);
}
