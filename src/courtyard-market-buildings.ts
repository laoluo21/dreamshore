import * as THREE from 'three';
import {StreetKit,ac,feltRoof,type Finish} from './courtyard-kit.ts';
import {cart,checkout,fruitBin,gondola,lantern,pack,type Solid,type Stock} from './courtyard-market-goods.ts';

export type MarketKind='clock'|'depot'|'coop'|'ocean'|'sweets';
export type MarketLot={kind:MarketKind;name:string;x:number;z:number;turn:0|1|2|-1;w:number;d:number;eave:number;wall:string;accent:string;trim:string};
export const marketLots:MarketLot[]=[
  {kind:'clock',name:'万家福百货超市',x:-48,z:28.5,turn:0,w:30,d:17.8,eave:7.1,wall:'#c7a18a',accent:'#a44235',trim:'#d3ba94'},
  {kind:'depot',name:'大丰仓储超市',x:-140,z:-83,turn:1,w:33.6,d:20.8,eave:5.75,wall:'#9ca9a3',accent:'#365b78',trim:'#d49a4d'},
  {kind:'coop',name:'丰登供销超市',x:83.5,z:.5,turn:0,w:27.8,d:16.6,eave:5.42,wall:'#c7bea3',accent:'#426e5c',trim:'#b9b493'},
  {kind:'ocean',name:'海星量贩广场',x:174,z:-83,turn:-1,w:31.8,d:18.4,eave:7.55,wall:'#a4b8b8',accent:'#316a88',trim:'#c4cebb'},
  {kind:'sweets',name:'团圆食品大卖场',x:55,z:-121,turn:2,w:27.2,d:17.6,eave:6.12,wall:'#cba487',accent:'#9e4149',trim:'#dec194'},
];
export type Poster=(k:StreetKit,cell:number,x:number,y:number,z:number,w:number,h:number,yaw?:number)=>void;
const pi=Math.PI,cream='#f2ddb0',metal='#89968f',red='#ac3e37',gold='#c89d54';
const doorHalf=1.60;

