import * as THREE from 'three';
import {Residence,storey,parapet,roofDoor,solar,tank,aerial,drain,drying} from './courtyard-apartments.ts';
import {bench,plant} from './courtyard-civic-buildings.ts';
import {clothesline} from './courtyard-housing.ts';
import {bicycle} from './courtyard-buildings.ts';
import type {StreetKit} from './courtyard-kit.ts';

type Point=[number,number];
const stone='#c6bea7',iron='#60726b',cement='#a5a18f',tile='#73827e',brick='#ab7a65';
const pi=Math.PI;

function outline(points:Point[]){
  const shape=new THREE.Shape();
  points.forEach(([a,b],i)=>i?shape.lineTo(a,b):shape.moveTo(a,b));shape.closePath();return shape;
}
function profile(points:Point[]){
  return new THREE.ExtrudeGeometry(outline(points),{depth:1,bevelEnabled:false}).translate(0,0,-.5);
}
function slab(points:Point[]){
  return new THREE.ExtrudeGeometry(outline(points.map(([x,z])=>[x,-z])),{depth:1,bevelEnabled:false}).rotateX(-pi/2);
}
function address(h:Residence,n:number,x:number,y:number,z:number,yaw=0){
  const k=h.k;
  k.box(x,y,z,1.15,1.42,.12,stone,'paint',yaw);
  k.sign(['水杉西里',n+' 幢'],x+Math.sin(yaw)*.071,y,z+Math.cos(yaw)*.071,1.06,1.31,'#f1e6cd','#486862',yaw);
}
function ridge(h:Residence,x:number,y:number,z:number,length:number,span:number,rise:number,color:string,yaw=0){
  const k=h.k,angle=Math.atan2(rise,span/2);
  k.piece(h.parts.gable,x,y,z,length,rise,span,h.style.wall,h.style.finish,yaw);
  for(const side of [-1,1]){
    const offset=side*(span+.15)/4;
    k.piece('box',x+offset*Math.sin(yaw),y+rise/2+.07,z+offset*Math.cos(yaw),length+.42,.13,Math.hypot(span/2,rise)+.28,color,'roofTile',yaw,side*angle);
  }
  k.box(x,y+rise+.15,z,length+.49,.17,.20,color,'roofTile',yaw);
}
function fence(k:StreetKit,a:Point,b:Point,y:number,height=.98){
  const length=Math.hypot(b[0]-a[0],b[1]-a[1]),n=Math.ceil(length/1.14);
  for(const dy of [height,height*.35])k.rod([a[0],y+dy,a[1]],[b[0],y+dy,b[1]],.034,iron);
  for(let i=0;i<=n;i++)k.box(a[0]+(b[0]-a[0])*i/n,y+height/2,a[1]+(b[1]-a[1])*i/n,.052,height,.052,iron,'metal');
}
function balconyDoor(h:Residence,x:number,floor:number,z:number,yaw=0){
  const k=h.k,s=Math.sin(yaw),c=Math.cos(yaw),trim=h.style.sash??'#b2b4a2';
  k.box(x+s*.073,floor+1.14,z+c*.073,1.04,2.19,.14,trim,'metal',yaw);
  k.box(x+s*.15,floor+1.12,z+c*.15,.90,2.04,.044,'#87958a','metal',yaw);
  k.box(x+s*.181,floor+1.47,z+c*.181,.73,1.21,.037,'#78908f','glass',yaw);
  k.box(x+s*.207,floor+1.83,z+c*.207,.77,.048,.032,trim,'metal',yaw);
  k.box(x+c*.34+s*.214,floor+1.06,z-s*.34+c*.214,.039,.18,.074,iron,'metal',yaw);
}

