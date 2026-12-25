import * as THREE from 'three';
import {SignAtlas} from './millennium-kit.ts';
import {StreetKit,tree} from './courtyard-kit.ts';
import {bench,plant} from './courtyard-civic-buildings.ts';
import {bicycle} from './courtyard-buildings.ts';
import {clothesline} from './courtyard-housing.ts';
import {aerial,blocksFootprint,drain,drying,parapet,Residence,roofDoor,solar,storey,tank,type Footprint,type GroundBlock,type ApartmentParts} from './courtyard-apartments.ts';

const stone='#b7b29e',iron='#65746e',ash='#929386';
type Home=Residence;
type Lot={name:string;x:number;z:number;front:1|-1;style:Residence['style'];build:(home:Home)=>void};

function numberPlate(k:StreetKit,n:number,x:number,y:number,z:number,yaw=0){
  k.box(x,y,z,1.18,1.53,.13,'#d2cbbb','paint',yaw);
  k.sign(['梧桐北里',String(n).padStart(2,'0')+' 栋'],x+Math.sin(yaw)*.076,y,z+Math.cos(yaw)*.076,1.11,1.44,'#eee8c9','#426b72',yaw);
}

function brickUnits(h:Home){
  const k=h.k;
  for(const [i,[x,z,floors]] of [[-7.4,-.78,7],[0,0,8],[7.4,.78,7]].entries()){
    const top=h.rect(x,z,7.4,8.7,floors,[i===1?'GSG':'BSW',i===2?'KWK':'','KWW',i===0?'WKK':'']);
    parapet(k,x,top+.12,z,7.30,8.58);
    drain(k,x-3.32,z+4.43,top);
    for(let floor=1;floor<floors;floor++){
      const y=floor*storey;
      k.box(x,y-.10,z+4.47,2.39,.22,.29,'#aa8069','brick');
      for(const side of [-1,1])k.box(x+side*1.05,y+.05,z+4.46,.19,.32,.27,'#a27c66','brick');
    }
    for(const dx of [-2.96,2.96]){
      k.box(x+dx,top+.57,z-2.63,.62,.98,.67,'#947460','brick');
      k.box(x+dx,top+1.10,z-2.63,.78,.12,.83,ash);
    }
    if(i===1){roofDoor(h,x,top+.11,-.63);aerial(k,x+2.65,top+.13,-1.96);}
    else drying(h,x,top+.13,z+.67,3.55);
  }
  numberPlate(k,1,-11.17,5.52,.31,-Math.PI/2);
}

const crescentRim:[number,number][]=[[-10.1,1.13],[-6.48,3.37],[-2.30,4.68],[2.30,4.68],[6.48,3.37],[10.1,1.13],
  [10.1,-2.78],[5.0,-4.82],[0,-3.89],[-5.0,-4.82],[-10.1,-2.78]];
function crescent(h:Home){
  const k=h.k,top=h.polygon(crescentRim,9,['B','G','S','G','B','K','WK','BR','WB','KW','R']);
  // Bent cantilever eyebrows follow each chord of the curved apartment frontage.
  for(let i=0;i<5;i++){
    const [x,z]=crescentRim[i],[xx,zz]=crescentRim[i+1],yaw=Math.atan2(z-zz,xx-x);
    for(const floor of [3,6,9]){
      const depth=i===2?.61:1.42;
      k.box((x+xx)/2+Math.sin(yaw)*depth/2,floor*storey-.105,(z+zz)/2+Math.cos(yaw)*depth/2,Math.hypot(x-xx,z-zz)+.27,.16,depth,'#a9bfac','tile',yaw);
    }
  }
  roofDoor(h,0,top+.13,-.79,3.33);solar(k,-4.95,top+.13,.06);solar(k,4.95,top+.13,.06);
  // A scalloped sheet-metal canopy over the fan-shaped entrance.
  for(let j=0;j<8;j++){
    const a=j*Math.PI/8,b=(j+1)*Math.PI/8;
    const point=(v:number)=>[1.58*Math.cos(v),2.56+.80*Math.sin(v),5.61];
    const pa=point(a),pb=point(b);
    k.rod(pa,pb,.069,iron);
    k.rod([pa[0],pa[1],4.72],pa,.061,'#8a9f93');
  }
  numberPlate(k,2,0,6.03,4.86);
}

