import * as THREE from 'three';
import {StreetKit,type Finish} from './courtyard-kit.ts';
import {streetSignPost} from './courtyard-streetscape.ts';
import {SignAtlas} from './millennium-kit.ts';
import {bench} from './courtyard-civic-buildings.ts';
import {clothesline} from './courtyard-housing.ts';
import {Residence,blocksFootprint,type ApartmentParts,type Footprint,type GroundBlock} from './courtyard-apartments.ts';
import {basketArch,halfMoon,threeGables,wedgeHome,sawHome,checkerHome,doubleCourt,tankHouse,bambooHome,blueStair,redStar,grapeRow,pinwheel,rampHome,switchbackFloor,lanternTower} from './courtyard-shuishan-homes.ts';

type Point=[number,number];
type Lot={name:string;x:number;z:number;turn:number;style:Residence['style'];build:(home:Residence)=>void};
const lots:Lot[]=[
  {name:'提篮门洞楼',x:-96,z:-5,turn:-1,style:{wall:'#ad7863',finish:'brick',accent:'#aa866c',trim:'#c4ae91'},build:basketArch},
  {name:'半月晒台楼',x:-96,z:-44,turn:-1,style:{wall:'#c4c1ae',finish:'paint',accent:'#a5b09d',trim:'#c3c4ad',sash:'#92a396'},build:halfMoon},
  {name:'三脊瓦舍',x:-97,z:-83,turn:-1,style:{wall:'#cec6ae',finish:'paint',accent:'#a7aa92',trim:'#b8b9a3'},build:threeGables},
  {name:'楔角公寓',x:-102,z:-122,turn:0,style:{wall:'#c1bb9f',finish:'tile',accent:'#99a69d',trim:'#bbb79f',sash:'#8c9e9e'},build:wedgeHome},
  {name:'纺机锯齿楼',x:-97,z:-160,turn:-1,style:{wall:'#b48c73',finish:'brick',accent:'#aaa48a',trim:'#c9b99b'},build:sawHome},
  {name:'棋盘花台楼',x:-139,z:-7,turn:1,style:{wall:'#cdbfa4',finish:'paint',accent:'#af9979',trim:'#c7b698'},build:checkerHome},
  {name:'双井回廊楼',x:12,z:26,turn:0,style:{wall:'#c9b298',finish:'paint',accent:'#ad9078',trim:'#c6b096',screen:true},build:doubleCourt},
  {name:'方箱水塔楼',x:-36,z:66,turn:2,style:{wall:'#b6c2b4',finish:'tile',accent:'#8fa39c',trim:'#b5c1ae'},build:tankHouse},
  {name:'竹帘里',x:-139,z:-121,turn:-1,style:{wall:'#d0c8ad',finish:'paint',accent:'#acb19b',trim:'#b9b99e',sash:'#839b90'},build:bambooHome},
  {name:'蓝玻梯塔楼',x:-140,z:-159,turn:1,style:{wall:'#b3beb6',finish:'tile',accent:'#8ca2a8',trim:'#c0c2ae'},build:blueStair},
  {name:'红星山花楼',x:-183,z:-5,turn:1,style:{wall:'#c3aa8f',finish:'paint',accent:'#ab9279',trim:'#cbbb9e'},build:redStar},
  {name:'葡萄架联排',x:-182,z:-44,turn:0,style:{wall:'#c3b399',finish:'brick',accent:'#aaa68d',trim:'#c2b39a',screen:true},build:grapeRow},
  {name:'风车四单元',x:-182,z:-82,turn:1,style:{wall:'#c1c2b2',finish:'tile',accent:'#9dada2',trim:'#c5c5af',sash:'#92a69e'},build:pinwheel},
  {name:'折返坡廊楼',x:-184,z:-121,turn:1,style:{wall:'#b9c2ad',finish:'paint',accent:'#92a597',trim:'#b7bba4',screen:true},build:rampHome},
  {name:'琉璃灯亭楼',x:-182,z:-159,turn:1,style:{wall:'#c6b99b',finish:'tile',accent:'#a79d80',trim:'#c7bca0',sash:'#a1a998'},build:lanternTower},
];

