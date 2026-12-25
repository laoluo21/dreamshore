import * as THREE from 'three';
import {destinationDeck} from './destination-deck.ts';

const TAU=2*Math.PI;
const slices=64;
const ease=(u:number)=>u*u*(3-2*u);
const angleDelta=(a:number,b:number)=>Math.atan2(Math.sin(b-a),Math.cos(b-a));
const mix=THREE.MathUtils.lerp;

function measure(model:THREE.Object3D){
  model.updateWorldMatrix(true,true);
  const inverse=model.matrixWorld.clone().invert(),local=new THREE.Box3();
  const box=new THREE.Box3(),matrix=new THREE.Matrix4();
  model.traverse(node=>{
    if(!(node instanceof THREE.Mesh))return;
    const shape=node instanceof THREE.InstancedMesh?node:node.geometry;
    if(!shape.boundingBox)shape.computeBoundingBox();
    local.union(box.copy(shape.boundingBox!).applyMatrix4(matrix.multiplyMatrices(inverse,node.matrixWorld)));
  });
  const center=model.localToWorld(local.getCenter(new THREE.Vector3()));
  const half=local.getSize(new THREE.Vector3()).multiply(model.scale).multiplyScalar(.5);
  return {name:String(model.userData.tourName??model.name),center,half,front:model.rotation.y,roof:center.y+half.y,
    bounds:new THREE.Box3().setFromObject(model)};
}
type Lot=ReturnType<typeof measure>;

// Distance to the next building along a horizontal sightline, using its rotated footprint.
function entryDistance(lot:Lot,x:number,z:number,dx:number,dz:number,padding=0){
  const c=Math.cos(lot.front),s=Math.sin(lot.front);
  const ox=x-lot.center.x,oz=z-lot.center.z;
  let near=0,far=Infinity;
  for(const [p,v,h] of [[ox*c-oz*s,dx*c-dz*s,lot.half.x+padding],[ox*s+oz*c,dx*s+dz*c,lot.half.z+padding]]){
    if(Math.abs(v)<1e-8){if(Math.abs(p)>h)return Infinity;continue;}
    const a=(-h-p)/v,b=(h-p)/v;
    near=Math.max(near,Math.min(a,b));far=Math.min(far,Math.max(a,b));
  }
  return far>=near?near:Infinity;
}

// Sweep the nose, tail and side rail along the actual flight segment. A tower
// across a different lane should not raise a whole low-level sightseeing orbit.
function passesRoof(a:THREE.Vector3,b:THREE.Vector3,lot:Lot){
  let entry=0,exit=1;
  for(const axis of ['x','z'] as const){
    const start=a[axis],delta=b[axis]-start,min=lot.bounds.min[axis]-7.45,max=lot.bounds.max[axis]+7.45;
    if(Math.abs(delta)<.00001){if(start<min||start>max)return false;continue;}
    const t0=(min-start)/delta,t1=(max-start)/delta;
    entry=Math.max(entry,Math.min(t0,t1));exit=Math.min(exit,Math.max(t0,t1));
    if(entry>exit)return false;
  }
  return true;
}

function planOrbit(lot:Lot,lots:Lot[]){
  const range:number[]=[];
  for(let i=0;i<slices;i++){
    const a=TAU*i/slices,dx=Math.sin(a+lot.front),dz=Math.cos(a+lot.front);
    const edge=Math.min(lot.half.x/Math.max(.00001,Math.abs(Math.sin(a))),lot.half.z/Math.max(.00001,Math.abs(Math.cos(a))));
    const comfortable=edge+Math.max(12,lot.half.x*1.45,lot.half.y*1.6);
    let available=comfortable,minimum=edge+6;
    for(const neighbour of lots){
      if(neighbour===lot)continue;
      // Leave room to pass below a tall neighbour rather than clipping its corner.
      const padding=neighbour.roof>lot.roof+6?7.55:0;
      const room=entryDistance(neighbour,lot.center.x,lot.center.z,dx,dz,padding)-1.4;
      available=Math.min(available,room);
      if(padding)minimum=Math.min(minimum,Math.max(edge+2.8,room));
    }
    range.push(Math.max(minimum,available));
  }
  // Ease into a narrow alley before the actual corner, instead of lurching sideways.
  const radii=range.map((_,i)=>Math.min(...range.map((r,j)=>{
    const steps=Math.min(Math.abs(i-j),slices-Math.abs(i-j));
    return r+steps*.85;
  })));
  const path=new THREE.CatmullRomCurve3(radii.map((r,i)=>{
    const a=lot.front+TAU*i/slices;
    return new THREE.Vector3(lot.center.x+r*Math.sin(a),0,lot.center.z+r*Math.cos(a));
  }),true);
  const points=path.getPoints(slices*2);
  const nearby=lots.filter(n=>points.some((p,i)=>i>0 && passesRoof(points[i-1],p,n)));
  return {lot,path,length:path.getLength(),nearby};
}
type Orbit=ReturnType<typeof planOrbit>;