function wellCourt(h:Home){
  const k=h.k,top=h.rect(0,-5,21.4,5,8,['.RSR.','KK','WSKKSW','WK']);
  for(const side of [-1,1]){
    const x=side*8;
    const y=h.rect(x,2.65,5.4,10.3,7,['BG',side<0?'RWR':'KWK','',side<0?'WKW':'WRR']);
    parapet(k,x,y+.12,2.65,5.31,10.18);solar(k,x,y+.13,3.37);
    drain(k,x-side*2.63,7.86,y);
  }
  parapet(k,0,top+.12,-5,21.25,4.88);roofDoor(h,3.93,top+.12,-5.5);tank(k,-6.18,top+.13,-5.18,.95);
  k.box(0,.012,2.10,10.55,.052,9.16,'#a99e8c','paving');
  for(const side of [-1,1]){
    plant(k,side*3.48,.065,-.58,.97);h.solid(side*3.48,-.58,.61,.61);
    bench(k,side*3.28,.04,4.06,1.81);h.solid(side*3.28,4.06,1.84,.60);
  }
  for(const [y,z] of [[5.2,1.6],[10.86,3.3]]){
    k.rod([-5.32,y+.13,z],[-3.36,y+.13,z],.047,iron);
    k.rod([3.36,y+.13,z],[5.32,y+.13,z],.047,iron);
    clothesline(k,h.parts.cloth,0,y+.12,z,6.82,Math.round(y));
  }
  numberPlate(k,3,-5.22,3.24,5.77,Math.PI/2);
}

function attic(h:Home,x:number,y:number,z:number,w:number,d:number,rise:number){
  const k=h.k,half=w/2+.24,yaw=Math.PI/2;
  k.piece(h.parts.gable,x,y,z,d,rise,w,h.style.wall,h.style.finish,yaw);
  for(const side of [-1,1])k.piece('box',x+side*half/2,y+rise/2+.10,z,d+.53,.14,Math.hypot(half,rise)+.10,'#a16650','roofTile',yaw,side*Math.atan2(rise,half));
  k.box(x,y+rise+.14,z,.19,.21,d+.69,'#96604d','roofTile');
  for(const side of [-1,1]){
    const zz=z+side*(d/2+.035);
    k.box(x,y+.88,zz,1.16,.86,.1,'#5c747a','glass');
    k.box(x,y+.88,zz+side*.055,.054,.87,.08,stone);
    k.box(x,y+.40,zz+side*.07,1.36,.11,.19,stone);
  }
  k.box(x+1.04,y+rise-.14,z-2.13,.66,1.75,.83,'#9c775f','brick');
  k.box(x+1.04,y+rise+.78,z-2.13,.80,.13,.98,ash);
  for(const side of [-1,1]){
    const xx=x+side*w*.32,zz=z+(side>0?-1.78:1.9);
    k.box(xx,y+.83,zz,2.02,1.56,1.64,h.style.wall,h.style.finish);
    k.piece(h.parts.gable,xx,y+1.61,zz,2.16,.62,1.84,stone);
    for(const slope of [-1,1])k.piece('box',xx,y+1.98,zz+slope*.50,2.26,.095,1.18,'#98644d','roofTile',0,slope*.56);
    k.box(xx+side*1.03,y+1.12,zz,.08,.70,1.04,'#657e7c','glass');
    k.box(xx+side*1.08,y+1.12,zz,.045,.71,.045,stone);
  }
}
function twinGables(h:Home){
  const k=h.k;
  const left=h.rect(-4.90,-.66,9.8,10.2,7,['WSB','','WKK','WGW']);
  const right=h.rect(4.90,.10,9.8,10.65,8,['RSG','WKW','KBW','']);
  attic(h,-4.90,left+.13,-.66,9.84,10.22,2.83);attic(h,4.90,right+.13,.10,9.84,10.67,2.83);
  drain(k,-.28,4.52,left);drain(k,9.32,5.54,right);
  for(const [x,y,z] of [[-4.9,left,4.51],[4.9,right,5.49]]){
    for(const side of [-1,1])k.rod([x+side*4.46,y+.13,z],[x+side*.08,y+2.70,z],.085,'#c8bba4');
  }
  numberPlate(k,4,9.87,6.07,-1.67,Math.PI/2);
}