// The brick barrel is open through the full building. Both its inner curved
// ceiling and the pale rings of masonry on its two street faces have depth.
export function basketArch(h:Residence){
  const k=h.k,half=3.05,spring=2.37,rise=2.02,join=storey*2;
  for(const side of [-1,1]){
    const x=side*7.30,w=8.50;
    const top=h.rect(x,0,w,9,side<0?8:7,[side<0?'BSG':'GSR',side>0?'KWK':'','WKW',side<0?'WKB':'']);
    parapet(k,x,top+.13,0,w-.12,8.87);
    if(side<0){roofDoor(h,x,top+.14,-1.53);aerial(k,x+1.8,top+.16,1.79);}
    else drying(h,x,top+.14,.80,4.70);
  }
  const top=h.rect(0,0,half*2,9,6,['WG','','KW',''],join);
  const soffit:Point[]=[],outer:Point[]=[];
  for(let j=0;j<=20;j++){
    const a=j*pi/20;soffit.push([-half*Math.cos(a),spring+rise*Math.sin(a)]);
    outer.push([-(half+.31)*Math.cos(a),spring+(rise+.34)*Math.sin(a)]);
  }
  const barrel=profile([...soffit,[half,join],[-half,join]]),rim=profile([...soffit,...outer.reverse()]);
  k.piece(barrel,0,0,0,1,1,9,h.style.wall,'brick');
  for(const side of [-1,1]){
    k.piece(rim,0,0,side*4.54,1,1,.18,'#c7a889','brick');
    for(let j=1;j<12;j++){
      const a=j*pi/12;
      k.rod([-half*Math.cos(a),spring+rise*Math.sin(a),side*4.638],[-(half+.30)*Math.cos(a),spring+(rise+.33)*Math.sin(a),side*4.638],.016,cement);
    }
    for(const x of [-3.21,3.21])k.box(x,1.18,side*4.54,.29,2.36,.22,stone,'brick');
  }
  for(const x of [-3.075,3.075])k.box(x,1.02,0,.08,1.99,9.02,'#977a66','brick');
  k.box(0,.015,0,6.02,.044,11.8,'#a19f91','paving');parapet(k,0,top+.14,0,5.98,8.88);
  address(h,1,-3.99,3.29,4.57);
}

export function halfMoon(h:Residence){
  const k=h.k,front=3.53,top=h.rect(0,-.67,19.8,8.4,7,['...WS','WR','WKSGB','KW']);
  const arc:Point[]=Array.from({length:13},(_,i)=>[-3.47*Math.cos(i*pi/12),2.49*Math.sin(i*pi/12)]);
  const deck=slab(arc);
  for(const cx of [-6.84,.1]){
    h.frontage([cx-1.82,front],[cx+1.82,front],'W',7,0,h.seed+13);
    for(let f=0;f<7;f++){
      const y=f*storey;
      k.piece(deck,cx,y+.08,front,1,.19,1,'#bbad96','paving');
      balconyDoor(h,cx+1.83,y+.22,front);
      for(let j=1;j<arc.length;j++){
        const [x,z]=arc[j-1],[xx,zz]=arc[j];
        for(const dy of [.46,1.18])k.rod([cx+x,y+dy,front+z],[cx+xx,y+dy,front+zz],.033,iron);
        k.box(cx+x,y+.73,front+z,.043,.94,.043,iron,'metal');
      }
      if(f && (f+(cx>0?1:0))%3===1)k.piece(h.parts.cloth.quilt,cx+.38,y+1.21,front+2.53,1.27,.76,1,'#b59d83','fabric');
    }
    const foot=arc.map(([x,z]):Point=>[cx+x,front+z]);h.solidOutline(foot);
    for(const j of [0,3,6,9,12]){
      const [x,z]=arc[j],bottom=top-storey+.23,cap=top+.24;
      k.box(cx+x,(bottom+cap)/2,front+z,.082,cap-bottom,.082,iron,'metal');
      k.rod([cx,top+.78,front-.04],[cx+x,top+.25,front+z],.055,stone);
    }
    k.piece(deck,cx,top+.18,front,.99,.095,.99,'#899d91','metal');
  }
  parapet(k,0,top+.14,-.67,19.66,8.23);solar(k,5.96,top+.14,.73);roofDoor(h,-4.28,top+.12,-1.53);
  address(h,2,8.87,3.86,front+.08);
}

export function threeGables(h:Residence){
  const k=h.k,top=h.rect(0,0,22.2,9.8,7,['BWSWSB','KWK','GWKBGW','WKK']);
  for(const [i,x] of [-7.4,0,7.4].entries()){
    const rise=[2.55,3.26,2.29][i];
    ridge(h,x,top+.12,0,10.10,7.30,rise,['#79807a','#727e80','#827f72'][i],pi/2);
    for(const face of [-1,1]){
      k.box(x,top+.93,face*5.06,1.30,.81,.12,'#697a73','metal');
      for(let j=0;j<4;j++)k.box(x,top+.66+j*.185,face*5.15,1.18,.084,.105,stone);
    }
  }
  for(const x of [-3.70,3.70]){
    k.box(x,top+.23,0,.30,.19,10.48,'#84938e','metal');
    drain(k,x,-4.99,top+.21);
  }
  for(const x of [-9.27,9.27])k.box(x,top+1.35,-2.10,.62,1.91,.73,'#997763','brick');
  address(h,3,1.61,3.51,4.99);
}

