import * as THREE from 'three';
import { StreetKit, windowBand, feltRoof, rail, steps, ac, steel, concrete, blue } from './courtyard-kit.ts';
import { streetSignPost } from './courtyard-streetscape.ts';
import { SignAtlas } from './millennium-kit.ts';
import { plant, sideWindow, backWindows, stairFlight } from './courtyard-civic-buildings.ts';
import { bicycle } from './courtyard-buildings.ts';

const chalk='#d3d0c2',cream='#c3beaf',red='#97463f',cobalt='#304e8d',silver='#b7bab4';
type Solid=(x:number,z:number,w:number,d:number)=>void;
type Print=(k:StreetKit,index:number,x:number,y:number,z:number,w:number,h:number,cloth?:boolean)=>THREE.Mesh;
type Model=(k:StreetKit,solid:Solid,print:Print)=>void;

// Only the printed matter is sampled from the reference photos. UVs on the bed
// linen follow its folds; light, railings, frames and shadows are scene geometry.
function printedMatter(scene:THREE.Scene):Print{
  const material=new THREE.MeshStandardMaterial({roughness:.91,side:THREE.DoubleSide});
  material.userData.preserveShading=true;
  if(typeof Image!=='undefined'){
    const loader=new THREE.TextureLoader();
    scene.userData.assetsReady=loader.loadAsync(new URL('../art/school-lane-prints.jpg',import.meta.url).href).then(map=>{
      map.colorSpace=THREE.SRGBColorSpace;material.map=map;material.needsUpdate=true;
    });
  }
  return (k,index,x,y,z,w,h,cloth=false)=>{
    const g=new THREE.PlaneGeometry(w,h,cloth?12:1,cloth?6:1),uv=g.getAttribute('uv'),pos=g.getAttribute('position');
    for(let i=0;i<uv.count;i++){
      const u=uv.getX(i),v=uv.getY(i);
      if(cloth)pos.setXYZ(i,pos.getX(i),pos.getY(i)-.13*Math.sin(Math.PI*u)+.035*(1-v)*Math.sin(9*u),(.03+.08*(1-v))*Math.sin(u*15+.5*v));
      uv.setXY(i,((index%2)+.01+u*.98)/2,(1-Math.floor(index/2)+.01+v*.98)/2);
    }
    if(cloth)g.computeVertexNormals();
    const m=new THREE.Mesh(g,material);m.position.set(x,y,z);m.castShadow=cloth;m.receiveShadow=true;k.group.add(m);return m;
  };
}

function door(k:StreetKit,x:number,y:number,z:number,w=1.12,color='#526967'){
  k.box(x,y+1.04,z,w,2.08,.13,'#666d67');
  k.box(x,y+1.01,z+.065,w-.11,1.98,.08,color);
  k.box(x+w*.32,y+.96,z+.126,.046,.19,.06,silver,'metal');
}
function pipes(k:StreetKit,x:number,z:number,height:number){
  k.rod([x,.12,z],[x,height,z],.076,'#aaa99b');
  for(let y=.45;y<height;y+=2.25)k.piece('post',x,y,z,.098,.09,.098,steel,'metal');
}
function tank(k:StreetKit,x:number,y:number,z:number,r=.65){
  for(const dx of [-.53,.53])for(const dz of [-.5,.5])k.rod([x+dx*r,y,z+dz*r],[x+dx*r,y+.71,z+dz*r],.048,steel);
  k.piece('post',x,y+1.38,z,r,1.39,r,silver,'metal');
  k.piece('ball',x,y+2.07,z,r,.20,r,silver,'metal');
  for(let i=0;i<6;i++)k.piece('post',x,y+.78+i*.23,z,r+.024,.04,r+.024,'#959993','metal');
  k.rod([x+r,y+.88,z],[x+r+.16,y+.88,z],.059,steel);
  k.rod([x+r+.16,y+.88,z],[x+r+.16,y+.03,z],.06,steel);
}
function aerial(k:StreetKit,x:number,y:number,z:number){
  k.rod([x,y,z],[x,y+1.85,z],.031,steel);
  k.rod([x-1.04,y+1.65,z],[x+1.04,y+1.65,z],.025,steel);
  for(let i=0;i<6;i++)k.box(x-.86+i*.34,y+1.66,z,.032,.035,.55+i*.11,steel,'metal');
}
function pickets(k:StreetKit,x:number,y:number,z:number,w:number,side=false){
  const n=Math.ceil(w/.28);
  for(let i=0;i<=n;i++){
    const v=w*(i/n-.5);k.box(x+(side?0:v),y+.42,z+(side?v:0),.036,.84,.036,steel,'metal');
  }
  for(const dy of [.16,.86])k.box(x,y+dy,z,side?.055:w,.055,side?w:.055,silver,'metal');
}
function laundry(k:StreetKit,x:number,y:number,z:number,w:number){
  k.rod([x-w/2,y,z],[x+w/2,y-.035,z],.019,steel);
  for(let i=0;i<3;i++){
    const xx=x+(i-1)*w*.27,col=['#d2c8a2','#c5c9ba','#b99a9a'][i];
    k.piece('box',xx,y-.32,z,.48,.59,.045,col,'paint',(i-1)*.11,.07);
    for(const side of [-1,1])k.box(xx+side*.27,y-.14,z,.14,.19,.04,col);
  }
}
function enclosed(k:StreetKit,x:number,y:number,z:number,w:number,h:number,d:number,tint:string){
  k.box(x,y+.26,z+d/2,w,.52,d,cream,'tile');
  const wh=h-.65,cy=y+.52+wh/2,front=z+d;
  k.box(x,cy,z+.04,w-.04,wh,.075,'#46555a');
  const stripe=Math.round(Math.abs(x*11+y*9))%4;
  for(let i=0;i<3;i++)k.box(x+w*(stripe%2?.31:-.31)+i*.072,cy+.08,z+.13,.095,wh-.20,.07,i%2?'#928a85':'#b3a7a0');
  if(stripe!==1)k.box(x+w*.14,y+.71,z+.27,.43,.36,.32,stripe===2?'#a18b6f':'#969991');
  k.box(x,cy,front,w,wh,.045,tint,'pane');
  for(let j=0;j<=4;j++)k.box(x+w*(j/4-.5),cy,front+.051,.046,wh+.06,.052,silver,'metal');
  for(const yy of [y+.52,cy+wh*.24,y+h-.13])k.box(x,yy,front+.054,w,.045,.06,silver,'metal');
  for(const side of [-1,1]){
    k.box(x+side*(w/2-.03),cy,z+d/2,.055,wh,d,tint,'pane');
    k.box(x+side*w/2,cy+wh*.24,z+d/2,.10,.045,d,steel,'metal');
  }
  k.piece('box',x,y+h-.055,z+d/2,w+.12,.12,d+.17,'#989c98','metal',0,.025);
}

