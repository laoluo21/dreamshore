import * as THREE from 'three';
import {StreetKit, feltRoof, rail, windowBand, tree, steel, type Finish} from './courtyard-kit.ts';
import {streetSignPost} from './courtyard-streetscape.ts';
import {backWindows, sideWindow, plant, bench} from './courtyard-civic-buildings.ts';
import {canopy, gableEnd} from './courtyard-housing.ts';
import {bicycle} from './courtyard-buildings.ts';
import {SignAtlas} from './millennium-kit.ts';

type Solid=(x:number,z:number,w:number,d:number)=>void;
type Model=(k:StreetKit,solid:Solid)=>void;
const cream='#d5c9ac',iron='#56665e',jade='#638e80',red='#995b50',ochre='#ba936d',ink='#374f60';

function door(k:StreetKit,x:number,z:number,w=1.15,color=iron){
  k.box(x,1.13,z,w,2.26,.12,color);
  k.box(x,1.51,z+.079,w*.75,1.12,.05,'#6e8582','glass');
  k.box(x+w*.30,1.01,z+.13,.04,.24,.07,cream,'metal');
}
function board(k:StreetKit,name:string,x:number,y:number,z:number,w:number,h:number,bg:string,letters=cream){
  k.box(x,y,z,w+.13,h+.12,.17,bg,'metal');
  k.sign([name],x,y,z+.094,w,h,letters,bg);
}
function block(k:StreetKit,solid:Solid,x:number,z:number,w:number,d:number,h:number,col:string,finish:Finish='brick'){
  k.box(x,h/2,z,w,h,d,col,finish);solid(x,z,w,d);
}
function gable(k:StreetKit,x:number,y:number,z:number,w:number,d:number,rise:number,col:string){
  k.piece(gableEnd(),x,y,z,w,rise,d,col,'brick');
  for(const s of [-1,1])k.piece('box',x,y+rise/2,z+s*d/4,w+.36,.13,Math.hypot(d/2,rise)+.26,col,'roofTile',0,s*Math.atan2(rise,d/2));
  k.box(x,y+rise+.07,z,w+.44,.15,.19,col);
}
function drum(k:StreetKit,x:number,y:number,z:number,r:number,h:number,col:string){
  k.piece('post',x,y,z,r,h,r,col,'metal');
  for(const dy of [-.46,.46])k.piece('post',x,y+dy*h,z,r+.035,.06,r+.035,steel,'metal');
}

// A low workshop opens sideways under a steel truss. The hanging wheels remain hollow.
const cycles:Model=(k,solid)=>{
  block(k,solid,-1.55,0,5.9,5.2,3.68,'#b78e73');gable(k,-1.55,3.68,0,6,5.3,1.22,'#82766a');
  door(k,-3.25,2.63);windowBand(k,-.65,1.58,2.65,2.78,1.26,3);
  board(k,'永久车行 · 修配',-1.5,3.10,2.72,5.50,.72,iron);
  k.piece('box',3.04,3.39,.22,3.53,.16,5.79,'#79928c','metal',0,.1);
  for(const z of [-2.38,2.78]){
    k.rod([4.65,.04,z],[4.65,3.37-z*.1,z],.065,iron);solid(4.65,z,.16,.16);
    k.rod([4.65,2.29,z],[3.66,3.32-z*.1,z],.054,iron);
  }
  k.box(2.85,.88,-1.93,2.46,.13,.82,'#987759');
  for(const x of [1.84,3.88])k.box(x,.43,-1.94,.15,.86,.65,iron);
  solid(2.86,-1.94,2.46,.82);
  k.box(2.97,1.09,-1.87,.56,.28,.32,'#657873','metal');
  // A floor pump next to the repair bench, with its hose hooked over the handle.
  k.rod([4.04,.06,1.46],[4.04,.98,1.46],.067,red);
  k.box(4.04,.06,1.46,.52,.10,.27,iron);k.box(4.04,1.03,1.46,.46,.08,.09,iron);
  k.rod([4.07,.16,1.46],[4.31,.83,1.46],.024,iron);solid(4.04,1.46,.55,.29);
  const tyre=new THREE.TorusGeometry(.38,.055,6,24);
  for(const x of [2.08,3.23,4.29]){
    k.piece(tyre,x,2.57,2.55,1,1,1,'#454949');k.rod([x,2.94,2.55],[x,3.1,2.55],.018,iron);
  }
  for(const z of [-1.17,.74]){bicycle(k,3.1,z);solid(3.1,z,1.65,.4);}
  sideWindow(k,-1,-4.53,1.93,-.27,1.55,1.28);k.box(-1.55,1.64,-2.64,2.99,1.15,.10,iron,'glass');
  drum(k,.82,.47,-3.15,.40,.90,'#8f725a');solid(.82,-3.15,.82,.82);
};

