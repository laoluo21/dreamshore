import * as THREE from 'three';
import { CityMesh, cityMaterial } from './sunset-city-mesh.ts';
import { CITY_FLOOR, cityShore } from './sunset-city-layout.ts';
import { ARRIVAL_PIER, PORT_ROOMS, PORT_FURNITURE } from './sunset-city-navigation.ts';

export function createWalkablePort(parent: THREE.Group) {
  const root = new THREE.Group(); root.name = 'Sunset port · arrival square and public interiors'; parent.add(root);
  const stone = new CityMesh(), lights = new CityMesh();
  const floor = CITY_FLOOR;
  const coast = cityShore(ARRIVAL_PIER.x);
  // The sloping landing agrees with the navigation height at every section.
  for (let z = coast - 4; z < ARRIVAL_PIER.z + 5; z += .5) {
    const top = floor + .35 * THREE.MathUtils.clamp((z + .25 - coast) / 10, 0, 1);
    stone.box(ARRIVAL_PIER.x, top - .18, z + .25, 7, .36, .51, 0xa59089);
  }
  for (let z = coast; z < ARRIVAL_PIER.z + 5; z += 4) {
    for (const side of [-1, 1]) {
      const x = ARRIVAL_PIER.x + side * 3.4;
      stone.cylinder(x, -12.2, z, .22, 3.4, 0x776879);
      if (side > 0 && Math.abs(z - ARRIVAL_PIER.z) < 4) continue;
      stone.box(x, floor + .85, z, .08, 1.5, .08, 0x8e7d90);
      lights.box(x, floor + 1.6, z, .2, .1, .2, 0xd8a674);
    }
  }
  stone.box(-76, floor - .08, -337, 58, .16, 77, 0xa99491);
  for (let x = -102; x < -47; x += 2) for (let z = -374; z < -300; z += 2) {
    stone.box(x, floor + .015, z, 1.95, .025, 1.95, (Math.round(x + z) % 6 === 0) ? 0xa18d8e : 0xb29e98);
  }
  for (const room of PORT_ROOMS) {
    const height = room.name.includes('唱片') ? 5.2 : 4.3;
    const tint = room.name.includes('唱片') ? 0x98766f : 0xb8a09a;
    const sideWidth = (room.width - room.door) / 2;
    stone.box(room.x, floor + .025, room.z, room.width, .05, room.depth, 0x917b75);
    stone.box(room.x, floor + height / 2, room.z - room.depth / 2, room.width, height, .35, tint);
    for (const side of [-1, 1]) {
      stone.box(room.x + side * room.width / 2, floor + height / 2, room.z, .35, height, room.depth, tint);
      stone.box(room.x + side * (room.door / 2 + sideWidth / 2), floor + height / 2, room.z + room.depth / 2, sideWidth, height, .35, tint);
      for (let z = room.z - room.depth / 2 + 2; z < room.z + room.depth / 2; z += 3) {
        stone.box(room.x + side * (room.width / 2 + .1), floor + 2.4, z, .12, 2.8, 1.7, 0x536079);
        lights.box(room.x + side * (room.width / 2 + .17), floor + 2.4, z, .025, 2.4, 1.45, 0xbc8d62);
      }
    }
    stone.box(room.x, floor + height, room.z, room.width + .6, .3, room.depth + .6, 0xc4aaa3);
    stone.box(room.x, floor + height - .7, room.z + room.depth / 2, room.door, 1.4, .35, tint);
    lights.box(room.x, floor + height - .25, room.z, room.width * .7, .06, .25, 0xe4b986);
    // Wall-mounted exhibits keep the route through the room clear.
    for (let i = 0; i < 7; i++) {
      const x = room.x - room.width / 2 + 2.5 + i * (room.width - 5) / 6;
      stone.box(x, floor + 2.2, room.z - room.depth / 2 + .25, 1.8, 2.6, .12, 0x62556a);
      stone.box(x, floor + 2.2, room.z - room.depth / 2 + .33, 1.55, 2.35, .04, [0xc79585,0x718b9a,0xb7a47f][i % 3]);
      if (room.name.includes('唱片')) {
        stone.add(new THREE.CircleGeometry(.65, 24).translate(x, floor + 2.3, room.z - room.depth / 2 + .36), 0x383442);
        lights.add(new THREE.CircleGeometry(.18, 16).translate(x, floor + 2.3, room.z - room.depth / 2 + .37), 0xb98772);
      }
    }
    // Small indoor objects disappear beyond the street; the architecture remains visible.
    const detail=new CityMesh();
    for(const item of PORT_FURNITURE.filter(item=>PORT_ROOMS[item.room]===room)){
      const x=item.x-room.x,z=item.z-room.z;
      if(item.kind==='bench'){
        for(let slat=0;slat<5;slat++)detail.box(x,.5,z-.4+slat*.2,3.2,.09,.14,0x8d6e64);
        detail.box(x,.95,z-.55,3.2,.8,.1,0x8d6e64);
        for(const side of [-1,1])detail.box(x+side*1.2,.25,z,.1,.5,.8,0x5d586b);
      }else{
        detail.box(x,.52,z,3.2,1.04,1.25,0x846b64);
        detail.box(x,1.07,z,3.3,.08,1.3,0xb19884);
        detail.box(x,1.19,z,.95,.16,.75,0x4f4b5e);
        detail.cylinder(x-.08,1.29,z,.3,.035,0x292938);
        detail.cylinder(x-.08,1.315,z,.08,.02,0xd19b80);
        detail.beam(new THREE.Vector3(x+.34,1.32,z-.23),new THREE.Vector3(x+.02,1.32,z+.09),.025,0xc6b9b4);
        for(const side of [-1,1]){
          detail.box(x+side*1.18,1.45,z-.15,.4,.7,.38,0x4f4758);
          for(const y of [1.3,1.58])detail.add(new THREE.CircleGeometry(.12,12).translate(x+side*1.18,y,z+.05),0x232432);
        }
        for(let i=0;i<9;i++)detail.box(x-.9+i*.22,.63,z+.64,.16,.62,.025,[0xc09380,0x8a9da6,0xb5a47d][i%3]);
      }
    }
    const lod=new THREE.LOD();lod.name=`${room.name} · near interior details`;
    lod.position.set(room.x,floor,room.z);
    lod.addLevel(detail.mesh(`${room.name} · furniture`,cityMaterial()),0);
    lod.addLevel(new THREE.Group(),140,.15);root.add(lod);

    const canvas = document.createElement('canvas'); canvas.width = 1024; canvas.height = 128;
    const context = canvas.getContext('2d')!;
    context.fillStyle = '#51475c'; context.fillRect(0,0,1024,128);
    context.fillStyle = '#f1cca4'; context.textAlign = 'center'; context.textBaseline = 'middle'; context.font = '48px sans-serif';
    context.fillText(room.name,512,64);
    const map = new THREE.CanvasTexture(canvas); map.colorSpace = THREE.SRGBColorSpace;
    const sign = new THREE.Mesh(new THREE.PlaneGeometry(room.door + 4,1),new THREE.MeshBasicMaterial({map}));
    sign.position.set(room.x,floor + height -.7,room.z + room.depth / 2 + .2); root.add(sign);
  }
  // Benches face the bay and provide small foreground objects at walking scale.
  for (const x of [-105,-45]) for (const z of [-331,-341,-369]) {
    stone.box(x,floor+.45,z,2.6,.16,.65,0x826960);
    stone.box(x,floor+.85,z-.3,2.6,.7,.12,0x826960);
    for (const dx of [-.9,.9]) stone.box(x+dx,floor+.2,z,.08,.4,.5,0x62556b);
    stone.cylinder(x,floor+2,z-2,.08,4,0x665c71);
    lights.box(x,floor+4,z-2,.5,.2,.5,0xe0b37e);
  }
  root.add(stone.mesh('Port · public buildings and square', cityMaterial()));
  root.add(lights.mesh('Port · interior and arrival lights', cityMaterial(true)));
  return root;
}
