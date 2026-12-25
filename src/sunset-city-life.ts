import * as THREE from 'three';
import { CityMesh, cityMaterial } from './sunset-city-mesh.ts';
import { passengerFerryState } from './sunset-ferry.ts';
import { tramState, TRAM_STOPS } from './sunset-tram.ts';
import { ARRIVAL_PIER, CITY_WALK_FLOOR } from './sunset-city-navigation.ts';
import { cityShore } from './sunset-city-layout.ts';

/** Small passenger groups respond to the same schedules as the playable vehicles. */
export function createCityLife(scene:THREE.Scene){
  const root=new THREE.Group();root.name='Sunset island · passengers and waterfront life';scene.add(root);
  const person=new CityMesh();
  person.box(0,1.02,0,.4,.62,.25,0xa695b0);
  person.ellipsoid(0,1.5,0,.17,.21,.17,0xcba18d);
  for(const x of [-.11,.11])person.box(x,.45,0,.12,.7,.14,0x5a586d);
  for(const side of [-1,1])person.box(side*.25,1,0,.1,.5,.12,0xa695b0);
  const source=person.mesh('Passenger prototype',cityMaterial());
  const people=new THREE.InstancedMesh(source.geometry,source.material,20);people.name='City · waiting and boarding passengers';people.userData.dynamic=true;people.frustumCulled=false;root.add(people);
  const object=new THREE.Object3D();const color=new THREE.Color();
  for(let i=0;i<20;i++)people.setColorAt(i,color.set([0xd0b399,0x8ba1bc,0xc5b582,0xb19ab8][i%4]));
  return {update(time:number){
    const ferry=passengerFerryState(time),tram=tramState(time);
    for(let i=0;i<20;i++){
      let x:number,z:number,progress=0,boarding=false;
      if(i<8){
        x=ARRIVAL_PIER.x+(i%2?-.8:.8);z=cityShore(ARRIVAL_PIER.x)-4-Math.floor(i/2)*1.4;
        boarding=ferry.docked&&ferry.dock===1;
        progress=boarding?THREE.MathUtils.clamp((28-ferry.remaining-i*.8)/12,0,1):0;
        z=THREE.MathUtils.lerp(z,ARRIVAL_PIER.z,progress);x=THREE.MathUtils.lerp(x,ARRIVAL_PIER.x+2.9,Math.max(0,progress*3-2));
      }else{
        const station=Math.floor((i-8)/3),index=(i-8)%3,stop=TRAM_STOPS[station];
        x=stop.x-3+index*2;z=cityShore(stop.x)-14.5;
        boarding=tram.docked&&tram.dock===station;
        progress=boarding?THREE.MathUtils.clamp((16-tram.remaining-index)/10,0,1):0;
        x=THREE.MathUtils.lerp(x,stop.x,progress);z=THREE.MathUtils.lerp(z,cityShore(stop.x)-17,progress);
      }
      object.position.set(x,CITY_WALK_FLOOR+Math.sin(time*7+i)*.025*(progress>0&&progress<1?1:0),z);
      object.rotation.y=i<8?0:Math.PI;object.scale.setScalar(boarding&&progress>=1?.001:1);object.updateMatrix();people.setMatrixAt(i,object.matrix);
    }
    people.instanceMatrix.needsUpdate=true;
  }};
}
