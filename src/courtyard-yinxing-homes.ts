import * as THREE from 'three';
import {aerial,drain,drying,parapet,Residence,roofDoor,solar,storey,tank} from './courtyard-apartments.ts';
import {bench,plant} from './courtyard-civic-buildings.ts';
import {type StreetKit} from './courtyard-kit.ts';

type Point=[number,number];
type Home=Residence;
const iron='#65736c',stone='#c1b9a4',cement='#a69f8d',brick='#a97663',tau=2*Math.PI;

function prism(shape:THREE.Shape,depth=1){
  return new THREE.ExtrudeGeometry(shape,{depth,bevelEnabled:false}).translate(0,0,-depth/2);
}
function ringPoint(radius:number,a:number):Point{return [radius*Math.sin(a),radius*Math.cos(a)];}
function line(k:StreetKit,a:Point,b:Point,y:number,h:number,d:number,color:string){
  k.box((a[0]+b[0])/2,y,(a[1]+b[1])/2,Math.hypot(b[0]-a[0],b[1]-a[1]),h,d,color,'paint',Math.atan2(a[1]-b[1],b[0]-a[0]));
}
function plate(h:Home,n:number,x:number,y:number,z:number,yaw=0){
  h.k.box(x,y,z,1.19,1.44,.12,'#d2c6a6','paint',yaw);
  h.k.sign(['银杏东里',n+' 幢'],x+Math.sin(yaw)*.075,y,z+Math.cos(yaw)*.075,1.10,1.34,'#f0e7c8','#496f68',yaw);
}
function parapetRail(k:StreetKit,x:number,y:number,z:number,w:number){
  k.box(x,y+.82,z,w,.067,.067,iron,'metal');k.box(x,y+.32,z,w,.047,.047,iron,'metal');
  const n=Math.ceil(w/1.25);
  for(let i=0;i<=n;i++)k.box(x+w*(i/n-.5),y+.44,z,.052,.80,.052,iron,'metal');
}

// The voussoirs and spandrels have an actual arched underside. The colonnade
// carries the front rooms above it and remains open from either end at ground level.
function archPieces(){
  const fill=new THREE.Shape(),rim=new THREE.Shape();
  fill.moveTo(-.5,1.23);fill.lineTo(-.5,0);rim.moveTo(-.5,0);
  for(let i=0;i<=16;i++){
    const a=i*Math.PI/16,x=-.5*Math.cos(a),y=Math.sin(a);fill.lineTo(x,y);rim.lineTo(x,y);
  }
  fill.lineTo(.5,1.23);fill.closePath();
  for(let i=16;i>=0;i--){const a=i*Math.PI/16;rim.lineTo(-.546*Math.cos(a),1.13*Math.sin(a));}
  rim.closePath();return {fill:prism(fill),rim:prism(rim)};
}
export function arcadeHome(h:Home){
  const k=h.k,arch=archPieces(),w=22.4,base=3.47;
  h.rect(0,-1.04,w,7.22,1,['WSWWSW','K','WKKWKW','K']);
  k.box(0,3.12,-1.04,w,.65,7.22,h.style.wall,'brick');
  const top=h.rect(0,.10,w,9.52,7,['BGWWGB','KGW','WKBGKW','WKK'],base);
  for(let i=0;i<6;i++){
    const x=(i-2.5)*4.26;
    k.box(x,.99,4.60,.59,1.98,.74,brick,'brick');h.solid(x,4.6,.65,.78);
    k.box(x,.23,4.60,.74,.46,.86,cement,'paving');k.box(x,1.86,4.60,.79,.17,.89,stone);
    if(i===5)continue;
    const xx=x+2.13;
    k.piece(arch.fill,xx,1.9,4.60,3.75,1.30,.72,h.style.wall,'brick');
    k.piece(arch.rim,xx,1.90,5.01,3.75,1.30,.105,'#c6a385','brick');
    k.box(xx,3.22,5.065,.27,.30,.15,stone,'paving');
    k.box(xx,3.43,3.64,.24,.06,.82,'#cecab6','metal');
  }
  k.box(0,base-.07,4.76,w+.30,.19,.58,stone);
  for(const x of [-8.47,8.47]){
    k.box(x,top+.64,1.18,3.61,1.28,3.13,h.style.wall,'brick');
    k.piece(arch.fill,x,top+.87,2.78,1.71,.53,.26,brick,'brick');
    k.box(x,top+.68,2.76,1.55,.92,.10,'#67786e');
    k.box(x,top+1.55,1.22,3.91,.15,3.43,'#988575','roofTile');
  }
  parapet(k,0,top+.14,.1,w-.14,9.42);drying(h,.1,top+.14,-.47,4.2);
  drain(k,-10.4,-4.73,top);plate(h,1,-10.72,4.11,4.95);
}

