import * as THREE from 'three';
import {StreetKit, feltRoof, windowBand, steel, tree} from './courtyard-kit.ts';
import {streetSignPost} from './courtyard-streetscape.ts';
import {bicycle} from './courtyard-buildings.ts';
import {backWindows, sideWindow, bench} from './courtyard-civic-buildings.ts';

const cream='#d2c9ae', teal='#3e7067', brick='#ac7962', iron='#58635c', ochre='#beaa83';
type Solid=(x:number,z:number,w:number,d:number)=>void;
type Shop=(k:StreetKit,solid:Solid)=>void;

function doors(k:StreetKit,x:number,z:number,w:number,color:string){
  k.box(x,1.18,z,w,2.36,.12,color);
  for(const side of [-1,1]){
    const cx=x+side*w*.244;
    k.box(cx,1.48,z+.075,w*.43,1.40,.055,'#47636a','glass');
    k.box(cx,.42,z+.075,w*.4,.52,.055,color,'metal');
    k.box(x+side*.12,1.01,z+.14,.035,.36,.06,'#c0c0ac','metal');
  }
  k.box(x,1.17,z+.10,.05,2.30,.07,steel,'metal');
}
function board(k:StreetKit,title:string,x:number,y:number,z:number,w:number,h:number,ink:string,bg:string){
  k.box(x,y,z,w+.14,h+.12,.18,bg,'metal');
  k.sign([title],x,y,z+.098,w,h,ink,bg);
}
function drain(k:StreetKit,x:number,z:number,h:number){
  k.rod([x,.33,z],[x,h,z],.067,steel);
  k.rod([x,.34,z],[x,.12,z-.23],.067,steel);
  for(let y=1;y<h;y+=1.9)k.box(x,y,z,.19,.055,.18,iron);
}
function crate(k:StreetKit,x:number,y:number,z:number,w:number,h:number,d:number){
  k.box(x,y+h/2,z,w,h,d,'#ae8b62');
  k.box(x,y+h/2,z,w*.10,h+.015,d+.018,'#c6af86');
  k.box(x+w*.23,y+h*.56,z+d/2+.013,w*.23,h*.27,.018,'#dfd3ae');
}
function clockFace(k:StreetKit,x:number,y:number,z:number,r:number,minutes:number){
  const disk=new THREE.CylinderGeometry(1,1,1,32).rotateX(Math.PI/2);
  k.piece(disk,x,y,z,r*1.10,r*1.10,.16,iron,'metal');
  k.piece(disk,x,y,z+.092,r,r,.052,'#e4dbc1');
  for(let j=0;j<12;j++){
    const a=j*Math.PI/6,dx=Math.sin(a),dy=Math.cos(a);
    k.rod([x+.79*r*dx,y+.79*r*dy,z+.13],[x+.93*r*dx,y+.93*r*dy,z+.13],r*(j%3?.018:.032),iron);
  }
  for(const [a,len] of [[minutes*Math.PI/30,.72],[(4+minutes/60)*Math.PI/6,.49]]){
    k.rod([x,y,z+.15],[x+r*len*Math.sin(a),y+r*len*Math.cos(a),z+.15],r*.028,iron);
  }
}

