import { inlandFacadeMaterial } from './sunset-inland.ts';
import * as THREE from 'three';
import { CityMesh, cityMaterial } from './sunset-city-mesh.ts';
import { CITY_FLOOR, cityShore } from './sunset-city-layout.ts';

export const HORIZON_DISTRICTS = [
  {id:'shipyard',name:'西港船坞 · 红白灯塔',x:-770,z:-368},
  {id:'conservatory',name:'棕榈温室 · 滨水植物园',x:-1060,z:-390},
  {id:'observatory',name:'星辰山 · 天文台',x:-1460,z:-475},
  {id:'opera',name:'贝壳音乐厅 · 海上剧场',x:780,z:-370},
  {id:'fairground',name:'月湾游乐码头 · 摩天轮',x:1080,z:-360},
  {id:'hotel',name:'千帆酒店 · 屋顶花园',x:1450,z:-395},
] as const;
export const SKYLINE_ROOFS = [
  {id:'lighthouse',name:'西港灯塔观景台',x:-770,z:-368,floor:22,width:16,depth:16},
  {id:'hotel',name:'千帆酒店屋顶花园',x:1450,z:-395,floor:57,width:38,depth:28},
  {id:'conservatory',name:'温室前的棕榈花园',x:-1060,z:-330,floor:-17.45,width:26,depth:16},
  {id:'observatory',name:'天文台星光露台',x:-1460,z:-435,floor:31,width:24,depth:18},
  {id:'opera',name:'贝壳音乐厅前庭',x:780,z:-295,floor:-16.65,width:22,depth:20},
  {id:'fairground',name:'月湾摩天轮码头',x:1080,z:-280,floor:-17.45,width:24,depth:18},
  {id:'island',name:'棕榈小岛观海台',x:239,z:-222,floor:-9,width:9,depth:9},
] as const;
export const HORIZON_FURNITURE = [
  {x:1436,z:-404,width:4,depth:4,kind:'garden',floor:57},
  {x:1464,z:-404,width:4,depth:4,kind:'garden',floor:57},
  {x:1436,z:-386,width:4,depth:4,kind:'garden',floor:57},
  {x:1464,z:-386,width:4,depth:4,kind:'garden',floor:57},
  {x:1441,z:-405,width:5,depth:1.4,kind:'bench',floor:57},
  {x:1459,z:-405,width:5,depth:1.4,kind:'bench',floor:57},
  {x:-776,z:-363,width:1.2,depth:1.2,kind:'scope',floor:22},
  {x:-764,z:-363,width:1.2,depth:1.2,kind:'scope',floor:22},
  {x:-1468,z:-430,width:2,depth:2,kind:'telescope',floor:31},
  {x:-1452,z:-430,width:2,depth:2,kind:'telescope',floor:31},
  {x:-1070,z:-326,width:3,depth:3,kind:'garden',floor:-17.45},
  {x:-1050,z:-326,width:3,depth:3,kind:'garden',floor:-17.45},
  {x:1071,z:-285,width:3,depth:1.4,kind:'bench',floor:-17.45},
  {x:1089,z:-285,width:3,depth:1.4,kind:'bench',floor:-17.45},
] as const;
export function horizonFurnitureAt(x:number,z:number,previous:number,radius=.23){return HORIZON_FURNITURE.some(b=>Math.abs(previous-b.floor)<.5&&Math.abs(x-b.x)<b.width/2+radius&&Math.abs(z-b.z)<b.depth/2+radius);}
export function roofGroundAt(x:number,z:number,previous:number,radius=.23){
  for(const roof of SKYLINE_ROOFS)if(Math.abs(previous-roof.floor)<.5&&Math.abs(x-roof.x)<roof.width/2-radius&&Math.abs(z-roof.z)<roof.depth/2-radius)return roof.floor;
  return null;
}