export function wings(h:Home){
  const k=h.k;
  const outline:Point[]=[[-11.18,3.05],[-9.33,6.48],[-1.86,2.24],[1.86,2.24],[9.33,6.48],[11.18,3.05],[8.60,-2.29],[1.92,-6.31],[-1.92,-6.31],[-8.6,-2.29]];
  const faces=['G','RB','S','BR','G','KW','WKB','K','BKW','WK'];
  const top=h.polygon(outline,9,faces);
  for(const s of [-1,1]){
    const a:Point=[s*1.88,2.24],b:Point=[s*9.33,6.48];
    const c:Point=[s*1.92,-6.31],d:Point=[s*8.60,-2.29];
    // Each wing carries a shallow folded concrete roof ending in a projecting tip.
    const quad=[a,b,d,c].map(([x,z],i)=>new THREE.Vector3(x,top+.44+(i===1||i===2?1.63:0),z));
    const soffit=quad.map(p=>p.clone().add(new THREE.Vector3(0,-.16,0)));
    const vertices:THREE.Vector3[]=[];
    function panel(a:THREE.Vector3,b:THREE.Vector3,c:THREE.Vector3,d:THREE.Vector3){
      if(s>0)vertices.push(a,b,c,a,c,d);else vertices.push(a,c,b,a,d,c);
    }
    panel(quad[0],quad[1],quad[2],quad[3]);panel(soffit[3],soffit[2],soffit[1],soffit[0]);
    for(let i=0;i<4;i++){const j=(i+1)%4;panel(quad[i],soffit[i],soffit[j],quad[j]);}
    const roof=new THREE.BufferGeometry().setFromPoints(vertices);roof.computeVertexNormals();
    k.piece(roof,0,0,0,1,1,1,'#84979a','metal');
    for(let i=0;i<4;i++)k.rod(quad[i].toArray(),quad[(i+1)%4].toArray(),.105,stone);
    for(let seam=1;seam<7;seam++){
      const front=quad[0].clone().lerp(quad[1],seam/7),back=quad[3].clone().lerp(quad[2],seam/7);
      front.y+=.025;back.y+=.025;k.rod(front.toArray(),back.toArray(),.035,'#96a7a7');
    }
    for(const p of [b,d])k.box(p[0],top+1.01,p[1],.19,2.05,.19,h.style.accent);
    for(let f=0;f<9;f++)for(let j=0;j<3;j++){
      const x=s*(9.68+j*.32),z=6.11-j*.61;
      k.box(x,f*storey+1.51,z,.10,1.72,.47,'#96a7a4','tile',s*.48);
    }
  }
  roofDoor(h,0,top+.13,-1.74,3.13);solar(k,0,top+.13,.63);
  for(const x of [-1.66,1.66])k.box(x,top/2+.16,2.32,.18,top+.3,.22,'#91a7a7','tile');
  plate(h,2,1.47,4.12,2.46);
}