const tailor:Model=(k,solid)=>{
  block(k,solid,0,0,7.9,5.35,6.08,'#c9b298','tile');feltRoof(k,0,6.09,0,8.10,5.59);
  door(k,2.62,2.71,1.36,'#845f50');
  // Fabric bolts of different lengths sit behind a thin shop window.
  k.box(-1.14,1.34,2.71,4.78,2.15,.17,'#726151');
  for(let i=0;i<10;i++){
    const h=1.12+(i%4)*.15;
    k.piece('post',-3.15+i*.45,.38+h/2,2.92,.18,h,.18,[jade,red,ochre,'#74849b',cream][i%5]);
    k.piece('post',-3.15+i*.45,.40+h,2.92,.078,.035,.078,'#a38463');
  }
  k.box(-1.14,1.39,3.17,4.72,2.07,.03,'#a0b8ad','pane');k.box(-1.14,1.39,3.19,.055,2.06,.06,steel);
  board(k,'春燕裁缝铺',-.4,3.04,2.81,6.65,.68,red);canopy(k,'canvas',-.43,2.66,3.01,6.8,'#ae7970',1);
  windowBand(k,-.27,4.98,2.72,5.76,1.33,6,'#729297');k.box(-.27,4.2,3.07,6.13,.18,.87,cream);rail(k,-.27,4.29,3.46,6.0);
  // Rolled fabric, a cast-iron treadle machine and its drive wheel share the upper window.
  k.box(-1.20,4.45,3.13,1.17,.095,.44,'#9f7f60');
  k.box(-1.58,4.70,3.12,.14,.43,.22,iron);k.box(-1.26,4.89,3.12,.73,.15,.19,iron);
  k.rod([-.95,4.86,3.12],[-.95,4.53,3.12],.026,steel);
  k.piece(new THREE.TorusGeometry(.15,.027,5,14),-1.52,4.84,3.26,1,1,1,iron,'metal');
  // The rooftop sewing room has a north-facing glass lean-to.
  k.box(-1.45,6.91,-.87,3.67,1.62,2.72,cream,'tile');windowBand(k,-1.45,7.04,.52,3.29,.97,5);
  k.piece('box',-1.45,7.82,-.82,4.05,.13,3.06,jade,'metal',0,.12);
  backWindows(k,7.9,5.35,2);for(const s of [-1,1])sideWindow(k,s,s*3.98,4.84,-.58,1.53,1.21);
};

const tofu:Model=(k,solid)=>{
  block(k,solid,0,0,8.5,5.20,3.55,'#d2c6a6','tile');gable(k,0,3.55,0,8.58,5.35,1.15,'#81796b');
  door(k,2.98,2.64);windowBand(k,-1.21,1.97,2.65,4.86,1.56,5,'#728c80');
  board(k,'石磨豆腐坊',-.54,3.05,2.69,5.80,.66,'#a77f59');
  k.box(-1.15,.68,3.18,4.7,1.36,1.04,jade,'tile');solid(-1.15,3.18,4.7,1.04);
  // Two rough granite millstones and a wooden feed hopper stand at the service end.
  k.piece('post',-4.54,.36,2.97,.63,.72,.63,'#aaa08c','paving');
  k.piece('post',-4.54,.82,2.97,.58,.21,.58,'#8f9086','paving');
  k.piece('post',-4.54,1.0,2.97,.55,.17,.55,'#aaad9c','paving');
  k.rod([-4.85,1.09,2.97],[-5.43,1.20,2.97],.048,ochre);
  k.piece(new THREE.CylinderGeometry(.28,.12,.31,4),-4.47,1.24,2.91,1,1,1,'#9c7955');
  solid(-4.65,2.97,1.53,1.28);
  for(const x of [-2.53,-1.08,.34]){
    k.box(x,1.42,3.22,1.23,.10,.78,'#ab875e');
    for(const dx of [-.36,0,.36])for(const dz of [-.17,.17])k.box(x+dx,1.54,3.22+dz,.33,.16,.30,'#e4d9b4');
  }
  block(k,solid,-2.68,-3.03,2.75,1.68,2.47,'#a78b72');k.box(-2.68,2.53,-3.07,3.04,.13,1.89,'#888d81','metal');
  k.piece('post',-2.41,4.31,-3.14,.26,4.05,.26,'#a77c67','brick');k.piece('post',-2.41,6.38,-3.14,.33,.17,.33,'#847060');
  for(const s of [-1,1])sideWindow(k,s,s*4.28,1.84,.02,1.63,1.18);
  drum(k,2.02,.47,-3.21,.56,.88,steel);solid(2.02,-3.21,1.16,1.16);
  k.box(1.47,2.16,-2.65,2.1,.96,.10,iron,'glass');
};

