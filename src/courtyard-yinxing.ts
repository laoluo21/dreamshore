import * as THREE from 'three';
import {SignAtlas} from './millennium-kit.ts';
import {StreetKit} from './courtyard-kit.ts';
import {bench} from './courtyard-civic-buildings.ts';
import {clothesline} from './courtyard-housing.ts';
import {Residence,blocksFootprint,type GroundBlock,type Footprint,type ApartmentParts} from './courtyard-apartments.ts';
import {amberHouse,arcadeHome,clover,fireGables,galleryDorm,moonCourt,porchHouse,porchLevel,screenStair,spiralHouse,wings} from './courtyard-yinxing-homes.ts';

type Lot={name:string;x:number;z:number;side:1|-1;style:Residence['style'];build:(h:Residence)=>void};
const iron='#60736b',cream='#d6ccb3';
const lots:Lot[]=[
  {name:'红砖拱廊一舍',x:131,z:-9,side:1,style:{wall:'#ad806e',finish:'brick',accent:'#b79375',trim:'#cbb498',sash:'#a79d86'},build:arcadeHome},
  {name:'雁翅新村',x:132,z:-43,side:1,style:{wall:'#c1c6b5',finish:'paint',accent:'#91a7a5',trim:'#bec6b9',sash:'#9badaa'},build:wings},
  {name:'筒廊七舍',x:98,z:-24,side:-1,style:{wall:'#bdb39a',finish:'paint',accent:'#9da88c',trim:'#c1b89f',sash:'#899a88'},build:galleryDorm},
  {name:'花格梯间楼',x:133,z:-123,side:1,style:{wall:'#cebca5',finish:'tile',accent:'#b79577',trim:'#c6b399',screen:true},build:screenStair},
  {name:'白鹭封火楼',x:131,z:-158,side:1,style:{wall:'#d2cdbb',finish:'paint',accent:'#9daea4',trim:'#bbc2ac',sash:'#85988f'},build:fireGables},
  {name:'三叶电梯楼',x:174,z:-10,side:-1,style:{wall:'#c0c1b3',finish:'tile',accent:'#92a5a9',trim:'#bbc4ba',sash:'#a5ad9f'},build:clover},
  {name:'望月环院',x:173,z:-45,side:-1,style:{wall:'#c8b298',finish:'paint',accent:'#af9175',trim:'#c7b59c',screen:true},build:moonCourt},
  {name:'海螺梯舍',x:55,z:66,side:-1,style:{wall:'#afbab0',finish:'tile',accent:'#839b91',trim:'#bdc2af',sash:'#96a99a'},build:spiralHouse},
  {name:'青阶台院',x:174,z:-124,side:-1,style:{wall:'#c1bb9e',finish:'paint',accent:'#99a38c',trim:'#c0b99c',screen:true},build:porchHouse},
  {name:'琥珀飘窗楼',x:173,z:-160,side:-1,style:{wall:'#c7b9a2',finish:'tile',accent:'#b49a77',trim:'#cbbb9f',sash:'#afa28a'},build:amberHouse},
];

// A gently bending lane opens sightlines to different entrances as the player walks.
const spine=[[-176.5,152.4],[-144,151.4],[-108,154.3],[-81,151.5],[-61,153.3],[-42,155.4],[-20,151.5],[8.2,152.7]];
function laneX(z:number){
  for(let i=1;i<spine.length;i++){
    const [az,ax]=spine[i-1],[bz,bx]=spine[i];
    if(z<=bz)return THREE.MathUtils.lerp(ax,bx,(z-az)/(bz-az));
  }
  return spine[spine.length-1][1];
}
function ribbon(k:StreetKit,left:number,right:number,y:number,color:string,finish:'asphalt'|'paving'){
  const positions:number[]=[],indices:number[]=[];
  for(const [i,[z,x]] of spine.entries()){
    positions.push(x+left,y,z,x+right,y,z);
    if(i){const j=i*2;indices.push(j-2,j,j-1,j-1,j,j+1);}
  }
  const g=new THREE.BufferGeometry();
  g.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));g.setIndex(indices);g.computeVertexNormals();
  k.piece(g,0,0,0,1,1,1,color,finish);
}