function pilotis(h:Home){
  const k=h.k,base=storey;
  const top=h.rect(0,0,21.9,9.5,8,['RGWSWGR','WKW','BKWGWKB','KWK'],base);
  h.rect(-5.43,0,3.66,4.24,1,['S','','K','']);
  for(const x of [-9.60,-3.18,3.18,9.60])for(const z of [-3.86,3.86]){
    k.box(x,base/2,z,.51,base,.56,'#aeb8a4','tile');h.solid(x,z,.51,.56);
    k.box(x,.28,z,.63,.56,.68,'#8e9c8b');
    k.box(x,base-.26,z,.88,.50,.83,stone);
  }
  for(const z of [-3.86,3.86])k.box(0,base-.16,z,21.82,.32,.68,'#b2b6a6');
  for(const x of [5.55,7.35]){bicycle(k,x,-2.05);h.solid(x,-2.05,1.68,.54);}
  for(const x of [-7.4,.44,7.12])k.box(x,base-.10,.18,.24,.13,1.15,'#dbd9c9','metal');
  k.box(-5.41,1.42,-2.19,2.27,.82,.12,iron,'metal');
  k.sign(['青禾架空楼','居民自行车停放处'], -5.41,1.42,-2.27,2.15,.73,'#e0ddc5','#63776d',Math.PI);
  for(const y of [base+.16,top-.28])k.box(0,y,0,22.02,.23,9.63,'#829e90','tile');
  parapet(k,0,top+.13,0,21.72,9.35);roofDoor(h,-5.43,top+.13,-.33);
  solar(k,3.1,top+.13,.22);solar(k,6.52,top+.13,.22);
  numberPlate(k,5,10.99,4.92,3.82,Math.PI/2);
}

function bridges(h:Home){
  const k=h.k;
  const left=h.rect(-6.66,-.53,8.62,9.12,11,['GSB','WK','GRW','KWK']);
  const right=h.rect(6.66,.51,8.62,9.12,10,['BSG','WKK','WRG','KW']);
  for(const level of [4,8]){
    const y=level*storey,z=level===4?.95:-.86,w=4.79;
    k.box(0,y,z,w,.30,2.38,stone);k.box(0,y+2.47,z,w,.23,2.54,h.style.trim);
    for(const side of [-1,1]){
      const zz=z+side*1.10;
      k.box(0,y+.66,zz,w,1.10,.15,h.style.accent,'tile');
      k.box(0,y+1.75,zz,w-.1,1.19,.12,'#879e9c','glass');
      k.piece(h.parts.window,0,y+1.75,zz+side*.074,w-.10,1.21,1,stone,'metal',side>0?0:Math.PI);
      for(const x of [-1.25,1.25])k.box(x,y+1.76,zz+side*.11,.07,1.28,.065,frameMetal,'metal');
      for(const dir of [-1,1])k.rod([dir*2.35,y-.94,zz],[dir*1.44,y-.14,zz],.105,'#8da098');
    }
  }
  parapet(k,-6.66,left+.13,-.53,8.49,9.0);parapet(k,6.66,right+.13,.51,8.49,9.0);
  tank(k,-6.71,left+.13,-.65,1.15);roofDoor(h,6.64,right+.13,.25,2.98);
  for(const [x,y,z] of [[-6.66,left,-.53],[6.66,right,.51]]){
    for(const side of [-1,1]){
      const xx=x+side*3.92;
      k.box(xx,y/2+.38,z+4.59,.22,y+.72,.32,'#8a9e94','tile');
      k.box(xx,y+.92,z+4.48,.35,1.09,.47,stone);
    }
  }
  numberPlate(k,6,-2.30,3.40,2.84,Math.PI/2);
}
const frameMetal='#a7b2a9';