const press:Model=(k,solid)=>{
  block(k,solid,0,0,11.4,6.4,4.02,'#ab7964');
  // Three sawteeth have a steep glazed face and a long opaque roof slope.
  for(let bay=0;bay<3;bay++){
    const z=-3.2+(bay+.5)*6.4/3,span=6.4/3;
    const s=new THREE.Shape();s.moveTo(-span/2,0);s.lineTo(-span/2,1.35);s.lineTo(span/2,0);s.closePath();
    const g=new THREE.ExtrudeGeometry(s,{depth:11.4,bevelEnabled:false}).rotateY(Math.PI/2).translate(-5.7,0,0);
    k.mesh(g,0,4.02,z,'brick','#a5826c');
    k.piece('box',0,4.77,z,11.66,.12,Math.hypot(span,1.35)+.10,'#81928b','metal',0,-Math.atan2(1.35,span));
    windowBand(k,0,4.62,z+span/2+.04,10.93,.92,12,'#73898c');
  }
  board(k,'东风印刷厂',-2.89,3.40,3.31,4.76,.77,red);
  door(k,-4.26,3.24);windowBand(k,-1.68,1.72,3.25,3.09,1.43,4);
  k.box(3.04,1.53,3.27,3.68,3.07,.15,'#88998d','metal');
  for(let j=0;j<14;j++)k.box(3.04,.22+j*.21,3.36,3.61,.039,.03,'#697c73','metal');
  for(const x of [1.91,3.58]){k.box(x,.14,4.05,1.48,.24,1.03,ochre);solid(x,4.05,1.48,1.03);
    for(let j=0;j<5;j++)k.box(x,.31+j*.095,4.04,1.33,.084,.92,j%2?cream:'#ccbfa6');}
  // Bundles ready for collection are tied in two directions, below the despatch notice.
  for(const x of [1.91,3.58]){
    k.box(x,.74,4.04,.043,.035,.94,'#95714e');k.box(x,.74,4.04,1.35,.037,.043,'#95714e');
    k.box(x,.49,4.51,.043,.49,.027,'#95714e');
  }
  k.sign(['承印表格 · 票据','排版　胶印　装订'],.02,1.97,3.28,.89,1.03,red,cream);
  backWindows(k,11.4,6.4,1);for(const s of [-1,1])sideWindow(k,s,s*5.73,2.11,-.2,3.66,1.31);
};

