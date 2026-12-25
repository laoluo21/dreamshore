import * as THREE from 'three';
import { plazaShopLight } from './sunset-tram.ts';
import { CityMesh, cityMaterial } from './sunset-city-mesh.ts';
import { BRIDGE_CURVE, CITY_BLOCKS, CITY_FLOOR, FERRY_DOCKS, FERRY_TERMINALS, cityShore } from './sunset-city-layout.ts';

/** Eight authored blocks, a continuous quay, ferry terminals and the eastern suspension bridge. */
export function createSunsetCity(parent: THREE.Group) {
  const group = new THREE.Group();
  group.name = 'Sunset city · districts and harbour';
  parent.add(group);
  const stone = new CityMesh();
  const light = new CityMesh();
  const floor = CITY_FLOOR;
  const v = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);

  function tree(x: number, z: number, height = 4) {
    stone.cylinder(x, floor + height / 2, z, .17, height, 0x65505b);
    stone.ellipsoid(x, floor + height, z, 1.7, 2.1, 1.6, 0x465849);
    stone.ellipsoid(x + .8, floor + height + .8, z, 1.3, 1.6, 1.1, 0x57604c);
  }

  function bench(x: number, z: number) {
    stone.box(x, floor + .55, z, 2.6, .16, .65, 0x735b60);
    stone.box(x, floor + .95, z - .28, 2.6, .7, .12, 0x735b60);
    for (const dx of [-.9, .9]) stone.box(x + dx, floor + .25, z, .12, .5, .6, 0x555365);
  }

  function waterTank(x: number, y: number, z: number) {
    for (const dx of [-1.5, 1.5]) for (const dz of [-1.5, 1.5]) {
      stone.beam(v(x + dx, y, z + dz), v(x + dx * .85, y + 2.2, z + dz * .85), .17, 0x4f4659);
    }
    stone.cylinder(x, y + 4, z, 2, 3.8, 0x79625e);
    stone.add(new THREE.ConeGeometry(2.3, 1, 12).translate(x, y + 6.4, z), 0x635468);
    for (const h of [2.6, 3.5, 4.5, 5.5]) {
      stone.add(new THREE.TorusGeometry(2.02, .055, 4, 16).rotateX(Math.PI / 2).translate(x, y + h, z), 0xa38b85);
    }
  }

  function building(x: number, z: number, width: number, depth: number, height: number, kind: string, identity: number) {
    const brick = kind === 'brick';
    const home = kind === 'home';
    width *= kind === 'office' ? .8 : 1;
    const wall = brick ? [0x966960, 0x8b6264, 0xaa7a69][identity % 3] : home ? 0xb39a9d : 0x65718b;
    const setback = (y: number) => brick ? 1 : y > height * .8 ? .65 : y > height * .56 ? .83 : 1;
    let bottom = 0;
    for (const top of [height * .56, height * .8, height]) {
      const scale = setback((bottom + top) / 2);
      stone.box(x, floor + (bottom + top) / 2, z, width * scale, top - bottom, depth * scale, wall);
      stone.box(x, floor + top + .1, z, width * scale + .5, .22, depth * scale + .5, 0xb4a0a4);
      bottom = top;
    }
    stone.box(x, floor + .5, z, width + 1, 1, depth + 1, 0x9d8589);
    stone.box(x, floor + height + .2, z, width * setback(height) + .8, .4, depth * setback(height) + .8, 0xc3a6a2);
    stone.box(x, floor + height + .7, z, width * setback(height) - 1, .5, depth * setback(height) - 1, 0x655f70);
    const floors = Math.floor((height - 3) / 2.8);
    const columns = Math.floor(width / 2.7);
    // Four finished faces provide actual depth when looking from the sides of the balcony.
    for (let level = 0; level < floors; level++) {
      const y = floor + 4 + level * 2.8;
      const faceScale = setback(y - floor);
      const faceWidth = width * faceScale;
      const faceDepth = depth * faceScale;
      for (const side of [-1, 1]) {
        for (let col = 0; col < columns; col++) {
          const wx = x + (col - (columns - 1) / 2) * 2.7;
          if (Math.abs(wx - x) + 1 > faceWidth / 2) continue;
          const wz = z + side * (faceDepth / 2 + .045);
          stone.box(wx, y, wz, 1.55, 1.9, .1, 0x3f4d67);
          if ((col * 7 + level * 3 + identity) % 11 < 3) light.box(wx, y, wz + side * .065, 1.25, 1.55, .025, 0xc48d52);
          stone.box(wx, y - 1.02, wz, 1.85, .16, .28, 0xb69c94);
        }
        for (let col = 0; col < Math.floor(faceDepth / 3); col++) {
          const wz = z + (col - (Math.floor(faceDepth / 3) - 1) / 2) * 3;
          stone.box(x + side * (faceWidth / 2 + .05), y, wz, .1, 1.9, 1.5, 0x48546b);
        }
      }
      if (brick && level % 2 === 0) {
        const front = z + faceDepth / 2 + 1;
        stone.box(x + width * .27, y - 1.1, front, 4.2, .16, 1.8, 0x4f4a5b);
        stone.box(x + width * .27, y -.3, front + .8, 4.2, .08, .08, 0x6c5c68);
        stone.beam(v(x + width * .27 - 1.5, y - 1, front), v(x + width * .27 + 1.5, y + 4.6, front), .16, 0x544c5e);
      }
      if (home && level % 2 === 1) {
        const front = z + faceDepth / 2 + 1;
        stone.box(x, y - 1.1, front, faceWidth - 2, .18, 2.2, 0xb49d9f);
        stone.box(x, y -.2, front + 1, faceWidth - 2, .12, .12, 0x77738a);
        for (let col = 0; col < columns; col++) if (Math.abs((col - (columns - 1) / 2) * 2.7) < faceWidth / 2) stone.box(x + (col - (columns - 1) / 2) * 2.7, y - .65, front + 1, .1, .9, .1, 0x77738a);
      }
    }
    // Broad shopfronts, fabric canopies and entrance piers remain legible at bay distance.
    for (let col = 0; col < columns; col += 2) {
      const wx = x + (col - (columns - 1) / 2) * 2.7;
      stone.box(wx, floor + 1.6, z + depth / 2 + .1, 3.4, 2.5, .15, 0x4c5269);
      stone.box(wx, floor + 3, z + depth / 2 + 1.1, 4, .25, 2.2, brick ? 0x626f65 : 0xc4a696);
      light.box(wx, floor + 2.7, z + depth / 2 + 1.8, 3.2, .1, .1, 0xddaa68);
    }
    if (brick) waterTank(x - width * .22, floor + height + .4, z);
    else {
      stone.box(x, floor + height + 2, z - 1, width * .5, 3.5, depth * .5, wall);
      for (const dx of [-width * .2, width * .2]) {
        stone.box(x + dx, floor + height + .9, z + depth * .15, 2.8, .8, 2.2, 0x9e8b92);
        stone.ellipsoid(x + dx, floor + height + 1.7, z + depth * .15, 1.5, .9, 1.2, 0x50634e);
      }
    }
  }

  // Continuous paved shore, highway markings and a pedestrian promenade.
  for (let x = -360; x < 430; x += 3) {
    const coast = cityShore(x);
    stone.box(x, -11.6, coast, 3.2, 1.8, 1.6, 0x988695);
    stone.box(x, floor, coast - 3, 3.2, .18, 5, 0xb49d96);
    stone.box(x, floor + .05, coast - 11, 3.2, .15, 9, 0x57546a);
    if (x % 9 === 0) stone.box(x, floor + .14, coast - 11, 1.7, .025, .12, 0xd4bd91);
    if (x % 18 === 0) {
      stone.cylinder(x, floor + 2.3, coast - 1.2, .1, 4.6, 0x75667a);
      stone.beam(v(x, floor + 4.5, coast - 1.2), v(x + 1.2, floor + 4.5, coast - 1.2), .1, 0x75667a);
      light.box(x + 1.2, floor + 4.5, coast - 1.2, .6, .18, .45, 0xe4b977);
      bench(x + 3, coast - 3);
    }
  }
  for (const x of [-347, 407]) {
    stone.cylinder(x, floor + .08, cityShore(x) - 11, 6, .16, 0x57546a);
  }
  const bakery=new CityMesh();
  const bakeryLight=new THREE.MeshBasicMaterial({vertexColors:true,toneMapped:false});
  CITY_BLOCKS.forEach((block, index) => {
    const z = cityShore(block.x) - 42;
    building(block.x, z, block.width, 20, block.height, block.kind, index);
    if(block.x===25){
      // A street-level bakery faces the station. The sign sits above its canvas awning.
      const face=z+10.75;
      stone.box(block.x,floor+5.2,face,11,2.2,.35,0x574753);
      stone.box(block.x,floor+3.9,face+.35,12,.23,1.7,0xb27d64);
      for(const dx of [-3.9,-1.3,1.3,3.9]){
        stone.box(block.x+dx,floor+2.1,face,2.4,2.8,.1,0x665866);
        bakery.box(block.x+dx,floor+2.4,face+.08,2.22,1.8,.06,0xe7a561);
      }
      // Three scored loaves and a thin brass border remain legible at street level.
      for(const dx of [-3,0,3]){
        bakery.ellipsoid(block.x+dx,floor+5.2,face+.20,1.14,.54,.13,0xffcc80);
        for(const slash of [-.35,.35])stone.box(block.x+dx+slash,floor+5.33,face+.34,.095,.46,.04,0x806256);
      }
      for(const h of [4.25,6.15])bakery.box(block.x,floor+h,face+.22,10.7,.09,.08,0xe8a971);
    }
    building(block.x + 8, z - 39, block.width * .7, 19, block.height * 1.24, block.kind, index + 8);
    // Side streets connect the avenue to the rear district street.
    stone.box(block.x - block.width / 2 - 5, floor + .06, z - 9, 6, .18, 64, 0x5f596b);
    stone.box(block.x, floor + .07, z - 24, block.width + 16, .18, 6, 0x5f596b);
    for (let step = 0; step < 6; step++) {
      stone.box(block.x - block.width / 2 - 5, floor + .18, cityShore(block.x) - 14 + step * 1.1, 4, .025, .5, 0xbfb1a8);
    }
    for (const dx of [-block.width / 2 - 1, block.width / 2 + 1]) tree(block.x + dx, z + 12, 3.3);
  });

  // Inland blocks give the waterfront a connected urban depth before the distant skyline.
  for (const [index, x] of [-302, -250, -196, -142, 12, 66, 120, 174, 228, 282, 336].entries()) {
    const z = -386 + Math.sin(index * 1.7) * 8;
    const kind = x < -100 ? 'brick' : x < 145 ? 'office' : 'home';
    building(x, z, 24 + index % 3 * 2, 23, 23 + index % 4 * 6, kind, index + 40);
    stone.box(x, floor + .06, z + 20, 54, .18, 7, 0x5f596b);
    stone.box(x - 21, floor + .06, z + 40, 6, .18, 84, 0x5f596b);
    for (const dx of [-12, 12]) tree(x + dx, z + 16, 3.8);
  }

  // Low colonnaded plinths make the existing hero towers part of the financial waterfront.
  for (const [x, z, width, depth] of [[74, -258, 22, 18], [111, -281, 17, 15]]) {
    stone.box(x, -12, z, width + 8, 3, depth + 8, 0x8e7e89);
    stone.box(x, floor + 1.3, z, width, 2.6, depth, 0x776d83);
    for (let col = -3; col <= 3; col++) stone.box(x + col * 2.8, floor + 1.4, z + depth / 2 + .7, .4, 2.8, 1, 0xb3a1a4);
    stone.box(x, floor + 3, z + depth / 2, width + 2, .3, 3, 0xc2aba6);
    for (const dx of [-width / 2 - 2, width / 2 + 2]) light.box(x + dx, floor + .35, z + depth / 2, .25, .5, .25, 0xe2b57c);
  }

  FERRY_DOCKS.forEach((berth, index) => {
    const dock = berth.clone();
    dock.x = FERRY_TERMINALS[index];
    dock.z -= 7;
    const coast = cityShore(dock.x);
    stone.box(dock.x, -11.4, (coast + dock.z) / 2, 13, .6, dock.z - coast + 4, 0x9a8794);
    for (const dx of [-5, 5]) for (let z = coast; z <= dock.z; z += 5) stone.cylinder(dock.x + dx, -13, z, .3, 4, 0x655c70);
    stone.box(dock.x, floor + 1.8, coast - 3, 18, 3.6, 6, 0xa18c92);
    stone.box(dock.x, floor + 2, coast + .1, 15, 2, .12, 0x526480);
    for (let dx = -6; dx <= 6; dx += 3) stone.box(dock.x + dx, floor + 1.9, coast + 7, .18, 3.8, .18, 0xb4a1a2);
    stone.box(dock.x, floor + 3.9, coast + 7, 15, .3, 12, 0xc0aba4);
    light.box(dock.x, floor + 3.6, coast + 12, 13, .12, .12, 0xe9b46c);
    // Bus shelter sits alongside the avenue, matching the vehicle's stop coordinate.
    stone.box(dock.x + 13, floor + 2.6, coast - 5, 7, .2, 2.5, 0xa18b98);
    for (const dx of [10, 16]) stone.box(dock.x + dx, floor + 1.3, coast - 5, .12, 2.6, .12, 0x7b7186);
    bench(dock.x + 13, coast - 4.5);
    for (const dx of [-19, 22]) tree(dock.x + dx, coast - 3, 3 + index);
  });

  // Marina fingers form a distinct residential waterfront.
  const marinaX = 185;
  const marinaZ = cityShore(marinaX);
  stone.box(marinaX, -11.5, marinaZ + 8, 57, .35, 2.3, 0x9b8390);
  for (let x = 162; x <= 210; x += 12) {
    stone.box(x, -11.5, marinaZ + 14, 1.5, .35, 14, 0xaa9390);
    for (const z of [marinaZ + 9, marinaZ + 20]) stone.cylinder(x, -12.2, z, .14, 2.4, 0x5f5b70);
  }
  for (let x = 145; x < 230; x += 13) tree(x, cityShore(x) - 4, 3.5);

  // Harbour warehouse, cranes and container stacks live at the far western quay.
  for (let index = 0; index < 3; index++) {
    const x = -296 - index * 27;
    building(x, cityShore(x) - 31, 20, 25, 9 + index, 'brick', index + 20);
    const z = cityShore(x) + 3;
    stone.beam(v(x - 4, -12, z), v(x - 4, 9, z), .8, 0x806d7b);
    stone.beam(v(x + 4, -12, z), v(x + 4, 9, z), .8, 0x806d7b);
    stone.beam(v(x - 9, 10, z), v(x + 11, 10, z), .8, 0x9a8188);
    stone.beam(v(x, 9, z), v(x, 18, z - 6), .5, 0x9a8188);
    stone.beam(v(x, 18, z - 6), v(x, 11, z + 17), .45, 0xa88c8a);
    stone.beam(v(x, 11, z + 17), v(x, -6, z + 17), .065, 0x746778);
  }

  // Sample the same curve used by vehicles so bridge decks and wheels agree.
  const bridgePoints = BRIDGE_CURVE.getSpacedPoints(120);
  bridgePoints.slice(0, -1).forEach((point, index) => {
    const next = bridgePoints[index + 1];
    const middle = point.clone().lerp(next, .5);
    const deck = new THREE.BoxGeometry(point.distanceTo(next) + .1, .65, 7);
    const direction = next.clone().sub(point).normalize();
    deck.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(v(1, 0, 0), direction));
    deck.translate(middle.x, middle.y - .32, middle.z);
    stone.add(deck, 0x777389);
    for (const side of [-1, 1]) stone.beam(point.clone().add(v(0, .8, side * 3.4)), next.clone().add(v(0, .8, side * 3.4)), .1, 0xb09ba9);
    if (index % 8 === 0) {
      stone.beam(v(point.x, -15, point.z), point.clone().add(v(0, -.5, 0)), .9, 0x908393);
      light.box(point.x, point.y + 1.1, point.z + 3.4, .18, .2, .18, 0xe4b57e);
    }
  });
  for (const x of [278, 363]) {
    for (const side of [-1, 1]) stone.box(x, 8, -252 + side * 4.1, 2.2, 42, 2.3, 0xa08b9d);
    stone.box(x, 24, -252, 2.2, 2.5, 10.5, 0xb09bab);
    stone.box(x, 13, -252, 2.2, 1.5, 10.5, 0x9b879a);
  }
  for (const side of [-1, 1]) {
    const cableZ = -252 + side * 4;
    stone.beam(v(240, -1, -260 + side * 3.4), v(278, 29, cableZ), .17, 0xb3a0af);
    let previous = v(278, 29, cableZ);
    for (let step = 1; step <= 34; step++) {
      const fraction = step / 34;
      const x = THREE.MathUtils.lerp(278, 363, fraction);
      const y = 7 + 22 * Math.pow(2 * fraction - 1, 2);
      const current = v(x, y, cableZ);
      stone.beam(previous, current, .16, 0xb3a0af);
      if (step % 2 === 0) stone.beam(v(x, 4.2, cableZ), current, .06, 0xb3a0af);
      previous = current;
    }
    stone.beam(v(363, 29, cableZ), v(415, 0, -265 + side * 3.4), .17, 0xb3a0af);
  }
  // The eastern bridge landing has a real apron above the waterline.
  stone.box(455, -13, -329, 87, 4, 54, 0x887586);
  stone.box(455, floor + .05, -329, 87, .25, 54, 0x697080);
  building(446, -350, 23, 18, 18, 'home', 31);
  building(481, -344, 20, 20, 24, 'office', 32);
  const padY = floor + 22;
  stone.box(446, padY, -350, 13, .3, 12, 0x766d80);
  for (const dx of [-2, 2]) stone.box(446 + dx, padY + .16, -350, .5, .025, 5, 0xc6bba7);
  stone.box(446, padY + .16, -350, 4, .025, .5, 0xc6bba7);
  group.add(stone.mesh('City · masonry, roads and bridge', cityMaterial()));
  const windowMaterial = cityMaterial(true);
  group.add(light.mesh('City · occupied windows and quay lamps', windowMaterial));
  group.add(bakery.mesh('Financial Plaza · bakery windows and sign',bakeryLight));
  const unlit=new THREE.Color(0x75606a),lit=new THREE.Color(0xffedc8).multiplyScalar(1.45);
  function update(time: number){
    windowMaterial.userData.cityClock.value=time;
    bakeryLight.color.lerpColors(unlit,lit,plazaShopLight(time));
  }
  update(0);
  return {group,update};
}