export function wedgeHome(h:Residence){
  const k=h.k;
  const plan:Point[]=[[-10.65,5.85],[-7.38,7.17],[10.15,1.38],[11.19,.26],[10.83,-1.58],[-6.79,-6.65],[-10.61,-5.44]];
  const top=h.polygon(plan,10,['B','WSGWBR','W','.','WBKSW','G','KWW']);
  const prow:Point[]=[[7.25,2.29],[10.16,1.38],[11.19,.26],[10.83,-1.58],[7.48,-2.49],[10.82,-2.46],[12.90,-.88],[12.87,.76],[11.07,2.24],[7.25,3.41]];
  const lip=slab(prow);
  const [ax,az]=plan[3],[bx,bz]=plan[4],yaw=Math.atan2(az-bz,bx-ax);
  h.frontage(plan[3],plan[4],'K',1);
  for(let i=1;i<=10;i++){
    const y=i*storey;
    k.piece(lip,0,y-.15,0,1,.19,1,'#b8b5a1','paving');
    for(let j=4;j<prow.length;j++)fence(k,prow[j],prow[(j+1)%prow.length],y+.015,.90);
    if(i<10)balconyDoor(h,(ax+bx)/2,y+.066,(az+bz)/2,yaw);
  }
  roofDoor(h,-5.78,top+.15,-1.00);solar(k,-3.02,top+.15,1.97);
  k.rod([9.52,top+.2,0],[9.52,top+1.90,0],.083,iron);
  k.box(-10.74,4.03,-1.30,.18,1.58,1.28,stone);address(h,4,-10.86,4.03,-1.30,-pi/2);
}

export function sawHome(h:Residence){
  const k=h.k,width=23.6,top=h.rect(0,0,width,9.4,6,['WSGRSW','KKW','RWKBWG','WKK']);
  const tooth=profile([[-.5,0],[.5,0],[.5,1]]);
  const w=width/4,rise=2.47,angle=Math.atan2(rise,w);
  for(let i=0;i<4;i++){
    const x=-width/2+(i+.5)*w;
    k.piece(tooth,x,top+.14,0,w,rise,9.46,h.style.wall,'brick');
    k.piece('box',x,top+.23+rise/2,0,9.86,.12,Math.hypot(w,rise)+.18,'#819495','metal',pi/2,-angle);
    k.box(x+w/2-.015,top+rise+.18,0,.23,.17,9.98,stone);
    for(const z of [-3.3,-1.10,1.10,3.3]){
      k.box(x+w/2+.045,top+1.51,z,.10,1.47,2.03,'#789393','glass');
      k.piece(h.parts.window,x+w/2+.103,top+1.51,z,2.01,1.46,1,'#a9b4a7','metal',pi/2);
    }
  }
  for(const x of [-10,-5,0,5,10])k.box(x,top*.5,4.78,.27,top,.26,'#ac8069','brick');
  drain(k,-11.51,-4.85,top);address(h,5,-1.25,3.77,4.81);
}

// Deep, open flower boxes swap places with recessed balconies on successive floors.
export function checkerHome(h:Residence){
  const k=h.k,front=3.91,top=h.rect(0,-.49,21.8,8.8,9,['..S..','BRK','KGBRWG','WKK']);
  for(const [j,x] of [-8.65,-4.38,4.38,8.65].entries()){
    for(let f=0;f<9;f++){
      const y=f*storey,balcony=(f+j)%2===0,d=balcony?1.43:.57;
      const center=balcony?x-.71:x,half=balcony?1.00:1.71;
      h.frontage([center-half,front],[center+half,front],'W',1,y,h.seed+j*21+f*17);
      if(balcony)balconyDoor(h,x+.88,y+.28,front);
      k.box(x,y+.18,front+d/2,3.78,.21,d+.14,stone,'paving');
      k.box(x,y+.64,front+d,3.67,.80,.19,balcony?'#a0a98b':'#ac846d',balcony?'tile':'brick');
      for(const side of [-1,1])k.box(x+side*1.77,y+.63,front+d/2,.15,.83,d,h.style.trim);
      if(balcony)k.piece(h.parts.rail,x,y+.99,front+d/2,3.61,.40,d,iron,'metal');
      else{
        k.box(x,y+1.035,front+d/2,3.4,.09,.40,'#756d57','asphalt');
        for(let p=0;p<6;p++)k.piece('leaf',x-1.23+p*.48,y+1.21+(p%3)*.07,front+d*.72,.34,.27,1,p%2?'#77895d':'#91945f','leaves',p*1.81);
      }
      if(!f)h.solid(x,front+d/2,3.80,d+.20);
    }
  }
  parapet(k,0,top+.13,-.49,21.61,8.58);tank(k,-6.6,top+.15,-1.33,.96);
  for(const x of [3.5,7.35]){k.box(x,top+.39,1.03,3.18,.54,1.28,'#a4866c','brick');plant(k,x,top+.59,1.0,.95);}
  roofDoor(h,-1.20,top+.13,-1.54);address(h,6,1.64,4.05,front+.12);
}