const grain:Model=(k,solid)=>{
  block(k,solid,-1.38,.36,7.85,4.86,3.66,'#b59776');gable(k,-1.38,3.66,.36,8.0,4.94,.88,'#9b7864');
  board(k,'丰收粮站',-1.48,3.16,2.87,6.17,.69,iron);door(k,-.23,2.84,1.72);
  windowBand(k,-3.48,1.65,2.85,2.31,1.22,3,'#698079');
  for(const [x,z,h] of [[3.95,-1.21,6.09],[3.95,1.56,5.36]]){
    k.piece('post',x,h/2,z,1.28,h,1.28,'#b2ad93','paving');solid(x,z,2.56,2.56);
    const cap=new THREE.ConeGeometry(1.40,.84,16);k.mesh(cap,x,h+.41,z,'metal','#748579');
    for(let y=.55;y<h;y+=1.22)k.piece('post',x,y,z,1.32,.066,1.32,steel,'metal');
    for(const dx of [-.24,.24])k.rod([x+dx,.24,z+1.29],[x+dx,h+.19,z+1.29],.03,iron);
    for(let y=.4;y<h;y+=.45)k.rod([x-.24,y,z+1.29],[x+.24,y,z+1.29],.028,iron);
  }
  // Platform scale, upright beam and sliding poise by the delivery sacks.
  k.box(1.18,.10,3.65,1.31,.20,.98,iron,'metal');
  k.rod([.70,.19,3.32],[.70,1.39,3.32],.069,iron);
  k.box(1.16,1.42,3.32,1.17,.10,.13,iron);k.box(1.48,1.44,3.32,.19,.27,.20,'#a99570','metal');
  solid(1.18,3.65,1.31,.98);
  for(const x of [-3.25,-2.35,-1.46])for(let j=0;j<2;j++)k.piece('ball',x,.26+j*.36,3.51,.52,.25,.39,'#baab83');
  solid(-2.34,3.51,2.83,.8);sideWindow(k,-1,-5.34,1.83,.23,2.12,1.18);
  k.box(-1.32,1.73,-2.13,2.91,1.20,.10,iron,'glass');
};

const video:Model=(k,solid)=>{
  block(k,solid,0,0,8.84,6.08,5.04,'#beb6a5','tile');feltRoof(k,0,5.06,0,9.06,6.3);
  // An oversized cassette forms the marquee: open reel hubs, label and tape window.
  k.box(0,4.68,3.26,8.49,2.36,.56,'#535e66');k.box(0,4.89,3.56,7.75,1.60,.06,'#c4c2aa');
  const hub=new THREE.TorusGeometry(.49,.10,8,32);
  for(const x of [-2.75,2.75]){
    k.piece(hub,x,4.93,3.62,1,1,1,'#515d65','metal');
    for(let j=0;j<6;j++){const a=j*Math.PI/3;k.box(x+.33*Math.cos(a),4.93+.33*Math.sin(a),3.64,.14,.14,.065,'#697673');}
  }
  board(k,'海燕录像厅',0,4.98,3.62,3.57,.76,ink);
  canopy(k,'slab',0,3.31,3.20,8.97,cream,1.46);door(k,0,3.08,1.60);
  for(const [x,bg,title] of [[-2.63,'#486c76','星河夜航'],[2.62,'#976252','南方来信']] as const){
    k.box(x,1.65,3.13,1.90,2.34,.14,cream);k.box(x,1.65,3.22,1.73,2.17,.05,bg);
    k.piece('ball',x-.36,2.13,3.27,.38,.38,.025,'#d0ae79');
    for(let j=0;j<5;j++)k.box(x-.61+j*.31,1.51,3.28,.25,.38+(j%3)*.21,.03,ink);
    k.sign([title],x,.97,3.30,1.54,.46,cream,bg);
  }
  k.box(-2.02,5.65,-1.22,2.57,1.12,1.65,'#9aa097','metal');
  for(let j=0;j<7;j++)k.box(-3+j*.31,5.68,-2.07,.12,.76,.07,iron);
  backWindows(k,8.84,6.08,1);for(const s of [-1,1])sideWindow(k,s,s*4.46,3.69,-.63,2.08,.65);
};

