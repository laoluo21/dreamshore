import * as THREE from 'three';
import type {ThemeRoom} from './room-kit.ts';
import {createRocheSky} from './roche-sky.ts';
import {createRocheStage} from './roche-stage.ts';
import {createFarGround} from './roche-ground.ts';
import {createCity} from './roche-city.ts';
import {createRocheLight} from './roche-light.ts';
import {createRoad,HOLE} from './roche-road.ts';
import {createPlants} from './roche-plants.ts';
import {createProps} from './roche-props.ts';
import {createTunnel} from './roche-tunnel.ts';
import {createJeep} from './roche-jeep.ts';
import {createPlay,gateYaw} from './roche-play.ts';
import {createAir} from './roche-air.ts';
import {KNOLL,LOOKOUT,ground as groundAt} from './roche-land.ts';
import {LENS,RAD,beside,lensAt,loomAt,onRoad,roadAt} from './roche-plan.ts';
import {DOOR,floorAt,rocheSurfaceAt,under} from './roche-walk.ts';

/** 洛希极限. A road down to a city by the sea, on the afternoon a planet came too close, and stayed.
 *  Rebuilt from four frames of a short film: whoever sits in the jeep passes through each of them. */
const ASSETS='/assets/roche-limit/';
/** the lens of the pictures: 56 degrees from top to bottom on a tall screen; narrower phones keep the width instead */
export const rocheLens=(aspect:number,viewAngle:number)=>{const half=Math.tan((LENS+(viewAngle-56)*.78)/2*RAD);return Math.atan(half*Math.min(1.14,Math.max(1,.488/aspect)))*2/RAD;};
export function createRocheRoom(scene:THREE.Scene):ThemeRoom{
  scene.background=null;scene.userData.sceneryMode='geometry';scene.userData.customLighting=true;
  const phone=!!scene.userData.appleMobile,sky=createRocheSky(phone),time=sky.uniforms.uTime,stage=createRocheStage(scene,phone,time),env={value:sky.env.texture};
  const ground=createFarGround(sky.air,env,time,phone,HOLE),light=createRocheLight(ground.shared,env,phone),road=createRoad(light,ground.land),plants=createPlants(light,phone,road.drawnAt),props=createProps(light),tunnel=createTunnel(light,props.signs,phone),jeep=createJeep(light,props.signs),city=createCity(ground.shared,env);
  const play=createPlay({jeep,stage,scene,phone}),air=createAir(light,phone),size=new THREE.Vector2();stage.air=air.scene;road.litter(plants.uniforms,plants.straw);
  scene.add(sky.mesh,ground.group,road.group,plants.group,props.group,tunnel.group,jeep.root,city.group);stage.farOnly.push(sky.mesh,...ground.far,...city.far);stage.nearOnly.push(jeep.root,play.gate.group,...plants.near,...props.near,...tunnel.near);
  let gone=false;const kept:THREE.Texture[]=[];
  if(typeof window!=='undefined'){
    const load=(p:string)=>new THREE.TextureLoader().loadAsync(ASSETS+p).then(t=>{kept.push(t);if(gone)t.dispose();return t;}),f=phone?'-half':'';
    scene.userData.assetsReady=Promise.all([load(`bank${f}.webp`),load('dome.webp'),load(`planet${f}.webp`),load(`land${f}.webp`),load(`plants${f}.webp`),load(`plants-a${f}.webp`),load('signs.webp'),fetch(ASSETS+'land.bin').then(r=>{if(!r.ok)throw new Error('land.bin '+r.status);return r.arrayBuffer();})]).then(([bank,dome,planet,land,leaf,cover,signs,bin])=>{
      if(gone)return;planet.colorSpace=signs.colorSpace=THREE.SRGBColorSpace;for(const t of [bank,dome,cover]){t.generateMipmaps=false;t.minFilter=THREE.LinearFilter;}signs.anisotropy=phone?2:4;
      props.signs.value=signs;plants.setImages({colour:leaf,cover});sky.setImages({bank,dome,planet});const n=ground.far.length;ground.setImages({land,heights:new Int16Array(bin)});stage.farOnly.push(...ground.far.slice(n));stage.nearOnly.push(...ground.near);
      stage.prepare(r=>{sky.prepare(r);light.prepare(r);plants.prepare(r);});
    });
  }
  const on=(s:number,u:number,yaw:number,pitch:number)=>{const [x,,z]=beside(s,u);return {position:[x,groundAt(x,z)+1.7,z] as [number,number,number],yaw:yaw*RAD,pitch:pitch*RAD};},shot=(k:'1'|'2'|'3'|'4')=>{const l=lensAt(k);return {position:l.position as [number,number,number],yaw:l.yaw,pitch:l.pitch};},[dx,,dz]=beside(DOOR.s,DOOR.u);
  const room:ThemeRoom={
    id:'roche-limit',name:'洛希极限',english:'THE ROCHE LIMIT',time:'16:14',
    entry:{...play.entry,lens:rocheLens,aboard:play.aboardSeat},
    startViews:{one:shot('1'),two:shot('2'),three:shot('3'),four:shot('4'),jeep:on(-12.2,-1.0,140,-8),gate:on(-3,.6,186,0),steps:on(-52,3,-60,8),lookout:on(LOOKOUT.s-6,-3,14,2),glass:on(LOOKOUT.s+1.4,-7.4,60,-4),bend:on(140,-1,-3,3),tunnel:on(418,0,-73,2),under:{position:[roadAt(452).x,roadAt(452).y+1.7,roadAt(452).z],yaw:-50*RAD,pitch:0},upper:on(-100,.6,14,3),
      top:{position:[KNOLL.x-.4,groundAt(KNOLL.x-.4,KNOLL.z+3)+1.7,KNOLL.z+3],yaw:-14*RAD,pitch:4*RAD}},
    returnDoorX:dx,returnDoorZ:dz,returnDoorYaw:gateYaw(roadAt(DOOR.s).heading),finishDoor:play.finishDoor,
    bounds:{minX:-900,maxX:900,minZ:-900,maxZ:900},colliders:[],
    groundAt:floorAt,blocks:play.blocks,footing:rocheSurfaceAt,
    keepsake:play.keepsake,seat:play.seat,props:play.props,murmurs:play.murmurs,get rocheAmbient(){return play.ambient();},
    daylight:()=>true,locationHint:play.hint,
    updateViewer(p,dt){play.viewer(p,dt);const t=under(p.x,p.z,p.y-1.7),s=(t??onRoad(p.x,p.z,undefined,true)).s;sky.loom(loomAt(s,t?0:p.y-1.7-roadAt(s).y));},
    update(t){sky.update(t);city.update(t);},
    render(r,c,g){plants.update(c.position,1);tunnel.update(c.position);light.update(r,c.position);air.update(1-play.ambient().tunnel,r.getDrawingBufferSize(size).y);stage.render(r,c,g);},
    dispose(){gone=true;air.dispose();play.dispose();jeep.dispose();tunnel.dispose();props.dispose();plants.dispose();road.dispose();city.dispose();light.dispose();ground.dispose();stage.dispose();sky.dispose();for(const t of kept)t.dispose();},
  };
  if((import.meta as {env?:{DEV?:boolean}}).env?.DEV&&typeof window!=='undefined')(window as unknown as Record<string,unknown>).__roche={stage,play,plants,light,scene,room,air};
  return room;
}