function terraceGarden(h:Home,x:number,y:number,z:number,w:number){
  const k=h.k;
  for(const side of [-1,1]){
    k.box(x+side*w/2,y+1.11,z,.09,2.22,.09,iron);
    k.box(x+side*w/2,y+1.11,z+1.48,.09,2.22,.09,iron);
    k.box(x+side*w/2,y+2.24,z+.74,.11,.11,1.65,stone);
  }
  for(let j=0;j<6;j++){
    const zz=z+j*.30;k.box(x,y+2.28,zz,w+.24,.085,.095,'#a39877');
    k.piece('leaf',x+w*.29,y+2.31,zz,.55,.48,1,'#82925c','leaves',j*.72,-1.23);
  }
  k.box(x,y+.28,z-.22,w,.54,.54,'#aa8067','brick');
  for(let i=0;i<7;i++)k.piece('leaf',x+w*(i/7-.43),y+.66,z-.22,.31,.33,1,'#6f855c','leaves',i*.82);
}
function terraces(h:Home){
  const k=h.k;
  const lower=h.rect(0,0,22.2,10.8,6,['BSRWSB','RKW','WKBWKK','KWG']);
  const middle=h.rect(-3.0,-1.28,16.1,8.16,2,['RWRGR','RK','KWBW','KW'],lower+.12);
  const crown=h.rect(-6.20,-1.93,9.55,6.80,2,['BWR','RK','WBW','KW'],middle+.12);
  parapet(k,0,lower+.12,0,22.04,10.67);parapet(k,-3,middle+.12,-1.28,15.96,8.0);
  parapet(k,-6.20,crown+.12,-1.93,9.41,6.67);
  terraceGarden(h,7.85,lower+.15,-.02,3.08);drying(h,1.65,middle+.14,-.37,2.92);
  for(const x of [-8.20,-4.85,-1.51,2.13])plant(k,x,lower+.16,4.26,.83);
  roofDoor(h,-7.63,crown+.13,-2.51);aerial(k,-3.73,crown+.13,-3.04);
  numberPlate(k,7,11.16,3.15,3.72,Math.PI/2);
}

const cornerRim:[number,number][]=[[-10,5.5],[4.45,5.5],[6.31,5.13],[7.89,4.08],[8.93,2.50],[9.30,.65],
  [9.30,-7.1],[2.35,-7.1],[2.35,-.38],[-10,-.38]];
function roundCorner(h:Home){
  const k=h.k,top=h.polygon(cornerRim,9,['RSWB','G','G','G','G','KW','BS','WK','WKWB','RK']);
  // Continuous, rounded rows of enclosed corner balconies have their own tile brow.
  for(let i=1;i<5;i++){
    const [x,z]=cornerRim[i],[xx,zz]=cornerRim[i+1],yaw=Math.atan2(z-zz,xx-x);
    for(let level=1;level<=9;level++){
      k.box((x+xx)/2+Math.sin(yaw)*.54,level*storey-.13,(z+zz)/2+Math.cos(yaw)*.54,Math.hypot(xx-x,zz-z)+.50,.17,1.31,'#bd9b80','tile',yaw);
    }
  }
  roofDoor(h,5.59,top+.13,-3.42);solar(k,-5.52,top+.13,2.58);drying(h,-.86,top+.13,2.74,2.79);
  numberPlate(k,8,2.28,6.03,-5.82,-Math.PI/2);
}

function splitLevel(h:Home){
  const k=h.k;
  const low=h.rect(-5.15,-.38,8.16,9.43,8,['RGW','','WKB','WKW']);
  const half=storey/2;
  k.box(5.15,half/2,.36,8.16,half,9.43,'#a49c88','brick');h.solid(5.15,.36,8.16,9.43);
  for(const x of [2.23,4.20,6.13,8.15])k.box(x,.75,5.09,.85,.38,.13,'#63706b','metal');
  const high=h.rect(5.15,.36,8.16,9.43,8,['WBG','KWW','WRK',''],half);
  h.rect(0,0,2.15,8.70,9,['S','','K','']);
  // Staggered landings bridge the half-storey between neighbouring flats.
  for(let level=1;level<9;level++){
    const y=level*storey;
    for(const side of [-1,1]){
      const yy=y+(side<0?-.45:.91);
      k.box(side*.62,yy,4.47,.86,.15,.37,stone);
      k.rod([side*.18,yy+.17,4.57],[side*.99,yy+.60,4.57],.044,iron);
    }
  }
  for(const side of [-1,1]){
    const xx=side*1.56,zz=side<0?4.41:5.15;
    for(let f=0;f<8;f++){
      const y=f*storey+(side<0?0:half);
      k.piece(h.parts.screen,xx,y+1.40,zz,.66,1.74,1,'#879d9c','tile');
    }
  }
  parapet(k,-5.15,low+.13,-.38,8.03,9.29);parapet(k,5.15,high+.13,.36,8.03,9.29);
  drying(h,-5.84,low+.13,.43,4.15);solar(k,5.86,high+.13,-.9);tank(k,-4.43,low+.13,-2.62,.64);
  numberPlate(k,9,-9.30,4.74,.41,-Math.PI/2);
}