export function createCourtyardFlight(landmarks:THREE.Object3D[],backgroundHousing:THREE.Object3D[],random=Math.random){
  const destinations=landmarks.map(measure);
  const lots=[...destinations,...backgroundHousing.map(measure)];
  const next=destinationDeck(destinations.map(lot=>planOrbit(lot,lots)),random);
  let orbit=next(),sign=1,entryAngle=0,elapsed=0,duration=0,transfer=false;
  const position=new THREE.Vector3(),from=new THREE.Vector3(),to=new THREE.Vector3();
  let crossed:Lot[]=[],departure=0,arrival=0,fromDeck=0,toDeck=0;
  let yaw=0,pitch=0,bow=0,fromYaw=0,toYaw=0,fromPitch=0,toPitch=0,fromBow=0,toBow=0,course=0;

  // Include the full 6.4 m nose/tail, clearance under the gondola, and a gradual climb near roofs.
  function deckHeight(x:number,z:number,base:number,obstacles:Lot[]){
    let height=Math.max(9.2,base);
    for(const lot of obstacles){
      const b=lot.bounds,dx=Math.max(b.min.x-x,0,x-b.max.x),dz=Math.max(b.min.z-z,0,z-b.max.z);
      const dist=Math.max(dx,dz);
      height=Math.max(height,lot.roof+1.0-Math.max(0,dist-7)*.32);
    }
    return height;
  }
  function frame(progress:number){
    const u=THREE.MathUtils.euclideanModulo(entryAngle+sign*progress,1);
    orbit.path.getPoint(u,position);
    const lot=orbit.lot;
    position.y=deckHeight(position.x,position.z,lot.roof*.58+3.8,orbit.nearby);
    const dx=position.x-lot.center.x,dz=position.z-lot.center.z;
    yaw=Math.atan2(dx,dz);
    const localAngle=yaw-lot.front;
    const wall=Math.min(lot.half.x/Math.max(.00001,Math.abs(Math.sin(localAngle))),lot.half.z/Math.max(.00001,Math.abs(Math.cos(localAngle))));
    const distance=Math.hypot(dx,dz)-wall*.78-1.25;
    pitch=Math.atan2(lot.roof*.60-position.y-1.67,Math.max(2,distance));
    bow=sign>0?yaw:Math.PI+yaw;
  }
  function chooseApproach(){
    sign=random()<.5?-1:1;
    entryAngle=(random()-.5)*.075; // Start within a few degrees of this building's own front.
  }
  function orbitDuration(){return Math.max(45,orbit.length/2.0);}
  function startTransfer(){
    from.copy(position);fromYaw=yaw;fromPitch=pitch;fromBow=bow;
    orbit=next();chooseApproach();frame(0);
    to.copy(position);toYaw=yaw;toPitch=pitch;toBow=bow;
    course=Math.atan2(from.z-to.z,to.x-from.x);
    crossed=lots.filter(lot=>passesRoof(from,to,lot));
    fromDeck=deckHeight(from.x,from.z,from.y,crossed);toDeck=deckHeight(to.x,to.z,to.y,crossed);
    departure=(fromDeck-from.y)/1.35;arrival=(toDeck-to.y)/1.35;
    duration=departure+Math.max(18,from.distanceTo(to)/2.5,Math.abs(angleDelta(fromYaw,toYaw))*9)+arrival;
    transfer=true;
  }
  function sample(){
    const u=THREE.MathUtils.clamp(elapsed/duration,0,1);
    if(!transfer){
      // Ease to cruise speed from rest, then brake before changing buildings.
      const ramp=.10;
      const travel=u<ramp?u*u/(2*ramp):u>1-ramp?1-ramp-(1-u)*(1-u)/(2*ramp):u-ramp/2;
      frame(travel/(1-ramp));
      return;
    }
    const t=ease(u);
    if(elapsed<departure){
      position.copy(from);position.y=mix(from.y,fromDeck,ease(elapsed/departure));
    }else if(elapsed>duration-arrival){
      position.copy(to);position.y=mix(to.y,toDeck,ease((duration-elapsed)/arrival));
    }else{
      const cruise=ease((elapsed-departure)/(duration-departure-arrival));
      position.lerpVectors(from,to,cruise);
      position.y=deckHeight(position.x,position.z,mix(fromDeck,toDeck,cruise),crossed);
    }
    yaw=fromYaw+angleDelta(fromYaw,toYaw)*t;pitch=mix(fromPitch,toPitch,t);
    bow=u<.5?fromBow+angleDelta(fromBow,course)*ease(2*u):course+angleDelta(course,toBow)*ease(2*u-1);
  }
  function begin(){
    chooseApproach();elapsed=0;duration=orbitDuration();transfer=false;sample();
  }
  begin();
  return {
    position,get yaw(){return yaw;},get pitch(){return pitch;},get bow(){return bow;},
    get subject(){return transfer?null:orbit.lot.name;},
    advance(dt:number){
      elapsed+=Math.max(0,dt);
      while(elapsed>=duration){
        const remaining=elapsed-duration;
        elapsed=duration;sample();
        if(transfer){transfer=false;duration=orbitDuration();}else startTransfer();
        elapsed=remaining;
      }
      sample();
    }
  };
}