const bookstore:Model=(k,solid,print)=>{
  k.box(-.26,3.2,-.63,10.42,6.4,4.74,chalk,'tile');
  k.box(5.36,3.30,0,2.32,6.60,5.94,chalk,'tile');
  k.box(-5.97,1.95,-.25,1.06,3.90,5.5,chalk,'tile');
  solid(.1,0,12.9,5.95);
  feltRoof(k,-.26,6.42,-.25,10.42,5.46);
  // The stepped gable returns down each side like the miniature's horse-head walls.
  for(const [side,base] of [[-1,4.95],[1,6.56]]){
    for(let j=0;j<5;j++){
      const z=-2.42+j*1.15,h=base+[.28,.61,1.03,.62,.24][j];
      k.box(side*6.39,h/2,z,.21,h,1.18,chalk,'tile');
      k.box(side*6.39,h+.05,z,.28,.10,1.20,'#9b7c74');
    }
  }
  // The long upper display is recessed. Book spines and gathered curtains sit
  // behind the glazing, with an actual soffit, sill and jambs at either end.
  const displayX=-.35,displayW=9.85;
  for(const yy of [4.29,6.30])k.box(displayX,yy,2.14,displayW+.32,.20,.88,chalk,'tile');
  for(const x of [-5.35,4.65])k.box(x,5.29,2.14,.16,1.85,.85,chalk,'tile');
  k.box(displayX,5.29,1.79,displayW,1.85,.08,'#405461');
  for(let j=0;j<6;j++){
    const xx=-4.56+j*1.68;
    if(j%2===0){
      for(let i=0;i<4;i++)k.piece('box',xx+i*.12,5.39,1.91,.15,1.48,.09,i%2?'#657991':'#76899a','paint',i*.04);
    }else{
      k.box(xx,4.65,2.05,1.35,.075,.34,'#887360');
      for(let i=0;i<9;i++)k.box(xx-.55+i*.125,4.84,2.03,.105,.30+i%3*.045,.22,['#a28c69','#827f71','#906f61'][i%3]);
    }
  }
  k.box(displayX,5.30,2.55,displayW,1.83,.03,'#396895','pane');
  for(let j=0;j<=11;j++)k.box(displayX+displayW*(j/11-.5),5.30,2.59,.046,1.86,.055,silver,'metal');
  for(const yy of [4.38,5.77,6.22])k.box(displayX,yy,2.59,displayW,.05,.055,silver,'metal');
  for(const y of [1.68,4.98])windowBand(k,5.36,y,3.015,1.62,1.72,3,'#486b8d');
  for(const xx of [-4.15,2.67])windowBand(k,xx,1.71,2.58,3.15,2.33,3,'#476586');
  print(k,0,-4.15,1.70,2.70,1.98,1.84);print(k,1,2.67,1.74,2.70,1.75,1.33);
  windowBand(k,-.81,1.76,2.61,3.08,2.52,4,'#4b606d');
  for(const x of [-1.58,-.05])k.box(x,1.40,2.70,1.45,.09,.07,silver,'metal');
  k.box(-.38,3.75,2.68,9.99,1.15,.30,chalk,'tile');
  k.sign(['新 华 书 店'],-.86,3.77,2.842,5.84,1.09,'#a6463d','#00000000');
  steps(k,-.60,3.01,10.1,3);solid(-.6,3.18,10.1,.70);
  for(const x of [-1.92,-.38,.39])k.box(x,1.60,2.73,.049,2.45,.038,silver,'metal');
  for(const x of [-.99,-.61])k.rod([x,1.26,2.77],[x,1.65,2.77],.029,'#cecdbf');
  k.box(-6.0,.82,3.20,.88,1.6,.54,'#4b6f88','metal');k.box(-6,1.35,3.49,.69,.16,.04,'#303d41');
  k.sign(['还书箱'],-6,.83,3.488,.75,.33,'#dee1d1','#46677d');solid(-6,3.2,.88,.54);
  for(const side of [-1,1])sideWindow(k,side,side*6.5,2.22,-.48,2.4,1.32);
  backWindows(k,11,6,2);k.rod([-6.29,6.64,-2.43],[4.74,6.64,-2.43],.031,steel);
};

