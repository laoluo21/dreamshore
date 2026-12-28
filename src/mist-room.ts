import * as THREE from 'three';
import type {ThemeRoom} from './room-kit.ts';
import {SHOT,RETURN_Z,level,offBridge,traffic,road,callBox,siren,mistLens,smooth,type XYZ} from './mist-plan.ts';
import {createWeather,createFinish} from './mist-light.ts';
import {buildPlant} from './mist-works.ts';
import {buildDistrict} from './mist-city.ts';
import {buildCrossing} from './mist-bridge.ts';
import {buildDeck} from './mist-deck.ts';
import {buildCars} from './mist-cars.ts';
import {buildWalker} from './mist-walker.ts';
import {buildAir} from './mist-air.ts';
import {followShot,createExposure} from './mist-stage.ts';

/** 雾城回响 · 06:19. The overpass is still wet and all the cars go the same way. */
export function createMistRoom(scene:THREE.Scene):ThemeRoom{
  scene.userData.sceneryMode='geometry';scene.userData.customLighting=true;
  const phone=!!scene.userData.appleMobile;
  const still=typeof matchMedia!=='undefined'&&matchMedia('(prefers-reduced-motion: reduce)').matches;
  const weather=createWeather(phone),paint=createFinish(weather);
  scene.userData.assetsReady=weather.ready;
  const factory=new THREE.Group();factory.name='Refinery no. 19';scene.add(factory);
  const exhaust=buildPlant(factory,paint,phone);
  buildDistrict(scene,paint,phone);
  const crossing=buildCrossing(scene,paint),street=buildDeck(scene,weather,crossing.markers);
  const queue=traffic(),cars=buildCars(scene,paint,queue.cars),walker=buildWalker(scene,paint);
  const air=buildAir(scene,weather,exhaust,phone);
  const camera=new THREE.PerspectiveCamera(),exposure=createExposure(scene,weather,street,phone,still);
  const start:XYZ=[SHOT.offset,1.7,-SHOT.arm],end:XYZ=[SHOT.offset+.094,1.7,-SHOT.arm-1.48];
  const viewer=new THREE.Vector3(...start);
  const at=(s:number,u:number,yaw=0,pitch=0)=>({position:road(s,u,1.7),yaw,pitch});
  const phonePos=new THREE.Vector3(...callBox),hornPos=new THREE.Vector3(...siren),toward=new THREE.Vector3();
  const bench={position:new THREE.Vector3(...road(311.10,-7.50,1.32)),yaw:Math.PI+.36,pitch:-.086,
    label:'坐下，看雾里的车灯',caption:'北站长椅 · 听一会儿雨声'};
  let first=false,clock=-1,use:'call'|'siren'|undefined,call=0,horn=0,lastRing=-20,lastCall=-20,lastHorn=-20;
  const reset=()=>{
    first=false;clock=-1;use=undefined;call=0;horn=0;lastRing=lastCall=lastHorn=-20;viewer.set(...start);queue.reset();cars.update();crossing.update(queue.cars);walker.reset();
  };
  const room:ThemeRoom={
    id:'mistworks',name:'雾城回响',english:'THE MISTWORKS',time:'06:19',
    entry:{position:still?start:end,yaw:0,pitch:0,lens:mistLens,
      approach:{from:start,seconds:3.32},glance:{seconds:3.32,at:t=>({yaw:-.0056*smooth(0,3.32,t),pitch:-.0042*smooth(0,3.32,t)})}},
    startViews:{still:{position:start,yaw:0,pitch:0},car:at(11.26,-2.26,.135,-.06),phone:at(23.5,3.47,-.93,-.19),
      bend:at(57,.15,.13,.026),rise:at(101,-1,.23,.076),steam:at(201,-1.6,.3,.027),
      north:at(277,-.2,-.08,.12),landing:at(315,-6.2,-.91,.16),bench:at(309.65,-7.44,0,-.22),horn:at(320,-9.55,1.06,-.23),
      back:at(33,-1.25,Math.PI,-.03),gate:at(-10.52,0,Math.PI,0)},
    onEnter:reset,
    perspective:{get first(){return first;},toggle(){first=!first;}},
    bounds:{minX:-57,maxX:18,minZ:-337,maxZ:14.25},colliders:[],
    groundAt:(_x,z)=>level(-z),
    blocks(x,z,r){return offBridge(x,z,r)||queue.blocked(x,-z,r);},
    footing:()=> 'stone',daylight:()=>false,pace:()=>.69,
    returnDoorX:0,returnDoorZ:RETURN_Z,returnDoorYaw:Math.PI,
    finishDoor(d){
      d.group.name='Return gate · 梦境圆厅';
      d.group.traverse(o=>{
        if(o instanceof THREE.Mesh){
          const list=Array.isArray(o.material)?o.material:[o.material];
          for(const m of list)if(m instanceof THREE.MeshStandardMaterial){m.color.setHex(0x757369);m.metalness=.17;}
        }
      });
      scene.add(new THREE.HemisphereLight(0xffeedb,0x908d7a,2.4));
      const glow=new THREE.PointLight(0xffc183,11,6,1.7);glow.position.set(0,3.83,RETURN_Z-1.3);scene.add(glow);
    },
    seat(p){
      if(Math.abs(p.x-bench.position.x)<1.93&&Math.abs(p.z-bench.position.z)<1.93)return bench;
    },
    props:{
      prompt(p,forward){
        use=undefined;
        const sees=(a:THREE.Vector3)=>{toward.subVectors(a,p);return toward.length()<2.52&&toward.normalize().dot(forward)>.34;};
        if(sees(phonePos)){use='call';return {text:'拿起厂内电话',short:'接听'};}
        if(sees(hornPos)){use='siren';return {text:'按下试鸣按钮',short:'鸣笛'};}
      },
      use(){
        if(!use)return {message:''};
        if(clock-lastRing<3.15)return {message:'回声还没散。'};
        lastRing=clock;
        if(use==='call'){call++;lastCall=clock;return {message:'听筒里，传来桥那头的汽笛声。'};}
        horn++;lastHorn=clock;return {message:'雾里有另一座厂，晚了两秒才回应。'};
      },
    },
    get mistAmbient(){return {cars:queue.cars,call,horn,haze:weather.u.uHaze.value};},
    locationHint(p){
      const s=-p.z;
      if(s<0)return '南门 · 穿过铁门回到圆厅';
      if(Math.hypot(p.x-phonePos.x,p.z-phonePos.z)<3.55)return '厂内专线 · 交换台 19';
      if(s<29)return '沿高架走进雾里 · 右侧有一部电话';
      if(s<104)return '十九号高架 · 车都往同一个方向开';
      if(s<173)return '往前是北站 · 回头还能看见来路';
      if(s<260)return '蒸汽管廊 · 沿着红灯往前走';
      if(s<304)return '穿过白雾，检修台在左边';
      return '北站 · 检修台上有一只试鸣按钮';
    },
    updateViewer(p){viewer.copy(p);},
    update(t){
      const dt=clock<0||clock>t?0:Math.min(.12,t-clock);
      weather.update(t);
      if(dt>0){queue.tick(dt,t,viewer.x,-viewer.z);cars.update();crossing.update(queue.cars,t-lastCall,t-lastHorn);}
      clock=t;
    },
    render(r,player,g,seated=false){
      viewer.copy(player.position);followShot(camera,player,first||seated);
      walker.pose(viewer,player.rotation.y,clock,weather.u.uGust.value);
      walker.root.visible=!first&&!seated&&camera.position.distanceTo(viewer)>1.26;
      air.update(camera);street.update(viewer,queue.cars,camera);exposure.render(r,camera,g);
    },
    dispose(){exposure.dispose();weather.dispose();},
  };
  return room;
}