export function galleryDorm(h:Home){
  const k=h.k,width=23.7,bay=width/9,top=h.rect(0,-.82,width,7.88,7,['.W.W.W.WS','KWW','BGWKBW','WKK']);
  const colors=['#727e70','#927664','#688281','#887c6d','#68787c'];
  // Four separate front doors per landing, each with its own transom and number tile.
  for(let f=0;f<7;f++){
    const y=f*storey;
    k.box(0,y+.105,4.12,23.80,.21,2.03,cement,'paving');
    for(let j=0;j<4;j++){
      const x=(j*2-4)*bay;
      k.box(x,y+1.16,3.20,1.08,2.11,.14,colors[(f*3+j)%5]);
      k.box(x,y+1.68,3.28,.83,.56,.06,'#81938b','glass');
      k.box(x+.32,y+1.08,3.32,.075,.13,.06,stone,'metal');
      k.box(x+.72,y+1.86,3.22,.29,.16,.05,'#b7beac');
      if(f===0)k.sign([String(101+j)],x+.72,y+1.86,3.25,.27,.14,'#ece8ce','#54756e');
    }
    if(f%2===0){
      const x=3*bay,z=3.58;
      k.box(x,y+.43,z,.84,.68,.52,'#b6b9a8','tile');
      k.box(x,y+.83,z,1.16,.16,.68,stone,'tile');
      k.box(x,y+.92,z,.88,.032,.42,'#8a9d93','metal');
      k.box(x,y+1.13,3.28,.056,.055,.30,'#aeb5a9','metal');
      if(f===0)h.solid(x,z,1.16,.68);
    }
    if(f){
      for(let j=0;j<6;j++){
        const x=(j-2.5)*3.88;
        parapetRail(k,x,y+.24,5.055,3.89);
        k.box(x,y+.80,5.095,.10,1.20,.13,stone);
        if((f+j)%4===1)k.piece(h.parts.cloth.quilt,x+.67,y+1.27,5.16,1.38,.87,.72,['#859f9b','#b5a58a','#ad8784'][j%3],'fabric');
      }
    }
  }
  for(const x of [-11.56,-7.68,-3.80,.08,3.96,7.84,11.56]){
    k.box(x,top/2,5.05,.105,top,.13,'#7a8980','metal');h.solid(x,5.05,.12,.15);
  }
  k.piece('box',0,top+.21,4.23,24.11,.14,2.33,'#86978f','metal',0,.12);
  const head=h.rect(9.80,4.25,3.72,2.33,1,['K','','',''],top+.15);
  parapet(k,0,top+.14,-.82,23.55,7.76);aerial(k,9.73,head+.13,4.33);tank(k,-8.66,top+.14,-1.03,.94);
  drain(k,-11.23,-4.84,top);plate(h,3,-11.91,3.89,1.32,-Math.PI/2);
}

function lozenge(){
  const diamond=new THREE.Shape();
  diamond.moveTo(-.5,0);diamond.lineTo(0,.5);diamond.lineTo(.5,0);diamond.lineTo(0,-.5);diamond.closePath();
  const hole=new THREE.Path();hole.moveTo(-.31,0);hole.lineTo(0,-.34);hole.lineTo(.31,0);hole.lineTo(0,.34);hole.closePath();
  diamond.holes.push(hole);return prism(diamond);
}
export function screenStair(h:Home){
  const k=h.k,top=h.rect(0,-.94,18.8,8.0,8,['BGSGB','WKW','GWKWB','KWW']);
  const diamond=lozenge(),cx=-3.31;
  for(let floor=0;floor<8;floor++){
    const y=floor*storey;
    k.box(cx,y+.095,4.36,4.18,.19,2.86,cement,'paving');
    for(let j=0;j<8;j++){
      const x=cx-1.61+j*.45;
      k.box(x,y+.19+j*.184,4.04,.46,.17,.86,'#acaa94','paving');
      k.box(cx+1.61-j*.45,y+1.66+j*.166,5.00,.46,.17,.85,'#ada893','paving');
    }
    k.rod([cx-1.66,y+.91,4.53],[cx+1.65,y+2.29,4.53],.043,iron);
    if(floor===0)continue;
    for(let row=0;row<4;row++)for(let col=0;col<5;col++)
      k.piece(diamond,cx+(col-2)*.74,y+.49+row*.64,5.78,.76,.66,.21,'#b1896a','brick');
    for(const x of [cx-1.96,cx+1.96])k.box(x,y+1.4,5.77,.15,2.80,.25,'#c19b78','brick');
    k.box(cx,y+2.78,5.74,4.20,.18,.34,stone);
  }
  // The ground stair is residents-only; its screened side turns the corner at the first landing.
  h.solid(cx,4.41,4.12,2.72);
  k.box(cx,.97,5.83,3.93,1.94,.11,iron,'metal');k.piece(h.parts.grille,cx,1.30,5.90,3.60,1.03,.50,'#92a395','metal');
  for(const side of [-1,1])k.box(cx+side*2.07,top/2+.25,4.42,.18,top+.50,2.87,'#c0a487','brick');
  k.box(cx,top+.47,4.46,4.49,.21,3.32,stone);roofDoor(h,cx,top+.15,2.72);tank(k,6.23,top+.13,-1.70,1.12);
  parapet(k,0,top+.14,-.94,18.67,7.86);plate(h,4,cx+2.22,4.62,5.81);
}

