import * as THREE from 'three';
import { buildFrontages, eastCorner, frontageHeight, lane, laneEdge, laneFloor, bendX, schoolRow } from './after-school-frontages.ts';
import { grassShape } from './after-school-garden.ts';
import { buildLaneSurface } from './after-school-lane.ts';
import { SchoolDetails, schoolRandom, foliage } from './school-details.ts';

type Point=[number,number,number];
export type Footprint=[number,number,number,number];
export interface Surfaces {road:THREE.MeshStandardMaterial;concrete:THREE.MeshStandardMaterial;stone:THREE.MeshStandardMaterial}
export const treeSites=[
  ...[-5,-12,-19,-26,-33].flatMap(z=>[[-2.4,z],[10.55,z===-33?-32.1:z]]),
  [-4.3,-58],...[-41,-46.27,-51.54,-56.81,-62.08].map(z=>[14.8,z]),
  ...[-20,-29,-39,-50,-62,-68,-88,-100,13,22,32,43,54,65,77,89,101].map(x=>[x,4.1]),
  ...[6,15,25,36,46,57,68,83,95].flatMap(x=>[[x===6?10.6:x,18.7],[-x,18.7]]),
  [3.18,29.15],[-3.16,32.78],[3.15,37.6],[-3.12,43.7],[3.07,46.2],[-2.33,50.5],[5.11,53.12],[.54,55.36],[8.31,59.57],[2.32,63.7],
];
const {clamp}=THREE.MathUtils;
const shopFloor=-1.15, bottom=1.96, top=5.24, step=(top-bottom)/8;
export function groundAt(x:number,z:number){
  if(z>6.2&&z<lane.mouth)return -.11;
  if(z>=lane.mouth&&z<lane.riseEnd&&Math.abs(x)<laneEdge(z))return laneFloor(z);
  if(z<top&&x>=-12.5&&x< -3.8&&z> -12.95){
    const grade=clamp((top-z)/(top-bottom),0,1);
    return shopFloor*(x>=-9.58&&x< -7.25 ? Math.ceil(grade*8-1e-8)/8 : grade);
  }
  return z>0?frontageHeight(x,z):0;
}
function surface(w:number,h:number,draw:(g:CanvasRenderingContext2D)=>void){
  const c=document.createElement('canvas');c.width=w;c.height=h;
  draw(c.getContext('2d')!);
  const map=new THREE.CanvasTexture(c);map.anisotropy=8;map.colorSpace=THREE.SRGBColorSpace;
  return map;
}