// Two open light wells share a ground-floor crossing under the central spine.
// Above the crossing, the inner bar and the front bar are occupied flats.
export function doubleCourt(h:Residence){
  const k=h.k;
  const back=h.rect(0,-6,25.6,4.10,8,['WSKSW','KW','GWKBWKG','WK']);
  for(const side of [-1,1]){
    const x=side*10.75;
    const top=h.rect(x,0,4.10,7.93,7,['',side<0?'WRW':'KGW','',side<0?'GWK':'RWR']);
    parapet(k,x,top+.13,0,3.97,7.84);drying(h,x,top+.13,0,2.64);
  }
  const middle=h.rect(0,0,3.58,7.94,7,['','WKW','','KWW'],storey);
  for(const z of [-3.38,3.37])for(const x of [-1.53,1.53]){
    k.box(x,storey/2,z,.38,storey,.42,stone);h.solid(x,z,.39,.43);
  }
  for(const [x,w] of [[-10.32,4.96],[0,3.54],[10.32,4.96]]){
    h.rect(x,5.99,w,4.08,1,['S','','','']);
  }
  const front=h.rect(0,5.99,25.6,4.08,6,['GWBRWBG','WK','WBKWKWB','KW'],storey);
  parapet(k,0,front+.13,5.99,25.4,3.94);parapet(k,0,back+.13,-6,25.42,3.98);
  parapet(k,0,middle+.13,0,3.4,7.8);roofDoor(h,-5.44,back+.14,-5.90);solar(k,5.80,front+.12,6.14);
  for(const s of [-1,1]){
    k.box(s*5.35,.011,0,6.64,.035,8.04,'#b1a58e','paving');
    bench(k,s*7.33,.028,2.38,1.85);h.solid(s*7.33,2.38,1.90,.56);
    k.box(s*6.99,.22,-1.64,1.21,.44,.88,'#9c8970','brick');plant(k,s*6.99,.42,-1.64,.93);h.solid(s*6.99,-1.64,1.24,.90);
    clothesline(k,h.parts.cloth,s*5.25,storey*(s<0?2:4)+1.76,-.63,6.96,h.seed+(s+1));
  }
  clothesline(k,h.parts.cloth,-5.25,storey*5+1.83,1.40,6.96,h.seed+5);
  address(h,7,-1.46,3.91,8.13);
}

export function tankHouse(h:Residence){
  const k=h.k;
  const low=h.rect(-4.28,0,12.9,9.24,7,['RSGW','','BWKW','WKK']);
  const high=h.rect(6.22,-.55,8.1,10.34,9,['GSR','KWB','WBG',''],0);
  parapet(k,-4.28,low+.13,0,12.73,9.11);parapet(k,6.22,high+.13,-.55,7.98,10.15);
  const x=5.84,z=-.17,w=4.76,d=3.53;
  for(const dx of [-w/2+.29,w/2-.29])for(const dz of [-d/2+.25,d/2-.25])
    k.box(x+dx,high+1.05,z+dz,.20,2.04,.20,'#697a73','metal');
  for(const s of [-1,1]){
    k.rod([x-w/2+.28,high+.16,z+s*(d/2-.25)],[x+w/2-.28,high+2.03,z+s*(d/2-.25)],.061,iron);
    k.rod([x-w/2+.28,high+2.03,z+s*(d/2-.25)],[x+w/2-.28,high+.16,z+s*(d/2-.25)],.061,iron);
  }
  k.box(x,high+2.06,z,w+.87,.16,d+.92,cement,'metal');
  k.box(x,high+3.25,z,w,2.28,d,'#89a296','metal');
  for(let j=0;j<=4;j++)for(const s of [-1,1]){
    k.box(x+w*(j/4-.5),high+3.25,z+s*d/2,.072,2.35,.090,iron,'metal');
    k.box(x+s*w/2,high+3.25,z+d*(j/4-.5),.090,2.35,.072,iron,'metal');
  }
  for(const dy of [2.15,3.23,4.39]){
    k.box(x,high+dy,z,w+.10,.08,d+.10,'#a4b0a1','metal');
  }
  k.box(x,high+4.49,z,w+.23,.13,d+.23,'#a3aca1','metal');
  for(const dx of [-.32,.32])k.box(x+dx,high+2.30,z+d/2+.57,.059,4.48,.065,iron,'metal');
  for(let j=0;j<14;j++)k.box(x,high+.31+j*.30,z+d/2+.57,.67,.044,.059,iron,'metal');
  k.rod([x+w/2,high+2.57,z-.52],[x+w/2+.44,high+2.57,z-.52],.097,iron);
  k.rod([x+w/2+.44,high+2.57,z-.52],[x+w/2+.44,high+.13,z-.52],.097,iron);
  roofDoor(h,-6.40,low+.15,-1.48);drying(h,-2.55,low+.13,1.40,3.63);address(h,8,2.82,4.29,4.74);
}