const studio:Model=(k,solid,print)=>{
  k.box(1.06,3.83,0,5.08,7.66,5.12,chalk,'tile');
  k.box(-2.78,1.51,-.14,2.65,3.02,4.70,cream,'paint');
  solid(1.06,0,5.08,5.12);solid(-2.78,-.14,2.65,4.7);
  feltRoof(k,1.06,7.67,0,5.1,5.13);k.box(1.06,7.77,0,5.28,.26,5.33,'#424772','tile');
  for(let i=0;i<11;i++)k.piece('box',-4.1+i*.25,3.10,-.14,.27,.085,4.92,i%2?'#8c8e88':'#969892','metal',0,.04);
  windowBand(k,-.97,5.46,2.60,.48,3.77,1,cobalt);
  const cx=1.41,cy=5.43,r=1.72;
  k.mesh(new THREE.CircleGeometry(r,56),cx,cy,2.641,'glass','#333c82');
  for(const [radius,tube,z,col] of [[r+.17,.079,2.74,'#a2a39a'],[r+.078,.034,2.716,'#515c5c'],[r+.016,.067,2.76,'#bfc1b7'],[r-.073,.032,2.72,'#666c69'],[r-.12,.038,2.765,'#abaea5']] as const){
    const lip=k.mesh(new THREE.TorusGeometry(radius,tube,10,64),cx,cy,z,'metal',col);
    if(lip.material instanceof THREE.MeshStandardMaterial)lip.material.roughness=.24;
    lip.material.userData.preserveShading=true;
  }
  for(const v of [-.60,.60]){
    const chord=2*Math.sqrt((r-.09)**2-v*v);
    k.box(cx+v,cy,2.685,.044,chord,.035,silver,'metal');k.box(cx,cy+v,2.685,chord,.044,.035,silver,'metal');
  }
  for(const yy of [2.86,2.97,3.08])for(const xx of [-1.25,3.39])k.box(xx,yy,2.779,.29,.036,.025,'#65778a');
  k.box(1.06,3.11,2.66,5.12,.86,.19,cream);
  k.sign(['★ 红星照相馆'],1.06,3.11,2.77,5.01,.77,red,'#d1c8ad');
  windowBand(k,.30,1.67,2.62,3.02,1.78,2,'#465761');
  for(const x of [-.41,1.00]){
    k.box(x,1.66,2.72,1.29,1.51,.06,'#9c9788');print(k,3,x,1.66,2.756,1.17,1.38);
  }
  door(k,2.70,.02,2.63,1.03,'#394970');door(k,-2.12,.03,2.26,.85,'#5c6377');
  windowBand(k,-3.30,2.05,2.25,1.24,.89,2,blue);
  k.sign(['冲印暗房'],-2.11,2.43,2.34,1.10,.48,red,'#c7bc9f');
  k.box(.25,.43,3.21,1.84,.12,.43,'#875f50');for(const x of [-.47,.96])k.box(x,.20,3.21,.11,.40,.37,'#725b4e');
  solid(.25,3.21,1.84,.43);
  k.sign(['照相价目表','证件照　6元','生活照　10元','放大　15元起'],3.53,.86,3.15,.91,1.37,red,'#d0c5a8');
  for(const x of [3.15,3.91])k.rod([x,.05,3.25],[x,1.54,3.10],.036,steel);
  solid(3.53,3.15,.91,.29);plant(k,-1.34,0,3.15,.86);
  aerial(k,.76,7.90,-.58);sideWindow(k,1,3.65,5.24,.47,1.16,1.47);
  backWindows(k,5,5.2,2);pipes(k,-1.43,2.60,7.58);
};

