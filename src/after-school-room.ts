import { buildPond, plankHeight, pondEdge } from './after-school-pond.ts';
import { linkBoundary, linkHeight, overGarden } from './after-school-link.ts';
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import type { RoomSeat, ThemeRoom } from './room-kit.ts';
import { batchStaticSurfaces } from './static-batching.ts';
import { SchoolDetails } from './school-details.ts';
import { summerAir } from './after-school-air.ts';
import { schoolLight } from './after-school-light.ts';
import { buildTeaShop } from './after-school-tea.ts';
import { buildCampus } from './after-school-campus.ts';
import { alley, blockedAtCampusEdge, eastGate, mainBlock, segmentDistance, track, wings } from './after-school-plan.ts';
import { frontageHeight, lane } from './after-school-frontages.ts';
import { buildNeighborhood } from './after-school-neighborhood.ts';
import { buildOldFlats } from './after-school-flats.ts';
import { classroomHeight, classroomHint, classroomSeat } from './after-school-classroom.ts';
import { diningHeight, diningHint, diningInside } from './after-school-dining-plan.ts';
import { buildDiningRoom } from './after-school-dining.ts';
import { buildStreet,groundAt as streetFloor,type Footprint } from './after-school-street.ts';

const v=(x:number,y:number,z:number)=>new THREE.Vector3(x,y,z);
async function loadStreet(){
  const browser=typeof window!=='undefined';
  const base=browser?import.meta.env.BASE_URL+'assets/':'';
  async function bytes(name:string){
    const path='after-school/'+name;
    if(browser){
      const res=await fetch(base+path);
      if(!res.ok)throw Error('Missing after-school model '+name);
      return res.arrayBuffer();
    }
    const io='node:fs/promises';
    const read=await import(/* @vite-ignore */io);
    return new Uint8Array(await read.readFile(new URL('../public/assets/'+path,import.meta.url))).buffer;
  }
  const loader=new THREE.TextureLoader();
  async function image(name:string,linear=false){
    const tex=browser?await loader.loadAsync(base+name):new THREE.Texture();
    if(!linear)tex.colorSpace=THREE.SRGBColorSpace;
    tex.wrapS=tex.wrapT=THREE.RepeatWrapping;tex.anisotropy=4;return tex;
  }
  async function material(id:string,scale:number,color:string){
    const url='after-school/'+id;
    const [map,normalMap]=await Promise.all([image(url+'-Diffuse.jpg'),image(url+'-nor_gl.jpg',true)]);
    const m=new THREE.MeshStandardMaterial({map,normalMap,color,normalScale:new THREE.Vector2(scale,scale),roughness:.86});
    if(id==='concrete_floor_02'){
      m.onBeforeCompile=shader=>{
        shader.fragmentShader=shader.fragmentShader.replace('#include <map_fragment>',
          '#include <map_fragment>\n diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.249,.224,.199),.57);');
      };
      m.customProgramCacheKey=()=> 'sandstone-pavement';
    }
    return m;
  }
  const [gate,monument,road,concrete,stone,sky]=await Promise.all([
    bytes('gate.glb').then(b=>new GLTFLoader().parseAsync(b,'')),bytes('monument.ply'),
    material('asphalt_02',.49,'#d5d4db'),material('concrete_floor_02',.30,'#ececf6'),
    material('concrete_wall_004',.31,'#ffffff'),image('horizon/clouds.webp')
  ]);
  gate.scene.updateMatrixWorld(true);
  gate.scene.traverse(o=>{
    if(!(o instanceof THREE.Mesh))return;
    o.castShadow=o.receiveShadow=true;
    const m=o.material;
    if(!(m instanceof THREE.MeshStandardMaterial)||!m.name.startsWith('G654'))return;
    const pos=o.geometry.attributes.position,n=o.geometry.attributes.normal,uv=[];
    const pt=v(0,0,0);
    for(let i=0;i<pos.count;i++){
      pt.fromBufferAttribute(pos,i).applyMatrix4(o.matrixWorld);
      uv.push((Math.abs(n.getX(i))>.75?pt.z:pt.x)/3.68,(Math.abs(n.getY(i))>.75?pt.z:pt.y)/3.68);
    }
    o.geometry.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
    if(!m.map){
      m.color.multiplyScalar(2.96);m.color.b*=1.31;m.map=stone.map;m.normalMap=stone.normalMap;
      m.normalScale.set(.51,.51);
    }
  });
  return {gate:gate.scene,monument,road,concrete,stone,sky};
}

