import * as THREE from 'three';
import type {ThemeRoom} from './room-kit.ts';
import type {DreamDoor} from './portals.ts';
import {createUniforms} from './pool-light.ts';
import {createPoolStage} from './pool-stage.ts';
import {createLife} from './pool-life.ts';
import {createPlay} from './pool-play.ts';
import {loadImages} from './pool-images.ts';
import {PORCH,STAIR,Y,WALK,HUB_D,facade,inWalk} from './pool-plan.ts';

/** 16 · 天光泳池. Somebody else's picture of a place they had always wanted to go to; this is the way in. */
const out=(p:readonly [number,number],y:number):[number,number,number]=>[p[0],y,-p[1]];
export function createPoolRoom(scene:THREE.Scene):ThemeRoom{
  const phone=!!scene.userData.appleMobile,uniforms=createUniforms(),stage=createPoolStage(scene,uniforms),life=createLife(stage,uniforms),play=createPlay({stage,life,uniforms,phone});
  scene.background=null;scene.userData.sceneryMode='geometry';scene.userData.customLighting=true;let door:DreamDoor|undefined;
  const loaded=typeof window==='undefined'?Promise.resolve():loadImages(phone).then(images=>stage.setImages(images));
  scene.userData.assetsReady=loaded;
  const along=Math.atan2(-WALK.dir[0],WALK.dir[1]);
  const room:ThemeRoom={
    id:'skylight-pool',name:'天光泳池',english:'SKYLIGHT POOL · 10:42 A.M.',time:'10:42',
    entry:{position:[0,1.75,0],yaw:0,pitch:0,fov:70,approach:{from:[0,1.75,5.2],seconds:7.5}},
    startViews:{door:{position:[0,1.75,4.9],yaw:Math.PI,pitch:0},pool:{position:[1.7,Y.floor+1.7,-5.2],yaw:.18,pitch:.12},upstairs:{position:[.6,Y.mezz+1.7,-17.4],yaw:2.3,pitch:-.22},arch:{position:out(inWalk(-2.4,.3),Y.shelf+1.7),yaw:along,pitch:.02},
      walk:{position:out(inWalk(36,0),WALK.floor+1.7),yaw:along,pitch:.03},lantern:{position:out(inWalk(HUB_D-2.7,-.2),WALK.floor+1.7),yaw:along,pitch:.32},right:{position:[8.4,Y.deck+1.7,-4.6],yaw:.75,pitch:.02},out:{position:out(facade(8.545,-.9),Y.deck+1.6),yaw:-.5,pitch:.0},nook:{position:out(facade(-2.6,1.6),Y.beach+1.7),yaw:-.5,pitch:-.18},
      stairs:{position:[STAIR.x+1.2,Y.deck+3.1,-11.4],yaw:.2,pitch:-.05}},
    returnDoorX:0,returnDoorZ:-PORCH.door,
    bounds:{minX:-34,maxX:18,minZ:-101,maxZ:5.9},colliders:[],
    groundAt:(x,z,previous)=>play.ground(x,z,previous??Y.deck),
    blocks:(x,z,r,previous)=>play.blocked(x,z,r,previous??Y.deck),
    locationHint:play.hint,
    keepsake:play.keepsake,props:play.props,murmurs:play.murmurs,seat:play.seat,pace:play.pace,
    daylight:()=>false,get poolAmbient(){return play.ambient();},
    updateViewer(p,dt){play.update(dt,p);},
    update(t){uniforms.uTime.value=t;if(door)life.door(door.progress);},
    finishDoor(d){door=d;d.group.visible=false;},
    render(renderer,camera,graphics){uniforms.uSunTaps.value=graphics.reflection==='off'?6:graphics.reflection==='full'?12:9;stage.render(renderer,camera,graphics);play.card.work(renderer,graphics);},
    dispose(){play.dispose();stage.dispose();},
  };
  if((import.meta as {env?:{DEV?:boolean}}).env?.DEV&&typeof window!=='undefined')(window as unknown as Record<string,unknown>).__pool={stage,uniforms,scene,room,life,play};
  return room;
}