const walkup:Model=(k,solid)=>{
  const fx=-1.19,w=5.54,h=10.16;
  k.box(fx,h/2,0,w,h,5.25,chalk,'tile');solid(fx,0,w,5.25);
  for(let floor=1;floor<4;floor++){
    const y=floor*2.54;
    for(const x of [-1.76,.33]){
      enclosed(k,x,y,2.625,1.98,2.22,.56,'#547788');pickets(k,x,y+.56,3.24,1.96);
    }
    windowBand(k,-3.44,y+1.02,2.66,.48,.90,1,'#667371');
  }
  for(const x of [-2.75,-1.32]){
    windowBand(k,x,1.29,2.67,1.03,1.20,3,'#687b79');
    for(let j=-2;j<=2;j++)k.box(x+j*.19,1.30,2.77,.031,1.20,.04,steel);
  }
  for(let f=0;f<4;f++)sideWindow(k,1,1.62,1.26+2.54*f,-1.60,.90,1.35);
  door(k,.47,0,2.68,1.12,'#526e77');pipes(k,-3.20,2.76,h+.16);pipes(k,1.53,2.75,h+.18);
  // Four exposed returns occupy the narrow annex. Keep the air below the
  // landings empty so the sawtooth stair profile reads from the street.
  for(let f=0;f<4;f++){
    const y=f*2.54;
    stairFlight(k,3.06,2.64,y,-1,9,.38,2.54/9,1.08);
    k.box(2.56,y+2.46,-.86,2.06,.16,1.00,concrete);
    k.box(2.08,y+2.46,.93,.94,.16,3.46,concrete);
    k.box(2.52,y+2.46,2.81,1.96,.16,.66,concrete);
    pickets(k,2.55,y+2.54,3.12,1.99);
    k.piece('box',3.06,y+1.15,1.12,1.13,.16,4.06,concrete,'paint',0,.696);
    for(const z of [-.83,2.78])k.box(1.76,y+1.25,z,.22,2.54,.23,cream,'tile');
  }
  solid(2.6,.85,2.0,4.5);
  for(const side of [-1,1])k.box(3.06+side*.53,11.16,-.91,.10,2.03,.12,'#507a8a','metal');
  k.box(3.06,12.17,-.91,1.16,.10,.12,'#507a8a','metal');
  feltRoof(k,fx,h,0,w,5.25);rail(k,fx,h+.20,2.48,w);
  k.box(-3.06,h+.69,-1.61,1.55,1.38,1.61,cream,'tile');tank(k,-2,h+.13,-.67,.60);
  for(const x of [-1.10,1.07])for(const z of [-1.53,1.19])k.rod([x,h+.15,z],[x,h+1.81,z],.035,steel);
  laundry(k,-.015,h+1.74,1.19,2.18);laundry(k,-.015,h+1.76,-1.53,2.18);
  bicycle(k,2.13,3.63);solid(2.13,3.63,1.65,.35);
  k.box(-2.75,.14,4.15,1.89,.28,1.24,concrete);k.box(-2.75,.29,4.15,1.67,.03,1.05,'#62796b');
  for(let j=0;j<5;j++)k.piece('post',-3.22+(j%3)*.40,.31,3.93+(j%2)*.35,.14,.022,.16,'#708251');
  solid(-2.75,4.15,1.89,1.24);plant(k,-1.77,0,3.27,.69);backWindows(k,5.5,5.32,4);
};

function annex(k:StreetKit,name:string,x:number,z:number,yaw:number){
  const wing=new StreetKit(k.group,name,k.atlas,k.surfaces);wing.group.position.set(x,0,z);wing.group.rotation.y=yaw;return wing;
}
const courtHouse:Model=(k,solid,print)=>{
  const h=7.94;
  // Three independent wings leave a real, open-to-sky, walk-in light well.
  k.box(0,h/2,-2.90,11.2,h,3.18,chalk,'tile');solid(0,-2.90,11.2,3.18);
  k.box(4.14,h/2,1.31,2.91,h,5.30,chalk,'tile');solid(4.14,1.31,2.91,5.30);
  door(k,4.38,5.30,4.00,.97,'#5c685c');
  const side=annex(k,'天井内廊',2.69,1.30,-Math.PI/2);
  for(let f=0;f<3;f++){
    const y=f*2.62;
    for(const x of [-2.04,.65]){door(k,x,y,-1.25,1.00);windowBand(k,x+1.09,y+1.22,-1.24,.94,1.08,2,cobalt);}
    for(const x of [-1.4,1.28]){
      door(side,x-.58,y,.04,.90);windowBand(side,x+.57,y+1.24,.05,1.06,1.16,2,cobalt);
    }
    if(f){
      k.box(-.64,y-.11,-.73,6.66,.22,1.32,cream,'tile');pickets(k,-.64,y,-.09,6.66);
      side.box(0,y-.11,.64,5.31,.22,1.28,cream,'tile');pickets(side,0,y,1.23,5.29);
    }
    for(const x of [-2.64,.13,2.50])k.box(x,y+1.29,-.15,.16,2.62,.18,chalk,'tile');
    for(const x of [-1.95,.67,2.52])side.box(x,y+1.29,1.19,.16,2.62,.18,chalk,'tile');
  }
  side.finish();
  k.box(.62,.75,-.59,1.22,.10,.59,'#8b7862');
  for(const x of [.12,1.12])k.box(x,.38,-.59,.12,.70,.45,'#736855');
  k.piece('post',.62,.88,-.59,.29,.15,.29,'#83979b','metal');solid(.62,-.59,1.22,.59);
  const sx=-4.38,sz=1.13,sw=2.46,sd=5.70;
  const stair=annex(k,'蓝玻璃楼梯间',sx,sz,0);
  const translucent=new THREE.MeshStandardMaterial({color:'#2e4e9c',transparent:true,opacity:.74,metalness:.20,roughness:.22,side:THREE.DoubleSide,depthWrite:false});
  for(const [px,pz,width,rot] of [[0,sd/2,sw,0],[-sw/2,0,sd,-Math.PI/2],[sw/2,0,sd,Math.PI/2]]){
    const pane=new THREE.Mesh(new THREE.PlaneGeometry(width,h-.75),translucent);pane.position.set(px,(h+.75)/2,pz);pane.rotation.y=rot;stair.group.add(pane);
    for(let j=0;j<=Math.ceil(width/1.1);j++){
      const t=width*(j/Math.ceil(width/1.1)-.5);stair.box(px+t*Math.cos(rot),h/2,pz-t*Math.sin(rot),.065,h,.065,silver,'metal');
    }
    for(let j=0;j<7;j++)stair.box(px,.72+j*1.15,pz,Math.abs(rot)>.1?.07:width,.063,Math.abs(rot)>.1?width:.07,silver,'metal');
  }
  for(let f=0;f<3;f++){
    const y=f*2.62;
    stairFlight(stair,-.40,1.94,y,-1,8,.39,1.31/8,.88);
    stair.box(0,y+1.24,-1.12,2.14,.14,.78,concrete);
    stairFlight(stair,.48,-.93,y+1.31,1,8,.39,1.31/8,.88);
    stair.box(0,y+2.55,2.01,2.13,.14,.79,concrete);
  }
  stair.box(0,.36,sd/2,sw,.72,.14,chalk,'tile');door(stair,.37,0,sd/2+.08,.85);
  stair.finish();solid(sx,sz,sw,sd);
  for(const [x,z,w,d] of [[0,-2.9,11.2,3.18],[4.14,1.31,2.91,5.30],[sx,sz,sw,sd]]){
    k.box(x,h,z,w+.13,.17,d+.11,cobalt,'tile');feltRoof(k,x,h+.1,z,w,d);
  }
  k.box(-2.62,h+.67,-3.12,1.39,1.15,1.25,chalk,'tile');aerial(k,-2.1,h+.21,-2.00);tank(k,1.50,h+.13,-2.88,.48);
  k.rod([-3.22,4.65,.37],[2.54,4.64,2.89],.025,steel);
  const quilt=print(k,2,-.25,3.98,1.67,2.36,1.33,true);quilt.rotation.y=-.413;
  laundry(k,-1.30,7.2,-.54,2.36);plant(k,1.75,0,-.51,.90);plant(k,2.17,0,3.22,.73);
  k.piece('post',1.82,.37,2.31,.32,.71,.32,'#6a6d61','metal');
  backWindows(k,10.2,9.06,3);sideWindow(k,1,5.64,6.46,1.81,.94,1.45);
};