const tableTennis:Model=(k,solid)=>{
  const w=10.9,d=7.6,h=3.22;
  // The deep arched portico is open at ground level; a table is visible under the roof.
  block(k,solid,0,-1.03,w,5.54,h,'#b3b49d','tile');
  const arch=new THREE.Shape();arch.moveTo(-d/2,0);arch.quadraticCurveTo(0,4.32,d/2,0);arch.lineTo(d/2,-.13);
  arch.quadraticCurveTo(0,4.06,-d/2,-.13);arch.closePath();
  const shell=new THREE.ExtrudeGeometry(arch,{depth:w+.34,bevelEnabled:false,curveSegments:14}).rotateY(Math.PI/2).translate(-(w+.34)/2,0,0);
  k.mesh(shell,0,h,0,'metal','#79958b');
  for(const side of [-1,1]){
    const xx=side*w/2;k.box(xx,h/2,2.74,.21,h,2.12,cream,'tile');solid(xx,2.74,.21,2.12);
    const end=new THREE.Shape();end.moveTo(-d/2,0);end.quadraticCurveTo(0,4.28,d/2,0);end.closePath();
    k.mesh(new THREE.ExtrudeGeometry(end,{depth:.12,bevelEnabled:false,curveSegments:14}).rotateY(Math.PI/2),xx-.06,h,0,'tile',cream);
    sideWindow(k,side,xx+side*.1,3.67,0,3.43,.77);
  }
  board(k,'职工乒乓球馆',0,3.26,3.73,7.15,.68,iron);
  door(k,2.63,1.78,1.52);windowBand(k,-1.36,1.78,1.79,4.28,1.41,5);
  const x=-1.56,z=3.04;k.box(x,.84,z,2.74,.11,1.52,'#527b76');solid(x,z,2.74,1.52);
  for(const dx of [-1.02,1.02])for(const dz of [-.58,.58])k.box(x+dx,.4,z+dz,.09,.8,.09,iron,'metal');
  k.box(x,1.01,z,.032,.24,1.59,'#c6cfbc');k.box(x,.902,z,2.69,.014,.022,cream);
  k.box(-1.96,.945,3.43,.16,.048,.16,red);
  k.rod([-2.02,.95,3.42],[-2.19,.95,3.35],.029,ochre);
  k.piece('ball',-1.65,.95,3.38,.039,.039,.039,'#e4d8b7');
  k.sign(['乒乓友谊赛','周日　下午两点'],4.10,1.76,1.82,1.04,1.18,red,cream);
  backWindows(k,w,d,1);
};

const nursery:Model=(k,solid)=>{
  for(const side of [-1,1]){
    const x=side*3.25,h=side<0?3.26:4.44;
    block(k,solid,x,-.25,4.77,5.60,h,side<0?'#c4a57d':'#b2bda1','paint');
    gable(k,x,h,-.25,4.85,5.71,1.29,side<0?'#ab7563':'#7d9286');
    windowBand(k,x,1.81,2.60,3.29,1.45,4,'#819fa3');sideWindow(k,side,x+side*2.42,1.76,-.2,2.28,1.22);
    k.box(x,1.78,-3.10,2.87,1.19,.09,'#799499','glass');
  }
  block(k,solid,0,-.27,1.76,4.57,2.81,cream,'tile');door(k,0,2.05);
  board(k,'小燕子托儿所',0,3.08,2.65,3.62,.71,red);
  // Painted pickets and a child-sized slide leave the middle entrance clear.
  for(const x of [-4,4]){
    k.box(x,.45,4.73,3.15,.10,.10,cream);
    for(let j=0;j<9;j++)k.box(x-1.47+j*.37,.47,4.73,.17,.84+.09*Math.cos(j*.85),.11,[jade,ochre,red,cream][j%4]);
    solid(x,4.73,3.18,.15);
  }
  for(const dx of [-.38,.38]){k.rod([-3.55+dx,0,3],[-3.55+dx,1.14,3.58],.037,iron);}
  for(let i=1;i<4;i++)k.rod([-3.93,i*.27,3+i*.14],[-3.17,i*.27,3+i*.14],.031,steel);
  for(let j=0;j<6;j++){
    const x=1.75+j*.51;
    k.box(x,.73,2.61,.36,.36,.05,[jade,red,ochre][j%3]);
    k.piece('ball',x+.12,1.02+(j%2)*.12,2.64,.17,.17,.031,[ochre,jade,red][j%3]);
  }
  k.box(-3.55,1.10,3.63,.82,.09,.45,ochre);
  k.piece('box',-3.55,.64,4.10,.72,.09,1.47,'#aa7564','metal',0,.77);solid(-3.55,3.84,.83,1.79);
};