export function fireGables(h:Home){
  const k=h.k,w=20.8,d=9.6,top=h.rect(0,0,w,d,7,['RWSSWR','KW','GWKWBW','WK']);
  const rise=2.18;
  k.piece(h.parts.gable,0,top+.13,0,w,rise,d,h.style.wall);
  for(const s of [-1,1]){
    k.piece('box',0,top+.18+rise/2,s*2.48,w+.30,.135,5.51,'#657273','roofTile',0,s*.42);
    k.box(0,top+.14,s*4.98,w+.48,.18,.25,'#707a75');
  }
  k.box(0,top+rise+.23,0,w+.37,.20,.25,'#647071','roofTile');
  // Higher fire walls stand proud of the grey tiles on both gables. Every step has a separate tiled cap.
  for(const x of [-10.35,0,10.35]){
    for(let i=-2;i<=2;i++){
      const z=i*1.96,cap=top+3.37-Math.abs(i)*.74+(x===0?.25:0);
      k.box(x,(top+cap)/2,z,.27,cap-top,2.00,'#d2cbb8');
      k.box(x,cap+.07,z,.55,.15,2.22,'#677472','roofTile');
      for(const side of [-1,1])k.box(x+side*.18,cap-.10,z,.09,.12,2.09,'#a8aca0');
    }
  }
  for(const x of [-7.57,7.57]){
    k.box(x,1.29,5.02,2.07,2.58,.29,'#a8a99a','paving');
    k.box(x,1.16,5.19,1.57,2.29,.11,'#687e72','metal');
    for(let i=0;i<6;i++)k.box(x-.64+i*.26,1.19,5.26,.040,2.16,.052,'#929e8e');
    h.solid(x,4.98,2.07,.38);
  }
  for(const x of [-6.31,5.91])k.box(x,top+1.68,-2.42,.55,1.44,.63,'#8b897d','brick');
  drain(k,9.83,4.88,top);plate(h,5,1.66,3.15,4.87);
}

export function clover(h:Home){
  const k=h.k,w=2.76,r=10.15,outline:Point[]=[],faces:string[]=[];
  function rotate(x:number,z:number,a:number):Point{return [x*Math.cos(a)+z*Math.sin(a),z*Math.cos(a)-x*Math.sin(a)];}
  for(let i=0;i<3;i++){
    const a=i*tau/3;
    outline.push(rotate(-w,r,a),rotate(w,r,a),rotate(w,w/Math.sqrt(3),a));
    faces.push(i===0?'GW':'BG',i%2?'RBK':'WBR',i===0?'WSW':'KSW');
  }
  const top=h.polygon(outline,11,faces);
  for(let i=0;i<3;i++){
    const a=i*tau/3;
    for(const side of [-1,1]){
      const [x,z]=rotate(side*(w-.09),r+.06,a);
      k.box(x,top/2+.24,z,.27,top+.40,.23,'#94aab0','tile',a);
    }
    const [x,z]=rotate(0,6.68,a);
    k.box(x,top+.54,z,4.05,.22,5.40,'#8b9da0','metal',a);
    const [xx,zz]=rotate(0,9.02,a);k.box(xx,top+.87,zz,4.04,.58,.14,stone,'tile',a);
  }
  const lift:Point[]=[];
  for(let i=0;i<3;i++)lift.push(ringPoint(2.66,tau*i/3+Math.PI));
  h.polygon(lift,1,['K','W','K'],top+.15);aerial(k,.13,top+storey+.61,-.25);
  plate(h,6,1.60,5.18,10.23);
}

