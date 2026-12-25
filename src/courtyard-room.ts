import * as THREE from 'three';
import {createCourtyardAirship} from './courtyard-airship.ts';
import {addCentralBoulevardAndLife,buildMapKiosk} from './courtyard-streetscape.ts';
import type {ThemeRoom} from './room-kit.ts';
import {createMillenniumBuilding,MILLENNIUM_SITES} from './millennium-models.ts';
import {SignAtlas} from './millennium-kit.ts';
import {StreetKit,courtyardMaterials,tree,rail,steel} from './courtyard-kit.ts';
import {addDongfeng} from './courtyard-dongfeng.ts';
import {addWutong} from './courtyard-wutong.ts';
import {addYinxing} from './courtyard-yinxing.ts';
import {addShuishan} from './courtyard-shuishan.ts';
import {addCourtyardParks} from './courtyard-parks.ts';
import {districtAt,type DirectoryPlace} from './courtyard-districts.ts';
import {addNewYearMarkets} from './courtyard-markets.ts';
import {apartmentParts} from './courtyard-apartments.ts';
import {addWestLane} from './courtyard-west-lane.ts';
import {addResidentLane} from './courtyard-resident-lane.ts';
import {addSchoolLane} from './courtyard-school-lane.ts';
import {addNewLandmarks} from './courtyard-new-landmarks.ts';
import {addCourtyardHousing} from './courtyard-housing.ts';
import {electronics,hotel,flats,arcade} from './courtyard-buildings.ts';

import {activityHall,youthPalace,library,market,marketFloor,civicSurfaces} from './courtyard-civic-buildings.ts';

// Realigned central county crossroads: Electronics Mall & Hotel frame the northern
// gateway on Renmin Ave (z=-25), while Huaiyin Ave (x=0) runs straight from the gate.
const buildings=[
  {name:'县城电子城',x:-13.5,z:-37.0,angle:0,build:electronics,width:15.2,depth:7.3},
  {name:'县城宾馆',x:12.2,z:-37.0,angle:0,build:hotel,width:13.1,depth:7.0},
  {name:'槐树里三号楼',x:-17.0,z:-13.0,angle:Math.PI/2,build:flats,width:14,depth:6.9},
  {name:'新时空游戏城',x:13.5,z:-9.5,angle:-Math.PI/2,build:arcade,width:8.2,depth:5.65},
  {name:'社区活动室',x:32,z:-14,angle:Math.PI,build:activityHall,width:14.35,depth:6.65},
  {name:'少年宫',x:54,z:-14,angle:Math.PI,build:youthPalace,width:13.25,depth:6.65},
  {name:'图书馆',x:32,z:-35,angle:0,build:library,width:13.1,depth:6.85},
  {name:'副食商场',x:51,z:-35,angle:0,build:market,width:11.55,depth:6.10},
];

// Relocated retro-futurist storefronts line Huaiyin Ave and the entry square cleanly.
const lots={
  drinks:{x:-10.8,z:.8,angle:Math.PI/2,scale:1.15},
  telecom:{x:23.5,z:-1.5,angle:0,scale:1.2},
  computer:{x:-13.0,z:-50.5,angle:Math.PI/2,scale:1.24},
};