export function bambooHome(h:Residence){
  const k=h.k,front=3.69,top=h.rect(0,-.71,21.4,8.80,8,['..S..','BKW','WKGBWK','WKK']);
  const tones=['#ad9369','#bba174','#a28b67','#c3ac80'];
  for(const [bay,x] of [-8.29,-4.27,4.27,8.29].entries()){
    h.frontage([x-1.71,front],[x+1.71,front],'R',8,0,h.seed+bay*7);
    for(let f=1;f<8;f++){
      const y=f*storey,drop=.34+((f*5+bay*3)%8)*.21,w=2.94,z=front+1.32;
      k.box(x,y+2.57,z-.15,w+.20,.095,.55,'#8e9f8d','metal');
      k.rod([x-w/2,y+2.47,z],[x+w/2,y+2.47,z],.091,tones[(bay+f)%4]);
      const slats=Math.ceil(drop/.12);
      for(let j=0;j<slats;j++)k.box(x,y+2.41-(j+.5)*drop/slats,z,w,drop/slats*.78,.05,tones[(bay+f+(j%4===0?1:0))%4]);
      for(const dx of [-.90,.91])k.box(x+dx,y+2.42-drop/2,z+.034,.022,drop,.022,'#826b52');
      k.rod([x+w/2+.06,y+2.43,z],[x+w/2+.06,y+1.20,z+.022],.010,'#898573');
    }
  }
  ridge(h,-5.25,top+.12,-.75,10.88,8.9,1.69,'#7a8073');
  parapet(k,5.49,top+.14,-.71,10.23,8.65);drying(h,5.50,top+.14,.54,4.90);
  roofDoor(h,7.59,top+.13,-2.72);address(h,9,1.38,3.49,front+.12);
}

export function blueStair(h:Residence){
  const k=h.k,front=3.36,cx=-4.90,r=3.12,levels=9,top=h.rect(0,-.87,19.8,8.46,levels,['..WSG','KGW','BKWGWB','RWK']);
  const arc:Point[]=Array.from({length:13},(_,n)=>[cx-r*Math.cos(n*pi/12),front+r*Math.sin(n*pi/12)]);
  const drum=slab(arc);h.solidOutline(arc);
  for(let f=0;f<levels;f++){
    const y=f*storey;
    k.piece(drum,0,y+.02,0,1,.19,1,stone,'paving');
    for(let j=0;j<8;j++){
      k.box(cx-1.64+j*.44,y+.20+j*.175,front+.69,.46,.17,.88,'#a4ab9e','paving');
      k.box(cx+1.46-j*.44,y+1.63+j*.169,front+1.71,.46,.17,.87,'#a4ab9e','paving');
    }
    k.rod([cx-1.65,y+1.08,front+1.20],[cx+1.44,y+2.32,front+1.20],.040,iron);
    for(let j=1;j<arc.length;j++){
      const [a,b]=arc[j-1],[c,d]=arc[j],x=(a+c)/2,z=(b+d)/2,yaw=Math.atan2(b-d,c-a),w=Math.hypot(c-a,d-b);
      if(!f&&(j===6||j===7)){
        k.box(x,1.43,z,w-.06,2.43,.067,'#91b1ae','pane',yaw);
        k.box(x,.52,z,w,.65,.092,iron,'metal',yaw);
        k.box(x,2.39,z,w,.14,.095,'#a5b4ab','metal',yaw);
        k.box(x,2.65,z,w+.04,.37,.12,stone,'metal',yaw);
        const along=j===6?.25:-.25;
        k.box(x+along*Math.cos(yaw)+.073*Math.sin(yaw),1.12,z-along*Math.sin(yaw)+.073*Math.cos(yaw),.044,.29,.073,iron,'metal',yaw);
      }else{
        k.box(x,y+1.46,z,w+.013,2.52,.059,j%3?'#79a4ad':'#97b5ae','pane',yaw);
        for(const dy of [.32,1.22,2.08,2.70])k.box(x,y+dy,z,w+.059,.063,.109,'#9caeac','metal',yaw);
      }
      k.box(a,y+1.39,b,.068,2.67,.07,'#879c99','metal');
    }
  }
  k.piece(drum,0,top+.085,0,1,.21,1,'#8ca0a2','metal');
  roofDoor(h,cx,top+.16,1.89);solar(k,5.42,top+.14,-1.90);parapet(k,0,top+.12,-.87,19.65,8.30);
  address(h,10,8.64,3.98,front+.11);
}