function annularPath(radius:number,segments:number){
  const path=new THREE.Shape();
  for(let i=0;i<segments;i++){const [x,z]=ringPoint(radius,tau*(i-.5)/segments);if(i)path.lineTo(x,-z);else path.moveTo(x,-z);}
  path.closePath();return path;
}
export function moonCourt(h:Home){
  const k=h.k,R=9.85,r=4.72,n=10,levels=8,top=levels*storey;
  const outer=annularPath(R,n),hole=annularPath(r,n);
  // Reverse the inner path so the roof, soffit and upper dwelling ring all keep a real open well.
  outer.holes.push(new THREE.Path(hole.getPoints().reverse()));
  const upper=new THREE.ExtrudeGeometry(outer,{depth:1,bevelEnabled:false}).rotateX(-Math.PI/2);
  k.piece(upper,0,storey,0,1,top-storey,1,h.style.wall,h.style.finish);
  k.piece(upper,0,top+.013,0,1,.16,1,'#85877c','asphalt');
  const half=Math.PI/n,sector=new THREE.Shape();
  const section:Point[]=[ringPoint(R,-half),ringPoint(R,half),ringPoint(r,half),ringPoint(r,-half)];
  section.forEach(([x,z],i)=>i?sector.lineTo(x,-z):sector.moveTo(x,-z));sector.closePath();
  const wedge=new THREE.ExtrudeGeometry(sector,{depth:1,bevelEnabled:false}).rotateX(-Math.PI/2);
  for(let i=0;i<n;i++){
    const a=tau*i/n,A=ringPoint(R,a-half),B=ringPoint(R,a+half),C=ringPoint(r,a+half),D=ringPoint(r,a-half);
    const tunnel=i===0||i===5,base=tunnel?storey:0;
    if(!tunnel){
      k.piece(wedge,0,0,0,1,storey,1,h.style.wall,h.style.finish,a);
      h.solidOutline([A,B,C,D]);
    }
    h.frontage(A,B,['GW','RB','WS','BW','GW','BG','WR','SW','WB','GR'][i],levels-(tunnel?1:0),base,h.seed+i*39);
    h.frontage(C,D,(i===2||i===7)?'S':i%3?'W':'R',levels-(tunnel?1:0),base,h.seed+i*29+9);
    line(k,A,B,top+.34,.52,.16,stone);line(k,C,D,top+.42,.70,.16,stone);
    if(tunnel){
      line(k,A,B,storey-.10,.20,.31,h.style.accent);line(k,C,D,storey-.10,.20,.22,h.style.accent);
      for(const [p,q] of [[A,D],[B,C]])line(k,p,q,1.41,2.81,.13,h.style.trim);
    }else if(i%2){
      const [x,z]=ringPoint(7.05,a);k.box(x,top+.73,z,1.04,1.24,1.45,'#a48a72','brick',a);
      k.box(x,top+1.42,z,1.22,.15,1.64,stone,'paint',a);
    }
  }
  k.piece('post',0,.036,0,3.80,.07,3.8,'#b9ae96','paving');
  bench(k,2.25,.08,-.66,1.57);h.solid(2.25,-.66,1.58,.6);
  plant(k,-2.25,.09,.15,1.84);h.solid(-2.25,.15,.98,.98);
  roofDoor(h,6.97,top+.17,-.15,2.33);plate(h,7,2.39,3.96,R*Math.cos(half)+.10);
}

export function spiralHouse(h:Home){
  const k=h.k,levels=8,top=h.rect(-1.39,-.85,18.42,7.80,levels,['GWSBW','KW','WGBWK','RWK']);
  const x=7.20,z=5.11,outer=1.74,inner=.24,n=18,angle=tau/n;
  const treadShape=new THREE.Shape();
  for(const [i,[rad,a]] of [[inner,-angle/2],[outer,-angle/2],[outer,angle/2],[inner,angle/2]].entries()){
    const [xx,zz]=ringPoint(rad,a);if(i)treadShape.lineTo(xx,-zz);else treadShape.moveTo(xx,-zz);
  }
  treadShape.closePath();const tread=new THREE.ExtrudeGeometry(treadShape,{depth:.115,bevelEnabled:false}).rotateX(-Math.PI/2);
  k.piece('post',x,top/2,z,.22,top,.22,iron,'metal');
  const guard:Point[]=[];
  for(let i=0;i<16;i++){const [xx,zz]=ringPoint(outer,tau*i/16);guard.push([x+xx,z+zz]);}
  h.solidOutline(guard);
  for(let f=0;f<levels;f++){
    const y=f*storey;
    for(let j=0;j<n;j++){
      const a=Math.PI+j*angle,dy=y+storey*j/n;
      k.piece(tread,x,dy,z,1,1,1,'#a59c82','paving',a);
      const p=ringPoint(outer-.065,a),q=ringPoint(outer-.065,a+angle);
      k.rod([x+p[0],dy+1.0,z+p[1]],[x+q[0],dy+1.0+storey/n,z+q[1]],.041,iron);
      if(j%2===0)k.box(x+p[0],dy+.52,z+p[1],.047,1.03,.047,iron,'metal');
    }
    k.box(x,y+.10,3.23,1.47,.19,1.22,stone,'paving');
    k.box(x,y+1.17,3.12,1.10,2.16,.10,'#697c71','metal');
    k.box(x,y+1.66,3.20,.81,.73,.06,'#7c908d','glass');
    for(const side of [-1,1])k.box(x+side*.66,y+.64,3.39,.062,1.01,.68,iron,'metal');
  }
  // A low locked gate makes the residents' spiral legible at the street.
  k.piece(h.parts.grille,x,.93,z+outer-.07,2.0,1.78,.62,iron,'metal');
  for(const dx of [-1.28,1.28])k.box(x+dx,top+1.04,z,.12,2.08,.12,iron,'metal');
  k.piece('post',x,top+2.15,z,2.08,.19,2.08,'#8da49c','metal');
  parapet(k,-1.39,top+.16,-.85,18.24,7.63);roofDoor(h,5.84,top+.14,1.37);
  drying(h,-6.33,top+.14,-.42,4.63);solar(k,-1.34,top+.14,-2.26);
  plate(h,8,5.80,4.53,3.13);
}