const postOffice:Shop=(k,solid)=>{
  k.box(0,3.28,0,11.6,6.56,6.8,cream,'tile');solid(0,0,11.6,6.8);
  feltRoof(k,0,6.58,0,11.8,6.95);
  k.box(0,.37,3.43,11.6,.74,.13,teal,'tile');
  for(const x of [-3.88,0,3.88]){
    windowBand(k,x,4.95,3.46,3.1,1.57,4,'#546d75');
    k.box(x,4.09,3.54,3.27,.14,.37,cream,'tile');
  }
  k.box(-1.8,3.02,3.98,7.96,.20,1.49,teal,'metal');
  for(const x of [-5.54,1.96]){k.box(x,1.46,4.58,.23,2.92,.23,cream,'tile');solid(x,4.58,.23,.23);}
  board(k,'槐荫路邮政支局',-1.8,3.43,4.63,7.8,.70,'#e4deaa',teal);
  doors(k,-.3,3.48,2.14,teal);windowBand(k,-3.68,1.62,3.48,3.23,1.46,4,'#516b6c');
  for(let j=0;j<11;j++)k.box(2.47+j*.27,1.42,3.49,.25,2.65,.12,'#8c9a88','metal');
  k.sign(['包 裹 交 寄'],4.02,2.99,3.53,2.78,.44,teal,'#d9d1af');
  k.sign(['营 业 时 间','8:00—17:30'],1.44,1.72,3.53,.78,.84,teal,'#ddd7bd');
  bicycle(k,-3.06,4.17);solid(-3.06,4.17,1.67,.37);
  for(let row=0;row<2;row++)for(let col=0;col<5;col++){
    const xx=-4.84+col*.58,yy=.45+row*.32;
    k.box(xx,yy,3.54,.55,.30,.13,'#819587','metal');
    k.box(xx,yy+.048,3.615,.34,.031,.025,'#4a564c');
  }
  const x=-4.75,z=5.17;
  for(const [y,r,h] of [[.11,.36,.22],[.76,.29,1.24],[1.36,.34,.11],[1.50,.30,.18]])
    k.piece('post',x,y,z,r,h,r,teal,'metal');
  k.piece('ball',x,1.61,z,.32,.15,.32,teal,'metal');
  k.box(x,1.27,z+.293,.34,.082,.025,'#353e36');
  k.sign(['邮 政'],x,.96,z+.30,.36,.21,'#dfc372',teal);solid(x,z,.72,.72);
  for(const [cx,cz,w,h] of [[3.5,3.98,.96,.62],[4.55,4.05,.86,.45],[3.55,3.96,.68,.38]])
    crate(k,cx,cx===3.55?.63:0,cz,w,h,.70);
  solid(4,4,2.15,.85);backWindows(k,11.6,6.8,2);
  for(const side of [-1,1])sideWindow(k,side,side*5.83,4.8,.2,2.5,1.44);
  drain(k,4.94,-3.52,6.52);
};

