import * as THREE from 'three';
import { loadSuite } from './suite-loader.ts';
import type { RoomSeat, ThemeRoom } from './room-kit.ts';
import { createHorizonCoast } from './horizon-coast.ts';
import { prints, shadeInterior, summerSheers } from './horizon-materials.ts';
import { deskPolish } from './horizon-sun.ts';
import { summerComputer } from './horizon-desktop.ts';

const shift=1.33;
const origin=(x:number,y:number,z:number)=>new THREE.Vector3(x-shift,y,z);
const textures=['sun.jpg','clouds.webp','postcard.webp','bridge.webp'] as const;
export function createHorizonRoom(scene:THREE.Scene):ThemeRoom{
  const clock={value:0},gathered={value:0};
  scene.background=new THREE.Color('#80d1ff');
  scene.userData.sceneryMode='geometry';scene.userData.customLighting=true;
  const key=new THREE.DirectionalLight('#fff0d6',3.17);
  key.target.position.set(-1,.55,1.54);key.position.set(1.8,6.27,-5.46);
  key.castShadow=true;key.shadow.mapSize.set(2048,2048);
  Object.assign(key.shadow.camera,{left:-4.82,right:4.82,bottom:-4.92,top:4.92,near:.4,far:18});
  key.shadow.bias=-.00016;key.shadow.normalBias=.008;
  scene.add(key,key.target,new THREE.HemisphereLight('#c0e1ff','#abc9ef',1.29));
  const light=new THREE.PointLight('#c0ecff',1.64,2.47);light.position.copy(origin(.9,1.1,3.86));scene.add(light);
  const chair:RoomSeat={position:origin(-.935,1.175,.164),yaw:.683,pitch:-.076,label:'坐到电脑前，唤醒桌面',caption:'点桌面图标，或按 1 相册 · 2 耳机 · 3 邮件'};
  const bed:RoomSeat={position:origin(-.477,1.007,3.268),yaw:-.25,pitch:.145,label:'躺下，听一会儿海浪',caption:'白云从桥的那一头飘过来'};
  const nook:RoomSeat={position:origin(2.086,1.147,.97),yaw:1.02,pitch:-.044,label:'在窗边的椅子上看海',caption:'海面上，船尾写下一道白线'};
  let breeze:ThemeRoom['updateViewer'];
  let releaseDesk:(()=>void)|undefined;
  let animate=(t:number)=>{clock.value=t;};
  scene.userData.assetsReady=loadSuite('horizon',textures).then(({room,maps:[sun,clouds,photo,bridge]})=>{
    room.name='晴空彼岸 · 海湾卧室';room.position.x=-shift;scene.add(room);
    shadeInterior(room,sun,clock,gathered);
    breeze=summerSheers(room,clock,gathered);
    prints(room,photo,clouds);
    const computer=summerComputer(room,photo,clouds,bridge,room.getObjectByName('Phones')!);
    chair.desktop=computer.desktop;
    releaseDesk=deskPolish(room,scene);
    const coast=createHorizonCoast(scene,clouds,clock);
    scene.userData.windowProbe=origin(-.63,1.3,.56);
    animate=(t:number)=>{clock.value=t;coast(t);computer.update(t);};
    animate(0);
  });
  const colliders:THREE.Box3[]=[];
  function solid(x:number,z:number,w:number,d:number){
    colliders.push(new THREE.Box3(origin(x-w/2,-.13,z-d/2),origin(x+w/2,3.65,z+d/2)));
  }
  solid(-1.09,-.335,2.18,.691);solid(-.893,.37,.538,.533);
  solid(-2.439,-.145,.48,.49);solid(-2.56,1.032,.406,1.259);
  solid(-.444,3.004,1.986,2.285);solid(-1.79,3.866,.54,.544);solid(.892,3.875,.528,.556);
  solid(-1.205,5.79,2.816,.576);solid(2.936,4.431,.461,1.875);
  solid(2.08,.896,.915,.872);solid(2.475,1.926,.714,.721);
  solid(2.88,-.269,.469,.471);solid(2.949,2.662,.44,.434);
  return {
    id:'horizon',name:'晴空彼岸',english:'BEYOND THE BLUE',time:'10:08',
    entry:{position:[.38478,1.646,3.678],yaw:.566,pitch:0,fov:52,approach:{from:[.548,1.646,4.193],seconds:3.93}},
    colliders,bounds:{minX:-3.84,maxX:1.64,minZ:-.432,maxZ:5.702},
    seat(p){
      const x=p.x+shift,z=p.z;
      if(Math.hypot(x+.894,z-.367)<1.149&&z>-.14)return chair;
      if(Math.hypot(x-2.08,z-.896)<1.168)return nook;
      if(x>-1.975&&x<1.077&&z>1.343&&z<4.525)return bed;
    },
    updateViewer:(point,dt)=>breeze?.(point,dt),
    groundAt:()=>-.054,update:t=>animate(t),dispose:()=>releaseDesk?.(),
  };
}