export function redStar(h:Residence){
  const k=h.k,top=h.rect(0,.46,7.28,10.21,7,['WSW','','KBW','']);
  for(const s of [-1,1]){
    const x=s*7.94;
    const low=h.rect(x,-.31,8.60,8.67,6,['BGS',s>0?'WK':'','KWB',s<0?'KW':'']);
    ridge(h,x,low+.13,-.31,8.56,8.82,1.82,'#926f61');
    for(const band of [.64,2*storey,low-.43])k.box(x,band,4.09,8.64,.20,.31,stone);
    for(const dx of [-3.9,3.9])k.box(x+dx,low*.5,4.10,.38,low-.90,.29,h.style.trim);
  }
  const face=5.64;
  ridge(h,0,top+.12,.46,10.33,7.55,2.35,'#88776b',pi/2);
  const pediment=profile([[-4.22,0],[4.22,0],[4.22,.37],[3.67,.37],[0,2.87],[-3.67,.37],[-4.22,.37]]);
  k.piece(pediment,0,top-.07,face,1,1,.52,'#cdbb9e','paint');
  for(const side of [-1,1])k.rod([side*3.99,top+.32,face+.30],[0,top+2.83,face+.30],.114,stone);
  const star:Point[]=Array.from({length:10},(_,i)=>{const a=(i/5+.5)*pi,r=i%2?.36:.83;return [r*Math.cos(a),r*Math.sin(a)];});
  k.piece(profile(star),0,top+1.16,face+.34,1,1,.14,'#a15e4d','brick');
  for(const x of [-3.34,3.34]){
    k.box(x,top*.50,face,.42,top,.37,stone);k.box(x,2.86,face+.02,.64,.23,.55,'#d3c3aa');
  }
  for(const x of [-1.36,1.36]){
    k.box(x,.16,face+1.13,.44,.32,.45,stone,'paving');
    k.box(x,1.42,face+1.13,.26,2.42,.27,'#b19479','brick');
    k.box(x,2.59,face+1.13,.40,.21,.41,stone);h.solid(x,face+1.13,.44,.45);
  }
  k.box(0,2.78,face+.62,3.46,.23,1.83,stone);
  address(h,11,2.13,3.37,face+.03);
}

function vineFrame(h:Residence,x:number,y:number,z:number,w:number,d:number,seed:number){
  const k=h.k;
  for(const dx of [-w/2,w/2])for(const dz of [-d/2,d/2])k.box(x+dx,y+1.18,z+dz,.10,2.36,.11,'#867c62');
  for(const s of [-1,1])k.box(x,y+2.34,z+s*d/2,w+.42,.12,.11,'#998b6f');
  for(let j=0;j<7;j++){
    const xx=x+(j/6-.5)*w;
    k.box(xx,y+2.45,z,.09,.09,d+.44,'#9b8a6c');
    for(let n=0;n<4;n++){
      const zz=z-d/2+(n+.47)*d/4,a=j*2.27+n+seed;
      k.piece('leaf',xx+.20*Math.sin(a),y+2.51+.10*Math.cos(a),zz,.46,.39,1,n%3?'#718451':'#8f9a66','leaves',a,-.67);
      if((j*3+n+seed)%5===0)k.piece('ball',xx,y+2.24,zz,.084,.16,.09,'#7f796c');
    }
  }
}
export function grapeRow(h:Residence){
  const k=h.k;
  for(const [i,[x,z,floors]] of [[-8.7,-.23,5],[-2.9,.43,6],[2.9,-.43,5],[8.7,-.13,4]].entries()){
    const front=z+3.92,wallZ=front+3.72;
    const top=h.rect(x,z,5.8,7.84,floors,[['WSB','RSW','GSW','WSR'][i],i===3?'KW':'','KWB',i===0?'WK':'']);
    ridge(h,x,top+.14,z,7.95,5.62,1.32+i*.16,['#917563','#82877d','#9b7560','#8e8070'][i],pi/2);
    const lintel=['#9e8a70','#8d9f91','#ae9276','#b6a78d'][i];
    for(const side of [-1,1]){
      const xx=x+side*1.93;k.box(xx,.48,wallZ,1.85,.96,.24,lintel,'brick');h.solid(xx,wallZ,1.87,.26);
      k.box(xx,.99,wallZ,1.97,.10,.32,stone);
      const post=x+side*.94;k.box(post,.68,wallZ,.23,1.36,.29,stone,'brick');
    }
    k.box(x-2.84,.49,(front+wallZ)/2,.17,.98,wallZ-front,lintel,'brick');h.solid(x-2.84,(front+wallZ)/2,.18,wallZ-front);
    k.box(x,.024,front+1.85,1.70,.046,3.73,'#b5ad98','paving');
    if(i%2===0){
      vineFrame(h,x,0,front+2.04,3.84,2.27,i+1);
      for(const dx of [-1.92,1.92])for(const dz of [-1.135,1.135])h.solid(x+dx,front+2.04+dz,.13,.14);
    }else{plant(k,x+1.90,.03,front+2.62,1.61);h.solid(x+1.90,front+2.62,.86,.86);}
    k.box(x+1.36,top+1.25,z-2.16,.54,1.57,.62,'#9c7b65','brick');
    if(i===3){bicycle(k,x+.72,z-4.53);h.solid(x+.72,z-4.53,1.76,.37);}
    if(i===0)address(h,12,x-2.1,3.69,front+.09);
  }
}