const first:Point[]=[[-116,-176],[-115,-143],[-119,-102],[-116,-64],[-118,-24],[-115,9]];
const second:Point[]=[[-162,-176],[-160,-143],[-163,-103],[-160,-64],[-163,-24],[-161,9]];
const lamp='#61736a',cream='#d8d1b7';

function ribbon(k:StreetKit,points:Point[],width:number,y:number,col:string,finish:Finish){
  const vertices:number[]=[],indices:number[]=[];
  const normals:Point[]=points.slice(1).map(([x,z],i)=>{
    const dx=x-points[i][0],dz=z-points[i][1],l=Math.hypot(dx,dz);return [dz/l,-dx/l];
  });
  points.forEach(([x,z],i)=>{
    const [ax,az]=normals[Math.max(0,i-1)],[bx,bz]=normals[Math.min(i,normals.length-1)];
    const scale=width/(2*(1+ax*bx+az*bz)),nx=(ax+bx)*scale,nz=(az+bz)*scale;
    vertices.push(x-nx,y,z-nz,x+nx,y,z+nz);
    if(i){const j=i*2;indices.push(j-2,j,j-1,j-1,j,j+1);}
  });
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(vertices,3));g.setIndex(indices);g.computeVertexNormals();
  k.piece(g,0,0,0,1,1,1,col,finish);
}

// A single feathered shoot. The gaps between leaflets let the sky show through
// even where several shoots cross on one branch.
function redwoodMaterial(){
  const c=document.createElement('canvas');c.width=c.height=256;
  const b=c.getContext('2d')!;
  function stroke(ax:number,ay:number,bx:number,by:number,width:number,tint:string){
    b.beginPath();b.moveTo(ax,ay);b.lineTo(bx,by);b.strokeStyle=tint;b.lineWidth=width;b.stroke();
  }
  stroke(126,238,132,126,4.4,'#a29574');stroke(132,126,137,12,2.9,'#bdb393');
  for(let pair=0;pair<7;pair++)for(const side of [-1,1]){
    const t=.07+pair*.133+(side>0?.036:0),x=126+11*t,y=238-226*t;
    const dx=side*(34+66*Math.sin(Math.PI*t)**.78)*(1-.38*t);
    const dy=-25-16*Math.sin(Math.PI*t);
    stroke(x,y,x+dx,y+dy,2.7,'#bcb79a');
    for(let j=1;j<10;j++){
      const u=j/10,xx=x+dx*u,yy=y+dy*u,needle=(6.7+7.3*Math.sin(Math.PI*u))*(1-.28*t);
      stroke(xx,yy,xx+side*5.2,yy-needle,3.0,j%3?'#d4d3b8':'#e1dfc1');
      stroke(xx,yy,xx+side*8.4,yy+needle*.69,2.7,j%4?'#bdc4a0':'#d2ceaf');
    }
  }
  const map=new THREE.CanvasTexture(c);map.colorSpace=THREE.SRGBColorSpace;
  const mat=new THREE.MeshStandardMaterial({map,alphaTest:.21,roughness:1,side:THREE.DoubleSide});
  mat.userData.preserveShading=true;return mat;
}
function redwood(k:StreetKit,x:number,z:number,height:number,index:number){
  k.box(x,.09,z,2.58,.18,2.42,'#aaa48d','paving');k.box(x,.188,z,2.32,.045,2.17,'#7a7964','asphalt');
  k.rod([x,0,z],[x,height*.49,z],.13,'#897864');
  k.rod([x,height*.49,z],[x+.04,height*.79,z],.081,'#84745f');
  k.rod([x+.04,height*.79,z],[x+.08,height,z],.036,'#84745f');
  const greens=['#84986d','#92a377','#a2aa7b','#809571','#9ea27a'];
  for(let i=0;i<43;i++){
    const t=i/42,wave=Math.sin(i*1.63+index*.91),a=i*2.39996+index*.74+wave*.18;
    const y=height*(.24+.725*t),reach=height*(.192*(1-t)**.77+.014)*(.93+.15*wave);
    const lift=reach*(.052+.39*t+.11*Math.cos(i*1.37+index));
    const dx=Math.sin(a),dz=Math.cos(a),baseX=x+.07*t;
    k.rod([baseX,y,z],[baseX+dx*reach,y+lift,z+dz*reach],.029*(1-.68*t),'#93876d');
    for(let j=0;j<4;j++){
      const f=.23+.18*j,side=j===3?0:((i+j)%2?1:-1);
      const yaw=a+side*(.70+.22*Math.sin(i+index+j)),tilt=1.22+.47*Math.sin(i*1.26+j*2.13)-t*.39;
      const len=reach*(.84-.27*f)+.12,half=len/2;
      const tx=baseX+dx*reach*f+Math.sin(yaw)*Math.sin(tilt)*half;
      const tz=z+dz*reach*f+Math.cos(yaw)*Math.sin(tilt)*half;
      k.piece('leaf',tx,y+lift*f+Math.cos(tilt)*half,tz,len*.35,half,1,greens[(index+i+j)%5],'leaves',yaw,tilt);
    }
  }
}
function table(k:StreetKit,x:number,z:number){
  k.piece('post',x,.40,z,.20,.80,.20,'#a5a08b','paving');k.box(x,.83,z,1.10,.10,1.23,'#b9ad92','paving');
  for(let i=0;i<9;i++){
    const xx=x+(i-4)*.102;
    if(i===0||i===8)k.box(xx,.886,z,.014,.006,.924,lamp);
    else for(const s of [-1,1])k.box(xx,.886,z+s*.257,.014,.006,.408,lamp);
  }
  for(let i=0;i<10;i++)k.box(x,.887,z+(i-4.5)*.102,.82,.006,.013,lamp);
  for(const [xx,zz,col] of [[-2,1,'#a66e54'],[1,-1,'#80765f'],[3,3,'#a66e54'],[-1,-3,'#80765f']] as const)
    k.piece('post',x+xx*.102,.904,z+(zz+.5)*.102,.046,.028,.046,col);
  for(const s of [-1,1]){k.piece('post',x+s*.96,.22,z,.20,.44,.20,'#a4a08d','paving');k.piece('post',x+s*.96,.47,z,.29,.08,.29,stoneColor,'paving');}
}
const stoneColor='#bcb49e';

