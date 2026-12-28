import * as THREE from 'three';
import type {ThemeRoom} from './room-kit.ts';
import type {DreamDoor} from './portals.ts';
import {createTideTerrace} from './tide-terrace.ts';
import {createTideAir} from './tide-air.ts';
import {createTideCity} from './tide-city.ts';
import {createTideSea} from './tide-sea.ts';
import {createTidePrint} from './tide-print.ts';

const lift={x:-5.85,z:3};
const radio=new THREE.Vector3(-2.49,.62,12.14);
const direction=new THREE.Vector3();

/** Time, bearing and elevation measured from the exposed part of the phone frame.
 * Interpolating the angles keeps the horizon still when the camera changes direction. */
export function tideGlance(t:number,aspect:number){
  const wide=THREE.MathUtils.smoothstep(aspect,.55,1.60);
  const turn=THREE.MathUtils.smoothstep(t,1.37,3.02);
  const back=THREE.MathUtils.smoothstep(t,3.12,4.54);
  const az=.26+.119*wide;
  return {
    yaw:-az-(1.073-az)*turn+(.648-.055*wide)*back,
    pitch:-.068-.051*turn+.014*back+.015*wide,
  };
}

export function createTideRoom(scene:THREE.Scene):ThemeRoom{
  scene.userData.sceneryMode='geometry';
  scene.userData.customLighting=true;
  const phone=!!scene.userData.appleMobile;
  const air=createTideAir(scene),sea=createTideSea(scene,phone),city=createTideCity(scene,phone);
  const terrace=createTideTerrace(scene,phone),print=createTidePrint(scene,phone,air.wind);
  let door:DreamDoor|undefined,radioOn=false;
  const bench={
    label:'坐下听潮',caption:'海上五点十七分 · 潮水还没退',position:new THREE.Vector3(-2.47,1.20,11.32),yaw:-1.09,pitch:-.04,
  };
  return {
    id:'tidal-eye',name:'潮汐之眼',english:'EYE OF THE TIDE',time:'05:17',
    entry:{position:[0,1.70,0],yaw:-.26,pitch:-.068,fov:78,glance:{seconds:4.54,at:tideGlance}},
    startViews:{
      still:{position:[0,1.7,0],yaw:-.26,pitch:-.068},
      eye:{position:[0,1.7,0],yaw:-.425,pitch:-.105},
      sun:{position:[0,1.7,0],yaw:-1.073,pitch:-.119},
      edge:{position:[0,1.7,-8.26],yaw:-.34,pitch:-.4},
      terrace:{position:[-1.4,1.7,3.8],yaw:3,pitch:-.11},
      bench:{position:[-1.2,1.7,10.61],yaw:2.49,pitch:-.54},
      radio:{position:[-1.47,1.7,12.1],yaw:Math.PI/2,pitch:-.81},
      lift:{position:[-2.1,1.7,3],yaw:Math.PI/2,pitch:-.12},
    },
    bounds:{minX:-6.48,maxX:.006,minZ:-8.58,maxZ:16.58},
    colliders:[new THREE.Box3(new THREE.Vector3(-2.88,0,10.36),new THREE.Vector3(-2.24,.98,12.64))],
    blocks(x,z){return x< -5.36&&Math.abs(z-lift.z)>.68;},
    returnDoorX:lift.x,returnDoorZ:lift.z,returnDoorYaw:Math.PI/2,
    finishDoor(d){door=d;d.group.visible=false;},
    daylight:()=>false,
    pace:()=>.86,
    seat(p){return Math.hypot(p.x+2.47,p.z-11.36)<1.59?bench:undefined;},
    props:{
      prompt(p,forward){
        direction.subVectors(radio,p);
        if(direction.length()>2.46||direction.normalize().dot(forward)<.83)return;
        return radioOn?{text:'关掉收音机',short:'关闭'}:{text:'拧开收音机',short:'收听'};
      },
      use(){radioOn=!radioOn;return {message:radioOn?'调频 91.7　·　海上报时台':'只剩下潮声了。'};},
    },
    get tideRadio(){return radioOn;},
    locationHint(p){
      if(p.x< -3.5&&Math.abs(p.z-3)<1.85)return '十七层 · 电梯通往梦境圆厅';
      if(p.z>8)return '露台 · 长椅上有一台旧收音机';
      return '沿栏杆往身后走，可以到露台';
    },
    update(t){
      air.update(t);city.update(t);sea.update(t);
      terrace.update(t,door?.progress??0,radioOn);
      print.update(t);
    },
    render:print.render,
    dispose(){print.dispose();terrace.dispose();city.dispose();sea.dispose();air.dispose();},
  };
}