function strip(k:StreetKit,a:number[],b:number[],w:number,d:number,col:string,finish:Finish='metal'){
  // Wide sheets that span a pitched roof; the segment lies in the XY plane.
  const dx=b[0]-a[0],dy=b[1]-a[1],length=Math.hypot(dx,dy);
  k.piece('box',(a[0]+b[0])/2,(a[1]+b[1])/2,(a[2]+b[2])/2,d,w,length+.03,col,finish,pi/2,-Math.atan2(dy,dx));
}
function letterboard(k:StreetKit,words:string,x:number,y:number,z:number,w:number,h:number,bg:string,ink=cream){
  k.box(x,y,z,w+.25,h+.16,.30,'#685f50','metal');
  k.box(x,y,z+.15,w,h,.15,bg,'metal');
  for(const side of [-1,1])k.box(x,y+side*(h/2-.08),z+.24,w-.12,.045,.035,gold,'metal');
  const glyphs=k.sign([words],x,y,z+.29,w*.95,h*.87,ink,'#00000000');
  const edge=glyphs.clone();edge.position.x+=.035;edge.position.y-=.036;edge.position.z-=.043;k.group.add(edge);
}
function framedPrint(k:StreetKit,poster:Poster,cell:number,x:number,y:number,z:number,w:number,h:number,yaw=0){
  k.box(x,y,z,w+.18,h+.18,.13,'#a89d83','metal',yaw);
  poster(k,cell,x+.079*Math.sin(yaw),y,z+.079*Math.cos(yaw),w,h,yaw);
}
function shopFloor(k:StreetKit,l:MarketLot){
  const g=new THREE.PlaneGeometry(l.w,l.d).rotateX(-pi/2),floor=new THREE.MeshStandardMaterial({color:'#d6ccaf',roughness:.47,metalness:.07});
  const uv=g.getAttribute('uv');
  for(let i=0;i<uv.count;i++)uv.setXY(i,uv.getX(i)*l.w,uv.getY(i)*l.d);
  floor.onBeforeCompile=shader=>{
    shader.vertexShader='varying vec2 shopFloorUV;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nshopFloorUV=uv;');
    shader.fragmentShader='varying vec2 shopFloorUV;\n'+shader.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
      vec2 tile=shopFloorUV/.66,cell=floor(tile),d=.5-abs(fract(tile)-.5),aa=max(fwidth(tile),vec2(.001));
      float grout=min(smoothstep(.009,.014+aa.x,d.x),smoothstep(.009,.014+aa.y,d.y));
      float n=fract(sin(dot(cell,vec2(65.17,27.33)))*3489.75);
      diffuseColor.rgb*=mix(.69,.93+.07*n,grout);
      if(mod(cell.x,6.)==2. && mod(cell.y,6.)==2.)diffuseColor.rgb*=vec3(.77,.80,.72);`);
  };
  floor.userData.preserveShading=true;
  const slab=new THREE.Mesh(g,floor);slab.position.y=.048;slab.receiveShadow=true;k.group.add(slab);
  for(const x of [-l.w/2+1.05,l.w/2-1.05])k.box(x,.056,0,.16,.011,l.d-.72,l.trim);
  for(const z of [-l.d/2+.61,l.d/2-.66])k.box(0,.055,z,l.w-2.1,.01,.16,l.trim);
}

// The fixed shopfront, two retracting leaves and their collision share a single opening.
function entrance(k:StreetKit,l:MarketLot,solid:Solid){
  const front=l.d/2,height=3.28;
  for(const side of [-1,1]){
    const w=l.w/2-doorHalf,x=side*(doorHalf+w/2);
    k.box(x,.28,front,w,.56,.28,l.trim,'tile');
    k.box(x,1.84,front,w,2.58,.096,'#a8bdb4','pane');
    for(let j=0;j<=Math.ceil(w/2.24);j++){
      const u=side*(doorHalf+w*j/Math.ceil(w/2.24));
      k.box(u,1.68,front+.04,.090,3.26,.14,metal,'metal');
    }
    for(const y of [.58,2.68,3.20])k.box(x,y,front+.045,w,.077,.14,metal,'metal');
    k.box(x,1.16,front+.081,w,.069,.023,l.accent,'metal');
    solid(x,front,w,.30);
  }
  k.box(0,3.31,front,l.w,.23,.30,l.trim,'metal');
  k.box(0,2.85,front-.16,6.50,.21,.31,metal,'metal');
  k.box(0,.072,front-.14,6.45,.023,.16,metal,'metal');
  k.box(0,2.99,front+.02,.43,.17,.17,'#485752','metal');
  const leaves=[-1,1].map(side=>{
    const leaf=new StreetKit(k.group,'平移玻璃门',k.atlas,k.surfaces);
    leaf.box(0,1.44,0,doorHalf,2.66,.065,'#b2c3b7','pane');
    for(const dx of [-.76,.76])leaf.box(dx,1.44,0,.064,2.67,.091,'#9ea79a','metal');
    for(const y of [.14,.32,2.75])leaf.box(0,y,0,doorHalf,.071,.094,metal,'metal');
    leaf.box(0,1.14,0,doorHalf,.078,.087,l.accent,'metal');
    leaf.box(-side*.59,1.02,.067,.04,.36,.073,metal,'metal');
    const group=leaf.finish();group.position.set(side*doorHalf/2,0,front-.16);
    return group;
  });
  return {leaves,front,half:doorHalf};
}
function baseShop(k:StreetKit,l:MarketLot,solid:Solid){
  const {w,d,eave}=l,back=-d/2,front=d/2,wall=l.kind==='depot'?'metal':l.kind==='clock'?'brick':'tile';
  shopFloor(k,l);
  k.box(0,eave/2,back,w,eave,.30,l.wall,wall);solid(0,back,w,.31);
  for(const s of [-1,1]){
    k.box(s*w/2,eave/2,0,.30,eave,d,l.wall,wall);solid(s*w/2,0,.31,d);
    k.box(s*(w/2-.17),.48,0,.043,.84,d-.30,l.trim,'paint');
    k.box(s*w/2,.39,0,.39,.78,d+.12,l.trim,'tile');
    for(let i=0;i<3;i++){
      const z=(i-1)*d*.28,x=s*(w/2+.155),wy=eave-.99;
      k.box(x,wy,z,.095,1.03,2.64,'#708981','glass');
      for(const dz of [-1.30,0,1.30])k.box(x+s*.059,wy,z+dz,.072,1.10,.060,metal,'metal');
      k.box(x+s*.07,wy-.56,z,.21,.10,2.81,l.trim);
    }
    k.box(s*(w/2-.34),eave/2,back-.18,.14,eave,.15,metal,'metal');
  }
  k.box(0,(3.37+eave)/2,front,w,eave-3.37,.30,l.wall,wall);
  k.box(0,.48,back+.174,w-.3,.85,.048,l.trim);
  // Delivery shutters, loading buffers and a staff door give the rear its own elevation.
  const dock=l.kind==='depot'?2:1;
  for(let j=0;j<dock;j++){
    const x=(j-(dock-1)/2)*4.37-w*.11,z=back-.18;
    k.box(x,1.73,z,3.77,3.4,.16,'#899790','metal');
    for(let n=0;n<13;n++)k.box(x,.20+n*.249,z-.10,3.62,.038,.065,'#a8b0a0','metal');
    for(const s of [-1,1])k.box(x+s*1.92,1.68,z,.14,3.36,.21,metal,'metal');
    k.box(x,3.58,z-.52,4.25,.16,1.39,l.accent,'metal');
    for(const dx of [-1.57,1.57])k.box(x+dx,.45,z-.15,.32,.37,.18,'#555751');
    const inner=back+.19;
    k.box(x,1.31,inner,3.51,2.57,.07,'#818d84','metal');
    for(let slat=0;slat<9;slat++)k.box(x,.27+slat*.27,inner+.06,3.48,.035,.044,'#a7ad9e','metal');
    for(const s of [-1,1])k.box(x+s*1.78,1.34,inner+.09,.11,2.67,.12,metal,'metal');
    k.box(x,2.72,inner+.12,3.76,.26,.27,l.trim,'metal');
  }
  const sx=w*.31;k.box(sx,1.10,back-.20,1.16,2.19,.15,'#61746c','metal');
  k.box(sx,1.58,back-.29,.57,.57,.031,'#7d9390','glass');
  k.box(sx+.34,1.02,back-.31,.045,.23,.06,metal,'metal');
  k.sign(['收 货 处'],-w*.11,2.73,back+.46,2.19,.25,'#625643','#dcceaa');
  return entrance(k,l,solid);
}
function clockShop(k:StreetKit,l:MarketLot,p:Poster){
  const f=l.d/2,t=l.eave;
  k.box(0,t,0,l.w+.48,.23,l.d+.48,l.trim,'paving');feltRoof(k,0,t+.12,0,l.w,l.d);
  for(const x of [-12,-8,-4,0,4,8,12]){
    k.box(x,5.55,f+.10,2.48,1.58,.14,'#6b8380','glass');
    for(const dx of [-1.21,0,1.21])k.box(x+dx,5.55,f+.19,.10,1.6,.09,l.trim);
    k.box(x,4.69,f+.14,2.8,.12,.32,l.trim);
  }
  const tx=-10.35;
  k.box(tx,t+2.02,f-2.62,5.13,4.10,5.29,'#ad7760','brick');
  for(const side of [-1,1]){
    k.box(tx+side*2.42,t+2.05,f+.042,.26,4.14,.30,l.trim,'tile');
    k.box(tx,t+2.67,f-2.62+side*2.69,3.02,2.86,.13,'#bdab87');
    const z=f-2.62+side*2.79,cy=t+2.68;
    k.piece('post',tx,cy,z,1.29,.13,1.29,'#e3d4ab','paint',0,pi/2);
    for(let i=0;i<12;i++){
      const a=i*pi/6;
      k.rod([tx+.91*Math.sin(a),cy+.91*Math.cos(a),z+side*.10],[tx+1.12*Math.sin(a),cy+1.12*Math.cos(a),z+side*.10],.038,'#565b54');
    }
    k.rod([tx,cy,z+side*.15],[tx-side*.52,cy+.30,z+side*.15],.073,'#504e45');
    k.rod([tx,cy,z+side*.16],[tx+side*.34,cy+.83,z+side*.16],.046,'#564d3e');
  }
  k.box(tx,t+4.20,f-2.62,5.66,.29,5.80,l.trim);
  k.piece(new THREE.ConeGeometry(3.92,1.30,4).rotateY(pi/4),tx,t+4.96,f-2.62,1,1,1,'#856c5e','roofTile');
  for(const x of [-14.50,-5.91,5.65,14.50])k.box(x,2.19,f+.26,.53,4.39,.53,'#ba8a73','brick');
  k.box(0,3.50,f+.98,l.w+.47,.24,2.50,'#b48a6e','tile');
  letterboard(k,l.name,1.80,4.17,f+.77,17.0,1.68,l.accent);
  for(const x of [-6.95,-3.56,0,3.56,6.95])lantern(k,x,2.66,f+1.94,.34);
  framedPrint(k,p,0,10.94,1.86,f+.24,2.56,2.42);
  ac(k,7.4,t+.35,-3.10);ac(k,8.63,t+.35,-3.10);
}
function depotShop(k:StreetKit,l:MarketLot,p:Poster){
  const f=l.d/2,half=l.w/2+.32,rise=4.05,count=20;
  const arc=(i:number):number[]=>[-half*Math.cos(pi*i/count),l.eave+rise*Math.sin(pi*i/count),0];
  for(let i=1;i<=count;i++){
    const a=arc(i-1),b=arc(i);
    for(const [z,d,finish] of [[-l.d*.295,l.d*.41,'metal'],[-l.d*.0275,l.d*.125,'pane'],[l.d*.268,l.d*.465+.38,'metal']] as const){
      strip(k,[a[0],a[1],z],[b[0],b[1],z],.15,d,finish==='pane'?'#9dbac0':i%4?'#8399a3':'#8c9faa',finish);
    }
    for(const z of [-f,-l.d*.23,0,l.d*.23,f]){
      const edgeA=[a[0],a[1]-.09,z],edgeB=[b[0],b[1]-.09,z];
      k.rod(edgeA,edgeB,.088,'#597887');
      if(i%2===0){
        k.rod([a[0],l.eave-.22,z],edgeB,.054,'#70878b');
        k.rod(edgeB,[b[0],l.eave-.22,z],.040,'#788c8d');
      }
    }
  }
  // An actual segmental clerestory closes each gable but leaves the curved steel ribs legible inside.
  const shape=new THREE.Shape();shape.moveTo(-half,l.eave-.04);
  for(let i=0;i<=count;i++){const [x,y]=arc(i);shape.lineTo(x,y);}
  shape.lineTo(half,l.eave-.04);shape.closePath();
  const g=new THREE.ExtrudeGeometry(shape,{depth:.11,bevelEnabled:false});
  for(const z of [-f,f]){
    k.piece(g,0,0,z,1,1,1,'#a2b6b2','pane');
    for(let u=2;u<count;u+=2){const [x,y]=arc(u);k.box(x,(y+l.eave)/2,z+.07,.12,y-l.eave,.15,'#536e7b','metal');}
  }
  for(const z of [-f,-l.d*.23,0,l.d*.23,f])k.rod([-half,l.eave-.22,z],[half,l.eave-.22,z],.098,'#5e7b87');
  for(const s of [-1,1])for(let j=0;j<21;j++)k.box(s*(l.w/2+.16),2.63,-f+.36+j*(l.d-.72)/20,.12,4.91,.10,'#7f9295','metal');
  k.box(0,3.65,f+1.64,l.w-.25,.22,3.52,l.accent,'metal');
  for(const x of [-14.3,14.3])k.box(x,1.80,f+2.92,.20,3.60,.20,'#746d58','metal');
  letterboard(k,l.name,0,5.25,f+.24,18.5,2.00,l.accent);
  for(const x of [-12.2,12.2])for(let j=0;j<3;j++)k.box(x+(j-1)*.64,4.98,f+.23,.32,1.14,.12,l.trim,'metal');
  framedPrint(k,p,1,-9.69,1.75,f+.25,2.25,2.16);
}
function hip(k:StreetKit,x:number,y:number,z:number,w:number,d:number,rise:number,col:string){
  const t=Math.min(w*.28,d*.46),a=[-w/2,0,d/2],b=[w/2,0,d/2],c=[w/2,0,-d/2],e=[-w/2,0,-d/2];
  const u=[-w/2+t,rise,0],v=[w/2-t,rise,0];
  const faces=[a,b,v,a,v,u,b,c,v,c,e,u,c,u,v,e,a,u];
  const points:number[]=[];for(let i=0;i<faces.length;i+=3)for(const n of [0,1,2,2,1,0])points.push(...faces[i+n]);
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(points,3));g.computeVertexNormals();
  k.piece(g,x,y,z,1,1,1,col,'roofTile');
  const world=(pt:number[])=>[pt[0]+x,pt[1]+y+.055,pt[2]+z];
  for(const [start,end] of [[a,u],[b,v],[c,v],[e,u],[u,v]])k.rod(world(start),world(end),.10,'#7c9283');
}
function coOpShop(k:StreetKit,l:MarketLot,p:Poster,solid:Solid){
  const f=l.d/2,h=l.eave;
  hip(k,0,h,0,l.w+1.30,l.d+1.65,2.85,'#5b796b');
  for(const s of [-1,1]){
    k.box(0,h-.10,s*(f+.36),l.w+.92,.23,.26,l.trim);
    k.box(s*(l.w/2+.31),h-.10,0,.24,.23,l.d+.59,l.trim);
  }
  k.box(0,3.46,f+1.20,l.w+.44,.20,2.85,'#c4b394','paving');
  hip(k,0,3.61,f+1.37,l.w+.80,3.30,.78,'#668672');
  for(const x of [-12.8,-7.9,7.9,12.8]){
    k.box(x,1.61,f+2.46,.34,3.20,.37,'#978d72','tile');solid(x,f+2.46,.38,.40);
    k.box(x,.29,f+2.46,.47,.57,.49,'#958a73','paving');
    for(const s of [-1,1])k.rod([x,2.66,f+2.46],[x+s*.70,3.36,f+2.46],.070,'#917b5d');
  }
  for(const x of [-5.84,0,5.84]){
    k.box(x,4.65,f+1.31,.11,1.04,.12,'#68796b','metal');
    k.rod([x,4.46,f+.20],[x,5.32,f+1.31],.054,'#68796b');
  }
  letterboard(k,l.name,0,5.40,f+1.36,14.42,1.60,l.accent);
  for(const s of [-1,1]){
    const x=s*10.49;framedPrint(k,p,s>0?2:5,x,1.60,f+.22,2.12,2.20);
    lantern(k,s*4.06,2.64,f+2.49,.31);
  }
}
function oceanShop(k:StreetKit,l:MarketLot,p:Poster){
  const f=l.d/2,h=l.eave;
  k.box(0,h,0,l.w+.30,.21,l.d+.30,'#c1cac3','metal');feltRoof(k,0,h+.12,0,l.w,l.d);
  k.box(-3.5,h+1.17,-2.32,15.3,2.11,7.20,'#96b1b5','metal');
  k.box(-3.5,h+1.28,1.32,14.82,1.49,.112,'#537f93','glass');
  for(let j=0;j<9;j++)k.box(-10.81+j*1.83,h+1.29,1.40,.080,1.6,.10,metal,'metal');
  for(const x of [-9,-5,0])k.piece('box',x,h+2.59,-2.47,3.1,.18,5.99,'#668f9b','metal',0,-.14);
  const cx=9.82,cz=f-3.80,r=4.80; // Glazed drum rises out of the corner of the sales hall.
  k.piece('post',cx,h+1.01,cz,r,2.50,r,'#568a9a','glass');
  for(let i=0;i<24;i++){
    const a=i*pi/12,b=(i+1)*pi/12,x=cx+r*Math.sin(a),z=cz+r*Math.cos(a);
    const xx=cx+r*Math.sin(b),zz=cz+r*Math.cos(b),yaw=Math.atan2(z-zz,xx-x);
    const base=Math.cos(a)>.25?3.37:h-.14,top=h+2.34;
    k.box((x+xx)/2,(base+top)/2,(z+zz)/2,Math.hypot(x-xx,z-zz)+.035,top-base,.10,i%3?'#598898':'#739ca3','glass',yaw);
    k.box(x,(base+top)/2,z,.095,top-base,.105,'#b4c5be','metal',yaw);
    for(const y of [h-.13,h+1.11,h+2.32])k.box((x+xx)/2,y,(z+zz)/2,Math.hypot(x-xx,z-zz)+.15,.095,.22,metal,'metal',yaw);
  }
  k.piece('post',cx,h+2.49,cz,r+.20,.22,r+.20,'#a6bcb8','metal');
  k.rod([cx,h+2.58,cz],[cx,h+4.95,cz],.09,metal);
  const star=new THREE.Shape();
  for(let j=0;j<10;j++){const a=pi/2+j*pi/5,r=j%2?.46:1.08;j?star.lineTo(r*Math.cos(a),r*Math.sin(a)):star.moveTo(r*Math.cos(a),r*Math.sin(a));}
  star.closePath();k.piece(new THREE.ExtrudeGeometry(star,{depth:.16,bevelEnabled:false}),cx,h+4.70,cz,1,1,1,'#d9ba73','metal');
  k.box(-3.1,5.56,f+.16,22.75,3.62,.16,'#648d98','glass');
  for(let j=0;j<12;j++)k.box(-14.05+j*1.94,5.61,f+.28,.084,3.64,.17,'#a4b7b5','metal');
  for(const y of [3.68,5.47,7.33])k.box(-3.29,y,f+.27,23.45,.11,.22,'#b1c1bc','metal');
  k.piece('box',-2,3.57,f+1.18,24.1,.15,3.25,'#92b7ba','pane',0,.095);
  for(const x of [-12,-7.2,-2.4,2.4,7.2])k.rod([x,4.31,f+.15],[x,3.48,f+2.65],.054,'#96aaa9');
  letterboard(k,l.name,-3.54,5.23,f+.52,16.86,1.72,l.accent);
  framedPrint(k,p,3,-11.88,1.73,f+.24,2.25,2.21);
}
function sweetsShop(k:StreetKit,l:MarketLot,p:Poster){
  const f=l.d/2,h=l.eave;
  const rw=l.w/2+.19,rd=f+.17,edge=3.08,back=-6.92,front=4.92;
  // Four roof panels leave a continuous opening through to the pitched roof light.
  const deck=(x:number,z:number,w:number,d:number)=>{
    k.box(x,h,z,w,.26,d,l.trim,'paving');k.box(x,h+.16,z,w,.06,d,'#777971','asphalt');
    for(let j=1;j<Math.ceil(w/1.12);j++)k.box(x-w/2+j*w/Math.ceil(w/1.12),h+.20,z,.031,.015,d-.03,'#88877c');
  };
  for(const s of [-1,1]){
    deck(s*(rw+edge)/2,0,rw-edge,2*rd);
    k.box(s*(rw-.07),h+.31,0,.14,.32,2*rd,'#b8b3a2','tile');
    k.box(0,h+.31,s*(rd-.07),2*rw-.28,.32,.14,'#b8b3a2','tile');
    k.box(s*edge,h+.25,-1,.13,.28,front-back,'#88958a','metal');
  }
  deck(0,(-rd+back)/2,2*edge,rd+back);deck(0,(rd+front)/2,2*edge,rd-front);
  const r=2.12;
  for(const [i,x] of [-8.02,0,8.02].entries()){
    const cy=h+.12+(i===1?1.02:0),profile=new THREE.Shape();
    profile.moveTo(-3.58,-1.11);profile.lineTo(-3.58,0);profile.lineTo(-r-.33,0);
    profile.absarc(0,0,r+.33,pi,0,true);profile.lineTo(3.58,0);profile.lineTo(3.58,-1.11);profile.closePath();
    k.piece(new THREE.ExtrudeGeometry(profile,{depth:.46,bevelEnabled:false}),x,cy,f-.13,1,1,1,'#c99c7e','tile');
    k.piece('post',x,cy+.18,f+.36,r*.75,.10,r*.75,'#8a9f9a','glass',0,pi/2);
    const ring=new THREE.TorusGeometry(1,.054,5,30);
    k.piece(ring,x,cy+.18,f+.47,r*.77,r*.77,1,l.trim);
    for(let j=0;j<8;j++){
      const a=j*pi/4,xx=x+Math.sin(a)*.58,yy=cy+.18+Math.cos(a)*.58;
      k.piece(ring,xx,yy,f+.49,.45,.45,1,'#e5c394','metal');
      k.rod([x+.90*Math.sin(a),cy+.18+.90*Math.cos(a),f+.49],[x+1.58*Math.sin(a),cy+.18+1.58*Math.cos(a),f+.49],.046,l.trim);
    }
  }
  for(const s of [-1,1]){
    strip(k,[s*edge,h+.33,-1],[0,h+2.10,-1],.12,front-back,'#a9c1ba','pane');
    for(const z of [back,-3.98,-1,1.97,front])k.rod([s*edge,h+.38,z],[0,h+2.15,z],.064,metal);
  }
  const end=new THREE.Shape();end.moveTo(-edge,0);end.lineTo(edge,0);end.lineTo(0,1.77);end.closePath();
  const glazing=new THREE.ExtrudeGeometry(end,{depth:.06,bevelEnabled:false});
  for(const z of [back,front]){
    k.piece(glazing,0,h+.33,z,1,1,1,'#b3c7c1','pane');
    k.box(0,h+.23,z,2*edge,.22,.13,metal,'metal');
  }
  k.rod([0,h+2.15,back],[0,h+2.15,front],.071,metal);
  k.box(0,3.49,f+1.05,l.w+.63,.24,2.72,l.trim,'tile');
  for(let j=0;j<13;j++)k.box((j-6)*2,3.53,f+1.20,1.86,.13,2.60,j%2?'#c88666':'#efe0b6','metal');
  letterboard(k,l.name,0,4.27,f+.49,16.70,1.78,l.accent);
  framedPrint(k,p,4,10.92,1.76,f+.22,2.24,2.27);framedPrint(k,p,5,-10.92,1.76,f+.22,2.24,2.27);
}

function aisleBoard(k:StreetKit,x:number,y:number,z:number,words:string,bg:string,ceiling:number,width:number){
  k.box(x,y,z,3.62,.67,.12,bg,'metal');
  const label=k.sign([words],x,y,z+.077,3.45,.53,cream,bg);
  const back=label.clone();back.position.z=z-.077;back.rotation.y=pi;k.group.add(back);
  k.box(0,ceiling,z,width,.12,.10,'#9aa393','metal');
  for(const side of [-1,1])k.rod([x+side*1.51,y+.32,z],[x+side*1.51,ceiling,z],.016,metal);
}
function price(k:StreetKit,x:number,z:number,y:number,description:string,offer:string){
  k.box(x,y-.36,z,.038,.78,.045,metal,'metal');
  k.box(x,y,z,.89,.58,.045,'#bd5140','metal');
  k.sign([description,offer],x,y,z+.030,.83,.53,'#923b30','#ffdda0');
}
function giftIsland(k:StreetKit,goods:StreetKit,stock:Stock,solid:Solid,x:number,z:number){
  k.box(x,.19,z,3.40,.36,2.42,'#997451');
  for(let layer=0;layer<3;layer++){
    const columns=4-layer,rows=3-Math.min(2,layer),y=.37+layer*.52;
    for(let i=0;i<columns;i++)for(let j=0;j<rows;j++){
      const xx=x+(i-(columns-1)/2)*.76,zz=z+(j-(rows-1)/2)*.68;
      pack(goods,stock,layer===1?14:15,xx,y,zz,.72,.50,.63);
      k.box(xx,y+.255,zz+.322,.067,.51,.018,'#d5ac59');k.box(xx,y+.507,zz,.069,.017,.64,'#d5ac59');
    }
  }
  solid(x,z,3.40,2.42);price(k,x+1.03,z+1.02,1.73,'团圆礼盒','29.80 元');
}
function bulkRack(k:StreetKit,goods:StreetKit,stock:Stock,solid:Solid,x:number,z:number,ids:number[]){
  const w=6.36,d=2.21;
  for(const dx of [-w/2,0,w/2])for(const dz of [-d/2,d/2])k.box(x+dx,1.86,z+dz,.095,3.72,.10,'#52778b','metal');
  for(const y of [.22,1.43,2.68]){
    for(const side of [-1,1])k.box(x,y,z+side*d/2,w+.17,.16,.13,'#cc8844','metal');
    k.box(x,y+.04,z,w,.091,d,'#a78a66');
    for(let j=0;j<8;j++)for(let row=0;row<2;row++){
      const id=ids[(Math.floor(j/3)+row+Math.round(y))%ids.length];
      const xx=x+(j-3.5)*.75,zz=z+(row-.5)*.91;
      pack(goods,stock,id,xx,y+.096,zz,id===3?.58:.69,id===3?.87:.68,.79,j%3*.044);
    }
  }
  for(const s of [-1,1])k.rod([x+s*w/2,.34,z-d/2],[x+s*w/2,2.62,z+d/2],.040,'#73939b');
  solid(x,z,w+.18,d+.18);
}
function dial(k:StreetKit,x:number,y:number,z:number,r:number){
  k.piece('post',x,y,z,r,.13,r,'#d9d1b5','paint',0,pi/2);
  for(let j=-5;j<=5;j++){
    const a=j*.42;k.rod([x+r*.76*Math.sin(a),y+r*.76*Math.cos(a),z+.077],[x+r*.92*Math.sin(a),y+r*.92*Math.cos(a),z+.077],.010,'#53675f');
  }
  k.rod([x,y,z+.08],[x+r*.52,y+r*.42,z+.08],.018,red);
}
function produceScale(k:StreetKit,x:number,z:number,eave:number){
  k.rod([x,eave-.1,z],[x,2.72,z],.022,metal);dial(k,x,2.46,z,.26);
  for(const dx of [-.20,.20])k.rod([x,2.20,z],[x+dx,1.85,z+.02],.013,metal);
  k.piece('post',x,1.84,z,.29,.048,.29,metal,'metal');
}
function drinksCase(k:StreetKit,goods:StreetKit,stock:Stock,solid:Solid,x:number,z:number){
  k.box(x,.45,z,5.74,.87,1.66,'#94b9b9','metal');
  k.box(x,.91,z,5.50,.064,1.43,'#dce3d3','paint');
  for(let j=0;j<10;j++)for(let n=0;n<3;n++)
    pack(goods,stock,8+(Math.floor(j/3)+n)%2,x-2.46+j*.55,.96,z+(n-1)*.40,.30,.50,.29);
  for(const s of [-1,1]){
    k.box(x,1.22,z+s*.79,5.69,.63,.058,'#c0d5ce','pane');
    k.box(x,1.58,z+s*.79,5.82,.084,.11,'#eff0d7','metal');
    k.box(x+s*2.84,1.20,z,.12,.68,1.67,'#8eaeab','metal');
  }
  for(const dx of [-1.44,1.44])k.box(x+dx,1.58,z,2.73,.065,1.43,'#a7c9c4','pane');
  k.box(x,1.62,z,.085,.11,1.6,metal,'metal');
  solid(x,z,5.84,1.72);
}
function sweetCounter(k:StreetKit,goods:StreetKit,stock:Stock,solid:Solid,x:number,z:number){
  k.box(x,.50,z,5.14,.94,1.72,'#b77567','tile');k.box(x,.99,z,5.26,.09,1.84,'#cab28d','metal');
  const colors=['#af4245','#d19e4b','#809ca0','#859468','#c88473','#b8ac91'];
  for(let j=0;j<6;j++){
    const xx=x+(j-2.5)*.83;
    for(let a=0;a<3;a++)for(let b=0;b<4;b++){
      const px=xx+(a-1)*.216+.03*Math.sin(j+b),pz=z+(b-1.5)*.31,py=1.10+.047*((a+2*b)%3);
      goods.piece(stock.fruit,px,py,pz,.125,.073,.080,colors[j],'paint',0);
      goods.piece(stock.fruit,px,py,pz,.055,.076,.084,'#eee0ba');
      for(const s of [-1,1])goods.piece(stock.wrapper,px+s*.143,py,pz,.062,.060,.073,colors[j],'paint',s*.65+b*.28);
    }
    k.box(xx-.40,1.18,z,.060,.32,1.73,'#bdc9b7','pane');
  }
  for(const s of [-1,1]){
    k.box(x,1.17,z+s*.87,5.17,.34,.065,'#c6d3c7','pane');
    k.box(x,1.35,z+s*.87,5.20,.047,.063,metal,'metal');
  }
  k.piece('post',x+1.09,1.29,z+.24,.14,.059,.23,metal,'metal');
  k.rod([x+1.16,1.28,z+.28],[x+1.45,1.35,z+.57],.030,metal);solid(x,z,5.28,1.84);
}
function salesHall(k:StreetKit,goods:StreetKit,stock:Stock,l:MarketLot,solid:Solid,p:Poster){
  const f=l.d/2,style=l.kind,ceiling=l.eave-.31;
  // One shallow bay against the back wall leaves the rear cross aisle open to shoppers.
  const backStock={clock:[15,1,14],depot:[4,3,5],coop:[12,2,7],ocean:[11,9,8],sweets:[14,6,0]}[style];
  const bay=l.w*.28,bayZ=-f+.48;
  k.box(bay,1.05,-f+.21,5.70,2.02,.09,l.accent,'metal');
  for(const dx of [-2.86,0,2.86])k.box(bay+dx,1.08,bayZ,.063,2.12,.48,metal,'metal');
  for(let level=0;level<3;level++){
    const y=.20+level*.67;
    k.box(bay,y,bayZ,5.80,.075,.57,l.trim,'metal');
    for(let j=0;j<10;j++){
      const id=backStock[(Math.floor(j/4)+level)%3];
      pack(goods,stock,id,bay+(j-4.5)*.54,y+.045,bayZ,.42,.43+.055*(id%3),.33);
    }
  }
  solid(bay,bayZ,5.80,.57);
  // Cross aisles at the front and rear meet a continuous clear central aisle.
  for(const dx of [-.34,0,.34])for(let j=0;j<3;j++){
    const x=dx*l.w,z=(j-1)*l.d*.28;
    k.box(x,ceiling,z,3.44,.10,.53,'#9eaa9d','metal');
    for(const s of [-1,1])k.box(x,ceiling-.075,z+s*.119,3.17,.058,.072,'#f0ebce','lit');
    if(style==='depot'||style==='coop')for(const s of [-1,1])k.rod([x+s*1.27,ceiling,z],[x+s*1.27,l.eave+.29,z],.018,metal);
  }
  const bg=l.accent,frontY=l.eave;
  const boardY=style==='depot'?3.85:Math.min(frontY-1.44,3.55);
  const checkoutX=l.w*.29;checkout(k,solid,checkoutX,f-2.19,bg);
  if(style==='clock'||style==='ocean')checkout(k,solid,checkoutX+2.55,f-2.19,bg);
  const section=(x:number,z:number,words:string)=>aisleBoard(k,x,boardY,z,words,bg,ceiling,l.w-.24);
  section(checkoutX,f-2.19,'收银台　出口');
  const trolleyX=-l.w*.34;
  for(let i=0;i<3;i++)cart(k,trolleyX+i*.72,f+1.04);
  solid(trolleyX+.71,f+1.04,2.14,1.13);
  for(let j=0;j<5;j++){
    const y=.20+j*.108;k.box(-3.00,y,f-1.53,.73,.21,.49,bg,'metal');
    k.box(-3.00,y+.108,f-1.53,.77,.055,.54,l.trim,'metal');
  }
  solid(-3.0,f-1.53,.80,.58);
  const printIndex={clock:0,depot:1,coop:2,ocean:3,sweets:4}[style];
  framedPrint(k,p,printIndex,-l.w*.30,2.65,-f+.23,3.34,3.10);
  const shelf=(x:number,z:number,len:number,ids:number[],levels=3,along=false)=>gondola(k,goods,stock,solid,x,z,len,ids,levels,along);
  if(style==='clock'){
    shelf(-8.35,-.60,7.44,[0,1,2,10,14],3,true);shelf(6.20,-1.06,7.45,[5,7,11,12],3,true);
    shelf(-12.60,-.80,6.86,[0,6,13,1],3,true);shelf(11.85,-2.13,6.67,[2,7,10],3,true);
    giftIsland(k,goods,stock,solid,-3.07,-2.85);section(-7.3,.55,'糖果 · 饼干');section(3.8,-4.60,'新春礼品');
    framedPrint(k,p,5,5.12,2.54,-f+.24,2.83,2.66);
  }else if(style==='depot'){
    for(const x of [-9.0,8.47])for(const z of [-4.68,1.26])bulkRack(k,goods,stock,solid,x,z,z<0?[3,4,5]:[4,11,15]);
    for(const [i,x] of [-3.65,3.65].entries()){
      k.box(x,.15,-3.14,2.46,.26,2.38,'#9c805d');
      for(let row=0;row<3;row++)for(let j=0;j<3;j++)for(let n=0;n<2;n++)
        pack(goods,stock,i===0?4:3,x+(j-1)*.71,.29+row*.44,-3.14+(n-.5)*.90,.68,.43,.79);
      solid(x,-3.14,2.49,2.42);
    }
    section(-7.80,-4.1,'整箱自选');section(7.90,-4.10,'粮油 · 米面');price(k,-3.2,-2.0,1.76,'东北大米','18.50 元');
  }else if(style==='coop'){
    for(const [x,z,kind] of [[-4.46,1.40,'orange'],[-4.46,-2.18,'cabbage'],[4.38,-2.18,'fish'],[4.38,1.40,'orange']] as const)
      fruitBin(k,goods,stock,solid,x,z,kind);
    shelf(-10.39,-1.48,5.82,[4,5,12,13],3,true);shelf(10.27,-2.08,5.55,[7,2,6],3,true);
    produceScale(k,4.24,-2.0,l.eave);price(k,-3.13,1.47,1.78,'砂糖橘','1.80 元／斤');
    section(-4.30,-1.40,'时鲜蔬果');section(4.50,-3.0,'河鲜水产');
  }else if(style==='ocean'){
    drinksCase(k,goods,stock,solid,-5.34,.42);drinksCase(k,goods,stock,solid,-5.34,-3.30);
    shelf(6.75,-1.70,7.60,[8,9,11,10],4,true);shelf(12.08,-1.84,6.38,[5,12,2],3,true);
    shelf(-12.01,-.78,6.60,[8,11,9],3,true);section(-5.52,-1.35,'冷藏饮品');section(6.13,-4.74,'汽水 · 果汁');
    price(k,-3.15,.63,1.89,'大白梨汽水','1.20 元／瓶');
  }else{
    sweetCounter(k,goods,stock,solid,-5.43,.49);sweetCounter(k,goods,stock,solid,-5.43,-3.25);
    shelf(5.51,-1.05,5.82,[0,1,14,6],3,true);shelf(10.38,-2.25,5.33,[5,7,13,2],3,true);
    shelf(-11.09,-1.27,6.58,[6,0,14],3,true);section(-5.50,-.48,'散装称糖');section(6.28,-3.47,'糕点 · 茶食');
    price(k,-3.50,.64,1.76,'什锦奶糖','6.80 元／斤');
  }
  const greetings={clock:'欢欢喜喜办年货',depot:'整箱扛回家',coop:'丰收迎新春',ocean:'新春年货大联展',sweets:'甜甜过大年'};
  k.sign([greetings[style]],.20,l.eave-1.40,-f+.206,8.02,.88,'#f0d39d','#a54439');
}

export function buildMarket(k:StreetKit,l:MarketLot,stock:Stock,solid:Solid,poster:Poster){
  const entry=baseShop(k,l,solid);
  switch(l.kind){
    case 'clock':clockShop(k,l,poster);break;
    case 'depot':depotShop(k,l,poster);break;
    case 'coop':coOpShop(k,l,poster,solid);break;
    case 'ocean':oceanShop(k,l,poster);break;
    case 'sweets':sweetsShop(k,l,poster);break;
  }
  const inside=new StreetKit(k.group,'卖场陈设',k.atlas,k.surfaces);
  const goods=new StreetKit(inside.group,'年货',k.atlas,{...k.surfaces,fabric:stock.surface});
  salesHall(inside,goods,stock,l,solid,poster);
  goods.finish();inside.finish();k.finish();
  return {...entry,interior:inside.group};
}