export function pinwheel(h:Residence){
  const k=h.k;
  const plan:Point[]=[[-4.40,10.3],[1.8,10.3],[1.8,4.40],[10.3,4.4],[10.3,-1.8],[4.4,-1.8],[4.4,-10.3],[-1.8,-10.3],[-1.8,-4.4],[-10.3,-4.4],[-10.3,1.8],[-4.4,1.8]];
  const top=h.polygon(plan,10,['BG','KS','WBR','RG','WK','WGS','BW','KS','GBW','GB','WS','KWG']);
  for(let i=0;i<4;i++){
    const a=i*pi/2,c=Math.cos(a),s=Math.sin(a),x=-1.3*c+7.10*s,z=7.10*c+1.30*s;
    k.piece('box',x,top+.83,z,5.49,.19,6.07,'#879c99','metal',a,-.17);
    for(const dx of [-2.53,2.53]){
      const xx=(dx-1.3)*c+9.86*s,zz=9.86*c-(dx-1.3)*s;
      k.box(xx,top+.76,zz,.15,1.51,.19,stone,'paint',a);
    }
  }
  const lantern:Point[]=[[-2.1,2.1],[2.1,2.1],[2.1,-2.1],[-2.1,-2.1]];
  const head=h.polygon(lantern,1,['K','W','K','W'],top+.14);aerial(k,0,head+.42,0);
  address(h,13,-3.49,3.64,10.38);
}

const rampHeight=2.44,rampStart=-8.60,rampEnd=7.40,divider=7.12;
export function switchbackFloor(x:number,z:number){
  if(x>=-11.3 && x<=11.3 && z>=2.55 && z<=5.05)return rampHeight;
  if(z<5.05||z>9.22 || x< -11.3 || x>10.32)return 0;
  if(x>=rampEnd)return rampHeight/2;
  const t=THREE.MathUtils.clamp((x-rampStart)/(rampEnd-rampStart),0,1);
  return z<=divider?rampHeight*(1-t/2):rampHeight*t/2;
}
export function rampHome(h:Residence){
  const k=h.k,y=rampHeight;
  k.box(0,y/2,-1.60,23.22,y,8.46,'#9fa394','paving');h.solid(0,-1.60,23.22,8.46);
  const top=h.rect(0,-1.60,23.22,8.46,7,['WSBWSW','WKK','BRKWGB','KW'],y,true);
  for(const x of [-8.79,-4.36,0,4.36,8.79])k.box(x,1.52,-5.89,2.09,.65,.10,'#74827c','metal');
  k.box(0,y/2,3.80,22.6,y,2.50,'#aaa791','paving');
  const half=y/2,len=rampEnd-rampStart;
  const lower=profile([[rampStart,0],[rampEnd,0],[rampEnd,half]]);
  const upper=profile([[rampStart,0],[rampEnd,0],[rampEnd,half],[rampStart,y]]);
  k.piece(lower,0,0,(divider+9.22)/2,1,1,9.22-divider,'#b3af99','paving');
  k.piece(upper,0,0,(5.05+divider)/2,1,1,divider-5.05,'#aaa58e','paving');
  k.box(8.86,half/2,7.135,2.92,half,4.17,stone,'paving');
  k.box(-9.95,y/2,6.085,2.70,y,2.07,stone,'paving');
  function rail(a:Point,b:Point,ay:number,by:number){
    const n=Math.ceil(Math.hypot(b[0]-a[0],b[1]-a[1])/1.35);
    for(const dy of [.48,1.02])k.rod([a[0],ay+dy,a[1]],[b[0],by+dy,b[1]],.040,iron);
    for(let i=0;i<=n;i++)k.box(a[0]+(b[0]-a[0])*i/n,ay+(by-ay)*i/n+.51,a[1]+(b[1]-a[1])*i/n,.056,1.02,.056,iron,'metal');
    h.solid((a[0]+b[0])/2,(a[1]+b[1])/2,Math.abs(b[0]-a[0])+.07,Math.abs(b[1]-a[1])+.07);
  }
  rail([rampStart,9.21],[rampEnd,9.21],0,half);
  rail([rampEnd,9.21],[10.30,9.21],half,half);rail([10.30,9.21],[10.30,5.09],half,half);
  rail([-11.25,divider],[rampStart,divider],y,y);rail([rampStart,divider],[rampEnd-.18,divider],y,half);
  rail([rampStart,5.05],[11.25,5.05],y,y);rail([-11.25,divider],[-11.25,2.69],y,y);
  for(let i=1;i<24;i++){
    const t=i/24,x=rampStart+len*t;
    k.piece('box',x,half*t+.012,8.17,.085,.018,1.82,'#969980','paving');
  }
  roofDoor(h,5.69,top+.14,-2.43);solar(k,-6.86,top+.14,-3.06);drying(h,-1.90,top+.14,.02,3.95);
  parapet(k,0,top+.14,-1.60,23.07,8.31);address(h,14,-1.07,4.18,2.72);
}