const crownRim:[number,number][]=[[-3.54,6.48],[3.54,6.48],[6.68,3.34],[6.68,-3.34],[3.54,-6.48],[-3.54,-6.48],[-6.68,-3.34],[-6.68,3.34]];
function crownTower(h:Home){
  const k=h.k,top=h.polygon(crownRim,12,['WSW','G','BR','G','WKW','G','RB','G']);
  const tri:number[]=[];
  for(let i=0;i<8;i++){
    const [ax,az]=crownRim[i],[bx,bz]=crownRim[(i+1)%8];
    const a=[ax*1.08,.06,az*1.08],b=[bx*1.08,.06,bz*1.08],c=[bx*.54,2.23,bz*.54],d=[ax*.54,2.23,az*.54];
    tri.push(...a,...b,...c,...a,...c,...d);
    k.rod([a[0],top+a[1]+.045,a[2]],[d[0],top+d[1]+.045,d[2]],.083,'#7c9286');
  }
  const roof=new THREE.BufferGeometry();roof.setAttribute('position',new THREE.Float32BufferAttribute(tri,3));roof.computeVertexNormals();
  k.piece(roof,0,top,0,1,1,1,'#718c80','roofTile');
  k.piece('post',0,top+2.64,0,3.92,.88,3.80,'#b3ad92','tile');
  for(let i=0;i<8;i++){
    const angle=i*Math.PI/4,x=3.65*Math.sin(angle),z=3.65*Math.cos(angle);
    for(const y of [2.47,2.68,2.89])k.box(x,top+y,z,1.16,.093,.20,'#616e66','metal',angle);
  }
  k.piece('post',0,top+3.16,0,4.02,.19,3.91,'#738b7d','metal');
  aerial(k,.73,top+3.26,-.59);
  numberPlate(k,10,-1.56,6.09,6.56);
}

const lots:Lot[]=[
  {name:'梧桐三单元',x:-49,z:-134,front:-1,style:{wall:'#b88774',finish:'brick',accent:'#bd9f84',trim:'#c8b89e',screen:true,sash:'#94a393'},build:brickUnits},
  {name:'月牙湾公寓',x:-13,z:-125,front:-1,style:{wall:'#c5c4a8',finish:'tile',accent:'#9baea1',trim:'#b9c5b2',sash:'#8faaa2'},build:crescent},
  {name:'合欢天井楼',x:20,z:-124,front:-1,style:{wall:'#c8b79c',finish:'paint',accent:'#bc9e80',trim:'#c3b7a2'},build:wellCourt},
  {name:'红瓦双阁',x:69,z:26,front:1,style:{wall:'#b99a83',finish:'brick',accent:'#b99982',trim:'#d4c3a5',sash:'#bdac93'},build:twinGables},
  {name:'青禾架空楼',x:91,z:-125,front:-1,style:{wall:'#c5c9b5',finish:'paint',accent:'#94ae9d',trim:'#b9c4af',screen:true,sash:'#899d90'},build:pilotis},
  {name:'榆钱双子楼',x:-52,z:-160,front:1,style:{wall:'#b9c0ae',finish:'tile',accent:'#95aaa1',trim:'#c7c5b1'},build:bridges},
  {name:'云梯叠院',x:-16,z:-162,front:1,style:{wall:'#cdbb9f',finish:'paint',accent:'#b09377',trim:'#c4b197'},build:terraces},
  {name:'邮电弧角楼',x:21,z:-158,front:1,style:{wall:'#c5af97',finish:'tile',accent:'#b39985',trim:'#cbbba4',sash:'#ad9986'},build:roundCorner},
  {name:'锦屏错层楼',x:-55,z:-32,front:1,style:{wall:'#b1b8b3',finish:'paint',accent:'#879b9d',trim:'#bdc1b3',screen:true,sash:'#91a1a1'},build:splitLevel},
  {name:'桂冠里十二层',x:91,z:-159,front:1,style:{wall:'#c9c2aa',finish:'tile',accent:'#9ea99a',trim:'#cdc5ad'},build:crownTower},
];