const terraceHeight=1.08,stepRun=.36,stepCount=6;
export function porchLevel(x:number,z:number){
  if(z>=3.03 && z<=6.12 && Math.abs(x)<=11)return terraceHeight;
  if(z>6.12 && z<=7.82 && x>=-11 && x<=-.52)return terraceHeight*Math.min(1,(x+11)/7.2);
  if(z>6.12 && z<=6.12+stepRun*stepCount && x>=4.10 && x<=6.52)return (stepCount-Math.floor((z-6.12)/stepRun))*terraceHeight/stepCount;
  return 0;
}
export function porchHouse(h:Home){
  const k=h.k,height=terraceHeight,bodyDepth=8.0,bodyZ=-.94;
  k.box(0,height/2,bodyZ,22,height,bodyDepth,'#a4a896','paving');h.solid(0,bodyZ,22,bodyDepth);
  const top=h.rect(0,bodyZ,22,bodyDepth,7,['WSWWSW','KW','BRKWGB','WK'],height,true);
  k.box(0,height/2,4.58,22,height,3.08,'#9a9f92','paving');
  // A single continuous walk joins the inclined slab, landing and stepped return.
  const triangle=new THREE.Shape();triangle.moveTo(-11,0);triangle.lineTo(-3.8,0);triangle.lineTo(-3.8,height);triangle.closePath();
  k.piece(prism(triangle),0,0,6.97,1,1,1.70,'#a9ae9d','paving');
  k.box(-2.16,height/2,6.97,3.28,height,1.70,'#a9ae9d','paving');
  for(let i=0;i<stepCount;i++){
    const step=(stepCount-i)*height/stepCount,z=6.12+(i+.5)*stepRun;
    k.box(5.31,step/2,z,2.42,step,stepRun,'#b2b6a4','paving');
    k.box(5.31,step-.035,z+stepRun/2,.98,.035,.023,'#a19b85');
  }
  for(const [left,right] of [[-11,-3.88],[-.44,4.02],[6.60,11]]){
    k.box((left+right)/2,height+.22,6.07,right-left,.44,.15,'#929f91','tile');
    parapetRail(k,(left+right)/2,height+.42,6.07,right-left);
    h.solid((left+right)/2,6.07,right-left,.16);
  }
  for(const side of [-1,1]){
    k.box(side*10.94,height+.4,4.58,.13,.80,3.03,'#99a896','tile');h.solid(side*10.94,4.58,.14,3.03);
  }
  for(const x of [-10.27,-8.40,-6.55,-4.68,-2.80,-.86]){
    const y=porchLevel(x,7.65);
    k.box(x,y+.53,7.79,.065,1.06,.067,iron,'metal');h.solid(x,7.79,.08,.08);
  }
  k.rod([-10.94,1.07,7.79],[-3.8,2.14,7.79],.04,iron);k.rod([-3.8,2.14,7.79],[-.68,2.14,7.79],.04,iron);
  h.solid(-5.81,7.79,10.26,.076);
  for(const x of [-5.5,5.5]){
    k.piece('box',x,3.94,4.26,4.39,.16,2.65,'#819c90','metal',0,.16);
    for(const side of [-1,1])k.rod([x+side*1.89,3.08,3.12],[x+side*1.89,3.77,5.45],.047,iron);
  }
  for(const x of [-8.37,8.37]){
    const loft=h.rect(x,-.54,4.99,5.53,1,['G','K','WW','K'],top+.12);
    k.piece('box',x,loft+.23,-.51,5.40,.15,5.96,'#739085','roofTile',0,.09);
  }
  parapet(k,0,top+.14,bodyZ,21.86,7.86);solar(k,-2.17,top+.14,-1.55);drying(h,2.64,top+.14,.41,3.29);
  plate(h,9,1.72,3.63,3.16);
}