function summerSky(scene:THREE.Scene,map:THREE.Texture,direction:THREE.Vector3){
  map.wrapS=THREE.MirroredRepeatWrapping; map.wrapT=THREE.ClampToEdgeWrapping;
  const sky=new THREE.Mesh(new THREE.SphereGeometry(560,48,28),new THREE.ShaderMaterial({
    uniforms:{clouds:{value:map},sun:{value:direction}},side:THREE.BackSide,depthWrite:false,
    vertexShader:`varying vec3 ray;
      void main(){ray=position;gl_Position=projectionMatrix*viewMatrix*vec4(position+cameraPosition,1.);}`,
    fragmentShader:`uniform sampler2D clouds; uniform vec3 sun; varying vec3 ray;
      void main(){
        vec3 d=normalize(ray);
        float h=clamp(d.y,0.,1.);
        vec3 layer=texture2D(clouds,vec2(atan(d.z,d.x)*.63662+2.,.19+1.02*h)).rgb;
        float a=clamp(dot(d,sun),0.,1.);
        float haze=pow(1.-h,5.);
        vec3 c=mix(vec3(.13,.37,.71),vec3(1.,.736,.41),haze);
        c+=vec3(1.,.8,.46)*(.18*pow(a,4.)+1.05*pow(a,26.));
        c=mix(c,vec3(1.62,1.26,.89)*(.62+.59*layer.r),smoothstep(.035,.75,layer.r)*.94);
        c+=vec3(1.,.68,.29)*(3.1*pow(a,185.)+16.*smoothstep(.99988,.99994,a));
        gl_FragColor=vec4(c,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`
  }));
  sky.frustumCulled=false;sky.renderOrder=-10;scene.add(sky);
}

function teaInteraction(shop:ReturnType<typeof buildTeaShop>):NonNullable<ThemeRoom['keepsake']>{
  const {cup,pickup,note,tableShadow}=shop;
  const rotation=cup.quaternion.clone(),aim=new THREE.Vector3(),wrist=new THREE.Quaternion();
  let holding=false,reading=false,age=0;
  const last=v(0,0,0);
  let step=0,rest=0;
  const tablePosition=new THREE.Vector3(), tableRotation=new THREE.Quaternion().setFromAxisAngle(v(0,1,0),.17);
  const tilt=new THREE.Euler(0,0,0,'YXZ');
  return {
    get carrying(){return holding;},
    get reading(){return reading;},
    reset(){
      holding=reading=tableShadow.visible=false;rest=step=age=0;
      cup.position.copy(pickup);cup.quaternion.copy(rotation);cup.scale.setScalar(1);note.visible=true;
    },
    prompt(p,forward){
      if(reading)return '收好纸条';
      const dx=pickup.x-p.x,dz=pickup.z-p.z,len=Math.hypot(dx,dz);
      if(p.z<-.31||p.x< -9.8||len>1.86||len>.85&&forward.x*dx+forward.z*dz<.22*len)return;
      return holding?'再读一遍柜台上的纸条':'拿起双响炮';
    },
    use(){
      if(!holding){holding=true;age=0;}
      reading=!reading;note.visible=!reading;
    },
    follow(camera,dt,seat,touch=false){
      if(!holding)return;
      const p=camera.position;
      if(p.distanceToSquared(pickup)>8){reading=false;note.visible=true;}
      if(age>0)step+=Math.min(.17,p.distanceTo(last))*5.35;
      last.copy(p);age+=dt;
      const rise=THREE.MathUtils.smoothstep(age,0,.54);
      const depth=.158, h=Math.tan(camera.fov*Math.PI/360)*depth;
      // Carry on the free side of the display, away from the movement pad.
      const portrait=THREE.MathUtils.smoothstep(camera.aspect,.47,1.25);
      const side=touch?1:-1;
      const size=h*(2.27+1.16*portrait);
      const across=Math.min(camera.aspect*.647,1.39);
      aim.set(side*h*across,h*(-1.065+.14*Math.sin(Math.PI*rise)+.012*Math.cos(step)),-depth);
      aim.applyQuaternion(camera.quaternion).add(p);
      tilt.set(.033,-side*.07,-side*.085+.016*Math.sin(step*.5));
      wrist.setFromEuler(tilt).premultiply(camera.quaternion);
      if(seat?.keepsakePosition)tablePosition.copy(seat.keepsakePosition);
      rest=THREE.MathUtils.clamp(rest+(seat?.keepsakePosition?1:-1)*dt*1.85,0,1);
      const down=THREE.MathUtils.smoothstep(rest,0,1);
      aim.lerp(tablePosition,down);aim.y+=.115*Math.sin(down*Math.PI);
      wrist.slerp(tableRotation,down);
      cup.position.lerpVectors(pickup,aim,rise);
      cup.quaternion.slerpQuaternions(rotation,wrist,rise);
      cup.scale.setScalar(THREE.MathUtils.lerp(1,size,rise*(1-down)));
      tableShadow.visible=rest>.94;
      if(tableShadow.visible)tableShadow.position.copy(tablePosition);
    }
  };
}