export function createCourtyardRoom(scene:THREE.Scene,tourRandom=Math.random):ThemeRoom {
  const bounds={minX:-210,maxX:198,minZ:-182,maxZ:89};
  const colliders:THREE.Box3[]=[];
  function obstacle(x:number,z:number,w:number,d:number){
    colliders.push(new THREE.Box3(new THREE.Vector3(x-w/2,-.4,z-d/2),new THREE.Vector3(x+w/2,19,z+d/2)));
  }
  const atlas=new SignAtlas(.5),surfaces=courtyardMaterials();
  scene.userData.sceneryMode='geometry';scene.userData.customLighting=true;
  // Clear 16:40 after-school golden afternoon sky & light warm aerial perspective.
  scene.background=new THREE.Color('#c8d8e0');scene.fog=new THREE.FogExp2('#ded5c3',.0034);
  // Crisp late-afternoon reflection map gives blue glass domes and curtain walls real sky gleam.
  const envCanvas=document.createElement('canvas');envCanvas.width=512;envCanvas.height=256;
  const env=envCanvas.getContext('2d')!,skyGradient=env.createLinearGradient(0,0,0,256);
  skyGradient.addColorStop(0,'#457fb5');skyGradient.addColorStop(.38,'#9cc4df');
  skyGradient.addColorStop(.50,'#ecd8b9');skyGradient.addColorStop(.62,'#c7beaa');skyGradient.addColorStop(1,'#8d806a');
  env.fillStyle=skyGradient;env.fillRect(0,0,512,256);
  for(let i=0;i<22;i++){
    const x=i*24,h=14+(i*13)%26;env.fillStyle=i%3?'#9d927e':'#bba98c';env.fillRect(x,138-h,21,h);
    env.fillStyle='#3b5a73';for(let j=0;j<4;j++)for(let y=142-h;y<136;y+=5)env.fillRect(x+2+j*5,y,3,2);
  }
  env.fillStyle='#fff6cf';env.fillRect(67,58,12,10);
  const reflection=new THREE.CanvasTexture(envCanvas);reflection.mapping=THREE.EquirectangularReflectionMapping;reflection.colorSpace=THREE.SRGBColorSpace;
  scene.userData.environmentTexture=reflection;scene.environment=reflection;
  const sky=new THREE.Mesh(new THREE.SphereGeometry(450,28,16),new THREE.ShaderMaterial({
    side:THREE.BackSide,depthWrite:false,
    vertexShader:'varying vec3 dir;void main(){dir=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader:`varying vec3 dir;
      float sHash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
      float sNoise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
        return mix(mix(sHash(i),sHash(i+vec2(1,0)),f.x),mix(sHash(i+vec2(0,1)),sHash(i+vec2(1,1)),f.x),f.y);}
      float fbm(vec2 p){return sNoise(p)*.55+sNoise(p*2.13)*.30+sNoise(p*4.4)*.15;}
      void main(){vec3 d=normalize(dir);
      float h=clamp(d.y*1.65,0.,1.);
      vec3 zenith=vec3(.24,.49,.74),mid=vec3(.56,.74,.86),horizon=vec3(.92,.83,.69);
      vec3 c=mix(horizon,mid,smoothstep(0.,.34,h));
      c=mix(c,zenith,smoothstep(.26,.95,h));
      vec3 sunDir=normalize(vec3(-.58,.38,.42));
      float sun=max(dot(d,sunDir),0.);
      c+=vec3(.42,.26,.11)*pow(sun,10.)*.48+vec3(.65,.46,.22)*pow(sun,48.)*.55+vec3(.95,.84,.58)*smoothstep(.9985,.9996,sun);
      if(d.y>.04){
        vec2 uv=d.xz/(d.y+.24)*1.35;
        float cloud=smoothstep(.48,.76,fbm(uv+vec2(1.4,-.7)));
        float fade=smoothstep(.04,.22,d.y)*(1.-smoothstep(.65,.95,d.y));
        vec3 cloudCol=mix(vec3(.93,.89,.82),vec3(1.,.92,.77),pow(sun,3.)*.75+.25);
        c=mix(c,cloudCol,cloud*fade*.52);
      }
      gl_FragColor=vec4(c,1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`}));
  sky.position.set(60,0,-80);sky.renderOrder=-5;scene.add(sky);
  scene.add(new THREE.HemisphereLight('#c4e2ff','#8f7b63',1.16));
  const sun=new THREE.DirectionalLight('#ffdfa6',3.15);
  sun.target.position.set((bounds.minX+bounds.maxX)/2,0,(bounds.minZ+bounds.maxZ)/2);
  sun.position.copy(sun.target.position).addScaledVector(new THREE.Vector3(-89,139,125),1.4);
  sun.castShadow=true;sun.shadow.mapSize.setScalar(scene.userData.appleMobile?1024:2048);
  // Fit the existing late-afternoon sun to the whole compound, including the tall roofs.
  sun.updateMatrixWorld();sun.target.updateMatrixWorld();sun.shadow.updateMatrices(sun);
  const lightSpace=new THREE.Box3(),corner=new THREE.Vector3();
  for(const x of [bounds.minX-5,bounds.maxX+5])for(const z of [bounds.minZ-5,bounds.maxZ+5])for(const y of [-1,45])
    lightSpace.expandByPoint(corner.set(x,y,z).applyMatrix4(sun.shadow.camera.matrixWorldInverse));
  Object.assign(sun.shadow.camera,{left:lightSpace.min.x,right:lightSpace.max.x,bottom:lightSpace.min.y,top:lightSpace.max.y,near:-lightSpace.max.z,far:-lightSpace.min.z});
  sun.shadow.camera.updateProjectionMatrix();sun.shadow.normalBias=.035;sun.shadow.bias=-.0002;scene.add(sun,sun.target);
  const yard=new StreetKit(scene,'槐树里 · 院场和巷道',atlas,surfaces);
  // Ground beyond the compound is visible when circling the outer row of flats.
  yard.box(15,-.60,-47,540,.38,540,'#989d8f','asphalt');
  yard.box(-4,-.28,-56,152,.50,153,'#b4ae9c','asphalt');
  // Subtle paving transitions in side courts outside the main cross-avenues.
  for(const [x,z,w,d,angle,color] of [
    [22,-12,3.7,6,.22,'#aba797'],[37,-20,6.4,2.6,-.12,'#bab3a2'],
    [53,-31,8.4,3.1,.07,'#a4a192'],[30,-50,12,5,-.14,'#b0ac96']
  ] as const){
    const shape=new THREE.Shape();
    const corners=[[-.5,-.42],[-.41,-.5],[.39,-.48],[.51,-.28],[.47,.40],[.30,.50],[-.48,.43]];
    corners.forEach(([u,v],i)=>i?shape.lineTo(u*w,v*d):shape.moveTo(u*w,v*d));shape.closePath();
    const patch=yard.mesh(new THREE.ShapeGeometry(shape).rotateX(-Math.PI/2),x,-.024,z,'asphalt',color);patch.rotation.y=angle;patch.castShadow=false;
  }
  // Recessed curb drains along the outer edge of Huaiyin Ave.
  for(let i=0;i<12;i++){
    const x=i%2?-2.85:2.85,z=-5-i*4.2;
    if(Math.abs(z+25)<6.5)continue;
    yard.box(x,.010,z,.46,.020,.34,'#64685f','metal');
  }
  const eastFinishes=civicSurfaces(surfaces);
  const tourBuildings:THREE.Object3D[]=[];
  for(const building of buildings){
    const kit=new StreetKit(scene,building.name,atlas,building.x>25?eastFinishes:surfaces);
    kit.group.position.set(building.x,0,building.z);kit.group.rotation.y=building.angle;
    kit.box(0,-.006,.60,building.width+2,.13,building.depth+3.2,'#b9b1a0','paving');
    building.build(kit);kit.finish();tourBuildings.push(kit.group);
  }
  const compact=Boolean(scene.userData.appleMobile);
  const oldStreetSigns=new SignAtlas(compact?.5:1);
  const shopFootprints=MILLENNIUM_SITES.map(site=>{
    const lot=lots[site.id];
    const model=createMillenniumBuilding(site.id,oldStreetSigns,compact);
    // Sink the display base so its upper paving meets the street as a low kerb.
    model.scale.setScalar(lot.scale);model.rotation.y=lot.angle;
    model.userData.tourName=site.name;
    model.position.set(lot.x,-.12*lot.scale,lot.z);scene.add(model);tourBuildings.push(model);
    if(site.id==='computer')scene.userData.classroomPosition=new THREE.Vector3(lot.x,5.8,lot.z);
    return {...lot,width:site.width*lot.scale,depth:site.depth*lot.scale};
  });
  const marketLot=buildings.find(b=>b.build===market)!;
  const libraryLot=buildings.find(b=>b.build===library)!;
  function groundAt(x:number,z:number){
    const gardenLevel=gardens.groundAt(x,z);if(gardenLevel)return gardenLevel;
    if(x < -76)return westHomes.groundAt(x,z);
    if(x>114)return eastHomes.groundAt(x,z);
    if(Math.abs(x-libraryLot.x)<6.52 && z-libraryLot.z>2.60 && z-libraryLot.z<5.56)return .24;
    return marketFloor(x-marketLot.x,z-marketLot.z);
  }
  const footprints=[...buildings,...shopFootprints].map(b=>({...b,cos:Math.cos(b.angle),sin:Math.sin(b.angle),builder:'build' in b ? b.build : undefined}));
  function blocks(x:number,z:number,radius:number){
    if(z>15 && (x< -79 || x>117))return true;
    if(gardens.blocks(x,z,radius) || newYear.blocks(x,z,radius))return true;
    if(north.blocks(x,z,radius)||eastHomes.blocks(x,z,radius)||westHomes.blocks(x,z,radius))return true;
    return footprints.some(b=>{
      const dx=x-b.x,dz=z-b.z,lx=dx*b.cos-dz*b.sin,lz=dx*b.sin+dz*b.cos;
      if(b.builder===activityHall){
        if(Math.abs(lz)<3.28+radius && ((lx>1.87-radius && lx<5.90+radius)||(lx< -1.87+radius && lx> -7.15-radius)))return true;
        return Math.abs(lx+.91)<.77+radius && Math.abs(lz+.85)<.30+radius;
      }
      if(b.builder===market){
        if(lx>-2.12-radius && lx<3.15+radius && lz>2.19-radius && lz<3.34+radius)return true;
        if(lx>-1.62-radius && lx<-.52+radius && Math.abs(lz-4.83)<.26+radius)return true;
        if(Math.hypot(lx+2.43,lz-4.84)<.30+radius)return true;
        if(lx>-5.51-radius && lx<-2.84+radius && Math.abs(lz-4.21)<.04+radius)return true;
        if(lx>.76-radius && lx<5.61+radius && Math.abs(lz-5.55)<.04+radius)return true;
      }
      if(b.builder===hotel && [[2.75,4.16],[4.26,3.58],[4.58,2.20]].some(([px,pz])=>Math.hypot(lx-px,lz-pz)<.16+radius))return true;
      if(b.builder===library && Math.abs(Math.abs(lx)-4.46)<.94+radius && Math.abs(lz-3.32)<.30+radius)return true;
      if(b.builder===youthPalace && (Math.abs(lx-3.44)<1.25+radius && Math.abs(lz-4.36)<.24+radius))return true;
      if(Math.abs(lx)<b.width/2+radius&&Math.abs(lz)<b.depth/2+radius)return true;
      if(b.builder===hotel)return (Math.abs(lx+4.5)<.85+radius&&Math.abs(lz-5.25)<1.75+radius)||
        (Math.abs(lx-6.5)<.85+radius&&Math.abs(lz-4.75)<1.75+radius);
      return false;
    });
  }
  const backgroundHousing=addCourtyardHousing(scene,atlas,eastFinishes,obstacle);
  const westSigns=new SignAtlas(compact?.25:.5);
  tourBuildings.push(...addWestLane(scene,yard,westSigns,eastFinishes,obstacle));
  const originalHomes=addResidentLane(scene,yard,westSigns,eastFinishes,obstacle);tourBuildings.push(...originalHomes);
  tourBuildings.push(...addDongfeng(scene,yard,eastFinishes,obstacle));
  tourBuildings.push(...addSchoolLane(scene,eastFinishes,obstacle));
  tourBuildings.push(...addNewLandmarks(scene,yard,eastFinishes,obstacle));
  const joinery=apartmentParts();
  const north=addWutong(scene,yard,eastFinishes,obstacle,joinery);
  const eastHomes=addYinxing(scene,eastFinishes,obstacle,joinery);
  const westHomes=addShuishan(scene,eastFinishes,obstacle,joinery);
  const newYear=addNewYearMarkets(scene,surfaces,obstacle);
  tourBuildings.push(...north.buildings,...eastHomes.buildings,...westHomes.buildings,...newYear.buildings);
  const gardens=addCourtyardParks(scene,surfaces,obstacle);
  tourBuildings.push(...gardens.parks);
  const homes=new Set<THREE.Object3D>([...originalHomes,...north.buildings,...eastHomes.buildings,...westHomes.buildings]);
  const olderFlats=new Set(['槐树里三号楼','信鸽里二舍','外梯晒台楼','蓝窗天井楼','水暖家属楼']);
  const addresses:DirectoryPlace[]=[...tourBuildings,...backgroundHousing].map(model=>{
    const {x,z}=model.position,name=String(model.userData.tourName??model.name);
    const kind=backgroundHousing.includes(model as THREE.Group)?'外围住宅':gardens.parks.includes(model as THREE.Group)?'公园':
      newYear.buildings.includes(model as THREE.Group)?'超市':homes.has(model)||olderFlats.has(name)?'住宅':'邻里设施';
    const district=districtAt(x,z),b=new THREE.Box3().setFromObject(model);
    model.userData.district=district;model.userData.placeKind=kind;
    return {name,x,z,w:b.max.x-b.min.x,d:b.max.z-b.min.z,kind,district};
  });
  scene.userData.streetDirectory=addresses;
  // Dedicated streetscape & wayfinding kit with its own sign atlas (prevents yard atlas overflow).
  const streetAtlas=new SignAtlas(compact?.25:.5);
  const streetKit=new StreetKit(scene,'槐树里 · 主干道与街景设施',streetAtlas,surfaces);
  buildMapKiosk(scene,streetKit,addresses,6.9,-1.7,-Math.PI/5,obstacle);
  addCentralBoulevardAndLife(streetKit,obstacle);
  // Connect each garden at walking grade to the street shared by its nearby shops and homes.
  for(const [x,z,w,d] of [[10,51.5,3.1,10.6],[-122.5,-46.3,12.5,2.65],
    [146.6,-92.0,12.6,3.0],[57.8,-148.2,3.12,10.8],[29.3,3.1,13.1,2.68],[44.6,-162.1,7.4,2.18]])
    yard.box(x,.044,z,w,.046,d,'#c1b49b','paving');
  // The northern cross street opens behind the hotel.
  yard.box(0,-.020,-64.0,3.6,.032,33.9,'#8a8c81','asphalt');
  yard.box(14,-.020,-61.2,70,.032,3.8,'#94958a','asphalt');
  yard.box(14,-.020,-79,75,.032,3.6,'#96968a','asphalt');
  yard.box(28.8,-.021,-79,2.7,.032,36,'#929386','asphalt');
  for(const [x,z,w,d] of [[-10,-65.5,14.2,3.0],[7,-54.8,9,2.7],[-19,-85,9.6,3],[-2,-85.4,12.2,2.8],[18,-88.6,19.2,4.2]]){
    yard.box(x,-.005,z,w,.067,d,'#b5b0a2','paving');
  }
  for(const x of [-27.8,62.5])for(let j=0;j<8;j++){
    const z=-67.5-j*3.8;
    if(x<0 && j===6)continue; // Pedestrian cut-through to the neighbouring residential lane.
    yard.box(x,.61,z,.23,1.22,3.8,'#b1a590','brick');obstacle(x,z,.33,3.8);
    yard.box(x,1.25,z,.33,.10,3.81,'#8e897a');
  }
  yard.box(-38.3,-.009,-90.3,25.8,.046,2.16,'#b1a995','paving');
  yard.box(-26.3,-.009,-84.5,2.0,.046,12.4,'#b1a995','paving');
  // A line of mature trees follows the outer side of the school boundary.
  for(const [x,z,size] of [[63.6,-68,1.25],[63.4,-76,1.26],[63.6,-84,1.2],[63.4,-92,1.2],[-32,-75,2.42],[-33,-84,2.75]])
    {tree(yard,x,z,size,Math.abs(z));obstacle(x,z,size*1.6,size*1.1);}
  for(const [x,z] of [[-23,-72],[16,-72],[25.6,-64.7],[60,-85]]){
    tree(yard,x,z,1.60,x);obstacle(x,z,2.56,1.76);
  }
  for(const [i,[x,z,s]] of [[30.5,2.5,2],[-24,1,2.3],[-22,-54,2.2]].entries()){
    tree(yard,x,z,s,i);obstacle(x,z,s*1.6,s*1.1);
  }
  for(const [x,z] of [[-8.5,-18.5],[7.8,-18.8],[-7.8,-42.5]]){
    for(const dx of [-.78,.78])yard.box(x+dx,.23,z,.18,.46,.61,'#8a8678');
    for(let i=0;i<4;i++)yard.box(x,.52,z-.24+i*.16,2.12,.09,.12,'#9b7a57');
    obstacle(x,z,2.12,.63);
  }
  // Suspended service wires sag between porcelain insulators along the outer west lane.
  for(const z of [-44,-23,1]){yard.piece('post',-25,3.3,z,.13,6.6,.13,'#888273');yard.box(-25,6.43,z,1.65,.1,.12,'#736e63');}
  for(const dx of [-.59,0,.59])for(const [za,zb] of [[-44,-23],[-23,1]])for(let i=0;i<10;i++){
    const point=(t:number)=>[-25+dx,6.58-.53*Math.sin(Math.PI*t),za+(zb-za)*t];
    yard.rod(point(i/10),point((i+1)/10),.023,'#575950');
  }
  // Cross-lane paving connections into the East Civic Quarter.
  yard.box(12,-.023,-15.15,24,.034,1.85,'#8b8b7c','asphalt');
  yard.box(24,-.022,-20.2,2.1,.034,10.7,'#8b8b7c','asphalt');
  for(const z of [-28.03,-23.17])for(let i=0;i<22;i++){
    const x=23.4+i*1.66;
    if([25,42,59].some(c=>Math.abs(x-c)<1.45))continue;
    yard.box(x,.009,z,1.60,.06,.19,'#aaa594','paving');
  }
  for(let row=0;row<6;row++)for(let i=0;i<12;i++){
    const x=46.1+i*.78+(row%2)*.39,z=-39.03-row*.39;
    yard.box(x,-.002,z,.752,.066,.363,['#9b8d78','#a49783','#958976'][(row*5+i)%3],'asphalt');
  }
  for(const x of [25.2,42.1,59.0]){
    yard.box(x,-.019,-25.3,2.45,.028,25,'#a7a498','paving');
    for(const z of [-19,-32]){yard.piece('post',x,1.91,z,.069,3.82,.069,steel,'metal');yard.piece('ball',x,3.99,z,.23,.24,.23,'#f3e5c5');}
  }
  for(const [x,z,size] of [[28,-4,1.75],[43,-12,1.65],[42,-40,2.0],[57,-48,2.60],[62,-8,1.90],[36,-52,2.5]]){
    tree(yard,x,z,size,x);obstacle(x,z,size*1.6,size*1.1);
  }
  // Resident vegetable strips and a drying court occupy the back spaces behind the shops.
  for(const [x,z,w,d,rows] of [
    [35,-48,9.6,3.6,3],[50,-45.6,8.5,2.2,2],
    [-20,-59,8.0,2.4,2],
    [24.7,-35.2,2.5,5.7,2]
  ]){
    yard.box(x,.07,z,w+.32,.15,d+.32,'#a19883','paving');
    yard.box(x,.16,z,w,.08,d,'#7b7255','asphalt');
    const bushes=Math.ceil(w/.64);
    for(let r=0;r<rows;r++)for(let i=0;i<bushes;i++){
      const a=i*2.40+r*1.21,xx=x-w/2+(i+.5)*w/bushes,zz=z-d/2+(r+.5)*d/rows;
      for(let leaf=0;leaf<3;leaf++)yard.piece('leaf',xx+Math.sin(a)*.06,.41+leaf*.06,zz+Math.cos(a)*.06,.38,.30,1,
        ['#637543','#788452','#838950'][(i+r+leaf)%3],'leaves',a+leaf*1.03,.23);
    }
    obstacle(x,z,w+.32,d+.32);
  }
  const dryingX=42.6,dryingZ=-51.9;
  for(const dx of [-2.28,2.28])for(const dz of [-.65,.65])yard.rod([dryingX+dx,.06,dryingZ+dz],[dryingX+dx,2.15,dryingZ+dz],.035,steel);
  for(const dz of [-.65,.65]){
    yard.rod([dryingX-2.28,2.15,dryingZ+dz],[dryingX+2.28,2.15,dryingZ+dz],.018,steel);
    for(let i=0;i<4;i++)yard.piece('box',dryingX-1.5+i*.87,1.70,dryingZ+dz,.73,.89,.034,['#cbc4ad','#a6b0a1','#aa9693','#bfc1b5'][i],'paint',i*.03,.07);
  }
  obstacle(dryingX,dryingZ,4.63,1.39);
  // The corridor door sits in the original residents' gatehouse, visible on the way back.
  for(const side of [-1,1]){
    yard.box(side*1.37,1.85,6.13,.46,3.7,.7,'#a39682','tile');yard.box(side*10,1.02,6.2,17,2.04,.35,'#b8ac97','tile');
    rail(yard,side*10,2.04,6.20,17);
  }
  for(const side of [-1,1]){
    obstacle(side*9.9,6.2,17.6,.35);
    yard.box(side*1.37,1.70,7.18,.40,3.40,2.25,'#ac9f8a','tile');obstacle(side*1.37,7.18,.40,2.25);
  }
  yard.box(0,1.70,8.26,3.15,3.40,.27,'#ab9e86','brick');obstacle(0,8.26,3.15,.27);
  yard.box(0,3.52,7.16,3.40,.24,2.64,'#918979','paving');
  yard.box(0,3.84,6.13,3.24,.28,.9,'#989384');yard.sign(['槐 树 里'],0,3.84,5.66,2.03,.24,'#605545','#c9baa2',Math.PI);
  yard.sign(['居民公约','爱护花木　保持清洁'],3.25,1.46,5.99,1.7,.88,'#505e55','#c9c7ac',Math.PI);
  const airship=createCourtyardAirship(scene,streetKit,tourBuildings,backgroundHousing,tourRandom,obstacle);
  streetKit.finish();
  yard.finish();
  return {id:'courtyard',name:'千禧家属院',english:'COUNTY COURTYARD',time:'16:40',bounds,colliders,blocks,groundAt,airship,updateViewer:newYear.updateViewer,update(){}};
}
