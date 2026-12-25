import * as THREE from 'three';
import {CityMesh,cityMaterial} from './sunset-city-mesh.ts';

export type SkyVehicle = {id:string;name:string;root:THREE.Group;width:number;depth:number};
/** Sightseeing craft stay over the opposite city; the foreground sky remains open. */
export function createSkyVoyages(scene:THREE.Scene){
  const root=new THREE.Group();root.name='Sunset sky · airships and balloon flotilla';scene.add(root);
  const vehicles:SkyVehicle[]=[];
  const material=cityMaterial();
  for(let i=0;i<5;i++){
    const craft=new THREE.Group();root.add(craft);
    const shape=new CityMesh();
    const zeppelin=i===0;
    const w=zeppelin?8:5,d=zeppelin?14:5;
    shape.box(0,-.25,0,w,.5,d,0xb9957c);
    for(const side of [-1,1]){
      shape.box(side*w/2,1.1,0,.1,.1,d,0xcaaea4);
      shape.box(0,1.1,side*d/2,w,.1,.1,0xcaaea4);
      for(let j=-1;j<=1;j++){shape.box(side*w/2,.55,j*d/2,.08,1.1,.08,0xcaaea4);shape.box(j*w/2,.55,side*d/2,.08,1.1,.08,0xcaaea4);}
      if(!zeppelin){shape.box(side*w/2,.3,0,.12,.6,d,0xb9957c);shape.box(0,.3,side*d/2,w,.6,.12,0xb9957c);}
    }
    if(zeppelin){
      shape.ellipsoid(0,18,0,33,10,10,0xc1afb9);
      for(let j=-2;j<=2;j++)shape.add(new THREE.TorusGeometry(9.8,.15,5,32).rotateY(Math.PI/2).scale(1,1,Math.sqrt(1-(j*.28)**2)).translate(j*9,18,0),0x917e95);
      shape.box(-28,20,0,10,12,.3,0xa58aa4);shape.box(-28,18,0,10,.3,16,0xa58aa4);
      for(const x of [-3.8,3.8])for(const z of [-6.5,6.5])shape.beam(new THREE.Vector3(x,1,z),new THREE.Vector3(x,11,z),.12,0xbfb2b7);
      shape.box(0,4.4,0,9,.2,15,0xbba6aa);
      for(let j=-4;j<=4;j++)shape.box(j*2,17,9.6,1.1,1.8,.04,0x9d7c92);
      for(const side of [-1,1]){shape.ellipsoid(side*8,5,0,2,1,1,0x8e7c94);shape.box(side*10,5,0,.2,4,.2,0xbcaab4);}
    }else{
      const colors=[0xd7aa8a,0x9a9ac1,0xc788a4,0x88afa7];
      for(let j=0;j<12;j++){
        const g=new THREE.SphereGeometry(1,4,14,j*Math.PI/6,Math.PI/6,0,Math.PI*.88);
        g.scale(10,13,10).translate(0,23,0);shape.add(g,j%2?0xd7bbac:colors[i-1]);
      }
      for(const x of [-2.3,2.3])for(const z of [-2.3,2.3])shape.beam(new THREE.Vector3(x,1,z),new THREE.Vector3(x*1.4,13,z*1.4),.1,0xc4ad9f);
      shape.box(0,4.6,0,4,.25,4,0x806a71);
      shape.cylinder(0,5.6,0,.35,1.7,0xe4ac65,.05);
    }
    craft.add(shape.mesh(zeppelin?'Aurora airship · promenade gondola':'Balloon · envelope and basket',material,true));
    vehicles.push({id:zeppelin?'airship':`balloon-${i}`,name:zeppelin?'晚霞号飞艇观景舱':`彩云热气球 ${i} 号`,root:craft,width:w,depth:d});
  }
  function update(time:number){
    vehicles.forEach((v,i)=>{
      if(i===0){const a=time*.004;v.root.position.set(Math.sin(a)*580,145+Math.sin(a*2)*9,-560+Math.cos(a)*24);v.root.rotation.y=-Math.cos(a)*.12;}
      else {const a=time*.002+i*1.5;v.root.position.set([-690,-290,380,850][i-1]+Math.sin(a)*42,132+(i%2)*22+Math.sin(a*1.4)*8,-590-i*32);v.root.rotation.y=Math.sin(a)*.18;}
      v.root.updateMatrixWorld(true);
    });
  }
  update(0);return {root,vehicles,update};
}