export function createAfterSchoolRoom(scene:THREE.Scene):ThemeRoom{
  const district=new THREE.Group(),details=new SchoolDetails();
  district.name='放学以后 · 砂子塘路';scene.add(district);
  scene.userData.sceneryMode='geometry';scene.userData.customLighting=true;
  scene.background=new THREE.Color('#f4d192');scene.fog=new THREE.FogExp2('#ffe1c3',.0073);
  const sun=new THREE.DirectionalLight('#ffd093',4.68);
  const direction=v(-.82,.59,.495).normalize();
  sun.target.position.set(0,0,-19);sun.position.copy(sun.target.position).addScaledVector(direction,141);
  sun.castShadow=true;sun.shadow.mapSize.setScalar(scene.userData.appleMobile?2048:4096);
  Object.assign(sun.shadow.camera,{left:-64,right:64,top:47,bottom:-42,near:32,far:254});
  sun.shadow.camera.updateProjectionMatrix();sun.shadow.normalBias=.022;sun.shadow.bias=-.000115;
  const ambient=new THREE.HemisphereLight('#c7ddff','#d7b294',1.04);
  scene.add(sun.target,sun,ambient);
  const air=summerAir(scene);
  const blocks:Footprint[]=[];
  const shop=buildTeaShop(district);
  const keepsake=teaInteraction(shop);
  function groundAt(x:number,z:number,previousFloor?:number){
    if(overGarden(x,z,previousFloor))return linkHeight(z);
    if(z< -104)return diningInside(x,z)?diningHeight:classroomHeight(x,z);
    return plankHeight(x,z)||streetFloor(x,z);
  }
  let spray=(_t:number)=>{};
  let wind=(_t:number)=>{};
  let dining:ReturnType<typeof buildDiningRoom>|undefined;
  const colliders:THREE.Box3[]=[],seats:RoomSeat[]=[];
  scene.userData.assetsReady=loadStreet().then(async asset=>{
    district.add(asset.gate);
    summerSky(scene,asset.sky,direction);
    buildOldFlats(district);
    buildNeighborhood(district);
    const campus=buildCampus(district,asset.monument,asset,details);
    blocks.push(...campus.blocks);seats.push(...campus.seats);
    dining=buildDiningRoom(district,blocks,details);
    spray=buildPond(district,blocks);
    wind=buildStreet(district,asset,blocks,details);
    for(const [x0,x1,z0,z1] of blocks)colliders.push(new THREE.Box3(v(x0,-2,z0),v(x1,24,z1)));
    batchStaticSurfaces(district);
    await details.build();
  });
  // For a narrow screen start in the lane mouth so the red canopy
  // and the name above the gate can be seen together without a fisheye lens.
  const aspect=typeof window==='undefined'?1:window.innerWidth/window.innerHeight;
  // On very narrow screens the game's vertical field of view has already
  // reached its cap. Back up along the clear part of the lane instead.
  const portraitZ=21.26*THREE.MathUtils.clamp(.52/aspect,1,1.19);
  return {
    id:'after-school',name:'放学以后',english:'AFTER THE BELL',time:'17:46',
    entry:aspect<.67
      ? {position:[-2.04,1.59,portraitZ],yaw:.012,pitch:.128,fov:56,approach:{from:[-1.92,1.59,portraitZ+1.63],seconds:2.9}}
      : {position:[-4.38,1.59,15.84],yaw:-.129,pitch:.142,fov:52,approach:{from:[-4.81,1.7,17.62],seconds:2.9}},
    // Optional starting views from the guide. A later visit from the hall
    // still begins on the street, with the original cup and letter restored.
    startViews:{
      bridge:{position:[9.08,1.7+linkHeight(-103.57),-103.57],yaw:2.91,pitch:-.048},
      pond:{position:[-1.64,1.7,-91.67],yaw:1.32,pitch:-.10},
      kaihui:{position:[16.9,1.7,-84.2],yaw:-.653,pitch:.426},
      motto:{position:[6.6,1.7,-14.7],yaw:-.843,pitch:.091},
      wall:{position:[14.12,1.7,-37.3],yaw:-.827,pitch:.043},
      books:{position:[10.06,1.7+classroomHeight(10.06,-105.2),-105.2],yaw:1.337,pitch:-.363},
      vine:{position:[73,1.7,-101.8],yaw:.022,pitch:.063},
      court:{position:[54.87,1.7,-153.17],yaw:2.352,pitch:.109},
      canteen:{position:[114.4,1.7+diningHeight,-141.17],yaw:-2.12,pitch:-.035},
      classroom:{position:[13.21,1.7+classroomHeight(13.21,-107.78),-107.78],yaw:-.866,pitch:-.061},
      stairs:{position:[6.66,1.7,-100.72],yaw:0,pitch:.059},
      dining:{position:[114.4,1.7,-148.78],yaw:-Math.PI,pitch:.05},
    },
    ...schoolLight(scene,sun,direction),
    returnDoorX:lane.doorX,returnDoorZ:lane.door,groundAt,keepsake,colliders,
    locationHint({x,y,z}){
      if(overGarden(x,z,y-1.7))return '二楼连廊 · 窗下是花园，往回走到教室';
      if(keepsake.reading)return '地下鐵 · 柜台上的纸条';
      if(Math.hypot(x-eastGate[0],z-eastGate[1])<6)return '东门 · 门外的小巷通往砂子塘路';
      const indoor=classroomHint(x,z)??diningHint(x,z);
      if(indoor)return indoor;
      if(z<0){
        for(let i=1;i<alley.length;i++)if(segmentDistance(x,z,alley[i-1],alley[i])<3)
          return i===1?'北侧居民巷 · 顺着围墙走到拐角':'西侧支巷 · 走到街口就是砂子塘路';
      }
      if(z>=0&&frontageHeight(x,z)>0)return z>=lane.mouth?'巷口的台阶 · 下台阶就到砂子塘路':'校门右边 · 顺着台阶走过一排小店';
      if(z>=lane.mouth&&Math.abs(x)<4.1)return z>lane.door-5?'巷子深处 · 铁门旁的小门通往圆厅':'校门对面 · 每天上学放学的小巷';
      if(x< -38&&z>=0)return '砂子塘路 · 沿街走回地下鐵';
      if(z>=-3||z> -13&&x< -3.65){
        if(keepsake.carrying)return '拿着双响炮，去校园里走走吧';
        if(x> -9.65&&x< -5.8&&z<2.45)return '地下鐵 · 窗口留了一杯给你';
        return z<7?'顺着校门左边的台阶，下去看看':'沿着斑马线，走回那条放学的路';
      }
      if(x>146&&z< -153)return '东侧小球场 · 值班室旁是东门';
      if(x>track.right+track.outer)return '东区 · 沿两栋楼之间的小路去食堂和东门';
      if(x>70.6&&x<75.4&&z< -101&&z> -120)return '后排教学楼 · 从紫藤架下走到操场';
      if(z<track.z+track.outer)return '操场 · 沿跑道向东可以去东门';
      if(z<wings[0].z+wings[0].d/2)return '后排教学楼 · 楼后就是跑道';
      if(z<mainBlock.z-mainBlock.d/2){
        if(x<3&&x> -18&&z> -102&&z< -84)return '内院 · 木桥边的假山水池';
        if(x>11&&x<35&&z< -99)return '后排教学楼 · 开慧楼外廊';
        if(x>30||x< -25)return '林荫道 · 绕过后排教学楼去操场';
        return Math.abs(x-mainBlock.passage)<3.6?'连廊 · 直走上二楼，右转去操场和食堂':'内院 · 卵石路旁有一块刻着“志”的石头';
      }
      if(z<mainBlock.z+mainBlock.d/2&&Math.abs(x-mainBlock.passage)<3.6)return '主楼穿堂 · 穿过天问楼就是内院';
      if(z< -63)return '主楼 · 从蓝色玻璃下的穿堂去内院';
      if(x>4&&x<13.86&&z> -33&&z< -12)return '校训墙 · 志、诚、仁、爱';
      if(z> -30&&x> -4)return '穿过树荫，去广场看看';
      if(x< -8)return '西侧操坪 · 从主楼西边也能绕到操场';
      if(x>11&&x<22&&z< -35)return '文化墙 · 树下的石凳可以坐';
      return '徐特立广场 · 从铜像旁走进主楼穿堂';
    },
    seat(p){
      return dining?.seat(p)??classroomSeat(p)??seats.find(s=>Math.hypot(p.x-s.position.x,p.z-s.position.z+.96)<2.43);
    },
    bounds:{minX:-84,maxX:197,minZ:-190,maxZ:lane.door+.76},
    blocks:(x,z,r,h)=>linkBoundary(x,z,r,h)||pondEdge(x,z,r)||blockedAtCampusEdge(x,z,r),
    update(t){air(t);wind(t);spray(t);shop.update(t);dining?.update(t);}
  };
}
