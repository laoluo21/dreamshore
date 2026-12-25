import * as THREE from 'three';
import { CityMesh, cityMaterial } from './sunset-city-mesh.ts';
import { CITY_FLOOR } from './sunset-city-layout.ts';

export const PUBLIC_OBSTACLES = [
  {x:0,z:-332,width:7,depth:7},
  ...[-9,9].flatMap(x=>[-322,-342].map(z=>({x,z,width:3,depth:.9}))),
  ...[424,438].map(x=>({x,z:-322,width:3,depth:.9})),
];
export function createPublicSpaces(parent:THREE.Group){
  const root=new THREE.Group();root.name='Sunset city · financial square and bridge garden';parent.add(root);
  const stone=new CityMesh(),light=new CityMesh();
  const floor=CITY_FLOOR;
  stone.box(0,floor-.03,-332,28,.15,30,0xb8a19a);
  for(let i=-6;i<=6;i++){
    stone.box(i*2,floor+.06,-332,.06,.025,29,0x99858b);
    stone.box(0,floor+.065,-332+i*2,27,.025,.06,0x99858b);
  }
  stone.cylinder(0,floor+.2,-332,3.5,.4,0x9c8a95);
  stone.cylinder(0,floor+.42,-332,3.2,.1,0x665c80);
  stone.cylinder(0,floor+1.1,-332,.75,1.4,0xb9a6ad);
  stone.ellipsoid(0,floor+2.3,-332,1.4,1.1,.7,0xa3a6bc);
  for(let i=0;i<16;i++){
    const a=i/16*Math.PI*2;
    light.box(Math.cos(a)*3.25,floor+.43,-332+Math.sin(a)*3.25,.12,.08,.12,0xddae81);
  }
  stone.box(431,floor-.02,-322,24,.14,25,0xa39a88);
  for(const side of [-1,1]){
    stone.box(431+side*10,floor+.18,-322,2,.36,21,0x8e8188);
    for(let z=-331;z<=-313;z+=4){
      stone.cylinder(431+side*10,floor+1.7,z,.13,3,0x706068);
      stone.ellipsoid(431+side*10,floor+3.7,z,1.3,1.8,1.3,0x677456);
    }
  }
  for(const spot of PUBLIC_OBSTACLES.slice(1)){
    stone.box(spot.x,floor+.46,spot.z,spot.width,.18,.7,0x8b7165);
    stone.box(spot.x,floor+.88,spot.z-.3,spot.width,.7,.12,0x8b7165);
    for(const side of [-1,1])stone.box(spot.x+side*(spot.width/2-.25),floor+.22,spot.z,.12,.44,.6,0x686070);
  }
  for(const [x,z] of [[-12,-319],[12,-319],[-12,-345],[12,-345],[422,-310],[440,-310]]){
    stone.cylinder(x,floor+2,z,.1,4,0x776b7f);
    light.box(x,floor+4,z,.7,.2,.7,0xdfb586);
  }
  const waterGeometry=new THREE.BufferGeometry();
  const jets:number[]=[];
  for(let i=0;i<8;i++)for(let j=0;j<16;j++){
    const a=i/8*Math.PI*2,t=j/16,r=.9+t*1.9;
    jets.push(Math.cos(a)*r,floor+.5+Math.sin(t*Math.PI)*1.4,-332+Math.sin(a)*r);
  }
  waterGeometry.setAttribute('position',new THREE.Float32BufferAttribute(jets,3));
  const water=new THREE.Points(waterGeometry,new THREE.PointsMaterial({color:0xdbbdd1,size:.09,transparent:true,opacity:.6,depthWrite:false}));water.userData.dynamic=true;water.name='Square · fountain droplets';root.add(water);
  root.add(stone.sectors('Public squares · stone and planting',cityMaterial()));root.add(light.sectors('Public squares · evening lamps',cityMaterial(true)));
  return {update(time:number){water.material.opacity=.48+.12*Math.sin(time*2.2);}};
}
