import * as THREE from 'three';
import { BRIDGE_CURVE } from './sunset-city-layout.ts';
import { CityMesh, cityMaterial } from './sunset-city-mesh.ts';

export const BRIDGE_NORMALS = Array.from({length:181},(_,i)=>{
  const tangent=BRIDGE_CURVE.getTangentAt(i/180);
  return new THREE.Vector3(-tangent.z,0,tangent.x).normalize();
});
export const BRIDGE_WALK = BRIDGE_CURVE.getSpacedPoints(180).map((p,i)=>p.addScaledVector(BRIDGE_NORMALS[i],5.4).add(new THREE.Vector3(0,-6.5,0)));
export function bridgeWalkHeight(x:number,z:number,previous:number,radius=.23):number|null {
  let nearest = Infinity;
  let height: number | null = null;
  for(let i=0;i<BRIDGE_WALK.length-1;i++){
    const a=BRIDGE_WALK[i],b=BRIDGE_WALK[i+1],dx=b.x-a.x,dz=b.z-a.z;
    const t=THREE.MathUtils.clamp(((x-a.x)*dx+(z-a.z)*dz)/(dx*dx+dz*dz),0,1);
    const y=THREE.MathUtils.lerp(a.y,b.y,t);
    const distance = Math.hypot(x-a.x-t*dx,z-a.z-t*dz);
    if (distance < nearest && distance < 1.4-radius) { nearest = distance; height = y; }
  }
  return height !== null && Math.abs(height-previous)<.5 ? height : null;
}
export function createBridgeWalk(scene:THREE.Scene){
  const root=new THREE.Group();root.name='Sunset island · bridge promenade';scene.add(root);
  const stone=new CityMesh(),light=new CityMesh();
  for(let i=0;i<BRIDGE_WALK.length-1;i++){
    const a=BRIDGE_WALK[i],b=BRIDGE_WALK[i+1],delta=b.clone().sub(a);
    const geometry=new THREE.BoxGeometry(delta.length()+.05,.18,2.8);
    geometry.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(1,0,0),delta.normalize()));
    geometry.translate((a.x+b.x)/2,(a.y+b.y)/2-.09,(a.z+b.z)/2);stone.add(geometry,0xb49c9f);
    for(const side of [-1,1]){
      const p=a.clone().addScaledVector(BRIDGE_NORMALS[i],side*1.3).add(new THREE.Vector3(0,1.1,0));
      const q=b.clone().addScaledVector(BRIDGE_NORMALS[i+1],side*1.3).add(new THREE.Vector3(0,1.1,0));stone.beam(p,q,.06,0xb8a3af);
      if(i%3===0)stone.box(p.x,a.y+.55,p.z,.06,1.1,.06,0x96869d);
    }
    if(i%12===0){const edge=a.clone().addScaledVector(BRIDGE_NORMALS[i],1.2);light.box(edge.x,a.y+.12,edge.z,.3,.15,.15,0xddae80);}
  }
  root.add(stone.mesh('Bridge · walkable side deck',cityMaterial()));
  root.add(light.mesh('Bridge · path lights',cityMaterial(true)));
  return root;
}
