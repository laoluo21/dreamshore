import * as THREE from 'three';
import {createCourtyardFlight} from './courtyard-flight.ts';
import {CityMesh} from './sunset-city-mesh.ts';
import {buildAirshipPavilion} from './courtyard-streetscape.ts';
import type {StreetKit} from './courtyard-kit.ts';

export const AIRSHIP_STATION={x:2.9,z:1.8};
const {x:STATION_X,z:STATION_Z}=AIRSHIP_STATION;
export function createCourtyardAirship(scene:THREE.Scene,yard:StreetKit,landmarks:THREE.Object3D[],backgroundHousing:THREE.Object3D[],random=Math.random,obstacle?:(x:number,z:number,w:number,d:number)=>void){
  const flight=createCourtyardFlight(landmarks,backgroundHousing,random);
  const craft=new THREE.Group();craft.name='槐荫号 · 低空观景飞艇';scene.add(craft);
  const shape=new CityMesh(), canvas=0xdcd1ac, mint=0x799a91, frame=0x526865;
  // Alternating fabric gores and fitted hoops follow the ellipsoid all the way to its tail.
  for(let i=0;i<16;i++){
    const gore=new THREE.SphereGeometry(1,3,18,i*Math.PI/8,Math.PI/8);
    gore.rotateZ(-Math.PI/2).scale(6.4,1.65,1.83).translate(0,4.25,0);
    shape.add(gore,i%8===3||i%8===4?mint:canvas);
  }
  for(const x of [-4.3,-2.3,0,2.3,4.3]){
    const cross=Math.sqrt(1-(x/6.4)**2);
    const seam=new THREE.TorusGeometry(1,.012,5,36).rotateY(Math.PI/2);
    shape.add(seam.scale(1,1.66*cross,1.84*cross).translate(x,4.25,0),0xb19e78);
  }
  shape.ellipsoid(-5.38,4.75,0,1.24,.98,.075,mint);
  shape.ellipsoid(-5.38,4.23,0,1.2,.07,1.33,mint);
  shape.box(0,-.13,0,4.35,.26,2.44,frame);
  for(let i=0;i<13;i++)shape.box((i-6)*.33,.018,0,.315,.04,2.35,0xac8968);
  for(const side of [-1,1]){
    shape.box(0,.79,side*1.18,4.32,.055,.055,frame);
    shape.box(side*2.13,.79,0,.055,.055,2.38,frame);
    for(const x of [-2.13,0,2.13])shape.box(x,.4,side*1.18,.04,.8,.04,frame);
    for(const x of [-1.85,1.85]){
      shape.beam(new THREE.Vector3(x,.79,side*1.15),new THREE.Vector3(x*1.4,3.45,side*1.45),.04,frame);
    }
  }
  shape.ellipsoid(-2.5,.48,0,.66,.31,.33,frame);
  const material=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.76,metalness:.10});
  craft.add(shape.mesh('布蒙气囊与敞开观景吊舱',material,true));
  const propeller=new CityMesh();propeller.ellipsoid(0,0,0,.05,.66,.09,0x967d62);
  const prop=propeller.mesh('尾部螺旋桨',material,true);prop.position.set(-3.18,.48,0);craft.add(prop);

  buildAirshipPavilion(yard,STATION_X+1.15,STATION_Z-.25,obstacle??(()=>{}));

  let mooringTime=0;
  function advance(dt:number,occupied=true,speed=1){
    if(occupied){
      flight.advance(dt*speed);craft.position.copy(flight.position);craft.rotation.y=flight.bow;
    }else{
      mooringTime=(mooringTime+dt)%24;
      craft.position.set(STATION_X,10.6+.15*Math.sin(mooringTime*Math.PI/12),STATION_Z);
      craft.rotation.y=0;
    }
    prop.rotation.x=(prop.rotation.x+dt*9)%(2*Math.PI);
  }
  const view={yaw:0,pitch:0};
  let offsetYaw=0,offsetPitch=0,hold=0;
  function passengerView(_eye:THREE.Vector3,dt:number){
    const basePitch=flight.pitch;
    // Give a deliberate look time to settle before easing back. Cap the
    // return speed even if the passenger has turned all the way around.
    const release=Math.max(dt-hold,0);
    hold=Math.max(0,hold-dt);
    const ease=1-Math.exp(-1.15*release);
    const limit=.52*release;
    offsetYaw-=THREE.MathUtils.clamp(offsetYaw*ease,-limit,limit);
    offsetPitch-=THREE.MathUtils.clamp(offsetPitch*ease,-limit,limit);
    view.yaw=flight.yaw+offsetYaw;
    offsetPitch=THREE.MathUtils.clamp(offsetPitch,-1.1-basePitch,1.1-basePitch);
    view.pitch=basePitch+offsetPitch;
    return view;
  }
  advance(0,false);
  return {
    craft, advance, passengerView,
    get subject(){return flight.subject;},
    beginTour(){advance(0);offsetYaw=0;offsetPitch=0;hold=0;},
    lookAround(deltaYaw:number,deltaPitch:number){
      if(!deltaYaw&&!deltaPitch)return;
      offsetYaw=Math.atan2(Math.sin(offsetYaw+deltaYaw),Math.cos(offsetYaw+deltaYaw));
      const pitch=THREE.MathUtils.clamp(view.pitch+deltaPitch,-1.1,1.1);
      offsetPitch+=pitch-view.pitch;view.pitch=pitch;
      hold=2;
    },
    canBoard(p:THREE.Vector3){
      return Math.hypot(p.x-STATION_X,p.z-STATION_Z)<4.25 && p.z<4.9 && Math.abs(p.y-1.7)<.8;
    },
    passengerPosition(out:THREE.Vector3){
      // Stand at the viewing rail as the featured facades change sides of the gondola.
      const relative=flight.yaw-craft.rotation.y;
      out.set(-Math.sin(relative),0,-Math.cos(relative));
      const scale=Math.hypot(out.x/1.96,out.z/1.04);
      return craft.localToWorld(out.set(out.x/scale,1.67,out.z/scale));
    },
    landingPosition(out:THREE.Vector3){return out.set(0,1.7,4.35);}
  };
}