const solarFlats:Model=(k,solid,print)=>{
  const w=15.4,h=11.75;
  k.box(0,h/2,0,w,h,5.6,chalk,'tile');solid(0,0,w,5.6);
  for(let f=0;f<5;f++)for(let b=0;b<4;b++){
    const x=[-6.20,-2.37,1.46,5.62][b],y=f*2.35;
    const glazed=(f+b)%2===0;
    enclosed(k,x,y,2.81,b===3?3.06:2.49,2.29,.58,glazed?'#325e93':'#89928f');
    if(b<3){
      windowBand(k,x+1.96,y+1.36,2.84,.68,1.23,2,'#647784');
      if(b===1 && f>0)ac(k,x+1.77,y+.45,2.99);
    }
    if((b+f)%3===1)k.box(x+.49,y+1.10,3.46,.37,.60,.04,glazed?'#758d98':'#a59a8a');
  }
  k.box(-.59,1.27,3.35,1.48,2.52,.81,cream,'tile');door(k,-.59,0,3.79,1.24,'#526785');
  k.box(-.59,2.51,3.69,2.12,.22,1.37,cream,'tile');solid(0,3.06,15.1,.62);
  feltRoof(k,0,h,0,w,5.63);rail(k,0,h+.15,2.65,w);
  k.box(-1.64,h+.76,-.61,1.55,1.52,1.45,chalk,'tile');door(k,-1.64,h+.1,.12,.75,'#56748a');
  for(const x of [-5.8,-4.5,.63,2.1]){
    k.piece('post',x,h+.49,-1.32,.17,.79,.17,silver,'metal');k.piece('ball',x,h+.91,-1.32,.26,.12,.26,steel,'metal');
  }
  k.rod([3.17,h+1.66,-.50],[5.78,h+1.66,-.50],.35,silver);
  for(let i=0;i<12;i++){const x=3.27+i*.217;k.rod([x,h+.29,1.14],[x,h+1.47,-.44],.084,'#465774');}
  for(const x of [3.24,5.68])k.rod([x,h+.13,-1.08],[x,h+1.52,-.49],.049,steel);
  pipes(k,7.65,2.88,h+.07);
  k.piece('box',8.60,2.03,.03,1.98,.11,5.51,'#567c98','metal',0,.04);
  for(let i=0;i<12;i++)k.box(8.60,2.11-i*.012,-2.5+i*.45,2.0,.046,.037,'#8b9998','metal');
  for(const z of [-2.48,2.46])k.box(9.48,1.02,z,.085,2.04,.085,steel,'metal');
  for(let i=0;i<3;i++)bicycle(k,8.53,-1.6+i*1.60);solid(8.60,0,2,5.55);
  for(const x of [2.31,6.15])k.rod([x,0,4.61],[x,1.96,4.61],.045,steel);
  k.rod([2.31,1.91,4.61],[6.15,1.91,4.61],.022,steel);
  k.piece('box',3.22,1.37,4.61,1.31,1.06,.05,'#d1cfc0','paint',.04,.035);
  print(k,2,4.99,1.36,4.61,1.63,1.04,true);solid(4.23,4.61,3.87,.10);
  k.box(1.51,.69,3.75,1.03,.25,.64,concrete);k.box(1.51,.827,3.74,.78,.02,.43,'#787d77');
  for(const x of [1.09,1.93])k.box(x,.31,3.75,.14,.62,.49,concrete);
  for(const x of [-4,-2.85])plant(k,x,0,3.72,.75);
  backWindows(k,w,5.73,5);
};