export function addShuishan(scene:THREE.Scene,surfaces:StreetKit['surfaces'],obstacle:GroundBlock,parts:ApartmentParts){
  const atlas=new SignAtlas(scene.userData.appleMobile?.25:.5),polygons:Footprint[]=[];
  const yard=new StreetKit(scene,'水杉西里 · 巷道与树院',atlas,{...surfaces,leaves:redwoodMaterial()});
  yard.box(-141.8,-.32,-83.7,140.6,.54,196,'#ada88f','asphalt');
  for(const avenue of [first,second]){
    ribbon(yard,avenue,9.0,.010,'#baaf98','paving');ribbon(yard,avenue,5.25,.022,'#8a9083','asphalt');
  }
  const cross:Point[][]=[
    [[-44,-20.7],[-67,-20.7],[-75,-24],[-200,-24]],
    [[-51,-64],[-200,-64]], [[-76,-103],[-200,-103]], [[-68,-143],[-200,-143]],
  ];
  for(const points of cross){
    ribbon(yard,points,4.12,.013,'#ada993','paving');ribbon(yard,points,3.34,.026,'#949786','asphalt');
  }
  for(const x of [-76,-199])ribbon(yard,[[x,-176],[x,9]],2.88,.006,'#a7a793','asphalt');
  for(const [x,z,yaw,title,desc] of [
    [-34.5,-29.2,0,'← 水 杉 西 里','经灯花西街 · 往西院住宅'],
    [-64.8,-18.37,Math.PI/2,'水 杉 西 里','向西 · 仓储超市与棋廊'],[-69.1,-61.43,Math.PI/2,'水 杉 西 里','西院住宅 · 往前穿行'],
    [-68.2,-140.28,Math.PI/2,'水 杉 西 里','西行 · 晚灯巷'],[-122.92,-59.67,0,'双 井 巷','大丰仓储 · 棋廊公园'],
    [-168.10,-99.94,0,'晚 灯 巷','晚灯巷住宅 · 东行至棋廊'],
  ] as const){
    streetSignPost(yard,x,z,yaw,title,desc,'#2b6052',obstacle);
  }
  const buildings=lots.map(({name,x,z,turn,style,build},i)=>{
    const k=new StreetKit(scene,name,atlas,surfaces),yaw=turn*Math.PI/2,c=Math.round(Math.cos(yaw)),s=Math.round(Math.sin(yaw));
    k.group.position.set(x,0,z);k.group.rotation.y=yaw;
    const solid:GroundBlock=(lx,lz,w,d)=>obstacle(x+lx*c+lz*s,z-lx*s+lz*c,c?w:d,c?d:w);
    build(new Residence(k,parts,style,493+i*61,solid,polygons));
    const width=i===11?25.8:22.5;
    yard.box(x+s*7.56,-.002,z+c*7.56,width,.052,4.36,'#baaf97','paving',yaw);
    if(x> -78){
      const door=z+c*8.7;yard.box(x,.009,(46.8+door)/2,3.2,.044,Math.abs(46.8-door),'#b6ad97','paving');
    }else if(s){
      const nearest=s<0?(x< -120?second:first):(x< -165?second:first);
      const j=nearest.findIndex(p=>p[1]>=z),[ax,az]=nearest[j-1],[bx,bz]=nearest[j],edge=THREE.MathUtils.lerp(ax,bx,(z-az)/(bz-az))-s*4.28;
      const a=x+s*8.02;yard.box((edge+a)/2,.004,z,Math.abs(edge-a)+.15,.051,2.62,'#b6ad97','paving');
    }else{
      const end=cross.map(p=>p.at(-1)![1]).filter(v=>v>z).sort((a,b)=>a-b)[0]??8;
      yard.box(x,.004,(end+z+7.60)/2,2.7,.052,end-z-7.60,'#b6ad97','paving');
    }
    return k.finish();
  });
  const trees:Point[]=[[-122,-10],[-113,-34],[-124,-53],[-110,-74],[-124,-91],[-112,-112],[-125,-132],[-111,-153],[-122,-170],
    [-156,-12],[-170,-33],[-155,-52],[-168,-73],[-154,-92],[-169,-114],[-155,-133],[-170,-150],[-155,-169]];
  for(const [i,[x,z]] of trees.entries()){
    redwood(yard,x,z,7.42+(i*7%13)*.24,i);obstacle(x,z,2.58,2.42);
    if(i%4===0){bench(yard,x,.02,z+2.32,2.26);obstacle(x,z+2.32,2.32,.65);}
    if(i%3===2){
      const lx=x+(i%2?1.74:-1.74);yard.piece('post',lx,2.18,z,.077,4.36,.077,lamp,'metal');
      yard.piece('ball',lx,4.57,z,.23,.26,.23,cream);obstacle(lx,z,.18,.18);
    }
  }
  for(const [x,z] of [[-125.4,-40.4],[-153.0,-112.0]]){
    yard.box(x,.016,z,4.19,.051,3.16,'#baaf96','paving');table(yard,x,z);obstacle(x,z,2.54,1.24);
  }
  for(const [x,z] of [[-107.8,-53.5],[-173.1,-136.4],[-149.5,-154.6]]){
    for(const dx of [-2.15,2.15])yard.box(x+dx,1.11,z,.08,2.22,.085,lamp,'metal');
    clothesline(yard,parts.cloth,x,2.17,z,4.30,Math.abs(Math.round(x+z)));obstacle(x,z,4.48,.66);
  }
  yard.finish();
  const ramp=lots.find(l=>l.build===rampHome)!;
  return {buildings,blocks:(x:number,z:number,r:number)=>polygons.some(p=>blocksFootprint(p,x,z,r)),
    groundAt:(x:number,z:number)=>switchbackFloor(ramp.z-z,x-ramp.x)};
}