export function addWutong(scene:THREE.Scene,yard:StreetKit,surfaces:StreetKit['surfaces'],obstacle:GroundBlock,parts:ApartmentParts){
  const atlas=new SignAtlas(scene.userData.appleMobile?.25:.5),polygons:Footprint[]=[];
  yard.box(18.9,-.33,-142.3,189.8,.53,83.5,'#aaa995','asphalt');
  const road=(x:number,z:number,w:number,d:number)=>yard.box(x,-.033,z,w,.066,d,'#96998b','asphalt');
  road(18,-143,174,5.35);road(17,-109,175,3.46);road(17,-175,174,3.13);
  for(const x of [-34,2,38,73])road(x,-142,3.50,66);
  road(28.8,-100,3.48,19.1);road(85,-102,4.94,16);road(-51,-114.7,4.56,10.65);
  road(-43,-119,20,2.77);road(-34,-114,2.85,10);
  for(const [x,z] of [[30.75,-82.65],[27,-102.7],[82.1,-103.8],[-32,-141.1]]){
    yard.box(x,.94,z,.12,1.88,.12,iron,'metal');
    atlas.panel(yard.group,['梧 桐 北 里',z< -135?'团圆食品 · 星星儿童公园':'向北 · 学府与梧桐街坊'],x,1.72,z+.08,2.23,.74,'#e9e4c9','#546e64');obstacle(x,z,.15,.15);
  }
  const buildings=lots.map(({name,x,z,front,style,build},i)=>{
    const k=new StreetKit(scene,name,atlas,surfaces);k.group.position.set(x,0,z);k.group.rotation.y=front>0?0:Math.PI;
    const solid:GroundBlock=(lx,lz,w,d)=>obstacle(x+front*lx,z+front*lz,w,d);
    build(new Residence(k,parts,style,59+i*73,solid,polygons));
    // Low, flush approach slabs from the residential cross street to each bank of doors.
    const laneEdge=z>15?43.7:z> -100?-22:-143-front*2.62,forecourt=Math.min(front<0?10.44:9.09,Math.abs(laneEdge-z)),end=z+front*forecourt;
    if(Math.abs(end-laneEdge)>.05)yard.box(x,-.008,(end+laneEdge)/2,3.3,.051,Math.abs(end-laneEdge)+.22,'#b5b19e','paving');
    yard.box(x,-.006,z+front*(forecourt-2.14),23.1,.056,4.28,'#b7b09f','paving');
    return k.finish();
  });
  // Pocket greens leave both the four crossing alleys and the door approaches clear.
  for(const x of [-64,-39,-25,-7,10,29,45,65,81,101]){
    const z=x%2?-147.92:-138.28;
    const width=x%3===0?5.85:3.28;
    yard.box(x,.073,z,width,.15,2.63,stone,'paving');yard.box(x,.155,z,width-.20,.057,2.39,'#888a68','asphalt');
    tree(yard,x,z,1.64+(Math.abs(x)%4)*.37,x);obstacle(x,z,width,2.63);
    if(width>4)for(const side of [-1,1])for(let j=0;j<12;j++){
      const xx=x+side*(1.48+(j%4)*.31),zz=z-.73+Math.floor(j/4)*.63;
      yard.piece('leaf',xx,.55+j%2*.07,zz,.44,.37,1,j%2?'#829166':'#708254','leaves',j*2.1,-.13);
    }
  }
  for(const x of [-32.0,4.0,40.0,75.0]){
    const z=-145.84;yard.piece('post',x,2.22,z,.072,4.44,.072,iron,'metal');
    yard.piece('ball',x,4.61,z,.29,.28,.29,'#e3ddc3');obstacle(x,z,.17,.17);
    bench(yard,x+3.17,.01,z,2.05);obstacle(x+3.17,z,2.07,.61);
  }
  // Residents dry quilts in the gaps between doors. The iron grates sit flush with the walking surface.
  for(const [x,z] of [[-42,-151],[45,-152.4],[102,-136.3]]){
    for(const dx of [-1.93,1.93]){
      yard.box(x+dx,.12,z,.44,.23,.64,ash,'paving');yard.box(x+dx,1.16,z,.073,2.07,.073,iron,'metal');
      yard.box(x+dx,2.15,z,.082,.085,1.04,iron,'metal');
    }
    for(const dz of [-.42,.42])clothesline(yard,parts.cloth,x,2.15,z+dz,3.86,Math.abs(x)+Math.round(dz+1));
    obstacle(x,z,4.10,1.09);
  }
  for(let x=-63;x<=102;x+=11){
    for(const side of [-1,1]){
      const z=-143+side*2.38;yard.box(x,.018,z,.80,.029,.38,iron,'metal');
      for(let j=0;j<7;j++)yard.box(x-.31+j*.10,.038,z,.046,.011,.29,'#434e47');
    }
  }
  const frontEdge=Math.max(...polygons.map(p=>p.maxZ));
  return {buildings,blocks:(x:number,z:number,r:number)=>z-r<=frontEdge && polygons.some(p=>blocksFootprint(p,x,z,r))};
}
