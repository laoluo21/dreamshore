import * as THREE from 'three';
import { CityMesh, cityMaterial } from './sunset-city-mesh.ts';
import { CITY_FLOOR, cityShore } from './sunset-city-layout.ts';
import { CITY_INLETS, CANAL_CROSSINGS, EAST_HILL, hillHeight } from './sunset-metropolis-layout.ts';

/** Harbour and canal geometry share the mainland's actual water cutouts. */
export function createMetropolis(parent: THREE.Group) {
  const root = new THREE.Group();
  root.name = 'Sunset metropolis · harbour, canal and hillside';
  parent.add(root);
  const masonry = new CityMesh();
  const lamps = new CityMesh();
  const floor = CITY_FLOOR;
  const point = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);

  function railing(x0: number, z0: number, x1: number, z1: number, y = floor) {
    masonry.beam(point(x0, y + 1.1, z0), point(x1, y + 1.1, z1), .075, 0x8e8098);
    const count = Math.ceil(Math.hypot(x1 - x0, z1 - z0) / 3);
    for (let i = 0; i <= count; i++) {
      const x = THREE.MathUtils.lerp(x0, x1, i / count);
      const z = THREE.MathUtils.lerp(z0, z1, i / count);
      masonry.box(x, y + .55, z, .07, 1.1, .07, 0x88778e);
    }
  }

  function lamp(x: number, z: number, y = floor) {
    masonry.cylinder(x, y + 1.9, z, .075, 3.8, 0x655d74);
    masonry.box(x, y + 3.9, z, .65, .12, .65, 0x66556a);
    lamps.box(x, y + 3.65, z, .4, .4, .4, 0xe4b47e);
  }

  function tree(x: number, z: number, y = floor) {
    masonry.cylinder(x, y + 1.7, z, .15, 3.4, 0x69585a);
    masonry.ellipsoid(x, y + 4, z, 2.1, 2.7, 2, 0x52654f);
    masonry.ellipsoid(x + 1, y + 4.6, z, 1.5, 1.8, 1.3, 0x677452);
  }

  function house(x: number, z: number, width: number, depth: number, height: number, base: number, identity: number) {
    const wall = [0xa68b90, 0xb29c99, 0x8c7e92, 0x9b7773][identity % 4];
    masonry.box(x, base + height / 2, z, width, height, depth, wall);
    masonry.box(x, base + .45, z, width + .8, .9, depth + .8, 0x8b7a89);
    masonry.box(x, base + height, z, width + .8, .3, depth + .8, 0xbca4a5);
    masonry.box(x, base + height + 1.3, z - depth * .12, width * .57, 2.5, depth * .6, wall);
    for (let level = 0; level < Math.floor((height - 2) / 3); level++) {
      const y = base + 2.4 + level * 3;
      for (const side of [-1, 1]) {
        for (let column = 0; column < Math.floor(width / 3); column++) {
          const wx = x + (column - (Math.floor(width / 3) - 1) / 2) * 3;
          masonry.box(wx, y, z + side * (depth / 2 + .05), 1.5, 1.9, .1, 0x515c78);
          if ((column + level * 3 + identity) % 5 === 0) lamps.box(wx, y, z + side * (depth / 2 + .12), 1.3, 1.65, .04, 0xd2a06d);
        }
        for (let column = 0; column < Math.floor(depth / 3); column++) {
          masonry.box(x + side * (width / 2 + .05), y, z + (column - (Math.floor(depth / 3) - 1) / 2) * 3, .1, 1.9, 1.5, 0x515c78);
        }
      }
      if (identity % 2 === 0) {
        masonry.box(x, y - 1.1, z + depth / 2 + .5, width - 1, .18, 1.4, 0xbba4a5);
        railing(x - width / 2 + .5, z + depth / 2 + 1.1, x + width / 2 - .5, z + depth / 2 + 1.1, y - 1.1);
      }
    }
  }

  // Recessed quay walls and broad promenades frame each connected body of water.
  for (const inlet of CITY_INLETS) {
    for (const side of [-1, 1]) {
      const x = side < 0 ? inlet.minX : inlet.maxX;
      const front = cityShore(x);
      masonry.box(x + side * 3, floor - .65, (front + inlet.back) / 2, 6, 1.3, front - inlet.back, 0x98878d);
      masonry.box(x + side * 3, floor + .03, (front + inlet.back) / 2, 6, .12, front - inlet.back, 0xb29d99);
      const gaps = inlet.name === 'East canal' ? CANAL_CROSSINGS : [];
      let start = front - 2;
      for (const crossing of gaps) {
        railing(x + side * .25, start, x + side * .25, crossing + 2.6);
        start = crossing - 2.6;
      }
      railing(x + side * .25, start, x + side * .25, inlet.back);
      for (let z = front - 8; z > inlet.back; z -= 18) lamp(x + side * 4, z);
    }
    masonry.box((inlet.minX + inlet.maxX) / 2, floor - .65, inlet.back - 3, inlet.maxX - inlet.minX + 12, 1.3, 6, 0x98878d);
    railing(inlet.minX, inlet.back - .2, inlet.maxX, inlet.back - .2);
  }

  // Old port fingers leave a central fairway to the basin's turning area.
  for (let index = 0; index < 3; index++) {
    const z = -337 - index * 34;
    masonry.box(-557, floor - .4, z, 26, .8, 7, 0x877783);
    masonry.box(-503, floor - .4, z - 9, 26, .8, 7, 0x877783);
    for (const x of [-568, -550, -510, -492]) {
      masonry.cylinder(x, -12.6, z, .3, 3.6, 0x65586a);
      lamp(x, z);
    }
    house(-609, z - 4, 30, 25, 12 + index * 2, floor, index + 3);
    // Brick warehouse sawtooth roofs give the port a different silhouette.
    for (let roof = 0; roof < 4; roof++) {
      const geometry = new THREE.CylinderGeometry(4.8, 4.8, 26, 3);
      geometry.rotateZ(Math.PI / 2);
      geometry.translate(-609, floor + 14 + index * 2, z - 13 + roof * 6);
      masonry.add(geometry, 0x6c6375);
    }
  }
  house(-460, -425, 25, 24, 18, floor, 5);
  // Harbour clock tower anchors the market square.
  masonry.box(-463, floor + 18, -458, 9, 36, 9, 0x9d7b79);
  masonry.box(-463, floor + 34, -458, 11, .5, 11, 0xc0a5a1);
  masonry.add(new THREE.ConeGeometry(7, 8, 4).rotateY(Math.PI / 4).translate(-463, floor + 40, -458), 0x68637a);
  for (const side of [-1, 1]) {
    const clockZ = -458 + side * 4.55;
    masonry.add(new THREE.CircleGeometry(2, 24).rotateY(side < 0 ? Math.PI : 0).translate(-463, floor + 29, clockZ), 0xe4c8a1);
    masonry.box(-463, floor + 29.65, clockZ + side * .04, .12, 1.4, .08, 0x5d5369);
    masonry.box(-462.45, floor + 29, clockZ + side * .04, 1.2, .12, .08, 0x5d5369);
  }
  for (let x = -477; x < -428; x += 12) tree(x, -474);

  // Canal apartments face the water; bridges occupy three distinct cross streets.
  for (let row = 0; row < 4; row++) {
    const z = -326 - row * 36;
    house(512, z, 22, 24, 18 + row % 3 * 5, floor, row + 10);
    house(581, z - 8, 24, 22, 16 + (row + 1) % 3 * 6, floor, row + 15);
    tree(525, z + 12);
    tree(567, z + 6);
  }
  for (const z of CANAL_CROSSINGS) {
    masonry.box(546, floor + .12, z, 38, .4, 5, 0xb19b9b);
    for (const side of [-1, 1]) railing(527, z + side * 2.3, 565, z + side * 2.3, floor + .32);
    for (const x of [530, 562]) lamp(x, z + 2.5, floor + .32);
  }

  // Gridded slope and foundations use exactly the same height function.
  const vertices: number[] = [];
  const indices: number[] = [];
  const columns = 24, rows = 20;
  for (let row = 0; row <= rows; row++) for (let column = 0; column <= columns; column++) {
    const x = THREE.MathUtils.lerp(EAST_HILL.minX, EAST_HILL.maxX, column / columns);
    const z = THREE.MathUtils.lerp(EAST_HILL.front, EAST_HILL.back, row / rows);
    vertices.push(x, hillHeight(x, z) - .1, z);
    if (row < rows && column < columns) {
      const i = row * (columns + 1) + column;
      indices.push(i, i + 1, i + columns + 1, i + 1, i + columns + 2, i + columns + 1);
    }
  }
  const terrain = new THREE.BufferGeometry();
  terrain.setAttribute('position', new THREE.Float32BufferAttribute(vertices, 3));
  terrain.setIndex(indices); terrain.computeVertexNormals();
  masonry.add(terrain, 0x6f775e);
  for (let row = 0; row < 3; row++) for (let column = 0; column < 5; column++) {
    const x = 451 + column * 35;
    const z = -510 - row * 46;
    const base = hillHeight(x, z - 12);
    masonry.box(x, base - 2.2, z, 27, 4.4, 27, 0x8c7c89);
    house(x, z, 21, 19, 10 + (row + column) % 3 * 4, base, row * 5 + column);
    tree(x + 12, z + 14, hillHeight(x + 12, z + 14));
  }
  // A winding hillside road gives the terraces a visible connection to the east bank.
  const road = new THREE.CatmullRomCurve3([
    point(434, hillHeight(434, -481), -481), point(611, hillHeight(611, -535), -535),
    point(434, hillHeight(434, -570), -570), point(611, hillHeight(611, -625), -625),
  ]);
  const samples = road.getPoints(100);
  for (let i = 0; i < samples.length - 1; i++) {
    const a = samples[i], b = samples[i + 1];
    a.y = hillHeight(a.x, a.z) + .08; b.y = hillHeight(b.x, b.z) + .08;
    masonry.beam(a, b, 5, 0x686276, .12);
  }

  root.add(masonry.sectors('Metropolis · waterfronts and terraced districts', cityMaterial()));
  const lightMaterial = cityMaterial(true);
  root.add(lamps.sectors('Metropolis · inhabited facades and promenades', lightMaterial));
  return { root, update(time: number) { lightMaterial.userData.cityClock.value = time; } };
}