// A short shoot bears dozens of two-lobed leaves. The textured cards retain
// fine leaf edges in sunlight without making each leaf a separate mesh.
function ginkgoLeaves(){
  const canvas=document.createElement('canvas');canvas.width=canvas.height=256;
  const c=canvas.getContext('2d')!;
  let state=948;const rand=()=>((state=(Math.imul(state,1664525)+1013904223)>>>0)/4294967296);
  const stroke=(ax:number,ay:number,bx:number,by:number,w:number,col:string)=>{
    c.beginPath();c.moveTo(ax,ay);c.lineTo(bx,by);c.strokeStyle=col;c.lineWidth=w;c.stroke();
  };
  function leaf(x:number,y:number,angle:number,r:number){
    c.save();c.translate(x,y);c.rotate(angle);
    stroke(0,0,0,-r*.40,1,'#7f8560');c.translate(0,-r*.35);
    c.beginPath();c.moveTo(0,0);c.bezierCurveTo(-r*.22,-r*.44,-r*.86,-r*.49,-r*.83,-r*.89);
    c.quadraticCurveTo(-r*.41,-r*1.17,-r*.10,-r*1.02);c.lineTo(0,-r*.76);c.lineTo(r*.12,-r*1.03);
    c.quadraticCurveTo(r*.48,-r*1.09,r*.84,-r*.84);c.quadraticCurveTo(r*.77,-r*.53,0,0);
    const shade=Math.round(157+rand()*90);c.fillStyle='rgb('+shade+','+shade+','+Math.round(shade*.91)+')';c.fill();
    for(const dx of [-.50,.31])stroke(0,-r*.1,r*dx,-r*.88,.43,'#d2cea8');
    c.restore();
  }
  // The little side stems keep the leaf clusters connected around their outline.
  for(let i=0;i<16;i++){
    const angle=i*2.4+.4,reach=55+48*rand(),x=128+Math.cos(angle)*reach,y=128+Math.sin(angle)*reach*.81;
    const elbowX=(x+128)/2+8*rand(),elbowY=(y+141)/2;
    stroke(128,144,elbowX,elbowY,2.25,'#867e65');stroke(elbowX,elbowY,x,y,1.65,'#969071');
    for(let j=0;j<9;j++){
      const turn=rand()*Math.PI*2,dist=4+rand()*20,xx=x+Math.cos(turn)*dist,yy=y+Math.sin(turn)*dist;
      stroke(x,y,xx,yy,.95,'#90926e');leaf(xx,yy,turn+Math.PI/2,5.3+rand()*6.2);
    }
  }
  const map=new THREE.CanvasTexture(canvas);map.colorSpace=THREE.SRGBColorSpace;
  const material=new THREE.MeshStandardMaterial({map,alphaTest:.43,side:THREE.DoubleSide,roughness:1});
  material.userData.preserveShading=true;return material;
}
function ginkgo(k:StreetKit,x:number,z:number,size:number,seed:number){
  const trunk='#797462',greens=['#86915d','#92975a','#808a56','#abb16a','#768556','#a2a15c'];
  k.box(x,.11,z,3.32,.22,2.85,'#ada78e','paving');k.box(x,.225,z,3.05,.045,2.57,'#797961','asphalt');
  k.rod([x,.22,z],[x+.12,2.35*size,z-.04],.108*size,trunk);
  k.rod([x+.12,2.21*size,z-.04],[x+.17,3.08*size,z],.064*size,trunk);
  for(let b=0;b<9;b++){
    const a=seed*.63+b*2.40,r=size*(.66+(b%3)*.20),y=size*(1.45+(b%4)*.35);
    const xx=x+Math.cos(a)*r,zz=z+Math.sin(a)*r,height=y+size*.55;
    k.rod([x+.12,y,z],[xx,height,zz],size*.031,trunk);
    for(let i=0;i<5;i++){
      const t=a+i*1.87,rr=size*(.13+i*.083);
      k.piece('leaf',xx+rr*Math.cos(t),height+size*(i%3)*.24,zz+rr*Math.sin(t),size*.75,size*.74,1,greens[(b*5+i+seed)%greens.length],'leaves',t,-.27*(i%3));
    }
  }
}
export function addYinxing(scene:THREE.Scene,surfaces:StreetKit['surfaces'],obstacle:GroundBlock,parts:ApartmentParts){
  const atlas=new SignAtlas(scene.userData.appleMobile?.25:.5),polygons:Footprint[]=[];
  const yard=new StreetKit(scene,'银杏东里 · 巷道',atlas,{...surfaces,leaves:ginkgoLeaves()});
  yard.box(154,-.32,-83.5,89,.53,196,'#aca995','asphalt');
  ribbon(yard,-3.05,3.05,.012,'#898f85','asphalt');
  for(const side of [-1,1]){
    const a=side*3.08,b=side*5.28;
    ribbon(yard,Math.min(a,b),Math.max(a,b),.026,'#b8b09a','paving');
  }
  const street=(x1:number,x2:number,z:number,w:number)=>yard.box((x1+x2)/2,-.016,z,Math.abs(x2-x1),.044,w,'#95998a','asphalt');
  // The eastbound cut-through leaves the printing house behind before turning towards the ginkgos.
  street(85,113.50,-54.3,3.34);yard.box(112.9,-.015,-57.68,3.37,.043,8.51,'#95998a','asphalt');street(111.24,191,-61,3.68);
  street(104.2,192,-109,3.48);street(104.6,192,-143,3.30);
  for(const x of [114.9,190.30])yard.box(x,-.024,-82,2.7,.050,185,'#a6a594','asphalt');

  const signs:[number,number,number,string][]=[
    [86.8,-52.18,-Math.PI/2,'东行 · 过印刷厂院后'],[115.78,-58.18,0,'右转 · 银杏巷'],[106.6,-140.78,-Math.PI/2,'东行 · 银杏巷'],[160.60,-105.65,0,'海星量贩 · 晨光健身园'],
  ];
  for(const [x,z,yaw,label] of signs){
    yard.box(x,.99,z,.11,1.98,.11,iron,'metal');yard.box(x,1.87,z,2.58,.70,.11,'#698376','metal',yaw);
    atlas.panel(yard.group,['银 杏 东 里',label],x+Math.sin(yaw)*.065,1.87,z+Math.cos(yaw)*.065,2.48,.62,'#e7e1c7','#58766a',undefined,yaw);
    obstacle(x,z,yaw===0?2.58:.14,yaw===0?.14:2.58);
  }
  const buildings=lots.map(({name,x,z,side,style,build},i)=>{
    const k=new StreetKit(scene,name,atlas,surfaces);k.group.position.set(x,0,z);k.group.rotation.y=side*Math.PI/2;
    const solid:GroundBlock=(lx,lz,w,d)=>obstacle(x+side*lz,z-side*lx,d,w);
    build(new Residence(k,parts,style,181+i*67,solid,polygons));
    const front=x+side*7.31,lane=x<110?(z>15?36:85):laneX(z)-side*5.21;
    yard.box((front+lane)/2,-.003,z,Math.abs(lane-front),.047,3.23,'#b4ac98','paving');
    yard.box(x+side*6.95,-.004,z,3.18,.044,21.2,'#b8b09f','paving');
    return k.finish();
  });
  for(const [i,[z,side,size]] of [[2,-1,1.76],[-20,1,2.10],[-26,-1,2.17],[-36,1,1.98],[-50,-1,2.02],[-68,1,2.23],[-72,-1,1.71],
    [-91,1,1.83],[-98,-1,2.07],[-115,1,1.80],[-133,-1,2.1],[-149,1,2.05],[-170,-1,2.11]].entries()){
    const x=laneX(z)+side*7.17;ginkgo(yard,x,z,size,23+i*11);obstacle(x,z,3.32,2.85);
    if(i%3===1){bench(yard,x,.025,z+2.02,1.97);obstacle(x,z+2.02,2,.65);}
    if(i%3===0){
      const xx=x-side*2.04;
      yard.piece('post',xx,2.03,z,.077,4.06,.077,iron,'metal');yard.piece('ball',xx,4.27,z,.235,.265,.235,cream);obstacle(xx,z,.17,.17);
    }
  }
  for(const [x,z] of [[145,-29.4],[161.65,-98.8],[142.85,-151.24]]){
    for(const dx of [-1.80,1.80]){yard.box(x+dx,1.07,z,.065,2.14,.065,iron,'metal');yard.box(x+dx,.16,z,.40,.32,.51,cementColor,'paving');}
    clothesline(yard,parts.cloth,x,2.10,z,3.60,Math.round(x+z+200));
    obstacle(x,z,3.95,.62);
  }
  // Flush cast-iron grates and concrete kerbs stop at each entrance and crossing.
  for(let z=-173;z<7;z+=3.36){
    if([-143,-109,-61].some(c=>Math.abs(z-c)<3.48))continue;
    for(const side of [-1,1]){
      if(lots.some(l=>l.side===-side && Math.abs(l.z-z)<3.34))continue;
      const x=laneX(z)+side*3.12;
      const dx=laneX(z+1)-laneX(z),angle=Math.atan(dx);
      yard.box(x,.019,z,.14,.065,3.26,'#aca791','paving',angle);
      if(Math.round(-z)%4===0){
        yard.box(x-side*.34,.031,z,.44,.03,.72,iron,'metal',angle);
        for(let j=0;j<5;j++)yard.box(x-side*.34,.053,z-.24+j*.12,.33,.013,.045,'#424c44','metal',angle);
      }
    }
  }
  yard.finish();
  const porch=lots.find(l=>l.build===porchHouse)!;
  const minX=Math.min(...polygons.map(p=>p.minX));
  return {buildings,blocks:(x:number,z:number,r:number)=>x+r>=minX && polygons.some(p=>blocksFootprint(p,x,z,r)),
    groundAt:(x:number,z:number)=>porchLevel(-porch.side*(z-porch.z),porch.side*(x-porch.x))};
}
const cementColor='#a7a08e';
