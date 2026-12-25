import * as THREE from 'three';
import type { RoomSeat, ThemeRoom } from './room-kit.ts';
import { loadSuite } from './suite-loader.ts';
import { lagoonComputer } from './lagoon-desktop.ts';
import { createLagoonLife } from './lagoon-life.ts';
import { shadeCabin } from './lagoon-materials.ts';
import { createNearReef } from './lagoon-reef.ts';
import { createOcean } from './lagoon-sea.ts';

const v=(x:number,y:number,z:number)=>new THREE.Vector3(x,y,z);
const deskAngle=-.153;
function deskPoint(x:number,d:number,h:number){
  return v(.087+Math.cos(deskAngle)*x-Math.sin(deskAngle)*d,h,
    4.1-5.106-Math.sin(deskAngle)*x-Math.cos(deskAngle)*d);
}
const lens=v(0,1.28,4.1);
export function createLagoonRoom(scene:THREE.Scene):ThemeRoom{
  const clock={value:0},ocean=new THREE.Group();
  scene.background=new THREE.Color('#048bd9');
  scene.userData.sceneryMode='geometry';scene.userData.customLighting=true;
  const key=new THREE.DirectionalLight('#f2fbff',2.64);
  key.position.set(.98,6.7,-2.4);key.target.position.set(0,0,2);
  scene.add(key,key.target,new THREE.HemisphereLight('#bee5ff','#93b8e9',1.14));
  ocean.position.copy(lens);ocean.name='海洋 · 珊瑚谷';scene.add(ocean);
  const monitor=deskPoint(.976,.399,1.0369);
  const chair:RoomSeat={position:deskPoint(.908,-.217,1.15),yaw:deskAngle-.11,pitch:-.135,
    label:'坐下，打开海底观测站',caption:'1 翻图鉴 · 2 水听器 · 3 读信 · 0 回桌面'};
  const bed:RoomSeat={position:v(-.861,1.045,.715),yaw:-.249,pitch:.387,
    label:'躺下，看水面上的光',caption:'一片影子，滑过了头顶的浪花'};
  const nook:RoomSeat={position:v(2.215,1.18,2.439),yaw:.314,pitch:.083,
    label:'坐在窗边等蝠鲼游回来',caption:'银色的小鱼，正慢慢游向珊瑚礁'};
  let freeWaves:(()=>void)|undefined;
  let update=(t:number)=>{clock.value=t;};
  scene.userData.assetsReady=loadSuite('lagoon',['sun.jpg','reef.webp','surface.webp','caustics.webp','arch.webp']).then(({room,maps:[atlas,reef,surface,waves,arch]})=>{
    freeWaves=()=>waves.dispose();
    waves.flipY=false;waves.colorSpace=THREE.NoColorSpace;waves.generateMipmaps=false;
    waves.minFilter=waves.magFilter=THREE.LinearFilter;waves.anisotropy=1;
    room.name='蓝海眠室 · 玻璃观景舱';scene.add(room);
    shadeCabin(room,atlas,clock,waves);
    createOcean(ocean,reef,surface,arch,clock);
    createNearReef(ocean,clock);
    const swim=createLagoonLife(ocean,clock);
    const computer=lagoonComputer(room,reef);
    computer.screen.position.copy(monitor);
    computer.screen.rotation.set(-.115,deskAngle,0,'YXZ');
    chair.desktop=computer.desktop;
    scene.userData.windowProbe=v(.21,1.362,1.389);
    update=t=>{clock.value=t;swim(t);computer.update(t);};
    update(0);
  });
  const colliders:THREE.Box3[]=[];
  const solid=(x:number,z:number,w:number,d:number)=>{
    colliders.push(new THREE.Box3(v(x-w/2,-.1,z-d/2),v(x+w/2,3.5,z+d/2)));
  };
  solid(.642,2.988,.68,.68);solid(2.214,2.433,.955,.942);
  solid(-1.44,-.427,.415,.426);solid(-.91,-.636,.414,.414);
  solid(-.545,-1.08,1.479,.756);solid(1.774,-2.024,.373,.373);solid(2.77,-.506,.58,.58);
  solid(-3.343,.836,.588,.579);solid(-3.195,3.407,.521,.527);
  for(const sign of [-1,1]){
    solid(2.411*sign,5.774,2.433,.568);solid(3.63*sign,4.933,.442,1.104);
  }
  // Oriented footprints preserve the narrow walking space around the bed and chair.
  const inside=(x:number,z:number,a:number,w:number,d:number,r:number)=>{
    const across=Math.abs(x*Math.cos(a)-z*Math.sin(a))-w/2;
    const along=Math.abs(x*Math.sin(a)+z*Math.cos(a))-d/2;
    return Math.hypot(Math.max(0,across),Math.max(0,along))<r;
  };
  const desk=deskPoint(1.09,.342,0),stool=deskPoint(.602,-.226,0);
  return {
    id:'lagoon',name:'蓝海眠室',english:'BENEATH THE WAVES',time:'11:06',
    entry:{position:[0,1.28,4.1],yaw:0,pitch:0,fov:57.895,approach:{from:[.032,1.28,4.437],seconds:2.76}},
    colliders,bounds:{minX:-3.54,maxX:3.25,minZ:-2.21,maxZ:5.696},
    blocks(x,z,r){
      const depth=4.1-z;
      // Each span uses its own plane, including the shallow inward corner
      // next to the display column. Keep clear of the deep right-hand sill.
      const wall=x< -1.23?5.496+.403*x:x<1.59?5.759+.617*x:8.281-.969*x;
      if(depth>wall-1.4*r||x>3.48-r)return true;
      return inside(x+.915,z-.633,.862,1.945,2.316,r)||inside(x-desk.x,z-desk.z,deskAngle,2.19,.692,r)
        ||inside(x-stool.x,z-stool.z,deskAngle-.299,.48,.603,r);
    },
    seat(p){
      const {x,z}=p;
      if(Math.hypot(x-stool.x,z-stool.z)<1.04&&z>stool.z-.41)return chair;
      if(Math.hypot(x-2.214,z-2.433)<1.195)return nook;
      if(inside(x+.915,z-.633,.862,1.945,2.316,.792))return bed;
    },
    groundAt:()=>-.42,update:t=>update(t),dispose:()=>freeWaves?.()
  };
}