function student(k:StreetKit,x:number,y:number,z:number,facing:number,pack:boolean){
  const dx=Math.cos(facing),dz=-Math.sin(facing);
  for(const s of [-1,1]){
    k.box(x+s*dx*.12,y+.34,z+s*dz*.12,.15,.57,.19,'#364e7a','paint',facing);
    k.box(x+s*dx*.12,y+.082,z+s*dz*.12+.048,.17,.13,.28,'#c0bdac','paint',facing);
    k.rod([x+s*dx*.18,y+1.01,z+s*dz*.18],[x+s*dx*.26,y+.71,z+s*dz*.26+.055],.068,'#536d97');
    k.piece('ball',x+s*dx*.26,y+.68,z+s*dz*.26+.055,.061,.077,.058,'#bd9b7f');
  }
  k.piece('ball',x,y+.83,z,.213,.30,.148,'#c8cbd0','paint',facing);
  k.box(x+.134*Math.sin(facing),y+.97,z+.134*Math.cos(facing),.095,.15,.029,'#944c43','paint',facing);
  k.piece('ball',x,y+1.27,z,.157,.20,.16,'#b58e72');k.piece('ball',x,y+1.36,z-.01,.164,.13,.165,'#49423a');
  if(pack)k.box(x-.18*Math.sin(facing),y+.83,z-.18*Math.cos(facing),.29,.37,.15,'#945b4b','paint',facing);
}
function tricycle(k:StreetKit,x:number,z:number,color:string){
  const wheel=new THREE.TorusGeometry(.30,.062,5,16);
  for(const [wx,wz] of [[-.89,0],[.66,-.47],[.66,.47]])k.piece(wheel,x+wx,.36,z+wz,1,1,1,'#424744');
  k.box(x+.30,.49,z,1.75,.14,1.12,color,'metal');
  k.box(x+.88,.83,z,.13,.65,1.13,color,'metal');k.box(x+.29,.75,z-.50,1.23,.41,.10,color,'metal');
  k.box(x+.42,.79,z,.67,.16,.77,'#615c51');
  for(const dx of [-.66,.95])for(const dz of [-.49,.49])k.rod([x+dx,.55,z+dz],[x+dx,1.74,z+dz],.039,steel);
  k.box(x+.12,1.78,z,1.88,.11,1.16,color,'metal');k.rod([x-.91,.42,z],[x-.74,1.27,z],.06,steel);
}