// Two hand-painted programmes, drawn as period two-ink illustrations at billboard scale.
function lobbyPoster(k:StreetKit,x:number,z:number,train:boolean){
  const paper=train?'#d6b688':'#c3c8b1',ink=train?'#834f41':'#476663';
  k.box(x,1.64,z,1.53,2.24,.15,iron,'metal');
  k.box(x,1.64,z+.085,1.40,2.10,.04,paper);
  k.piece('ball',x+.30,2.18,z+.13,.24,.24,.019,train?'#a6634c':'#e2cea0');
  if(train){
    k.box(x-.08,1.61,z+.13,.94,.29,.045,ink);k.box(x-.37,1.85,z+.13,.37,.29,.045,ink);
    k.box(x+.17,1.87,z+.13,.13,.32,.046,ink);
    for(const dx of [-.39,-.12,.19,.39])k.piece('ball',x+dx,1.43,z+.14,.103,.103,.021,iron);
  }else{
    for(const dx of [-.39,.39])k.box(x+dx,1.81,z+.13,.054,.70,.026,ink);
    k.box(x,1.64,z+.14,1.29,.07,.03,ink);
    for(const dx of [-.34,-.24,-.12,.12,.24,.34])
      k.rod([x+Math.sign(dx)*.39,2.12,z+.13],[x+dx*.42,1.68,z+.13],.013,ink);
  }
  k.sign([train?'夏日列车':'江岸来信','彩 色 故 事 片'],x,1.02,z+.13,1.27,.55,ink,paper);
}
const cinema:Shop=(k,solid)=>{
  k.box(0,2.68,-.75,13,5.36,9.6,brick,'brick');solid(0,-.75,13,9.6);
  const arch=new THREE.Shape();arch.moveTo(-6.57,0);arch.quadraticCurveTo(0,4.16,6.57,0);arch.lineTo(-6.57,0);
  k.mesh(new THREE.ExtrudeGeometry(arch,{depth:9.68,curveSegments:20,bevelEnabled:false}),0,5.37,-5.59,'metal','#7a8983');
  for(let j=0;j<8;j++){
    const z=-5.51+j*1.36;
    const pt=(i:number)=>{const t=i/12;return [-6.56+13.12*t,5.40+8.32*t*(1-t),z];};
    for(let i=0;i<12;i++)k.rod(pt(i),pt(i+1),.036,'#a0a79b');
  }
  k.box(0,2.85,4.28,13.25,5.70,.54,'#c6ad91','tile');solid(0,4.28,13.25,.54);
  for(const side of [-1,1]){
    for(let j=0;j<3;j++){
      const x=side*(6.06-j*.30),h=6.16+j*.45;k.box(x,h/2,4.46,.29,h,.59,brick,'tile');
    }
    doors(k,side*2.02,4.60,1.93,'#685e52');lobbyPoster(k,side*4.56,4.65,side===1);
    sideWindow(k,side,side*6.52,3.76,-3.1,1.72,.81);
  }
  k.box(0,3.26,5.39,9.4,.31,2.14,cream,'tile');
  board(k,'工 人 电 影 院',0,5.34,4.64,9.86,1.14,'#914c43','#d9c5a7');
  board(k,'晚场  19:30    今晚放映《江岸来信》',0,3.43,6.43,9.33,.39,'#e4d1aa','#765246');
  for(let j=0;j<16;j++)k.piece('ball',-4.29+j*.57,3.10,6.35,.052,.048,.052,'#e5cf95');
  for(const x of [-3.47,3.47])k.rod([x,4.54,4.62],[x,3.42,6.17],.042,iron);
  for(const side of [-1,1])for(let j=0;j<4;j++){
    const xx=side*(.46+j*.94);k.box(xx,4.33,4.58,.61,.42,.09,'#6c6356');
    for(let slat=0;slat<3;slat++)k.box(xx,4.19+slat*.135,4.65,.63,.043,.09,ochre);
  }
  k.sign(['售 票 处'],0,2.50,4.65,1.38,.40,'#e1cfa3','#805346');
  windowBand(k,0,1.64,4.65,1.42,.98,2,'#746b64');
  k.box(0,1.04,4.81,1.74,.13,.42,ochre,'tile');
  for(const x of [-4.1,4.1]){
    k.box(x,1.22,-5.59,1.61,2.44,.12,'#6c7061','metal');
    k.box(x,2.57,-5.84,1.97,.10,.71,steel,'metal');
  }
  drain(k,5.93,-5.63,5.35);
};
const canteen:Shop=(k,solid)=>{
  k.box(0,1.75,0,11.8,3.5,7.2,brick,'brick');solid(0,0,11.8,7.2);
  const roof=new THREE.Shape();roof.moveTo(-3.95,0);roof.lineTo(0,1.83);roof.lineTo(3.95,0);roof.closePath();
  const g=new THREE.ExtrudeGeometry(roof,{depth:12.26,bevelEnabled:false});g.rotateY(Math.PI/2);
  k.mesh(g,-6.13,3.50,0,'roofTile','#776c60');
  k.box(0,5.36,0,12.42,.12,.23,'#998677','roofTile');
  k.box(-4.47,3.63,-2.33,.82,7.26,.93,brick,'brick');
  k.box(-4.47,7.26,-2.33,1.00,.19,1.11,'#8a7564','brick');
  k.box(-4.47,7.37,-2.33,.63,.045,.76,'#524d47');
  k.box(0,.55,3.63,11.8,1.10,.12,'#a9bdb0','tile');
  board(k,'红 旗 职 工 食 堂',0,3.42,3.84,7.88,.84,'#914b3f','#d3c7a7');
  doors(k,-3.89,3.66,2.25,'#61705e');
  k.box(1.96,1.87,3.68,5.03,1.50,.12,'#4f594e');
  for(const x of [-.46,1.96,4.39])k.box(x,1.88,3.76,.08,1.55,.09,steel,'metal');
  k.box(1.96,1.10,3.92,5.37,.12,.60,'#bbb9a7','metal');
  for(let j=0;j<14;j++){
    const xx=-.50+j*.385,col=j%2?'#c3b892':'#8d9c8b';
    k.piece('box',xx,2.78,4.04,.388,.055,.87,col,'paint',0,.17);
    k.box(xx,2.63,4.45,.388,.17,.045,col);
  }
  for(const x of [.39,1.46,2.46]){
    for(let j=0;j<3;j++)k.piece('post',x,1.31+j*.205,3.87,.43,.19,.43,'#b69565');
    k.piece('ball',x,1.80,3.87,.44,.085,.44,'#b99b70');
  }
  k.sign(['今 日 供 应','馒头　花卷','稀饭　豆浆'],5.11,1.90,3.72,1.18,1.52,'#dfd8b8','#52645a');
  for(const side of [-1,1]){
    sideWindow(k,side,side*5.93,2.08,1.74,1.82,1.28);
    sideWindow(k,side,side*5.93,2.08,-1.43,1.82,1.28);
  }
  backWindows(k,11.8,7.2,1);k.box(3.7,2.66,-3.93,1.15,.49,.77,steel,'metal');
  k.box(3.7,3.65,-4.16,.36,1.74,.36,'#a5a59a','metal');
  for(const x of [-.84,1.34]){bench(k,x,0,4.88,1.78);solid(x,4.88,1.78,.52);}
};
const clinic:Shop=(k,solid)=>{
  k.box(.32,3.03,-.19,9.74,6.06,6.28,'#d1cec0','tile');solid(.32,-.19,9.74,6.28);
  feltRoof(k,.32,6.08,-.19,9.90,6.43);
  // A round terrazzo stair tower is joined to the corner of the ward.
  const x=-3.63,z=2.19,r=1.78;
  k.piece('post',x,3.37,z,r,6.74,r,'#c1d0c3','tile');solid(x,z,3.5,3.5);
  for(const y of [1.62,4.45]){
    k.piece('post',x,y,z,r+.015,1.19,r+.015,'#668888','glass');
    for(let j=0;j<12;j++){
      const a=j*Math.PI/6;k.box(x+r*Math.sin(a),y,z+r*Math.cos(a),.07,1.23,.08,'#c2c5b9','metal',a);
    }
  }
  k.piece('post',x,6.72,z,1.91,.23,1.91,'#8baba0','tile');
  k.box(.40,3.12,3.60,4.51,.21,1.52,'#a5c3b5','tile');
  board(k,'槐树里卫生所',.48,3.51,3.99,4.10,.72,'#495f56','#d6d9c9');
  doors(k,.38,3.03,1.91,teal);
  windowBand(k,3.64,1.66,3.04,2.39,1.47,3,'#617b7a');
  for(const xx of [-.8,1.48,3.77])windowBand(k,xx,4.88,3.02,1.79,1.44,2,'#68878b');
  k.box(-3.63,5.77,3.99,1.02,1.05,.16,'#e3dfcf','tile');
  k.box(-3.63,5.77,4.10,.66,.22,.09,'#ab5247');k.box(-3.63,5.77,4.10,.22,.67,.09,'#ab5247');
  k.box(2.56,.38,3.00,5.23,.75,.13,'#8da99a','tile');
  k.sign(['内 科','儿 科','换 药'],1.72,1.75,3.08,.52,1.17,teal,'#e2dac6');
  for(const xx of [-1.50,2.36])k.rod([xx,2.72,3.01],[xx,3.00,4.23],.036,steel);
  bench(k,3.56,0,3.78,2.34);solid(3.56,3.78,2.34,.53);
  sideWindow(k,1,5.22,4.86,-.58,2.91,1.39);backWindows(k,9,6.68,2);
  drain(k,4.48,-3.45,6.06);
};
const watchmaker:Shop=(k,solid)=>{
  k.box(0,1.76,0,7.1,3.52,5.6,'#c2b8a0','paint');solid(0,0,7.10,5.60);
  feltRoof(k,0,3.54,0,7.27,5.73);
  k.box(-2.58,2.49,2.55,1.64,4.98,.66,teal,'tile');
  clockFace(k,-2.58,4.04,2.96,.63,17);
  board(k,'永安钟表修理',.75,3.05,2.91,5.31,.70,'#e0d6b8','#655347');
  doors(k,2.55,2.86,1.29,'#785e49');
  k.box(-.21,1.50,2.90,3.65,1.87,.16,'#5b564b');
  for(let j=0;j<4;j++)clockFace(k,-1.49+j*.86,1.82+(j%2)*.16,3.005,.28+(j%2)*.055,7+10*j);
  k.box(-.21,.72,3.10,3.73,.18,.50,'#866c50');
  for(const xx of [-1.95,-.19,1.56])k.box(xx,1.5,3.28,.064,1.71,.065,ochre,'metal');
  k.box(-.19,1.53,3.27,3.54,1.61,.023,'#afc2b8','pane');
  for(let j=0;j<12;j++){
    const xx=-2.40+j*.413,col=j%2?'#c8baa0':'#8e5649';
    k.piece('box',xx,2.66,3.42,.416,.062,1.25,col,'paint',0,.19);
    k.box(xx,2.46,4.02,.416,.21,.045,col);
  }
  for(const xx of [-2.44,2.12])k.rod([xx,2.08,2.90],[xx,2.55,3.95],.035,iron);
  backWindows(k,7.10,5.60,1);sideWindow(k,1,3.59,1.71,-1.15,1.35,1.16);
  k.box(1.72,4.09,-1.29,1.87,.94,1.32,'#a89c85');
  k.piece('box',1.72,4.61,-1.29,2.09,.095,1.56,steel,'metal',0,.09);
  drain(k,-2.83,-2.93,3.55);
};