function tiledPavilion(h:Residence,x:number,y:number,z:number){
  const k=h.k,n=8,r=2.45;
  const point=(a:number,rad:number):Point=>[x+Math.sin(a)*rad,z+Math.cos(a)*rad];
  const base=slab(Array.from({length:n},(_,j)=>point(j*pi/4,r+.29)));
  k.piece(base,0,y,0,1,.23,1,stone,'paving');
  const verts:number[]=[];
  for(let j=0;j<n;j++){
    const a=(j+.5)*pi/4,b=a+pi/4,[xx,zz]=point(a,r);
    k.box(xx,y+1.51,zz,.17,2.56,.17,'#9b7862','brick',a);
    const [ax,az]=point(a,r+.87),[bx,bz]=point(b,r+.87),[mx,mz]=point((a+b)/2,r+.57);
    const [ux,uz]=point(a,r*.55),[vx,vz]=point(b,r*.55);
    const A=[ax,y+3.16,az],B=[bx,y+3.16,bz],M=[mx,y+2.91,mz],U=[ux,y+3.40,uz],V=[vx,y+3.40,vz],peak=[x,y+4.75,z];
    verts.push(...A,...M,...U,...M,...V,...U,...M,...B,...V,...U,...V,...peak);
    k.rod(A,U,.085,'#70948a');k.rod(U,peak,.082,'#70948a');k.rod(A,M,.074,'#82978c');k.rod(M,B,.074,'#82978c');
    const [nx,nz]=point(b,r);k.rod([xx,y+2.76,zz],[nx,y+2.76,nz],.111,'#8c7965');
  }
  // Both surfaces of the upswept tiled eaves are visible to a circling passenger.
  const roof=new THREE.BufferGeometry(),bottom:number[]=[];
  for(let i=0;i<verts.length;i+=9)for(const d of [0,6,3])bottom.push(verts[i+d],verts[i+d+1]-.07,verts[i+d+2]);
  roof.setAttribute('position',new THREE.Float32BufferAttribute(verts.concat(bottom),3));roof.computeVertexNormals();
  k.piece(roof,0,0,0,1,1,1,'#658d83','roofTile');k.piece('ball',x,y+4.90,z,.19,.26,.19,'#8b9c85','metal');
}
export function lanternTower(h:Residence){
  const k=h.k;
  const base:Point[]=[[-6.7,5.68],[4.48,5.68],[7.72,2.39],[7.72,-4.03],[5.96,-5.91],[-5.93,-5.91],[-7.72,-4.03],[-7.72,4.62]];
  const low=h.polygon(base,9,['GSWR','G','WSG','K','BGWK','W','WBR','K']);
  const crown:Point[]=[[-3.44,4.23],[3.44,4.23],[5.22,2.44],[5.22,-2.44],[3.44,-4.23],[-3.44,-4.23],[-5.22,-2.44],[-5.22,2.44]];
  const top=h.polygon(crown,2,['WG','W','GW','K','WB','K','GW','W'],low+.15);
  tiledPavilion(h,0,top+.14,-.32);
  for(const x of [-5.64,5.64])k.box(x,low+.79,-2.53,1.20,1.33,1.16,'#9a8e75','brick');
  drain(k,-6.28,5.75,low);address(h,15,-1.38,4.40,5.78);
}