const broadcast:Model=(k,solid)=>{
  block(k,solid,-1.2,-.20,5.60,5.95,6.36,'#ccba9d','tile');feltRoof(k,-1.2,6.39,-.2,5.81,6.12);
  k.piece('post',2.0,1.85,.47,2.55,3.7,2.38,jade,'tile');solid(2,.47,4.8,4.45);
  k.piece('post',2,3.75,.47,2.69,.23,2.52,cream);
  for(let j=-2;j<=2;j++){
    const a=j*.43,s=Math.sin(a),c=Math.cos(a),xx=2+2.56*s,zz=.47+2.40*c;
    k.box(xx,2.04,zz,1.10,1.05,.09,'#718d90','glass',a);
    k.box(xx+.53*c,2.04,zz-.53*s,.048,1.12,.14,cream,'metal',a);
    for(const y of [1.48,2.28,2.59])k.box(xx+.047*s,y,zz+.047*c,1.14,.053,.14,cream,'metal',a);
  }
  door(k,-2.32,2.83);windowBand(k,-1.28,4.94,2.83,4.66,1.42,5);
  board(k,'槐荫广播站',-1.18,3.26,2.85,5.10,.69,ink);
  for(const s of [-1,1])sideWindow(k,s,-1.20+s*2.84,4.89,-.31,1.82,1.23);
  k.box(-1.16,4.65,-3.22,3.0,1.28,.09,ink,'glass');
  canopy(k,'slab',-2.32,2.51,2.83,2.09,cream,.80);
  k.sign(['节目预告','晨曲　06:30','点歌台　18:00'],-.87,1.62,2.84,1.12,1.02,iron,cream);
  const mastY=6.56;
  for(let j=0;j<3;j++){
    const a=j*Math.PI*2/3,b=a+Math.PI*2/3;
    const leg=(angle:number,t:number)=>[-1.19+Math.cos(angle)*(.93-.79*t),mastY+t*4.93,-.44+Math.sin(angle)*(.93-.79*t)];
    k.rod(leg(a,0),leg(a,1),.044,red);
    for(let i=0;i<4;i++){k.rod(leg(a,i/4),leg(b,(i+1)/4),.024,iron);k.rod(leg(a,i/4),leg(b,i/4),.028,iron);}
  }
  k.rod([-1.19,11.4,-.44],[-1.19,12.38,-.44],.029,steel);
  for(const s of [-1,1]){
    const horn=new THREE.CylinderGeometry(.30,.09,.59,12,1,true).rotateZ(-s*Math.PI/2);
    const speaker=k.mesh(horn,-1.19+s*.32,10.74,-.44,'metal','#9b9a88');speaker.material.side=THREE.DoubleSide;
  }
};

const pigeonHouse:Model=(k,solid)=>{
  block(k,solid,0,0,8.84,5.67,8.02,'#b38a72');feltRoof(k,0,8.05,0,9.09,5.91);
  for(let f=0;f<3;f++){
    const y=.09+f*2.65;
    for(const x of [-2.82,0,2.82]){
      if(f===0&&x===0)door(k,x,2.88);else windowBand(k,x,y+1.48,2.88,1.90,1.35,3,'#7d9291');
      if(f && x!==0){k.box(x,y+.14,3.31,2.38,.15,1.03,cream);rail(k,x,y+.21,3.78,2.30);}
    }
    for(const s of [-1,1])sideWindow(k,s,s*4.46,y+1.46,-.58,1.74,1.20);
  }
  backWindows(k,8.84,5.67,3);board(k,'信鸽里二舍',0,2.44,2.95,1.9,.38,iron);
  const x=-1.65,y=8.22;
  k.box(x,y+.66,-.74,3.60,1.32,1.77,'#9e8568');
  for(let i=0;i<7;i++){
    const xx=x-1.46+i*.49;k.box(xx,y+.79,.18,.34,.42,.045,'#4f5147');k.box(xx,y+.46,.35,.45,.08,.41,ochre);
  }
  k.piece('box',x,y+1.40,-.72,4.06,.12,2.12,'#80948c','metal',0,.14);
  for(let j=0;j<5;j++){
    const xx=x-1.35+j*.63,zz=j%2?.57:-.20,yy=j%2?y+.61:y+1.60;
    k.piece('ball',xx,yy,zz,.12,.108,.20,j%2?cream:'#89928b');
    k.piece('ball',xx,yy+.105,zz+.13,.075,.079,.076,'#79877e');k.box(xx,yy+.09,zz+.211,.047,.035,.071,ochre);
  }
  for(const xx of [2.38,3.52])k.rod([xx,8.26,1.71],[xx,9.76,1.71],.03,iron);
  k.rod([2.11,9.77,1.71],[3.80,9.77,1.71],.048,ochre);
  const ladderX=-3.5;
  for(const dx of [-.24,.24])k.rod([ladderX+dx,.33,-3.04],[ladderX+dx,8.67,-3.04],.036,iron);
  for(let yy=.55;yy<8.6;yy+=.41)k.rod([ladderX-.24,yy,-3.04],[ladderX+.24,yy,-3.04],.034,iron);
  canopy(k,'tin',-2.83,5.23,2.98,2.42,'#859889');plant(k,2.7,5.62,3.39,.56);
};