function barrelRoof(h:Home,x:number,y:number,z:number){
  const k=h.k,length=8.40,r=2.18,spring=1.10,segments=8;
  for(let j=0;j<segments;j++){
    const a=j*Math.PI/segments,b=(j+1)*Math.PI/segments;
    const y0=r*Math.sin(a),y1=r*Math.sin(b),z0=r*Math.cos(a),z1=r*Math.cos(b);
    const tilt=Math.atan2(y1-y0,z0-z1);
    k.piece('box',x,y+spring+(y0+y1)/2,z+(z0+z1)/2,length,.045,Math.hypot(y1-y0,z1-z0)+.02,'#a3b6ad','pane',0,tilt);
    for(const dx of [-length/2,-length/4,0,length/4,length/2])k.rod([x+dx,y+spring+y0,z+z0],[x+dx,y+spring+y1,z+z1],.055,iron);
    if(j%2===0)k.box(x,y+spring+y0,z+z0,length,.066,.072,iron,'metal');
  }
  for(const s of [-1,1]){
    k.box(x,y+.55,z+s*r,length,1.1,.13,h.style.trim,'tile');
    k.box(x,y+1.12,z+s*r,length+.14,.11,.21,stone);
  }
  drying(h,x+.70,y,z,3.72);
}
export function amberHouse(h:Home){
  const k=h.k,z=3.79,top=h.rect(0,-.52,20.8,8.62,10,['.S.S.','WKB','KGWBKG','BKW']);
  const rim:Point[]=[[-1.91,0],[-1.16,1.66],[1.16,1.66],[1.91,0]];
  const profile=new THREE.Shape();rim.forEach(([xx,zz],i)=>i?profile.lineTo(xx,-zz):profile.moveTo(xx,-zz));profile.closePath();
  const ledge=new THREE.ExtrudeGeometry(profile,{depth:1,bevelEnabled:false}).rotateX(-Math.PI/2);
  const glass=['#839295','#8d8a75','#6a8488','#979a88'];
  for(const [bay,x] of [-7.80,0,7.80].entries()){
    h.frontage([x-1.60,z],[x+1.60,z],'W',1,0,h.seed+bay);
    for(let f=1;f<10;f++){
      const y=f*storey;
      k.piece(ledge,x,y+.07,z-.02,1.04,.22,1.07,stone,'paving');
      k.piece(ledge,x,y+.28,z,1,.64,1,h.style.accent,'tile');
      k.piece(ledge,x,y+2.56,z,1.04,.18,1.07,stone,'paint');
      for(let i=0;i<3;i++){
        const a:Point=[x+rim[i][0],z+rim[i][1]],b:Point=[x+rim[i+1][0],z+rim[i+1][1]];
        const dx=b[0]-a[0],dz=b[1]-a[1],yaw=Math.atan2(-dz,dx),w=Math.hypot(dx,dz),xx=(a[0]+b[0])/2,zz=(a[1]+b[1])/2;
        k.box(xx,y+1.73,zz,w,1.65,.08,glass[(f+bay+i)%glass.length],'glass',yaw);
        k.piece(h.parts.window,xx+Math.sin(yaw)*.07,y+1.73,zz+Math.cos(yaw)*.07,w,1.65,1,'#b7a88b','metal',yaw);
      }
    }
    for(const dx of [-1.03,1.03])k.rod([x+dx,storey-.64,z+.06],[x+dx,storey+.08,z+1.43],.097,cement);
    k.box(x,top-.19,z+.73,3.87,.16,1.76,'#b39470','tile');
  }
  parapet(k,0,top+.15,-.52,20.64,8.45);barrelRoof(h,-3.56,top+.18,-.57);roofDoor(h,5.80,top+.15,-1.32);
  plate(h,10,2.65,4.35,z+.12);
}