export const westShops=[
  {name:'槐荫路邮政支局',x:-54,z:-8,yaw:Math.PI/2,build:postOffice},
  {name:'工人电影院',x:131,z:-69,yaw:Math.PI/2,build:cinema},
  {name:'红旗职工食堂',x:-54,z:-50,yaw:Math.PI/2,build:canteen},
  {name:'槐树里卫生所',x:-34,z:-44,yaw:-Math.PI/2,build:clinic},
  {name:'永安钟表修理铺',x:-35,z:-10,yaw:-Math.PI/2,build:watchmaker},
];

export function addWestLane(scene:THREE.Scene,yard:StreetKit,atlas:StreetKit['atlas'],surfaces:StreetKit['surfaces'],obstacle:Solid){
  yard.box(-50,-.30,-29,51,.52,77,'#a5a395','asphalt');
  yard.box(-44,-.024,-30,5.4,.036,68,'#898c81','asphalt');
  yard.box(-23,-.022,-24.4,44,.036,3.1,'#909185','asphalt');
  streetSignPost(yard,-29.2,-20.8,0,'← 灯花西街','邮局 · 卫生所 · 食堂','#24557a',obstacle);
  for(const [x,z,size] of [[-50,-18,1.65],[-64,-41.6,1.58],[-39,-58,1.72],[-37,-30,1.77],[-53,4,1.67]]){
    tree(yard,x,z,size,Math.abs(z));obstacle(x,z,size*1.60,size*1.10);
  }
  for(const z of [-13,-37,-61]){
    const x=-47.27;
    yard.piece('post',x,2.27,z,.070,4.54,.070,'#788579','metal');
    yard.rod([x,4.23,z],[x+.65,4.49,z],.050,steel);
    yard.piece('ball',x+.68,4.49,z,.30,.12,.18,'#cfcaba','metal');
    yard.piece('ball',x+.70,4.41,z,.23,.080,.13,'#e0d5b9');obstacle(x,z,.16,.16);
    yard.box(-41.06,.009,z,.43,.024,.67,'#6c7066','metal');
    for(let i=0;i<5;i++)yard.box(-41.06,.025,z-.24+i*.12,.35,.014,.041,'#474e46');
  }
  return westShops.map(lot=>{
    const k=new StreetKit(scene,lot.name,atlas,surfaces);k.group.position.set(lot.x,0,lot.z);k.group.rotation.y=lot.yaw;
    const solid:Solid=(x,z,w,d)=>obstacle(lot.x+Math.sin(lot.yaw)*z,lot.z-Math.sin(lot.yaw)*x,d,w);
    const apron=lot.build===cinema?14.7:lot.build===watchmaker?8.8:12.6;
    k.box(0,-.008,3,apron,.062,6,'#b8b3a4','paving');
    lot.build(k,solid);return k.finish();
  });
}