export const dongfengLots=[
  {name:'永久车行',x:-150,z:-35,side:-1,build:cycles},
  {name:'春燕裁缝铺',x:40.5,z:-163,side:1,build:tailor},
  {name:'石磨豆腐坊',x:-137,z:-34,side:1,build:tofu},
  {name:'丰收粮站',x:74,z:-66,side:1,build:grain},
  {name:'槐荫广播站',x:75,z:-87,side:1,build:broadcast},
  {name:'海燕录像厅',x:74,z:-39,side:1,build:video},
  {name:'职工乒乓球馆',x:37,z:65,side:-1,build:tableTennis},
  {name:'东风印刷厂',x:96,z:-46,side:-1,build:press},
  {name:'小燕子托儿所',x:-12,z:64,side:1,build:nursery},
  {name:'信鸽里二舍',x:96,z:-87,side:-1,build:pigeonHouse}
];

export function addDongfeng(scene:THREE.Scene,yard:StreetKit,surfaces:StreetKit['surfaces'],obstacle:Solid){
  const atlas=new SignAtlas(scene.userData.appleMobile?.25:.5);
  yard.box(85,-.32,-45,56,.53,121,'#b1ad9c','asphalt');
  yard.box(85,-.019,-46,5.1,.046,98,'#929387','asphalt');
  for(const z of [-25.6,-54.3])yard.box(72,-.014,z,26,.04,3.16,'#9b9b8b','asphalt');
  yard.box(83.5,-.007,13.4,35,.054,3.1,'#a9a690','paving');
  for(const [x,z] of [[61,-29.0],[82,-57.2]]){
    streetSignPost(yard,x,z,0,'东风里 →','供销超市 · 广播站 · 印刷厂','#2c5c55',obstacle);
  }
  for(const [x,z] of [[67,-7],[90,-15],[79,-49],[90,-56],[80,-77],[104,-78],[104,-13],[70,-55.9]]){
    tree(yard,x,z,1.61,Math.abs(z));obstacle(x,z,2.58,1.78);
  }
  // Patched gutters flank the walking spine. Leave level breaks opposite every door.
  for(const side of [-1,1]){
    const x=85+side*2.72;
    for(let z=-92;z<1;z+=2){
      if(dongfengLots.some(lot=>lot.side===-side && Math.abs(lot.z-z)<2.2) || [-25.6,-54.3].some(c=>Math.abs(c-z)<2.3))continue;
      yard.box(x,.016,z,.19,.069,1.94,'#aaa592','paving');
    }
    for(const z of [-11,-34,-61,-79]){
      yard.box(x-side*.31,.015,z,.41,.027,.66,iron,'metal');
      for(let j=0;j<5;j++)yard.box(x-side*.31,.033,z-.25+j*.12,.32,.018,.041,'#858878','metal');
    }
  }
  for(const z of [-15,-37,-73]){
    bench(yard,88.48,.02,z,2.11);obstacle(88.48,z,2.11,.62);
    yard.piece('post',88.7,1.97,z-1.09,.078,3.94,.078,iron,'metal');
    yard.piece('ball',88.7,4.13,z-1.09,.24,.28,.24,cream);obstacle(88.7,z-1.09,.18,.18);
  }
  return dongfengLots.map(({name,x,z,side,build})=>{
    const k=new StreetKit(scene,name,atlas,surfaces);k.group.position.set(x,0,z);k.group.rotation.y=side*Math.PI/2;
    const solid:Solid=(lx,lz,w,d)=>obstacle(x+side*lz,z-side*lx,d,w);
    const lane=x< -100?(side>0?-119:-160):z< -145?47:z>15?(x<0?-6:31):85;
    yard.box((x+lane)/2,-.002,z,Math.abs(lane-x),.043,2.92,'#b4b1a1','paving');
    build(k,solid);return k.finish();
  });
}