const school:Model=(k,solid)=>{
  const floorH=2.54,h=floorH*4;
  k.box(0,.017,0,25.75,.085,23.66,'#aaa697','asphalt');
  for(const s of [-1,1]){
    const x=s*10.50;
    k.box(x,h/2,-2.37,3.55,h,12.65,chalk,'tile');solid(x,-2.37,3.55,12.65);
    k.box(x+s*1.62,h/2,5.79,.31,h,3.70,chalk,'tile');
    solid(x+s*1.62,5.79,.31,3.70);
    k.box(x,h+.08,-.97,4.80,.20,15.62,chalk,'tile');
    feltRoof(k,x,h+.18,-.97,4.68,15.48);
    const corridor=annex(k,'教学楼 · '+(s<0?'西廊':'东廊'),x-s*1.78,-.95,-s*Math.PI/2);
    for(let level=0;level<4;level++){
      const y=level*floorH;
      for(let bay=0;bay<5;bay++){
        const xx=(bay-2)*2.95;
        windowBand(corridor,xx,y+1.32,.045,2.46,1.48,3,blue);
        corridor.box(xx-1.42,y+1.27,1.24,.20,2.54,.20,chalk,'tile');
      }
      if(level){
        corridor.box(0,y-.095,.61,15.5,.19,1.42,cream,'tile');
        corridor.box(0,y+.31,1.24,15.4,.63,.14,chalk,'tile');
        corridor.box(0,y+.79,1.24,15.43,.06,.06,steel,'metal');
        for(const xx of [-5.7,-2.2,2.1,5.66])plant(corridor,xx,y+.61,1.13,.37);
        for(const xx of (s<0?[-3.4,2.8]:[-4.2,4.8])){
          corridor.box(xx,y+.47,1.35,.47,.61,.055,'#bfc2be');
          corridor.box(xx-.15,y+.37,1.40,.13,.48,.035,'#44608e');
        }
      }
    }
    if(s===1)corridor.sign(['好 好 学 习　 天 天 向 上'],0,7.98,1.345,11.9,.57,'#efe4c6','#a24b42');
    corridor.finish();
    // Stair landings return at the outer front corners, behind stepped cheeks.
    for(let level=0;level<3;level++){
      const y=level*floorH;
      k.box(x,y+floorH-.12,8.57,2.68,.24,1.04,cream,'tile');
      k.box(x+s*.70,y+floorH/2,7.67,.20,floorH,1.88,chalk,'tile');
      k.piece('box',x,y+floorH/2-.14,6.55,2.47,.16,4.42,concrete,'paint',0,.625);
      stairFlight(k,x,8.29,y,-1,12,.32,floorH/12,2.44);
      k.box(x,y+floorH-.08,4.37,2.6,.16,1.18,chalk,'tile');
      for(let j=0;j<12;j++){
        const yy=y+(j+1)*floorH/12;
        k.box(x-s*1.20,yy+.22,8.29-j*.32,.13,.65,.34,chalk,'tile');
      }
      pickets(k,x,y+floorH,4.05,2.51);
      for(const xx of [-.70,.70])plant(k,x+xx,y+floorH,4.30,.38);
    }
    solid(x,7.6,2.65,1.98);
    for(const z of [-6.3,-2.3,1.7,4.5])for(let f=0;f<4;f++)sideWindow(k,s,x+s*1.79,1.50+f*floorH,z,1.62,1.22);
    k.box(x,h+.80,-3.70,1.68,1.38,1.43,chalk,'tile');
    if(s>0)tank(k,x,h+.32,-.48,.58);else aerial(k,x,h+.31,-1.40);
    for(let j=0;j<3;j++){
      const geo=new THREE.CircleGeometry(.37,20).rotateY(s*Math.PI/2);
      k.mesh(geo,x+s*1.802,2.7+j*2.45,5.85,'glass','#36577c');
    }
  }
  // A single curved glazed skin picks up the sky; the joints follow the globe
  // itself so their spacing and reflections stay stable as the airship moves.
  k.box(0,1.55,-7.18,17.59,3.10,5.69,chalk,'tile');solid(0,-7.18,17.59,5.69);
  const sphere=new THREE.SphereGeometry(5.58,56,32);
  const glass=new THREE.MeshStandardMaterial({color:'#263f83',metalness:.66,roughness:.165,envMapIntensity:1.64});
  glass.userData.preserveShading=true;
  glass.onBeforeCompile=s=>{
    s.vertexShader='varying vec2 schoolUV;\n'+s.vertexShader.replace('#include <uv_vertex>','#include <uv_vertex>\nschoolUV=uv;');
    s.fragmentShader='varying vec2 schoolUV;\n'+s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
      vec2 panes=schoolUV*vec2(16.,9.);
      vec2 edge=.5-abs(fract(panes)-.5);
      vec2 joint=smoothstep(vec2(.002),vec2(.014)+fwidth(panes),edge);
      float panel=fract(sin(dot(floor(panes),vec2(12.7,43.1)))*759.45);
      diffuseColor.rgb*=.92+.12*panel;
      diffuseColor.rgb=mix(vec3(.11,.16,.23),diffuseColor.rgb,min(joint.x,joint.y));`);
  };
  glass.customProgramCacheKey=()=>'school-globe-panes-v1';
  const globe=new THREE.Mesh(sphere,glass);globe.position.set(0,7.30,-8.00);globe.castShadow=globe.receiveShadow=true;k.group.add(globe);
  for(const s of [-1,1]){
    const x=s*6.91;
    k.box(x,5.03,-8.44,4.00,10.06,2.72,chalk,'tile');
    for(let f=0;f<4;f++)windowBand(k,x,1.47+f*floorH,-7.035,3.49,1.48,4,blue);
    feltRoof(k,x,10.07,-8.44,4.04,2.78);
  }
  for(const x of [-6.8,-4.23,4.23,6.80])windowBand(k,x,1.65,-4.28,2.04,1.56,3,blue);
  door(k,-.50,.32,-4.22,1.03);door(k,.53,.32,-4.22,1.03);
  steps(k,0,-4.01,3.9,3);k.box(0,3.03,-4.02,4.59,.89,.93,chalk,'tile');
  k.sign(['教 学 楼'],0,3.05,-3.54,3.9,.66,red,'#00000000');
  // Basketball key, center circle, table tennis, flag plinth and school gate.
  for(const x of [-5.7,5.7])k.box(x,.074,2.45,.047,.012,10.80,'#dad4bd');
  for(const z of [-2.95,7.85,2.45])k.box(0,.076,z,11.45,.012,.049,'#dad4bd');
  for(const [cx,cz,r] of [[0,2.45,1.23],[-3.87,2.45,1.38]]){
    const ring=new THREE.RingGeometry(r-.026,r+.026,36).rotateX(-Math.PI/2);k.mesh(ring,cx,.085,cz,'paint','#d5cebc');
  }
  k.rod([-5.97,.12,3.76],[-5.97,2.68,3.76],.105,'#547188');
  k.rod([-5.97,2.54,3.76],[-4.99,3.08,3.76],.067,'#547188');
  k.box(-4.94,3.11,3.76,.075,.87,1.33,'#c7c8b9');k.mesh(new THREE.TorusGeometry(.24,.026,6,24).rotateX(Math.PI/2),-4.68,2.94,3.76,'metal','#9d6151');
  k.box(-2.66,.93,6.12,2.44,.11,1.32,'#527a96');
  for(const dx of [-.89,.89])for(const dz of [-.48,.48])k.box(-2.66+dx,.47,6.12+dz,.13,.87,.13,concrete);
  k.box(-2.66,1.10,6.12,.036,.24,1.37,'#b2b3a8');solid(-2.66,6.12,2.44,1.32);
  for(let i=0;i<2;i++)k.box(5.25,.12+i*.19,7.84,3.84-i*.35,.22,1.76-i*.22,'#9d7466');
  solid(5.25,7.84,3.84,1.76);
  for(let j=0;j<3;j++){const x=4.22+j*1.04;k.rod([x,.42,7.83],[x,4.95,7.83],.047,silver);k.piece('ball',x,5.02,7.83,.093,.093,.093,silver,'metal');}
  for(const [x,z,a] of [[-4.13,6.1,1.5],[-1.07,6.15,-1.3],[1.36,2.94,.3],[-1.56,-3.22,1.8],[2.4,-2.53,-1.9],[.85,9.98,-.2]])student(k,x,.075,z,a,true);
  k.box(-8.38,1.38,10.07,6.78,2.76,2.27,chalk,'tile');solid(-8.38,10.07,6.78,2.27);
  k.box(-8.38,1.12,11.24,4.88,1.61,.09,'#716c58');
  k.sign(['文具小卖部'],-8.38,2.38,11.25,5.4,.70,'#e6dbc0','#a3433c');
  for(let j=0;j<18;j++)k.piece('box',-10.96+j*.30,1.97,11.62,.302,.08,.86,j%2?'#638e9b':'#cdc0a2','paint',0,.24);
  for(let i=0;i<24;i++)k.box(-10.4+(i%8)*.48,.72+Math.floor(i/8)*.30,11.34,.25,.25,.11,['#b77a51','#c4b462','#769283','#b69181'][(i*5)%4]);
  k.box(-8.45,.49,12.06,1.71,.96,.79,'#c6c1ac');k.sign(['冰 棍'],-8.45,.49,12.47,1.3,.49,blue,'#cecbb8');solid(-8.45,12.06,1.71,.79);
  const umbrellaX=-11.46,umbrellaZ=11.91;
  k.rod([umbrellaX,.1,umbrellaZ],[umbrellaX,2.45,umbrellaZ],.032,silver);
  for(let i=0;i<8;i++){
    const wedge=new THREE.ConeGeometry(.86,.46,3,1,true,i*Math.PI/4,Math.PI/4);
    const wedgeMesh=k.mesh(wedge,umbrellaX,2.36,umbrellaZ,'paint',i%2?'#c7c0a7':'#b46a60');wedgeMesh.material.side=THREE.DoubleSide;
  }
  k.box(-10.75,.46,11.81,1.16,.10,.58,'#8f775b');
  for(let j=0;j<5;j++)k.box(-11.14+j*.19,.62,11.80,.15,.22,.14,['#be9252','#ab6754','#7a9272'][j%3]);
  for(const x of [-3.25,-1.96])bicycle(k,x,10.73);solid(-2.58,10.73,2.90,.42);
  for(const [x,w] of [[-3.06,3.82],[7.30,9.88]]){
    k.box(x,.42,10.89,w,.84,.20,cream,'tile');pickets(k,x,.84,10.89,w);solid(x,10.89,w,.26);
  }
  k.box(2.33,1.04,10.91,.61,2.08,.50,chalk,'tile');k.sign([...'红星镇第一小学'],2.33,1.10,11.18,.53,1.91,red,'#d6c7a4');
  k.box(7.55,1.70,10.97,6.56,1.55,.14,'#6d8a84');k.sign(['团结　进取　勤奋　文明'],7.55,2.15,11.05,6.31,.48,red,'#c9c9ab');
  for(const [j,title] of ['值日表','校 园 简 报','光 荣 榜','体 育 周','通知'].entries()){
    const x=5.12+j*1.20;
    k.box(x,1.48,11.055,1.05,.72,.022,j%2?'#cec6b2':'#bdbdab');
    k.sign([title],x,1.71,11.072,.96,.20,red,'#00000000');
    for(let l=0;l<4;l++)k.box(x-.05,1.56-l*.094,11.073,.76-(l%3)*.11,.016,.015,'#858b81');
  }
  tricycle(k,5.58,12.13,'#97584d');tricycle(k,10.48,12.16,'#4d7083');
  solid(5.58,12.13,2.16,1.21);solid(10.48,12.16,2.16,1.21);
  for(const x of [-7.64,7.64])for(const z of [-1.9,1.26,4.72])plant(k,x,.07,z,.75);
};

export const schoolLaneLots=[
  {name:'新华书店',x:-10,z:-69,build:bookstore},{name:'外梯晒台楼',x:-19,z:-89,build:walkup},
  {name:'红星照相馆',x:7,z:-57.8,build:studio},{name:'蓝窗天井楼',x:-2,z:-90,build:courtHouse},
  {name:'水暖家属楼',x:18,z:-92,build:solarFlats},{name:'红星镇第一小学',x:46,z:-79,build:school},
];

export function addSchoolLane(scene:THREE.Scene,surfaces:StreetKit['surfaces'],obstacle:Solid){
  const atlas=new SignAtlas(scene.userData.appleMobile?.25:.5),print=printedMatter(scene);
  const marker=new StreetKit(scene,'学府巷路牌',atlas,surfaces);
  streetSignPost(marker,4.6,-58.8,0,'学 府 巷 ↑','新华书店 · 照相馆 · 红星小学','#24557a',obstacle);
  for(const x of [-15,15,30,58]){
    marker.piece('post',x,1.84,-77.02,.060,3.68,.060,steel,'metal');
    marker.piece('ball',x,3.83,-77.02,.23,.24,.23,'#e9e6d6');obstacle(x,-77.02,.19,.19);
  }
  marker.finish();
  return schoolLaneLots.map(lot=>{
    const k=new StreetKit(scene,lot.name,atlas,surfaces);k.group.position.set(lot.x,0,lot.z);
    lot.build(k,(x,z,w,d)=>obstacle(lot.x+x,lot.z+z,w,d),print);k.finish();return k.group;
  });
}