/** Six authored neighbourhoods: different massing, shoreline uses and landmarks. */
export function createHorizon(parent:THREE.Group){
  const root=new THREE.Group();root.name='Sunset horizon · six coastal destinations';parent.add(root);
  const walls=new CityMesh(),stone=new CityMesh(),glass=new CityMesh(),lamps=new CityMesh(),green=new CityMesh();
  const f=CITY_FLOOR;
  const roofLocal=(world:number)=>world+6.5;
  for(const b of HORIZON_FURNITURE){
    const y=roofLocal(b.floor);
    if(b.kind==='garden'){
      stone.box(b.x,y+.35,b.z,b.width,.7,b.depth,0x927e86);
      green.ellipsoid(b.x,y+1,b.z,b.width*.44,.8,b.depth*.44,0x6d8469);
      stone.cylinder(b.x,y+1.8,b.z,.12,3,0x8d7566);
      green.ellipsoid(b.x,y+3.4,b.z,1.25,1.4,1.25,0x788b68);
    }else if(b.kind==='bench'){
      stone.box(b.x,y+.55,b.z,b.width,.22,b.depth,0xa88477);
      stone.box(b.x,y+.9,b.z-.5,b.width,.7,.14,0xa88477);
      for(const side of [-1,1])stone.box(b.x+side*b.width*.35,y+.22,b.z,.14,.44,1,0x7c7181);
    }else{
      stone.cylinder(b.x,y+.65,b.z,.1,1.3,0xa9a5b2);
      stone.beam(new THREE.Vector3(b.x,y+1.3,b.z-.4),new THREE.Vector3(b.x,y+1.65,b.z+.4),b.kind==='scope'?.28:.45,0xbec2ca);
      glass.box(b.x,y+1.65,b.z+.42,.2,.2,.03,0x586f88);
    }
  }
  function tree(x:number,z:number){stone.cylinder(x,f+3,z,.3,6,0x73645d);green.ellipsoid(x,f+7,z,3,4,3,0x637462);}
  function block(x:number,z:number,w:number,d:number,h:number,tint:number,style:number){
    walls.box(x,f+h/2,z,w,h,d,tint);
    stone.box(x,f+h,z,w+1,.5,d+1,0xc2a6a6);
    if(style===0)for(let i=0;i<3;i++)stone.box(x,f+h+i*2,z,w*(1-i*.24),2,d*(1-i*.2),tint);
    if(style===1)for(let y=4;y<h;y+=4)stone.box(x,f+y,z+d/2+1,w+2,.2,2,0xc4a39c);
  }
  // An inhabited coastline continues beyond the main six districts, fading into headlands.
  for(let side of [-1,1])for(let i=0;i<35;i++){
    const x=side*(665+i*39),z=cityShore(x)-62-(i%3)*31;
    const zone=i<9?0:i<20?1:2;
    if(!HORIZON_DISTRICTS.some(d=>Math.abs(x-d.x)<(d.id==='hotel'?185:d.id==='observatory'?180:100)&&Math.abs(z-d.z)<130))block(x,z,18+(i%4)*3,19+(i%3)*3,16+(i%5)*6+(zone===2?13:0),[0x987c7d,0xb29b98,0x8d929f][zone],zone);
    const front=cityShore(x)-8;
    stone.box(x,f,front,41,.2,9,0xb09b98);
    stone.box(x,f-.06,front-9,41,.2,8,0x625e72);
    for(const dx of [-12,12])tree(x+dx,front-3);
    stone.cylinder(x,f+3,front,.12,6,0x746b7c);lamps.box(x,f+6,front,.8,.15,.8,0xe8bd8b);
  }
  // Beyond the neighbourhoods, inhabited headlands disappear into haze before any map edge.
  for(const side of [-1,1]){
    green.ellipsoid(side*2380,f-24,-590,520,65,260,side<0?0x777a71:0x78717a);
    green.ellipsoid(side*3100,f-28,-720,650,90,390,0x77727b);
    for(let i=0;i<12;i++){
      const x=side*(2040+i*55),z=cityShore(x)-80;
      block(x,z,17+(i%3)*5,20,9+(i%4)*4,side<0?0xa09591:0x9b919b,side<0?0:1);
    }
  }
  // West: industrial waterfront, cranes and a lighthouse; no duplicated office towers.
  for(let i=0;i<5;i++){
    const x=-690-i*40,z=-410;
    const shedHeight = i===3 || i===4 ? 8 : 12+(i%2)*3;
    block(x,z,30,49,shedHeight,0x9b7776,0);
    for(let j=0;j<5;j++)stone.add(new THREE.CylinderGeometry(5,5,31,3).rotateZ(Math.PI/2).translate(x,f+shedHeight+1.5,z-20+j*10),0x696277);
    stone.box(x,f-1,cityShore(x)+10,26,2,40,0x8c8494);
    for(const dx of [-9,9])stone.box(x+dx,f+13,cityShore(x),1.2,26,1.2,0x8a8899);
    stone.box(x,f+25,cityShore(x)+8,25,1,34,0x8a8899);
  }
  // The beacon rises beside the deck. Its rim meets the deck from below.
  const lanternZ=-378, deck=roofLocal(22);
  const shaft=deck-f;
  stone.cylinder(-770,f+shaft/2,lanternZ,6.7,shaft,0xe4d8c9,4.6);
  for(const fraction of [.26,.59,.86]){
    const radius=6.7-2.1*fraction;
    stone.cylinder(-770,f+shaft*fraction,lanternZ,radius+.21,4.2,0xb25851,radius-.02);
  }
  for(const dx of [-5,5])stone.beam(new THREE.Vector3(-770+dx*.65,deck-7,lanternZ+2),
    new THREE.Vector3(-770+dx,deck-.4,-363),.75,0xaca5a1);
  stone.box(-770,deck-.35,-374,9,.7,10,0xb6a199);
  stone.cylinder(-770,deck+3.4,lanternZ,4.6,7,0xaa5853,4.2);
  stone.cylinder(-770,deck+7.1,lanternZ,5.1,.55,0x554858);
  lamps.cylinder(-770,deck+9.35,lanternZ,3.75,4.4,0xffdc99);
  for (let j=0;j<8;j++) {
    const angle=j*Math.PI/4;
    stone.cylinder(-770+3.95*Math.cos(angle),deck+9.35,lanternZ+3.95*Math.sin(angle),.19,4.4,0x564956);
  }
  stone.add(new THREE.ConeGeometry(5.25,3.5,10).translate(-770,deck+13.3,lanternZ),0x884b50);
  // West botanical conservatory: three vaulted glasshouses around a planted courtyard.
  for(let i=-1;i<=1;i++){
    const x=-1060+i*45;
    stone.box(x,f+2,-390,38,4,72,0xa6a296);
    const dome=new THREE.SphereGeometry(1,24,12,0,Math.PI*2,0,Math.PI/2);dome.scale(19,20,36).translate(x,f+4,-390);glass.add(dome,0x9cb3ab);
    for(let j=-3;j<=3;j++)stone.box(x+j*5,f+9,-353,.2,17,.2,0xd0b7ab);
    for(let j=-2;j<=2;j++)tree(x+j*5,-346);
  }
  for(let i=0;i<18;i++)tree(-1150+i*11,-440);
  // West headland: a dark terraced hill with a white observatory dome and radio dishes.
  green.ellipsoid(-1460,f-12,-490,170,53,130,0x687063);
  stone.cylinder(-1460,f+43,-475,27,12,0xb4aaa9);
  stone.add(new THREE.SphereGeometry(26,28,14,0,Math.PI*2,0,Math.PI/2).translate(-1460,f+49,-475),0xc0bfc2);
  stone.box(-1460,f+65,-452,3,32,1,0x53617a);
  for(let i=0;i<3;i++){stone.cylinder(-1350-i*30,f+20,-440-i*12,.7,28,0xa8a3ae);stone.add(new THREE.SphereGeometry(12,16,8,0,Math.PI*2,0,Math.PI*.35).rotateZ(.45).translate(-1350-i*30,f+34,-440-i*12),0xc7bdba);}
  // East cultural waterfront: overlapping shell roofs, a broad stair and outdoor stage.
  stone.box(780,f+1,-370,125,2,86,0xb6a3a4);
  for(let i=-2;i<=2;i++){
    const shell=new THREE.SphereGeometry(1,22,12,0,Math.PI*2,0,Math.PI/2);
    shell.scale(19,30+6*(2-Math.abs(i)),36).rotateZ(i*.16).translate(780+i*22,f+2,-370);stone.add(shell,i%2?0xbdbac6:0xd5bab3);
  }
  for(let i=0;i<9;i++)stone.box(780,f+.1+i*.2,-313-i*2,110,.2,3,0xc3aaa2);
  stone.cylinder(780,f+.4,-295,15,.8,0x958396);
  // East fairground: open amusement pier, striped market roofs and rotating wheel.
  stone.box(1080,f-.3,-310,150,.6,100,0xaa8a80);
  for(let i=0;i<8;i++){const x=1020+i*17;block(x,-343,12,10,5,0xaf8c92,1);stone.add(new THREE.ConeGeometry(10,7,4).rotateY(Math.PI/4).translate(x,f+8,-343),i%2?0x957f9e:0xc2a3a5);}
  const axle=new THREE.Group();axle.position.set(1080,f+46,-360);
  axle.rotation.y=Math.atan2(-1080,360);root.add(axle);
  const wheel=new THREE.Group();wheel.name='Moon pier · turning observation wheel';axle.add(wheel);
  const rim=new CityMesh();rim.add(new THREE.TorusGeometry(39,.85,6,80),0xc7a5b4);
  for(let i=0;i<16;i++){const a=i*Math.PI/8;rim.beam(new THREE.Vector3(),new THREE.Vector3(Math.cos(a)*39,Math.sin(a)*39,0),.16,0xc3a5b5);}
  wheel.add(rim.mesh('Wheel · rim and spokes',cityMaterial(),true));
  const bulbs=new CityMesh();
  for(let i=0;i<13;i++){
    const a=i*Math.PI/12;
    bulbs.add(new THREE.OctahedronGeometry(1.45).translate(39*Math.cos(a),39*Math.sin(a),.52),i%3===0?0xffe1ae:0xf9b773);
  }
  bulbs.add(new THREE.TorusGeometry(39,.48,5,40,Math.PI).translate(0,0,.63),0xd38958);
  const rimLight=new THREE.MeshBasicMaterial({vertexColors:true});
  rimLight.color.multiplyScalar(1.9);
  wheel.add(bulbs.mesh('Moon pier · amber half-rim',rimLight,true));
  const cabinShape=new CityMesh();cabinShape.box(0,0,0,4,3.5,4,0xad8fa5);cabinShape.box(0,2,0,4.4,.3,4.4,0xddb7a6);cabinShape.box(0,.5,2.01,3,1.5,.03,0x617a95);
  const cabinModel=cabinShape.mesh('Cabin model',cityMaterial());
  const cabins=new THREE.InstancedMesh(cabinModel.geometry,cabinModel.material,16);cabins.name='Moon pier · sixteen upright cabins';cabins.userData.dynamic=true;cabins.frustumCulled=false;axle.add(cabins);
  const cabinMatrix=new THREE.Matrix4();
  axle.updateMatrix();
  for(const dx of [-22,22])for(const z of [-3,3])stone.beam(
    new THREE.Vector3(dx,-46,z).applyMatrix4(axle.matrix),
    new THREE.Vector3(0,0,z).applyMatrix4(axle.matrix),1.2,0xa39eaf);
  // East hotel: stepped ocean terraces, a central roof garden and lower residential wings.
  const top=roofLocal(57);
  walls.box(1450,(f+top)/2,-395,38,top-f,28,0xb5a19b);
  for(const side of [-1,1])for(let i=0;i<5;i++){
    const x=1450+side*(34+i*25),h=55-i*8;
    block(x,-400+i*7,25,35,h,0xaaa0a5,1);
    green.box(x,f+h+.7,-400+i*7,20,.6,22,0x6e7d65);
  }
  // Explicit, guarded portal landing surfaces, also visible as real architecture.
  for(const roof of SKYLINE_ROOFS){
    const y=roofLocal(roof.floor),{x,z,width:w,depth:d}=roof;
    stone.box(x,y-.2,z,w,.4,d,0xc2aba1);
    if(roof.id==='observatory')stone.box(x,(f+y)/2,z,24,y-f,18,0xaaa0a4);
    if(roof.id==='island')for(const side of [-1,1])stone.box(x+side*3,y-3,z, .3,6,.3,0x877f8a);
    for(const side of [-1,1]){
      stone.box(x+side*w/2,y+.55,z,.12,1.1,d,0xa395aa);
      stone.box(x,y+.55,z+side*d/2,w,1.1,.12,0xa395aa);
    }
  }
  root.add(walls.sectors('Horizon · four-sided façades',inlandFacadeMaterial(),1000));
  root.add(stone.sectors('Horizon · districts and destinations',cityMaterial(),800));
  root.add(glass.sectors('Horizon · glasshouses and windows',cityMaterial(),800));
  root.add(lamps.sectors('Horizon · inhabited lights',cityMaterial(true),800));
  root.add(green.sectors('Horizon · headlands and gardens',cityMaterial(),800));
  function update(time:number){
    wheel.rotation.z=time*.015;
    for(let i=0;i<16;i++){const a=i*Math.PI/8+wheel.rotation.z;cabinMatrix.makeTranslation(Math.cos(a)*39,Math.sin(a)*39,0);cabins.setMatrixAt(i,cabinMatrix);}
    cabins.instanceMatrix.needsUpdate=true;
  }
  update(0);return {root,update};
}