export function buildStreet(parent:THREE.Group,maps:Surfaces,blocks:Footprint[],details:SchoolDetails){
  const group=new THREE.Group();group.name='砂子塘路 · 放学的坡道';parent.add(group);
  const rand=schoolRandom(120916), vec=new THREE.Vector3(),up=new THREE.Vector3(0,1,0);
  const palette=new Map<string,THREE.MeshStandardMaterial>();
  function paint(m:string|THREE.Material){
    if(typeof m!=='string')return m;
    if(!palette.has(m))palette.set(m,new THREE.MeshStandardMaterial({color:m,roughness:.74}));
    return palette.get(m)!;
  }
  function place<T extends THREE.BufferGeometry>(geo:T,m:string|THREE.Material,x:number,y:number,z:number,cast=true){
    const mesh=new THREE.Mesh(geo,paint(m)); mesh.position.set(x,y,z);
    mesh.receiveShadow=true;mesh.castShadow=cast;group.add(mesh);return mesh;
  }
  function box(x:number,y:number,z:number,w:number,h:number,d:number,m:string|THREE.Material,cast=true){
    const geo=new THREE.BoxGeometry(w,h,d);
    if(m===maps.concrete||m===maps.stone||m===maps.road){
      const unit=m===maps.road?8.1:m===maps.concrete?5.4:3.84,uv=geo.attributes.uv;
      for(let i=0;i<uv.count;i++){
        const a=i<8?d:w,b=i>=8&&i<16?d:h;
        uv.setXY(i,((i<8?z:x)+(uv.getX(i)-.5)*a)/unit,((i>=8&&i<16?-z:y)+(uv.getY(i)-.5)*b)/unit);
      }
    }
    return place(geo,m,x,y,z,cast);
  }
  function rod(a:Point,b:Point,r:number,m:string|THREE.Material,n=9,rt=r){
    vec.set(b[0]-a[0],b[1]-a[1],b[2]-a[2]);
    const mesh=place(new THREE.CylinderGeometry(rt,r,vec.length(),n),m,(a[0]+b[0])*.5,(a[1]+b[1])*.5,(a[2]+b[2])*.5);
    mesh.quaternion.setFromUnitVectors(up,vec.normalize()); return mesh;
  }
  const shadowMap=surface(128,128,g=>{
    const c=g.createRadialGradient(64,64,0,64,64,64);
    c.addColorStop(0,'#181524ba');c.addColorStop(.45,'#22152b75');c.addColorStop(1,'#190d2300');g.fillStyle=c;g.fillRect(0,0,128,128);
  });
  const stain=new THREE.MeshBasicMaterial({map:shadowMap,transparent:true,opacity:.79,depthWrite:false});
  function shade(x:number,y:number,z:number,w:number,d:number){
    place(new THREE.PlaneGeometry(w,d).rotateX(-Math.PI/2),stain,x,y+.009,z,false).receiveShadow=false;
  }
  function mark(x:number,z:number,w:number,d:number,yaw:number,m:THREE.Material){
    const geo=new THREE.PlaneGeometry(w,d).rotateX(-Math.PI/2),uv=geo.attributes.uv;
    for(let i=0;i<4;i++)uv.setXY(i,(x+uv.getX(i)*w)/2,(z+uv.getY(i)*d)/2);
    place(geo,m,x,-.101,z,false).rotation.y=yaw;
  }
  const wear=surface(512,512,g=>{
    g.fillStyle='#ffffffd8';g.fillRect(0,0,512,512);
    g.globalCompositeOperation='destination-out';
    for(let i=0;i<11000;i++){g.fillStyle='rgba(0,0,0,'+rand()+')';g.fillRect(rand()*512,rand()*512,rand()*2,rand()*3);}
    for(let i=0;i<114;i++){g.fillStyle='#00000088';g.fillRect(rand()*512,rand()*512,1+rand()*3,2+rand()*30);}
  });
  wear.wrapS=wear.wrapT=THREE.RepeatWrapping;
  const marking=new THREE.MeshStandardMaterial({map:wear,color:'#ddd8c0',transparent:true,depthWrite:false});
  const gold=marking.clone();gold.color.set('#e2ab42');
  const curb='#9c9785',rust='#83594a',iron='#4b4840',cord='#282423',tile='#d1c9b7';
  const solid=(x:number,z:number,w:number,d:number)=>blocks.push([x-w/2,x+w/2,z-d/2,z+d/2]);
  // Keep the recessed shop cut out of the raised sidewalk. Eight separate treads
  // share the same riser heights as the collision sampler, with a ramp beside them.
  box(40,-1.485,-82,488,.26,380,'#78755e',false);
  box(0,-.32,11.5,288,.42,10.6,maps.road,false);
  buildLaneSurface(group,maps,paint(curb));
  buildFrontages(group,maps);
  box(-78.25,-.68,2.6,131.5,1.36,7.2,maps.concrete,false);
  box(70.1,-.68,2.6,147.8,1.36,7.2,maps.concrete,false);
  box(-8.15,-.68,5.72,8.7,1.36,.96,maps.concrete,false);
  box(-8.15,-1.26,(-13+bottom)/2,8.7,.22,13+bottom,maps.concrete,false);
  for(const [lo,hi] of [[-12.5,-9.58],[-7.25,-3.8]]){
    const len=Math.hypot(top-bottom,shopFloor),a=Math.atan2(-shopFloor,top-bottom);
    const slab=box((lo+hi)/2,shopFloor/2-.102,(top+bottom)/2,hi-lo,.192,len+.02,maps.concrete,false);
    slab.rotation.x=-a;
  }
  for(let i=0;i<8;i++){
    const y=shopFloor*(8-i)/8,z=bottom+(i+.5)*step;
    box(-8.415,y-.096,z,2.33,.192,step+.001,maps.concrete);
    box(-8.415,y+.001,z-step/2+.022,2.32,.007,.044,'#b6aa90',false);
  }
  box(-3.748,-.64,-3.9,.105,1.31,17.9,maps.stone);
  box(-12.61,-.45,1.83,.23,1.26,6.45,maps.stone);
  box(-4.88,.12,-11.91,2.17,2.54,.16,maps.stone);
  blocks.push([-39.3,-9.5,-12,.12],[-9.5,-7.48,-2,.34],[-6.23,-5.9,-2,.086],[-9.5,-5.9,-12,-2],
    [-12.74,-12.5,-.8,5.1],[-5.98,-3.69,-12.1,-11.7],[-3.8,-3.54,-12.25,4.89],[-3.74,-.005,-1.34,.68],
    [6,14,-1.4,.91],[10.27,14,-4.625,-1.35],[14,49,-12,.55],[-70,-39,-13.04,.31],[-110,-80.5,-14.54,.31]);
  shade(-8.37,-1.15,.23,4.8,1.28);shade(-6.15,-1.15,.25,.96,3.4);
  for(const x of [-3.16,6.56,10.09])shade(x,0,.5,3.0,2.7);
  for(const x of [-2,-.67])shade(x,0,-.22,2.4,1.2);
  // School sign, azure porcelain number and the low, tiled porter’s lodge.
  function label(x:number,y:number,z:number,w:number,h:number,name:string,paper:string,color:string,size:number,vertical=false,yaw=0){
    const map=surface(vertical?144:768,vertical?1024:192,g=>{
      const {width:W,height:H}=g.canvas;g.fillStyle=paper;g.fillRect(0,0,W,H);
      g.strokeStyle=color;g.lineWidth=3;g.strokeRect(7,7,W-14,H-14);
      g.fillStyle=color;g.textAlign='center';g.textBaseline='middle';
      g.font='bold '+size+'px "STKaiti","Kaiti SC",serif';
      if(vertical)Array.from(name).forEach((a,i)=>g.fillText(a,W*.5,(i+.52)*(H-55)/name.length+26,W*.78));
      else g.fillText(name,W/2,H*.53,W*.93);
    });
    const mat=new THREE.MeshStandardMaterial({map,roughness:.52});
    place(new THREE.PlaneGeometry(w,h),mat,x,y,z,false).rotation.y=yaw;
  }
  const emblem=surface(768,768,g=>{
    g.translate(384,384);g.fillStyle='#f4f1df';g.fillRect(-384,-384,768,768);
    g.fillStyle=g.strokeStyle='#2d5284';
    for(const r of [368,352,232]){g.lineWidth=r===368?10:4;g.beginPath();g.arc(0,0,r,0,Math.PI*2);g.stroke();}
    function arc(text:string,r:number,a:number,sz:number,down=false){
      g.font='bold '+sz+'px "Kaiti SC","Songti SC",serif';g.textBaseline='middle';g.textAlign='center';
      Array.from(text).forEach((ch,i)=>{g.save();g.rotate((i/(text.length-1)-.5)*a*(down?-1:1));g.fillText(ch,0,down?r:-r);g.restore();});
    }
    arc('稻田中学',293,2.21,88);arc('CHANGSHA DAOTIAN MIDDLE SCHOOL',295,3.44,34,true);
    g.beginPath();g.moveTo(-156,-112);g.quadraticCurveTo(70,-284,174,-30);g.bezierCurveTo(122,91,13,149,-161,174);
    g.quadraticCurveTo(82,41,-156,-112);g.fill();g.fillStyle='#fffbe9';g.font='bold 41px Georgia';g.fillText('1912',-26,18);
    for(let i=0;i<6;i++){g.beginPath();g.moveTo(-181,66+i*17);g.quadraticCurveTo(-100,56+i*17,105,75-i*17);g.strokeStyle='#355889';g.lineWidth=6;g.stroke();}
  });
  place(new THREE.CircleGeometry(.849,72),new THREE.MeshStandardMaterial({map:emblem}),1.7,8.46,.384,false);
  const led=surface(1536,128,g=>{
    g.fillStyle='#19191b';g.fillRect(0,0,1536,128);g.fillStyle='#fc512f';
    g.font='bold 87px "Songti SC",serif';g.textAlign='center';g.textBaseline='middle';
    g.fillText('长 沙 市 稻 田 中 学　　志　诚　仁　爱',768,68,1430);
    g.fillStyle='#160c0c87';for(let y=0;y<128;y+=4)g.fillRect(0,y,1536,1);
    for(let x=0;x<1536;x+=4)g.fillRect(x,0,1,128);
  });
  place(new THREE.PlaneGeometry(8.4,.716),new THREE.MeshBasicMaterial({map:led}),1.7,4.6,.039,false);
  box(12.19,2.47,-2.11,3.82,4.94,5.01,maps.stone);
  box(12.2,4.95,-2.07,4.07,.195,5.29,tile);
  for(let i=0;i<3;i++)for(let j=0;j<3;j++)box(10.82+i*.572,3.16+j*.57,.416,.465,.46,.06,'#38322b');
  box(11.4,1.63,.443,1.76,1.74,.11,tile);box(11.4,1.65,.513,1.61,1.6,.036,'#27373a');
  // A slatted blind, a thermos on the inside ledge, and a visitor notice.
  // Keep the school name and the step down beside the window unobstructed.
  const watchWindow=surface(512,512,g=>{
    const pane=g.createLinearGradient(0,0,37,512);
    pane.addColorStop(0,'#26393a');pane.addColorStop(.34,'#576662');
    pane.addColorStop(.7,'#303b37');pane.addColorStop(1,'#17221e');
    g.fillStyle=pane;g.fillRect(0,0,512,512);
    g.fillStyle='#30362e';g.fillRect(2,352,235,145);
    g.fillStyle='#56544a';g.fillRect(0,451,512,12);
    for(let i=0;i<14;i++){
      g.fillStyle='#949588';g.fillRect(9,9+i*14,257,11);
      g.fillStyle='#c4b9a1';g.fillRect(9,9+i*14,257,2);
    }
    for(const x of [52,217]){
      g.fillStyle='#625e50';g.fillRect(x,0,3,202);
    }
    g.fillStyle='#b29f77';g.fillRect(134,293,37,36);
    g.fillStyle='#587d74';g.fillRect(118,315,69,137);g.fillRect(176,333,38,19);g.fillRect(200,345,14,63);g.fillRect(176,396,37,12);
    g.fillStyle='#aec0b0';g.fillRect(117,318,70,11);g.fillRect(125,339,8,101);
    for(let j=0;j<4;j++){
      g.fillStyle=j%2?'#bea789':'#e1d3b6';g.fillRect(289+j*3,436-j*11,116,9);
    }
    g.fillStyle='#e2d7bb';g.fillRect(324,148,131,165);
    g.fillStyle='#9d4334';g.font='bold 22px "Songti SC",serif';g.textAlign='center';g.fillText('来访登记',389,180);
    g.fillRect(338,192,103,2);g.fillStyle='#575243';g.font='16px "Songti SC",serif';
    ['外来人员','请先登记','谢谢配合'].forEach((t,i)=>g.fillText(t,390,220+i*30));
    const glare=g.createLinearGradient(156,50,241,403);glare.addColorStop(0,'#66849128');glare.addColorStop(1,'#28404407');
    g.fillStyle=glare;g.fillRect(0,0,512,512);
  });
  place(new THREE.PlaneGeometry(1.586,1.573),new THREE.MeshStandardMaterial({map:watchWindow,roughness:.32}),11.4,1.65,.534,false);
  box(11.47,1.66,.544,.047,1.65,.06,curb);box(11.4,2.205,.544,1.68,.048,.06,curb);
  box(11.4,.771,.492,1.93,.108,.25,curb);
  box(12.99,2.04,.456,.491,2.94,.117,iron);
  label(12.99,2.04,.52,.45,2.87,'长沙市稻田中学','#271a17','#e9cc83',108,true);
  const number=surface(384,256,g=>{
    g.fillStyle='#173e76';g.fillRect(0,0,384,256);g.strokeStyle=g.fillStyle='#f6f4df';
    g.lineWidth=6;g.strokeRect(8,8,368,240);g.textAlign='center';
    g.font='bold 45px "Songti SC",serif';g.fillText('砂 子 塘 路',192,70);
    g.font='bold 159px Arial,sans-serif';g.fillText('121',192,213);
  });
  place(new THREE.PlaneGeometry(.516,.344),new THREE.MeshStandardMaterial({map:number}),5.99,2.01,.378,false);
  label(13.55,1.57,.424,.388,1.84,'门卫值班室','#b4cfcc','#274e60',110,true);
  // Grass and the long masonry retaining wall above the shop.
  box(-26.04,1.118,3.33,25.12,2.236,.409,maps.stone);
  box(-26.04,2.258,3.33,25.28,.087,.53,curb);
  box(-19.98,1.16,3.55,12.65,1.692,.13,'#625449');
  const relief=surface(1536,256,g=>{
    g.fillStyle='#625143';g.fillRect(0,0,1536,256);
    for(let j=0;j<3;j++){
      g.strokeStyle=['#362b25','#b2906b','#6e5945'][j];g.lineWidth=5-j;
      for(let i=0;i<11;i++){
        g.beginPath();for(let x=0;x<1536;x+=4)g.lineTo(x,185+i*4+10*Math.sin(x/50)+6*Math.sin(x/117+i*.24)+j*2);g.stroke();
      }
      for(let i=0;i<17;i++){
        const x=i*92, h=53+rand()*75;g.strokeRect(x,183-h,81,h);g.strokeRect(x-3,170-h,87,13);
        for(let k=0;k<5;k++)g.strokeRect(x+6+k*15,186-h,7,h-19);
      }
    }
  });
  place(new THREE.PlaneGeometry(12.54,1.64),new THREE.MeshStandardMaterial({map:relief,bumpMap:relief,bumpScale:.35}),-19.98,1.16,3.62);
  for(let i=0;i<11;i++)box(-26.85-i*1.08,1.07,3.61,.17,2.1,.165,curb);
  solid(-26.04,3.33,25.12,.54);
  for(const side of [-1,1]){
    const z=side<0?6.125:16.875;
    if(side<0)box(0,-.045,z,285,.11,.155,curb,false);
    else for(const s of [-1,1])box(s*(142.5+bendX)/2,-.045,z,142.5-bendX,.11,.15,curb,false);
    for(let i=-48;i<=48;i++){
      if(side>0&&Math.abs(i)<5)continue;
      box(i*1.01,.009,z,.993,.012,.16,i%8===0?curb:'#d0a14a',false);
    }
  }
  for(let i=-30;i<=30;i++)if(i< -3||i>2)mark(i*4.78,11.5,2.51,.123,0,gold);
  for(let i=0;i<12;i++)mark(-9.09,6.73+i*.856,4.04,.428,0,marking);
  for(const z of [6.44,10.99])mark(1.64,z,15.16,.105,0,gold);
  for(const x of [-5.89,9.17])mark(x,8.72,.106,4.65,0,gold);
  for(const s of [-1,1])for(let i=-4;i<6;i++){
    const off=1.64+i*2.93;
    const lo=Math.max(-2.26,-5.87-off),hi=Math.min(2.26,9.15-off);
    if(hi>lo)mark(off+(lo+hi)/2,8.715+s*(lo+hi)/2,(hi-lo)*Math.SQRT2,.086,-s*Math.PI/4,gold);
  }
  for(const x of [-30.5,-1.3,26.3]){
    rod([x,-.113,13.09],[x,-.092,13.09],.36,iron,40);
    const ring=place(new THREE.TorusGeometry(.302,.014,5,40),curb,x,-.086,13.09);ring.rotation.x=Math.PI/2;
    for(let j=-3;j<=3;j++)box(x,-.083,13.09+j*.048,.41-Math.abs(j)*.035,.009,.009,'#6f6b5e',false);
  }
  // The stripes cross the side road, between the two rounded pavement ends.
  for(let i=-3;i<=3;i++)mark(i*.644,17.91,.34,2.95,0,marking);
  const granite=new THREE.MeshStandardMaterial({color:'#c6c2b6',roughness:.47,normalMap:maps.stone.normalMap,normalScale:new THREE.Vector2(.13,.13)});
  for(const s of [-1,1]){
    for(const [u,z] of [[3.69,17.42],[2.87,18.51],[2.61,19.61]]){
      const x=u*s;
      rod([x,0,z],[x,.069,z],.158,'#777368',16,.147);
      place(new THREE.SphereGeometry(.192,20,14),granite,x,.221,z);
      shade(x,0,z,.69,.59);solid(x,z,.34,.34);
    }
    // The storefronts wrap the corner and then give way to courtyard walls.
    const end=s<0?32.7:32.5;
    const border=(a:number,b:number,az:number,bz:number)=>{
      if(s<0)blocks.push([-b,-a,az,bz]);else blocks.push([a,b,az,bz]);
    };
    border(3.80,s<0?89:48,21.42,26.08);
    border(3.88,12,26.08,end);
    border(3.95,12,end,lane.door+.8);
    const depth=lane.door+.8-end;
    box(s*4.12,1.34,end+depth/2,.34,2.68,depth,maps.stone);
    box(s*4.12,2.715,end+depth/2,.46,.105,depth+.11,curb);
    box(s*3.93,.28,end+depth/2,.098,.56,depth,'#777368');
    for(const zz of [end+.2,36.25,39.62]){
      box(s*3.96,1.4,zz,.33,2.8,.39,maps.stone);
      box(s*3.96,2.827,zz,.42,.088,.49,tile);
    }
    // Behind the property gate the lane carries on between residential walls.
    box(s*4.12,1.27,43.97,.34,2.54,6.54,maps.stone);
    box(s*4.12,2.55,43.97,.45,.09,6.55,curb);
    const run=s<0?[[47.24,0],[49.4,.27],[51.8,1.12],[55,2.91]]:[[47.24,0],[49.4,.46],[52.4,1.96],[56.7,4.94]];
    for(let i=1;i<run.length;i++){
      const [a,dx]=run[i-1],[b,ex]=run[i],len=Math.hypot(b-a,ex-dx);
      const x=s*4.12+(dx+ex)*.5,z=(a+b)*.5,turn=Math.atan2(ex-dx,b-a);
      box(x,1.27,z,.34,2.54,len+.08,maps.stone).rotation.y=turn;
      box(x,2.55,z,.45,.09,len+.08,curb).rotation.y=turn;
      box(s*4.12+dx,1.37,a,.45,2.74,.45,maps.stone);
      box(s*4.12+dx,2.76,a,.55,.102,.55,tile);
    }
  }
  // Keep the view down the lane clear. The hall door is set in the small
  // pedestrian bay beside the barred gate, off the centre of the road.
  const {doorX,door:gateZ}=lane;
  const leftPier=doorX-1.28,rightPier=doorX+1.28;
  for(const x of [leftPier,rightPier]){
    box(x,1.9,gateZ+.09,.36,3.8,.43,maps.stone);
    box(x,.21,gateZ+.09,.41,.42,.47,curb);
  }
  // The jambs leave a two-metre opening. Even the outermost walkable
  // line through it must cross the gallery's return trigger.
  blocks.push([-4.1,doorX-1,gateZ-.13,gateZ+.8],[doorX+1,4.1,gateZ-.13,gateZ+.8]);
  const from=rightPier+.18,to=3.96,leaf=(to-from)/2;
  for(const edge of [from,to]){
    box(edge,.81,gateZ,.087,1.62,.105,'#40504c');
    for(const h of [.28,1.38])box(edge,h,gateZ-.047,.19,.074,.077,iron);
  }
  for(let k=0;k<2;k++){
    const x=from+(k+.5)*leaf;
    for(const y of [.17,.41,1.29,1.52])box(x,y,gateZ,leaf-.024,.048,.072,'#40504c');
    for(const side of [-1,1])box(x+side*(leaf*.5-.046),.84,gateZ,.068,1.46,.086,'#40504c');
    for(let j=1;j<15;j++)box(x+(j/15-.5)*leaf,.84,gateZ,.026,1.38,.032,'#40504c');
    box(x,.285,gateZ,leaf-.12,.214,.038,'#51645c');
  }
  box(from+leaf,.972,gateZ-.06,.42,.072,.07,iron);
  // Refrigerant lines dip below the air conditioners. Clips and a second
  // conduit follow the wall to the plastic junction box above each doorway.
  for(const s of [-1,1]){
    const z=s>0?30.51:28.69,door=s>0?27.77:30.85;
    for(const side of [-1,1]){
      const a=z+side*.336;
      rod([s*3.52,2.754,a],[s*3.953,2.454,a],.019,'#785d49',6);
      box(s*3.951,2.62,a,.067,.372,.049,'#705347');
    }
    const tube=new THREE.CatmullRomCurve3([
      new THREE.Vector3(s*3.78,3.02,z+.442),new THREE.Vector3(s*3.78,2.72,z+.607),
      new THREE.Vector3(s*3.846,2.69,z+.847),new THREE.Vector3(s*3.938,3.12,z+1.071)]);
    place(new THREE.TubeGeometry(tube,12,.028,6,false),'#b6a88e',0,0,0);
    const drainX=s*3.886,drainZ=s>0?29.68:26.72;
    rod([drainX,.083,drainZ],[drainX,8.32,drainZ],.058,'#ada28c',9);
    for(const y of [.21,1.99,3.63,6.47])rod([drainX,y,drainZ],[drainX,y+.067,drainZ],.077,'#6a5f4c',9);
    box(s*3.887,2.98,door,.152,.407,.312,'#726e60');
    box(s*3.802,3.037,door,.025,.137,.208,'#464a42');
    for(let j=0;j<2;j++){
      const y=3.472+j*.081;
      const cable=new THREE.QuadraticBezierCurve3(new THREE.Vector3(s*3.857,y,26.04),
        new THREE.Vector3(s*3.811,y-.427,29.08),new THREE.Vector3(s*3.924,y+.088,32.36));
      place(new THREE.TubeGeometry(cable,12,.012,5,false),cord,0,0,0,false);
    }
  }
  // The building at the bend is only seen through the railings. The
  // projection and canopy make the turn legible even from the crossing.
  box(-1.44,1.30,54.89,1.62,2.6,.13,'#486359');
  box(-1.44,1.76,54.81,1.44,1.35,.052,'#334347');
  for(const dx of [-.68,0,.68])box(-1.44+dx,1.74,54.76,.045,1.44,.046,'#7b8273');
  box(-1.44,2.78,54.24,2.32,.11,1.49,'#467067').rotation.x=-.128;
  box(-1.44,2.64,53.53,2.32,.16,.067,'#38665b');
  for(const s of [-1,1])rod([-1.44+s,2.10,54.84],[-1.44+s,2.64,53.61],.031,iron);
  rod([1.72,0,56.58],[1.72,5.92,56.58],.086,'#87877a',9,.071);
  rod([1.72,5.83,56.58],[2.86,6.22,56.32],.043,iron);
  box(2.88,6.21,56.32,.65,.103,.31,tile);
  details.add(parent,'Bicycle',-.57,0,53.38,.36,.93);
  shade(-.57,.007,53.38,2.02,.87);
  // A few paving bays, grates and an old cycle against the wall give the
  // lane a human scale. Leave a clear straight walk back to the hall.
  for(const s of [-1,1]){
    for(let z=27.24;z<33.95;z+=1.27)box(s*3.15,.001,z,1.56,.003,.012,'#706b60',false);
    for(const z of [23.15,30.72]){
      const x=s*2.043,y=laneFloor(z)+.005;
      box(x,y,z,.24,.01,.56,iron,false);
      for(let j=-4;j<=4;j++)box(x,y+.009,z+j*.06,.235,.008,.017,curb,false);
    }
  }
  details.add(parent,'Bicycle',-3.43,0,28.42,1.52,1);
  solid(-3.43,28.42,.55,1.58);shade(-3.43,0,28.42,.91,2.43);
  box(doorX,3.84,gateZ+.09,3.09,.166,.69,tile);
  box(doorX,3.95,gateZ+.09,3.33,.096,.84,iron);
  // The utility pole stands out on the lower pavement beside the restaurant.
  const postX=5.73,postZ=17.94;
  rod([postX,0,postZ],[postX,8.87,postZ],.107,'#9d9382',12,.073);
  for(const y of [1.47,2.7,5.46,6.68,8.09])rod([postX,y,postZ],[postX,y+.047,postZ],.112,iron,12);
  solid(postX,postZ,.23,.23);shade(postX,0,postZ,.8,.54);
  for(let i=0;i<4;i++){
    const y=6.55+.13*i;
    const curve=new THREE.QuadraticBezierCurve3(new THREE.Vector3(postX,y,postZ),new THREE.Vector3(.2,y-1.26-i*.08,20.2),new THREE.Vector3(-4.1,y-.27,22.3));
    place(new THREE.TubeGeometry(curve,14,.011,4,false),cord,0,0,0,false);
  }
  const signX=3.21,signZ=19.34;
  rod([signX,0,signZ],[signX,2.74,signZ],.036,'#a9a598');
  rod([signX-.03,2.48,signZ],[signX+.03,2.48,signZ],.282,'#a99d8a',32);
  rod([signX-.031,2.48,signZ],[signX-.041,2.48,signZ],.271,'#ba4336',32);
  rod([signX-.042,2.48,signZ],[signX-.047,2.48,signZ],.218,'#425e7c',32);
  box(signX-.049,2.48,signZ,.006,.054,.47,'#ba4336').rotation.x=.77;
  solid(signX,signZ,.10,.10);
  // Twin red-and-white painted concrete poles on the corner. Individual thin,
  // differently tensioned lines replace a single opaque silhouette.
  const poles=[-99,-70,-43,-17.4,9.4,37,65,93],poleZ=4.85;
  const narrow=typeof window!=='undefined'&&window.innerWidth<680;
  const wires:THREE.Vector3[]=[];
  function pole(x:number){
    rod([x,0,poleZ],[x,10.2,poleZ],.196,'#8f8a7f',12,.118);
    for(let i=0;i<6;i++)rod([x,i*.248,poleZ],[x,(i+1)*.248,poleZ],.199,i%2?'#d2cab3':'#ad4539',12,.198);
    for(const y of [5.74,6.07,8.35,9.41]){
      box(x,y,poleZ,.15,.084,1.43,iron);
      for(let i=-1;i<=1;i++)rod([x,y,poleZ+i*.55],[x,y+.172,poleZ+i*.55],.051,'#51433b',7);
    }
    solid(x,poleZ,.41,.41);shade(x,.01,poleZ,1.22,1.22);
  }
  for(const x of [...poles,10.98])pole(x);
  for(let i=1;i<poles.length;i++)for(let j=0;j<12;j++){
    const a=poles[i-1],b=poles[i],u=poleZ+(.4+rand()*.14)*(j%3-1),h=(j<8?5.9+j*.052:j<10?8.5:9.51)+rand()*.09;
    const sag=.34+rand()*.8;
    const path=new THREE.QuadraticBezierCurve3(new THREE.Vector3(a,h,u),new THREE.Vector3((a+b)/2,h-2*sag,u+.125),new THREE.Vector3(b,h,u));
    const radius=j===4?.017:.006+rand()*.004;
    // With mobile multisampling off the fine cables break into dashes
    // against the sky. Draw them as one continuous set of pixel-wide lines.
    if(narrow&&j!==4){
      const points=path.getPoints(16);
      for(let k=1;k<points.length;k++)wires.push(points[k-1],points[k]);
    }else place(new THREE.TubeGeometry(path,16,narrow?.032:radius,4,false),cord,0,0,0,j===4);
  }
  if(wires.length)group.add(new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(wires),new THREE.LineBasicMaterial({color:cord})));
  for(const y of [5.22,7.13])box(10.2,y,4.85,1.84,.13,.86,iron);
  box(10.2,5.863,4.85,1.17,1.06,.84,'#64635c');
  for(let i=0;i<9;i++)box(9.73+.115*i,5.879,5.33,.041,.892,.18,iron);
  for(let i=0;i<3;i++)rod([9.88+.32*i,6.3,4.86],[9.88+.32*i,6.77,4.86],.088,rust,9,.053);
  label(9.4,3.3,5.051,.41,.283,'高压危险','#dfb444','#382d23',134);
  rod([8.26,0,4.15],[8.26,.81,4.15],.107,'#a03e31',12);
  for(const y of [.07,.54,.76])rod([8.26,y,4.15],[8.26,y+.062,4.15],.146,'#853c31',14);
  rod([8.02,.58,4.15],[8.5,.58,4.15],.078,'#853c31',10);solid(8.26,4.15,.45,.31);
  for(const x of [-44,-14.63,18.4,47.1]){
    rod([x,0,5.38],[x,7.66,5.38],.09,curb,8,.059);
    rod([x,7.48,5.38],[x,8.37,7.76],.045,curb);
    box(x,8.39,7.89,.46,.149,1.01,curb);
    box(x,8.32,7.95,.385,.03,.77,tile);
    solid(x,5.38,.2,.2);
    box(x,2.43,5.48,.74,1.05,.058,curb);
    label(x,2.59,5.52,.68,.66,'P','#254780','#ffffff',157);
    label(x,2.064,5.52,.68,.306,'即停即走','#fcf8df','#372e28',108);
  }
  for(const [x,z,yaw] of [[-10.61,.53,.15],[14.34,1.12,-.13],[19.22,.98,.11],[-18.87,4.4,-.13],[32.81,1.25,-.23],[-14.47,21.03,-.17],[16.3,20.98,-.11]]){
    const y=groundAt(x,z);details.add(parent,'Bicycle',x,y,z,yaw,.98);solid(x,z,1.46,.53);shade(x,y,z,2.3,.73);
  }
  // The fruit-ice freezer sits lengthwise under the food shop window.
  const coolY=schoolRow.height;
  box(21.06,coolY+.394,.58,1.34,.77,.65,'#d9d4bd');
  box(21.06,coolY+.449,.913,1.27,.53,.029,'#457d87');
  label(21.06,coolY+.45,.932,1.18,.414,'冰 棒　雪 糕','#377483','#fbf2cf',169);
  for(const dx of [-.331,.331]){
    box(21.06+dx,coolY+.798,.58,.644,.047,.61,'#89a6a3');
    box(21.06+dx,coolY+.831,.76,.19,.035,.044,'#e8dfce');
  }
  for(const dx of [-.657,0,.657])box(21.06+dx,coolY+.807,.58,.033,.062,.65,curb);
  shade(21.06,coolY,.61,1.94,1.05);solid(21.06,.58,1.34,.69);
  // A household notice on the old brown doors, and the plants kept in the
  // sheltered gap beside the awning. Keep both walks down to the shop clear.
  const notice=surface(384,512,g=>{
    g.fillStyle='#e3dcc6';g.fillRect(0,0,384,512);
    g.fillStyle='#963b35';g.textAlign='center';g.font='bold 44px "Songti SC",serif';
    g.fillText('温 馨 提 示',192,83);g.fillRect(32,105,320,4);
    g.fillStyle='#54453c';g.textAlign='left';g.font='28px "Songti SC",serif';
    ['各位住户：','　请将单车靠墙停放，','给放学的同学们留出','通道。谢谢配合！'].forEach((line,i)=>g.fillText(line,34,171+i*54));
    g.font='24px "Kaiti SC",serif';g.fillText('家属楼值班室',185,443);
    g.strokeStyle='#ad37368a';g.lineWidth=4;g.beginPath();g.arc(290,420,49,0,Math.PI*2);g.stroke();
    for(let j=0;j<3;j++){g.fillStyle='#71664016';g.fillRect(0,128*(j+1),384,2);}
  });
  const sheet=place(new THREE.PlaneGeometry(.355,.474),new THREE.MeshStandardMaterial({map:notice}),-10.392,.394,-.221,false);
  sheet.rotation.z=-.052;
  for(const x of [-10.51,-10.28])box(x,.615,-.215,.086,.04,.005,'#c3b18d',false).rotation.z=x===-10.51?.45:-.41;
  const potRandom=schoolRandom(111);
  function plant(x:number,z:number,scale:number){
    const y=groundAt(x,z),terracotta='#a8593f';
    rod([x,y,z],[x,y+.348*scale,z],.129*scale,terracotta,16,.199*scale);
    rod([x,y+.287*scale,z],[x,y+.351*scale,z],.215*scale,'#c47652',16);
    rod([x,y+.349*scale,z],[x,y+.354*scale,z],.179*scale,'#463629',16);
    for(let i=0;i<27;i++){
      const a=i*2.4,reach=.09+potRandom()*.34,height=.23+potRandom()*.34;
      const points:number[]=[],indices:number[]=[];
      for(let j=0;j<=6;j++){
        const t=j/6,l=t*reach*scale,w=.064*scale*Math.sin(Math.PI*t);
        const h=y+scale*(.344+height*(t*1.48-t*t*(.44+reach*1.51)));
        for(const side of [-1,0,1])points.push(x+Math.cos(a)*l+side*w*Math.sin(a),h+(side?0:w*.28),z+Math.sin(a)*l-side*w*Math.cos(a));
        if(j<6)for(const side of [0,1]){
          const k=j*3+side;indices.push(k,k+3,k+1,k+1,k+3,k+4);
        }
      }
      const blade=new THREE.BufferGeometry();blade.setAttribute('position',new THREE.Float32BufferAttribute(points,3));
      blade.setIndex(indices);blade.computeVertexNormals();
      const mat=paint(['#73903d','#617a32','#45602c','#8c9f40'][i%4]);mat.side=THREE.DoubleSide;
      place(blade,mat,0,0,0);
    }
    shade(x,y,z,1.32*scale,1.29*scale);solid(x,z,.365*scale,.365*scale);
  }
  plant(-5.665,.274,1.18);plant(-5.234,.56,.71);plant(-5.601,-.58,.93);
  plant(-11.94,.265,.85);plant(10.83,1.04,.93);
  plant(9.29,21.03,.87);plant(9.65,21.12,.59);plant(-9.17,21.09,.83);
  plant(-3.37,34.53,1.24);plant(-3.6,35.09,.85);plant(3.37,31.51,1.02);
  // A small menu stand beside the entrance, on the top landing.
  for(const dx of [-.193,.193]){
    rod([5.92+dx,eastCorner.height,20.81],[5.92+dx,eastCorner.height+1.08,21.16],.016,iron);
    rod([5.92+dx,eastCorner.height,21.32],[5.92+dx,eastCorner.height+.82,21.07],.016,iron);
  }
  const board=box(5.92,eastCorner.height+.76,21.024,.50,.72,.028,'#61412f');
  board.rotation.x=.314;
  const menu=surface(256,384,g=>{
    g.fillStyle='#e1cc98';g.fillRect(0,0,256,384);
    g.textAlign='center';g.fillStyle='#9b3824';g.font='bold 36px "Kaiti SC",serif';g.fillText('今日快餐',128,60);
    g.fillRect(13,76,230,3);g.font='27px "Kaiti SC",serif';g.fillStyle='#4d3c27';
    ['辣椒炒肉','西红柿炒蛋','香干炒肉','时令蔬菜'].forEach((name,i)=>g.fillText(name,128,132+59*i));
  });
  const list=place(new THREE.PlaneGeometry(.445,.647),new THREE.MeshStandardMaterial({map:menu}),5.92,eastCorner.height+.766,21.005,false);
  list.rotation.set(.314,Math.PI,0);
  solid(5.92,21.04,.51,.52);shade(5.92,eastCorner.height,21.04,.9,.67);
  // Painted rails and bottle necks of two old returnable drinks crates.
  for(let j=0;j<2;j++){
    const x=-4.21,z=-1.33-.07*j,y=-1.15+j*.305,red=j?'#883730':'#a44432';
    box(x,y+.026,z,.49,.052,.68,red);
    for(let k=0;k<3;k++)for(let n=0;n<4;n++){
      const xx=x-.143+k*.143,zz=z-.222+n*.148;
      rod([xx,y+.047,zz],[xx,y+.24,zz],.054,'#334d3d',8,.05);
      rod([xx,y+.24,zz],[xx,y+.282,zz],.051,'#475f41',8,.024);
      rod([xx,y+.278,zz],[xx,y+.336,zz],.024,'#36513e',8);
    }
    for(const s of [-1,1]){
      for(const h of [.085,.16,.26,.293]){
        box(x+.235*s,y+h,z,.026,.028,.68,red);
        box(x,y+h,z+.328*s,.49,.028,.022,red);
      }
      for(let i=-2;i<=2;i++){
        box(x+.235*s,y+.16,z+i*.158,.03,.282,.027,red);
        box(x+i*.112,y+.16,z+.326*s,.025,.28,.027,red);
      }
    }
  }
  solid(-4.21,-1.355,.49,.79);shade(-4.21,-1.15,-1.33,1.4,1.55);
  // Paving joints, damp patches and dry leaves caught against the kerb.
  for(let i=-24;i<=24;i++)for(const z of [3.08,19.13]){
    if(z<4&&i<0&&i> -7||z>17&&Math.abs(i*2.28)<bendX)continue;
    box(i*2.28,.001,z,.011,.004,4.35,'#817b70',false);
  }
  for(const z of [5.96,17.04])for(let i=-5;i<=5;i++){
    if(z>17&&i===0)continue;
    const x=i*8.35;
    box(x,.003,z,.569,.011,.28,iron,false);
    for(let n=-4;n<=4;n++)box(x+n*.059,.011,z,.019,.014,.27,curb,false);
  }
  const litter=new THREE.InstancedMesh(new THREE.CircleGeometry(1,6).rotateX(-Math.PI/2),new THREE.MeshStandardMaterial({roughness:1}),700);
  const p=new THREE.Object3D();
  for(let i=0;i<litter.count;i++){
    const x=(rand()-.5)*88,z=(i%2?6.21:16.79)+(rand()-.5)**3*24+(rand()-.5)*.46;
    p.position.set(x,groundAt(x,z)+.018,z);p.rotation.set(0,rand()*6,.094);
    p.scale.set(.027+rand()*.046,1,.011+rand()*.028);p.updateMatrix();
    litter.setMatrixAt(i,p.matrix);litter.setColorAt(i,new THREE.Color(['#988039','#977647','#b0a04f','#605934'][i%4]));
  }
  group.add(litter);litter.receiveShadow=true;
  const branchMap=foliage();
  const leaves=new THREE.MeshStandardMaterial({map:branchMap,side:THREE.DoubleSide,alphaTest:.37,roughness:.89});
  const wind={value:0};
  leaves.onBeforeCompile=s=>{
    s.uniforms.parkTime=wind;
    s.vertexShader='uniform float parkTime;\n'+s.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      float pulse = parkTime*1.24+instanceMatrix[3].x*.56+instanceMatrix[3].z*.86;
      transformed.x+=.018*sin(pulse)*uv.y;
      transformed.y+=.019*sin(pulse*1.41+uv.x*2.)*uv.y;`);
    s.fragmentShader=s.fragmentShader.replace('#include <alphatest_fragment>',`
      // Silhouette against the sky: fade edge-on cards and their squared ends.
      vec3 facing=normalize(cross(dFdx(vViewPosition),dFdy(vViewPosition)));
      float projected=abs(dot(facing,normalize(vViewPosition)));
      diffuseColor.a*=smoothstep(.045,.25,projected)*(1.-smoothstep(.37,.52,length(vMapUv-.5)));
      #include <alphatest_fragment>`).replace('#include <opaque_fragment>',`
      outgoingLight+=diffuseColor.rgb*vec3(.17,.19,.086);
      #include <opaque_fragment>`);
  };
  leaves.customProgramCacheKey=()=> 'late-summer-canopy';
  const plane=new THREE.PlaneGeometry(1,1);
  // Rounded vertex normals keep each cluster softly lit even when seen edge-on.
  const normals=plane.attributes.normal;for(let i=0;i<4;i++)normals.setXYZ(i,(i%2-.5)*.66,.9,i<2?.3:-.3);
  const greens=['#5b7028','#6b822e','#5a7728','#384f2b','#688334','#405e29','#8f9d41'];
  const vergeSites=treeSites.filter(([x,z])=>z>0&&Math.abs(x)<44||z< -37);
  const grass=new THREE.InstancedMesh(grassShape(),new THREE.MeshStandardMaterial({roughness:.9,side:THREE.DoubleSide}),vergeSites.length*8);
  const weeds=schoolRandom(117);
  let tuft=0;
  for(const [x,z] of vergeSites){
    for(let j=0;j<8;j++){
      const angle=j*2.4+weeds()*.8,r=.39+.215*weeds();
      p.position.set(x+r*Math.cos(angle),z<0?.067:.047,z+r*Math.sin(angle));
      p.rotation.set(0,angle,0);
      p.scale.setScalar(.34+.46*weeds());p.updateMatrix();
      grass.setMatrixAt(tuft,p.matrix);
      grass.setColorAt(tuft++,new THREE.Color(['#617134','#83843b','#5c713c','#887d47'][j%4]));
    }
  }
  grass.receiveShadow=true;group.add(grass);
  for(const [idx,[x,z]] of treeSites.entries()){
    const size=(z>25?1.04:z>0?1.36:1.18)+rand()*.321;
    const near=Math.abs(x)<39&&z> -45;
    // The shared model has tall buttress roots. Set them into the soil
    // on this street, keeping the whitewash below eye level on most trees.
    const bed=z>0||z< -37?.083-.325*size:.02;
    if(near||z<0||Math.abs(x)<70)details.add(parent,'PlaneTree',x,bed,z,idx*2.39,size);
    else rod([x,0,z],[x,6,z],.23,'#695939',7,.085);
    const count=near?158:63;
    const canopy=new THREE.InstancedMesh(plane,leaves,count);
    for(let j=0;j<count;j++){
      const a=j*2.39996+idx,r=rand(),level=rand(),reach=Math.sqrt(r)*(1.54+Math.sin(Math.PI*level)*.91);
      p.position.set(x+size*reach*Math.cos(a),size*(2.77+4.35*level+.14*Math.sin(a*4)),z+size*reach*Math.sin(a));
      const side=(1.62+rand()*.82)*size;
      p.rotation.set(rand()*2.73-1.37,a,rand()*3-.95);p.scale.set(side,side*(.75+rand()*.45),1);p.updateMatrix();
      canopy.setMatrixAt(j,p.matrix);
      const tint=new THREE.Color(greens[j%greens.length]).multiplyScalar(.48+.86*level+.22*rand());
      canopy.setColorAt(j,tint);
    }
    canopy.castShadow=canopy.receiveShadow=true;canopy.computeBoundingSphere();group.add(canopy);
    solid(x,z,.44,.44);
    if(z>0){
      box(x,.024,z,1.47,.048,1.47,'#584936');
      for(const s of [-1,1]){
        box(x+.737*s,.06,z,.11,.12,1.58,curb);
        box(x,.06,z+.737*s,1.47,.12,.11,curb);
      }
    }
    shade(x,z>0?.061:.02,z,3.7,2.91); shade(x,z>0?.062:.023,z,1.05,1.11);
  }
  // A few camphor leaves curl down through shafts of sunlight. They slow
  // before returning to the crown so the loop stays hidden above eye level.
  const falling=new THREE.InstancedMesh(new THREE.CircleGeometry(1,7),
    new THREE.MeshStandardMaterial({side:THREE.DoubleSide,roughness:.9}),58);
  const flights=Array.from({length:falling.count},(_,i)=>{
    const [x,z]=treeSites[i%22];
    falling.setColorAt(i,new THREE.Color(['#a28539','#9b9b34','#959338','#ca9d4a'][i%4]));
    return {x,z,phase:rand(),speed:1/(9+rand()*11),offset:rand()*5,spread:rand()*2.7-1.35};
  });
  falling.instanceMatrix.setUsage(THREE.DynamicDrawUsage);falling.receiveShadow=true;
  falling.frustumCulled=false;group.add(falling);
  return (t:number)=>{
    wind.value=t;
    for(let i=0;i<flights.length;i++){
      const f=flights[i],u=(f.phase+t*f.speed)%1,arc=u*22+f.offset;
      p.position.set(f.x+f.spread+u*2.21+.47*Math.sin(arc),6.12-u*6.1+.13*Math.sin(2*arc),f.z+f.spread+Math.cos(arc*.82)*.63);
      p.rotation.set(arc*.57,arc*.82,arc*.37);
      p.scale.set(.051,.019,.01).multiplyScalar(.01+.99*Math.min(1,u*18,(1-u)*20));
      p.updateMatrix();falling.setMatrixAt(i,p.matrix);
    }
    falling.instanceMatrix.needsUpdate=true;
  };
}
