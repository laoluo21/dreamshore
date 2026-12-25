import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

/** Layered outer districts and a small inhabited waterfront, all generated locally. */
export function createSkylineDistricts(parent: THREE.Group): { update: (time: number) => void } {
  const district = new THREE.Group();
  district.name = 'Outer districts · garden city, culture quay and sunset transit';
  parent.add(district);
  const ground = -10.85;
  let seed = 278194;
  const random = () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) | 0;
    return (seed >>> 0) / 4294967296;
  };
  const range = (min: number, max: number) => min + random() * (max - min);
  const color = (value: THREE.ColorRepresentation) => new THREE.Color(value);
  const palette = {
    stone: color('#b4a1b6'), silver: color('#d0c6d7'), mauve: color('#aaa0bf'),
    glass: color('#aab5ce'), violet: color('#a69cc5'), blue: color('#91abc5'),
    warm: color('#ffc996'), pink: color('#e5b4df'), aqua: color('#a4e0e1'),
    green: color('#698c82'), deepGreen: color('#54766c'), sand: color('#a08a9d'),
  };
  const batches = {
    earth: [] as THREE.BufferGeometry[], facade: [] as THREE.BufferGeometry[],
    architecture: [] as THREE.BufferGeometry[], garden: [] as THREE.BufferGeometry[],
    glow: [] as THREE.BufferGeometry[], windows: [] as THREE.BufferGeometry[],
    hills: [] as THREE.BufferGeometry[],
  };
  type Batch = THREE.BufferGeometry[];
  function paint(geometry: THREE.BufferGeometry, tint: THREE.Color) {
    const result = geometry.index ? geometry.toNonIndexed() : geometry;
    if (result !== geometry) geometry.dispose();
    const positions = result.getAttribute('position');
    const colors = new Float32Array(positions.count * 3);
    for (let i = 0; i < positions.count; i++) colors.set([tint.r, tint.g, tint.b], i * 3);
    result.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    return result;
  }
  function box(target: Batch, x: number, y: number, z: number, w: number, h: number, d: number, tint = palette.stone, rotation = 0) {
    const geometry = new THREE.BoxGeometry(w, h, d);
    geometry.rotateY(rotation); geometry.translate(x, y, z);
    target.push(paint(geometry, tint));
  }
  function cylinder(target: Batch, x: number, y: number, z: number, radius: number, height: number, tint: THREE.Color, topRadius = radius, segments = 16) {
    const geometry = new THREE.CylinderGeometry(topRadius, radius, height, segments);
    geometry.translate(x, y, z); target.push(paint(geometry, tint));
  }
  function beam(target: Batch, a: THREE.Vector3, b: THREE.Vector3, thickness: number, tint: THREE.Color, sides = 5) {
    const geometry = new THREE.CylinderGeometry(thickness, thickness, a.distanceTo(b), sides);
    const orientation = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), b.clone().sub(a).normalize());
    geometry.applyQuaternion(orientation); geometry.translate((a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2);
    target.push(paint(geometry, tint));
  }
  function ribbon(target: Batch, points: THREE.Vector3[], radius: number, tint: THREE.Color, segments = points.length * 2) {
    const geometry = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points), segments, radius, 4, false);
    target.push(paint(geometry, tint));
  }
  function ellipseLand(x: number, z: number, rx: number, rz: number, rotation = 0) {
    const shape = new THREE.Shape();
    for (let i = 0; i <= 72; i++) {
      const a = i / 72 * Math.PI * 2;
      const wobble = 1 + Math.sin(a * 3 + .4) * .025;
      const px = Math.cos(a) * rx * wobble, pz = Math.sin(a) * rz * wobble;
      if (!i) shape.moveTo(px, pz); else shape.lineTo(px, pz);
    }
    const geo = new THREE.ExtrudeGeometry(shape, { depth: 1.3, bevelEnabled: false, curveSegments: 12 });
    geo.rotateX(-Math.PI / 2); geo.rotateY(rotation); geo.translate(x, -12.15, z);
    batches.earth.push(paint(geo, palette.sand));
  }
  // The new buildings have solid shore underneath them; their overlap joins the existing coast.
  ellipseLand(-206, -427, 194, 172, -.12);
  ellipseLand(213, -439, 219, 183, .11);
  ellipseLand(188, -267, 103, 62, .14);
  ellipseLand(150, -221, 39, 22, -.08);
  box(batches.architecture, 150, -11.03, -216, 49, .6, 19, palette.stone);
  box(batches.architecture, 150, -10.68, -207, 49, .12, .34, palette.silver);
  box(batches.glow, 150, -10.56, -206.8, 48.5, .1, .12, palette.warm);

  // A little procedural facade map gives the deep skyline curtain walls without any network assets.
  const pixels = new Uint8Array(64 * 128 * 4);
  for (let y = 0; y < 128; y++) for (let x = 0; x < 64; x++) {
    const i = (y * 64 + x) * 4;
    const reflectedCloud = Math.sin(y * .035 + x * .019) * 18 + Math.sin(y * .11) * 6;
    const mullion = x % 8 === 0 || y % 8 === 0;
    const glint = x % 8 === 1 ? 15 : 0;
    pixels[i] = mullion ? 74 : 155 + reflectedCloud + glint;
    pixels[i + 1] = mullion ? 85 : 166 + reflectedCloud + glint;
    pixels[i + 2] = mullion ? 111 : 191 + reflectedCloud + glint;
    pixels[i + 3] = 255;
  }
  const facadeTexture = new THREE.DataTexture(pixels, 64, 128, THREE.RGBAFormat);
  facadeTexture.colorSpace = THREE.SRGBColorSpace;
  facadeTexture.wrapS = facadeTexture.wrapT = THREE.RepeatWrapping;
  facadeTexture.magFilter = THREE.LinearFilter;
  facadeTexture.minFilter = THREE.LinearMipmapLinearFilter;
  facadeTexture.generateMipmaps = true;
  facadeTexture.anisotropy = 4; facadeTexture.needsUpdate = true;

  let buildingSections = 0;
  function glazedSection(x: number, z: number, w: number, d: number, h: number, base: number, tint: THREE.Color, round = false) {
    const geometry = round ? new THREE.CylinderGeometry(w * .44, w * .5, h, 16) : new THREE.BoxGeometry(w, h, d);
    const uv = geometry.getAttribute('uv');
    for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * w * .13, uv.getY(i) * h * .15);
    geometry.translate(x, base + h / 2, z); batches.facade.push(paint(geometry, tint));
    buildingSections++;
    const rows = Math.floor(h / 1.7), cols = Math.max(2, Math.floor(w / 1.5));
    for (let row = 1; row < rows; row++) for (let col = 0; col < cols; col++) {
      if (random() > .24) continue;
      const pane = new THREE.PlaneGeometry(range(.38, .76), .45);
      let px = x + (col / Math.max(cols - 1, 1) - .5) * w * .82, pz = z + d / 2 + .045;
      if (round) {
        const a = (col / (cols - 1) - .5) * Math.PI * .82;
        const radius = w * (.5 - row / Math.max(rows, 1) * .06) + .05;
        px = x + Math.sin(a) * radius; pz = z + Math.cos(a) * radius;
        pane.rotateY(a);
      }
      pane.translate(px, base + row * 1.7, pz);
      batches.windows.push(paint(pane, random() < .76 ? palette.warm : palette.pink));
    }
    if (!round && w > 7) {
      for (const side of [-1, 1]) {
        box(batches.architecture, x + side * w * .465, base + h * .5, z + d * .505, .13, h, .17, palette.silver);
      }
      // Thin floor edges are only placed on the public-facing surface.
      for (let y = 3.6; y < h; y += 5.1) box(batches.architecture, x, base + y, z + d * .51, w * .93, .11, .14, palette.mauve);
    }
  }
  function roofGarden(x: number, z: number, w: number, d: number, y: number) {
    box(batches.architecture, x, y + .08, z, w + .35, .18, d + .35, palette.silver);
    box(batches.garden, x, y + .22, z, w * .7, .2, d * .64, palette.deepGreen);
    for (let i = 0; i < 5; i++) {
      const shrub = new THREE.SphereGeometry(range(.38, .7), 6, 4);
      shrub.scale(1, .7, .9); shrub.translate(x + range(-w * .33, w * .33), y + .49, z + range(-d * .28, d * .28));
      batches.garden.push(paint(shrub, palette.green));
    }
  }
  function tower(x: number, z: number, w: number, d: number, h: number, style: number, tint: THREE.Color) {
    box(batches.architecture, x, ground + .35, z, w * 1.28, .7, d * 1.22, palette.stone);
    if (style === 1) {
      // The terraces step back towards the sea and carry real planted roof geometry.
      glazedSection(x, z, w, d, h * .54, ground + .7, tint);
      roofGarden(x, z, w, d, ground + .7 + h * .54);
      glazedSection(x + w * .12, z - d * .13, w * .69, d * .66, h * .3, ground + .95 + h * .54, tint);
      roofGarden(x + w * .12, z - d * .13, w * .69, d * .66, ground + .95 + h * .84);
      glazedSection(x + w * .19, z - d * .2, w * .46, d * .46, h * .16, ground + 1.2 + h * .84, tint);
    } else if (style === 2) {
      glazedSection(x, z, w, w, h, ground + .7, tint, true);
      cylinder(batches.architecture, x, ground + h + 1, z, w * .46, .6, palette.silver, w * .44);
      cylinder(batches.glow, x, ground + h + 1.36, z, w * .46, .09, palette.pink, w * .44);
      cylinder(batches.architecture, x, ground + h + 3.1, z, .1, 3.6, palette.silver, .04, 5);
    } else {
      glazedSection(x, z, w, d, h, ground + .7, tint);
      box(batches.architecture, x, ground + h + .9, z, w * 1.04, .4, d * 1.04, palette.silver);
      if (style === 3) {
        for (let level = 0; level < 3; level++) {
          const scale = .78 - level * .17;
          box(batches.facade, x, ground + h + 1.8 + level * 1.6, z, w * scale, 1.6, d * scale, tint);
        }
        cylinder(batches.architecture, x, ground + h + 8.3, z, .12, 5.6, palette.silver, .025, 6);
      } else {
        box(batches.architecture, x - w * .18, ground + h + 1.6, z, w * .35, 1.1, d * .42, palette.mauve);
        box(batches.garden, x + w * .25, ground + h + 1.3, z + d * .2, w * .19, .5, d * .23, palette.green);
      }
    }
    if (h > 30) {
      box(batches.glow, x + w * .465, ground + h * .51, z + d * .52, .09, h * .83, .1, palette.aqua);
      box(batches.glow, x, ground + h + 1.1, z + d * .52, w * .82, .11, .1, palette.pink);
    }
  }
  const tints = [palette.glass, palette.blue, palette.violet, palette.mauve];
  // Independent clusters have varied height profiles instead of evenly spaced tower rows.
  for (let layer = 0; layer < 4; layer++) {
    for (const side of [-1, 1]) for (let i = 0; i < 11; i++) {
      const x = side < 0 ? -316 + i * 21 + range(-4, 4) : 84 + i * 24 + range(-4, 4);
      const z = -365 - layer * 42 + range(-11, 10);
      // Architectural quiet zones are parks, not holes filled by another random tower.
      if ((layer === 1 && i % 4 === 0) || (layer === 3 && i % 3 === 1)) continue;
      const cluster = side < 0 ? Math.exp(-Math.pow((x + 190) / 75, 2)) : Math.exp(-Math.pow((x - 215) / 90, 2));
      const height = range(10, 22) + cluster * (layer === 1 ? 29 : layer === 2 ? 21 : 8);
      tower(x, z, range(7.5, 13.5), range(8, 14), height, (i + layer) % 4, tints[(i + layer + (side > 0 ? 1 : 0)) % tints.length]);
    }
  }
  tower(-174, -416, 13, 15, 65, 3, palette.blue);
  tower(-153, -430, 11, 13, 48, 1, palette.glass);
  tower(218, -421, 16, 16, 58, 2, palette.violet);
  tower(240, -431, 12, 14, 45, 1, palette.blue);
  // Two inhabited skybridges connect distinct garden towers, clear of the sunset corridor.
  for (const bridge of [{ x: -163.5, z: -422.5, w: 27, y: 17.8 }, { x: 229, z: -426, w: 28, y: 14.2 }]) {
    box(batches.architecture, bridge.x, bridge.y, bridge.z, bridge.w, .65, 3.8, palette.silver, -.34);
    box(batches.facade, bridge.x, bridge.y + 1.3, bridge.z, bridge.w, 2.1, 3, palette.glass, -.34);
    box(batches.garden, bridge.x, bridge.y + 2.45, bridge.z, bridge.w * .9, .25, 2.4, palette.green, -.34);
    box(batches.glow, bridge.x, bridge.y + .4, bridge.z + 1.6, bridge.w * .95, .09, .1, palette.warm, -.34);
  }

  // A waterfront cultural centre: three ribbed pearl shells around an open glass foyer.
  const operaX = 225, operaZ = -250;
  cylinder(batches.architecture, operaX, ground + .3, operaZ, 22, .8, palette.silver, 22, 48);
  const podium = new THREE.CylinderGeometry(21.5, 23, .8, 48);
  podium.scale(1, 1, .7); podium.translate(operaX, ground - .5, operaZ);
  batches.architecture.push(paint(podium, palette.stone));
  glazedSection(operaX, operaZ, 29, 15, 4.4, ground + .7, palette.blue);
  for (let shell = 0; shell < 3; shell++) {
    const sx = operaX + (shell - 1) * 11;
    const height = shell === 1 ? 11.8 : 8.8;
    const dome = new THREE.SphereGeometry(1, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2);
    dome.scale(9.7, height, 12.8); dome.translate(sx, ground + 4.8, operaZ - (shell === 1 ? 3 : 0));
    batches.architecture.push(paint(dome, shell === 1 ? palette.silver : color('#c1c3d9')));
    for (let rib = -4; rib <= 4; rib++) {
      const angle = rib * .15, zOffset = Math.sin(angle) * 12.7;
      const span = Math.sqrt(Math.max(0, 1 - Math.pow(zOffset / 12.8, 2)));
      const points = Array.from({ length: 17 }, (_, i) => {
        const a = i / 16 * Math.PI;
        return new THREE.Vector3(sx + Math.cos(a) * 9.75 * span, ground + 4.8 + Math.sin(a) * height * span, operaZ - (shell === 1 ? 3 : 0) + zOffset);
      });
      ribbon(batches.architecture, points, .075, palette.mauve, 20);
    }
  }
  for (let i = 0; i < 8; i++) {
    box(batches.architecture, operaX, ground - .7 + i * .14, operaZ + 14 + i * .7, 35 + i * .7, .16, .85, palette.stone);
  }
  const domeEdge = Array.from({ length: 49 }, (_, i) => {
    const a = i / 48 * Math.PI * 2;
    return new THREE.Vector3(operaX + Math.cos(a) * 21.7, ground + .58, operaZ + Math.sin(a) * 21.7);
  });
  ribbon(batches.glow, domeEdge, .07, palette.warm, 80);
  // Planters and approach lamps carry the culture quay out to the observation wheel.
  for (let i = 0; i < 12; i++) {
    const x = 134 + i * 8.1, z = -229 - Math.sin(i * .22) * 4;
    cylinder(batches.architecture, x, ground + .4, z, .56, .8, palette.stone, .65, 8);
    const crown = new THREE.SphereGeometry(1, 7, 5);
    crown.scale(1.25, 1.5, 1.25); crown.translate(x, ground + 1.7, z);
    batches.garden.push(paint(crown, palette.green));
    box(batches.architecture, x + 3, ground + 1.3, z + 3, .1, 2.6, .1, palette.mauve);
    box(batches.glow, x + 3, ground + 2.7, z + 3, .45, .22, .45, palette.warm);
  }

  // A slow, real observation wheel. Only two instanced cabin batches update each frame.
  const wheel = new THREE.Group(); wheel.name = 'Pearl quay · slowly turning observation wheel';
  wheel.position.set(150, 7, -217); district.add(wheel);
  const wheelRim: Batch = [], wheelGlow: Batch = [];
  const radius = 14.8, cabinsCount = 20;
  for (const z of [-.7, .7]) {
    const torus = new THREE.TorusGeometry(radius, .14, 5, 80);
    torus.translate(0, 0, z); wheelRim.push(paint(torus, palette.silver));
    const lightRing = new THREE.TorusGeometry(radius + .2, .055, 4, 80);
    lightRing.translate(0, 0, z); wheelGlow.push(paint(lightRing, z > 0 ? palette.pink : palette.aqua));
    for (let i = 0; i < cabinsCount; i++) {
      const a = i / cabinsCount * Math.PI * 2;
      beam(wheelRim, new THREE.Vector3(0, 0, z), new THREE.Vector3(Math.cos(a) * radius, Math.sin(a) * radius, z), .045, palette.silver, 4);
    }
  }
  const wheelHub = new THREE.CylinderGeometry(.8, .8, 2.4, 14);
  wheelHub.rotateX(Math.PI / 2); wheelRim.push(paint(wheelHub, palette.silver));
  const staticWheelBase = new THREE.Vector3(150, ground, -216);
  for (const z of [-218.7, -214.3]) for (const side of [-1, 1]) {
    beam(batches.architecture, new THREE.Vector3(staticWheelBase.x + side * 7, ground, z), new THREE.Vector3(150, 7, z), .37, palette.silver, 7);
  }
  box(batches.architecture, 150, ground + 1.2, -210, 11, 2.4, 3.8, palette.stone);
  box(batches.facade, 150, ground + 1.3, -207.99, 9.9, 1.5, .12, palette.blue);
  box(batches.glow, 150, ground + 2.5, -207.8, 10, .13, .1, palette.pink);

  function install(parts: Batch, material: THREE.Material, name: string, container: THREE.Group = district) {
    const geometry = mergeGeometries(parts, false);
    if (!geometry) throw new Error(`Cannot merge outer district batch: ${name}`);
    const mesh = new THREE.Mesh(geometry, material); mesh.name = name;
    container.add(mesh); parts.forEach(part => part.dispose());
    return mesh;
  }
  const stoneMaterial = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .64, metalness: .18 });
  const glowMaterial = new THREE.MeshBasicMaterial({ vertexColors: true });
  install(wheelRim, stoneMaterial, 'Observation wheel · paired rims, spokes and axle', wheel);
  install(wheelGlow, glowMaterial, 'Observation wheel · pearl pink and aqua rim lights', wheel);
  const cabinMaterial = new THREE.MeshStandardMaterial({ color: '#b8c1d5', roughness: .38, metalness: .35 });
  const cabinGeometry = new THREE.BoxGeometry(1.5, 1.35, 1.55);
  const cabins = new THREE.InstancedMesh(cabinGeometry, cabinMaterial, cabinsCount);
  cabins.name = 'Observation wheel · upright passenger gondolas';
  cabins.instanceMatrix.setUsage(THREE.DynamicDrawUsage); cabins.frustumCulled = false; district.add(cabins);
  const cabinWindowGeometry = new THREE.BoxGeometry(1.53, .62, 1.58);
  const cabinWindows = new THREE.InstancedMesh(cabinWindowGeometry, new THREE.MeshBasicMaterial({ color: '#eac5b4' }), cabinsCount);
  cabinWindows.name = 'Observation wheel · warm panoramic cabin windows';
  cabinWindows.instanceMatrix.setUsage(THREE.DynamicDrawUsage); cabinWindows.frustumCulled = false; district.add(cabinWindows);

  // A low rail line unites the districts, below the sun and above the backwater channels.
  const railPath = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-330, -5.8, -362), new THREE.Vector3(-240, -5.8, -350),
    new THREE.Vector3(-138, -5.8, -357), new THREE.Vector3(-68, -5.8, -376),
    new THREE.Vector3(24, -5.8, -378), new THREE.Vector3(112, -5.8, -360),
    new THREE.Vector3(226, -5.8, -340), new THREE.Vector3(340, -5.8, -354),
  ]);
  const trackPoints = Array.from({ length: 89 }, (_, i) => railPath.getPoint(i / 88));
  ribbon(batches.architecture, trackPoints, .38, palette.mauve, 130);
  for (const side of [-1, 1]) {
    ribbon(batches.architecture, trackPoints.map(p => p.clone().add(new THREE.Vector3(0, .2, side * .77))), .055, palette.silver, 130);
    ribbon(batches.glow, trackPoints.map(p => p.clone().add(new THREE.Vector3(0, -.22, side * .55))), .045, side < 0 ? palette.aqua : palette.warm, 130);
  }
  for (let i = 0; i < 28; i++) {
    const p = railPath.getPoint(i / 27);
    box(batches.architecture, p.x, -9.3, p.z, .45, 7.8, .45, palette.mauve);
    box(batches.architecture, p.x, -5.95, p.z, 1.6, .28, 2.5, palette.silver);
  }
  const trainBodyParts: Batch = [], trainWindowParts: Batch = [];
  for (let car = 0; car < 4; car++) {
    box(trainBodyParts, car * 3.6 - 5.4, .65, 0, 3.3, 1.05, 1.35, palette.silver);
    box(trainBodyParts, car * 3.6 - 5.4, 1.22, 0, 3.05, .14, 1.25, palette.mauve);
    for (const side of [-1, 1]) {
      box(trainWindowParts, car * 3.6 - 5.4, .84, side * .684, 2.7, .4, .025, palette.warm);
      box(trainWindowParts, car * 3.6 - 5.4, .3, side * .69, 2.95, .08, .025, palette.aqua);
    }
  }
  const train = new THREE.Group(); train.name = 'Sunset line · four-car panoramic train'; district.add(train);
  install(trainBodyParts, stoneMaterial, 'Sunset line · pearl train body', train);
  install(trainWindowParts, glowMaterial, 'Sunset line · illuminated train windows', train);
  for (const station of [{ x: -235, z: -350 }, { x: 210, z: -342 }]) {
    box(batches.architecture, station.x, -6, station.z, 24, .65, 4.8, palette.stone);
    box(batches.architecture, station.x, -3.1, station.z, 25, .27, 5.3, palette.silver);
    box(batches.glow, station.x, -3.27, station.z + 2.7, 24, .1, .1, palette.warm);
    for (const xOffset of [-9, -3, 3, 9]) box(batches.architecture, station.x + xOffset, -4.5, station.z - 1, .14, 2.8, .14, palette.mauve);
    box(batches.architecture, station.x + 11, ground + 2.4, station.z + 2.5, 2.4, 4.8, 2.8, palette.glass);
  }

  // Lavender headlands frame a clear central sunset corridor rather than closing the bay.
  function hills(centerX: number, centerZ: number, width: number, depth: number, peakHeight: number) {
    const columns = 38, rows = 12;
    const positions: number[] = [], uvs: number[] = [], indices: number[] = [];
    for (let row = 0; row <= rows; row++) for (let column = 0; column <= columns; column++) {
      const u = column / columns, v = row / rows;
      const envelope = Math.sin(u * Math.PI) * Math.sin(v * Math.PI);
      const ridges = .5 + Math.sin(u * 15 + .7) * .16 + Math.sin(u * 29 + v * 2.4) * .08;
      positions.push(centerX + (u - .5) * width, -11.5 + envelope * (ridges + .35) * peakHeight, centerZ + (v - .5) * depth);
      uvs.push(u, v);
      if (column < columns && row < rows) {
        const a = row * (columns + 1) + column, b = a + columns + 1;
        indices.push(a, b, a + 1, a + 1, b, b + 1);
      }
    }
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    geometry.setIndex(indices); geometry.computeVertexNormals();
    batches.hills.push(paint(geometry, color(centerX < 0 ? '#b8a2c0' : '#b2a7c8')));
  }
  hills(-349, -751, 380, 170, 54);
  hills(335, -779, 450, 195, 48);
  hills(-423, -929, 420, 170, 53);
  hills(416, -952, 480, 200, 60);
  install(batches.earth, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .94 }), 'Outer districts · continuous land and seawall foundations');
  install(batches.facade, new THREE.MeshStandardMaterial({
    vertexColors: true, map: facadeTexture, roughness: .34, metalness: .38, emissive: '#4d3d58', emissiveIntensity: .13,
  }), 'Outer districts · layered glass buildings, terraces and skybridges');
  install(batches.architecture, stoneMaterial, 'Outer districts · pearl architecture, shell hall and transit infrastructure');
  install(batches.garden, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .9 }), 'Outer districts · roof gardens and culture quay planters');
  install(batches.glow, glowMaterial, 'Outer districts · restrained warm and cyan architectural lights');
  install(batches.windows, glowMaterial, 'Outer districts · individually lit occupied windows');
  install(batches.hills, new THREE.MeshBasicMaterial({ vertexColors: true }), 'Horizon · lavender headlands with an open sunset corridor');
  district.userData.buildingSections = buildingSections;
  district.userData.sunsetCorridor = 'No new towers at x/z ≈ 0.115; central channel stays open.';

  const dummy = new THREE.Object3D();
  function update(time: number) {
    const angle = time * .014;
    wheel.rotation.z = angle;
    for (let i = 0; i < cabinsCount; i++) {
      const a = i / cabinsCount * Math.PI * 2 + angle;
      dummy.rotation.set(0, 0, 0);
      dummy.position.set(150 + Math.cos(a) * radius, 7 + Math.sin(a) * radius - .8, -215.9);
      dummy.updateMatrix(); cabins.setMatrixAt(i, dummy.matrix);
      dummy.position.y += .17; dummy.updateMatrix(); cabinWindows.setMatrixAt(i, dummy.matrix);
    }
    cabins.instanceMatrix.needsUpdate = true; cabinWindows.instanceMatrix.needsUpdate = true;
    // Ping-pong motion avoids a visible teleport at either end of the long line.
    const t = .5 + Math.sin(time * .014 - 1.1) * .46;
    train.position.copy(railPath.getPoint(t));
    const tangent = railPath.getTangent(t);
    train.rotation.y = -Math.atan2(tangent.z, tangent.x);
  }
  update(0);
  return { update };
}
