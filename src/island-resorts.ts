import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

/** Low-rise, hand-composed tropical resorts, built in shared material batches. */
export function createIslandResorts(parent: THREE.Group): { update: (time: number) => void } {
  const resorts = new THREE.Group();
  resorts.name = 'Dreamshore · tropical island resorts and sheltered beaches';
  parent.add(resorts);
  const batches: Record<string, THREE.BufferGeometry[]> = {};
  let seed = 928313;
  const random = () => {
    seed = (Math.imul(1664525, seed) + 1013904223) | 0;
    return (seed >>> 0) / 4294967296;
  };
  const range = (a: number, b: number) => a + (b - a) * random();
  const colors = {
    pearl: 0xe8d9d1, rose: 0xd4acae, sand: 0xcdb8a0, stone: 0x9a8b99,
    wood: 0x9d787c, gold: 0xd4ad8d, glass: 0x689bb8, cyan: 0x8ce5e1,
    pink: 0xeaa3d3, violet: 0xaca0dc, green: 0x2d6860, mint: 0x638c73,
  };
  function part(geometry: THREE.BufferGeometry, color: number, batch: string) {
    // Position/normal/color only: this also lets primitive and custom geometry merge.
    const geo = geometry.index ? geometry.toNonIndexed() : geometry;
    if (geo !== geometry) geometry.dispose();
    for (const key of Object.keys(geo.attributes)) if (key !== 'position' && key !== 'normal') geo.deleteAttribute(key);
    if (!geo.getAttribute('normal')) geo.computeVertexNormals();
    const c = new THREE.Color(color), count = geo.getAttribute('position').count;
    const values = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) values.set([c.r, c.g, c.b], i * 3);
    geo.setAttribute('color', new THREE.BufferAttribute(values, 3));
    (batches[batch] ??= []).push(geo);
  }
  function box(x: number, y: number, z: number, w: number, h: number, d: number, color = colors.pearl, batch = 'architecture', rotation = 0) {
    const geometry = new THREE.BoxGeometry(w, h, d);
    geometry.rotateY(rotation); geometry.translate(x, y, z); part(geometry, color, batch);
  }
  function sphere(x: number, y: number, z: number, rx: number, ry: number, rz: number, color: number, batch: string, segments = 10) {
    const geometry = batch === 'glow' ? new THREE.OctahedronGeometry(1, 0)
      : new THREE.SphereGeometry(1, segments, batch === 'flowers' ? 3 : batch === 'rocks' ? 4 : 6);
    geometry.scale(rx, ry, rz); geometry.translate(x, y, z); part(geometry, color, batch);
  }
  function line(points: THREE.Vector3[], radius: number, color: number, batch: string, segments = 24) {
    const path = new THREE.CatmullRomCurve3(points);
    part(new THREE.TubeGeometry(path, segments, radius, 4, false), color, batch);
  }
  function post(x: number, y: number, z: number, h: number, r: number, color: number, batch = 'architecture') {
    const geometry = new THREE.CylinderGeometry(r * .8, r, h, 6);
    geometry.translate(x, y + h / 2, z); part(geometry, color, batch);
  }
  function ellipse(x: number, y: number, z: number, rx: number, rz: number, color: number, batch: string, angle = 0) {
    const geometry = new THREE.CircleGeometry(1, 48);
    geometry.scale(rx, rz, 1); geometry.rotateX(-Math.PI / 2); geometry.rotateY(angle);
    geometry.translate(x, y, z); part(geometry, color, batch);
  }
  function arcStrip(x: number, y: number, z: number, inner: number, outer: number, start: number, end: number, color: number, batch: string, zScale = 1) {
    const shape = new THREE.Shape();
    for (let i = 0; i <= 48; i++) {
      const a = start + (end - start) * i / 48;
      const px = Math.cos(a) * outer, py = Math.sin(a) * outer * zScale;
      if (!i) shape.moveTo(px, py); else shape.lineTo(px, py);
    }
    for (let i = 48; i >= 0; i--) {
      const a = start + (end - start) * i / 48;
      shape.lineTo(Math.cos(a) * inner, Math.sin(a) * inner * zScale);
    }
    shape.closePath();
    const geometry = new THREE.ShapeGeometry(shape);
    geometry.rotateX(-Math.PI / 2); geometry.translate(x, y, z); part(geometry, color, batch);
  }
  function shoreIsland(x: number, z: number, rx: number, rz: number, label: string) {
    const marker = new THREE.Group(); marker.name = label;
    marker.position.set(x, -11.3, z); marker.userData.footprint = { rx, rz };
    resorts.add(marker);
    // Three shallow overlapping shelves give the island a rounded, sandy coastline.
    sphere(x, -12.18, z, rx * 1.09, .77, rz * 1.09, colors.sand, 'beaches', 40);
    sphere(x, -11.67, z - .5, rx * .88, .49, rz * .79, 0x6a8a73, 'gardens', 36);
    ellipse(x, -11.97, z, rx * 1.16, rz * 1.16, 0x5b9eaa, 'shallows');
    arcStrip(x, -11.92, z, rx * 1.08, rx * 1.09, -.05, Math.PI + .1, 0xd5c8cf, 'foam', rz / rx);
  }
  // These occupy the sides of the foreground and leave the sunset's central channel open.
  shoreIsland(-35, -49, 12.8, 6.9, 'Cove 01 · pearl pavilion, crescent beach and lavender pool');
  shoreIsland(81, -76, 18.5, 9.3, 'Cove 02 · white crescent hotel and tropical bathing garden');
  // Pale sand crescents extend existing islands toward the viewer without a flat cut edge.
  for (const [x, z, rx, rz] of [[-61, -70.5, 24, 4.1], [46, -96.8, 19, 3.3], [154, -146.8, 31, 3.3]]) {
    sphere(x, -12.1, z, rx, .65, rz, colors.sand, 'beaches', 36);
    ellipse(x, -11.96, z + .55, rx * 1.03, rz * 1.24, 0x6a9ca5, 'shallows');
    arcStrip(x, -11.93, z, rx, rx * 1.007, 0, Math.PI, 0xe4d1cb, 'foam', rz / rx);
  }

  function pool(x: number, z: number, rx: number, rz: number, angle = 0) {
    ellipse(x, -11.13, z, rx + .6, rz + .55, colors.pearl, 'architecture', angle);
    ellipse(x, -11.07, z, rx, rz, 0x6c9fc4, 'pool water', angle);
    const rim: THREE.Vector3[] = [];
    for (let i = 0; i <= 60; i++) {
      const a = i / 60 * Math.PI * 2, px = Math.cos(a) * (rx + .1), pz = Math.sin(a) * (rz + .1);
      rim.push(new THREE.Vector3(x + px * Math.cos(angle) + pz * Math.sin(angle), -11.03, z - px * Math.sin(angle) + pz * Math.cos(angle)));
    }
    line(rim, .055, colors.cyan, 'glow', 64);
    // Three curved silver handrails on one side of the pool.
    for (const dx of [-.32, .32]) {
      line([new THREE.Vector3(x + dx, -11, z + rz + .35), new THREE.Vector3(x + dx, -10.3, z + rz + .1), new THREE.Vector3(x + dx, -10.4, z + rz - .5), new THREE.Vector3(x + dx, -11.4, z + rz - .7)], .035, colors.gold, 'metal', 10);
    }
  }
  pool(-34, -47.1, 3.8, 1.55, -.2);
  pool(81, -73, 6.8, 2.2, .08);
  pool(-68, -76.5, 5.5, 1.7, -.12);
  pool(156, -154.8, 8.2, 2.1, .1);

  function crescentHotel(x: number, z: number, radius: number, floors: number, start: number, end: number) {
    const marker = new THREE.Group(); marker.name = 'Low white crescent resort · curved balconies and amber rooms';
    marker.position.set(x, -11.15, z); resorts.add(marker);
    const base = -11.15, floorHeight = 1.72;
    for (let floor = 0; floor < floors; floor++) {
      const y = base + floor * floorHeight;
      arcStrip(x, y + .04, z, radius - 1.25, radius + 1.25, start, end, colors.pearl, 'architecture');
      arcStrip(x, y + floorHeight - .05, z, radius - 1.55, radius + 1.65, start, end, colors.pearl, 'architecture');
      const steps = Math.max(12, Math.round(radius * (end - start) / 1.25));
      for (let i = 0; i < steps; i++) {
        const a = start + (end - start) * (i + .5) / steps;
        const cx = x + Math.cos(a) * radius, cz = z - Math.sin(a) * radius;
        const rotation = Math.PI / 2 + a;
        box(cx, y + .79, cz, radius * (end - start) / steps * .96, 1.38, 1.95, i % 5 === 0 ? 0xd9b7c0 : colors.glass, 'glass', rotation);
        post(x + Math.cos(a) * (radius + 1.17), y, z - Math.sin(a) * (radius + 1.17), 1.64, .058, colors.pearl);
        box(cx, y + .73, cz, .055, 1.45, 2, colors.pearl, 'architecture', rotation);
        if (i % 3 === 0) {
          const r = radius + 1.25;
          sphere(x + Math.cos(a) * r, y + .43, z - Math.sin(a) * r, .14, .14, .14, 0xffd4a1, 'glow', 6);
        }
      }
      const balcony: THREE.Vector3[] = [];
      const warmline: THREE.Vector3[] = [];
      for (let i = 0; i <= 48; i++) {
        const a = start + (end - start) * i / 48;
        balcony.push(new THREE.Vector3(x + Math.cos(a) * (radius + 1.55), y + .85, z - Math.sin(a) * (radius + 1.55)));
        warmline.push(new THREE.Vector3(x + Math.cos(a) * (radius + 1.61), y + floorHeight - .02, z - Math.sin(a) * (radius + 1.61)));
      }
      line(balcony, .045, colors.gold, 'metal', 48); line(warmline, .035, 0xffd4a1, 'glow', 48);
    }
  }
  // Open arcs face south / toward the room and frame the quiet inner pool gardens.
  crescentHotel(81, -74, 8.5, 2, .05, Math.PI - .05);
  crescentHotel(-68, -76, 7.2, 2, .15, Math.PI - .1);
  crescentHotel(155, -155, 12, 3, .08, Math.PI - .08);

  function parasol(x: number, z: number, scale: number, tint: number, phase: number) {
    const y = -11.13, radius = 1.12 * scale, height = 1.7 * scale;
    post(x, y, z, height, .035 * scale, colors.gold, 'metal');
    const canopy = new THREE.ConeGeometry(radius, .44 * scale, 12, 1, true);
    canopy.rotateY(phase); canopy.translate(x, y + height, z); part(canopy, tint, 'textiles');
    const hem: THREE.Vector3[] = [];
    for (let i = 0; i <= 12; i++) {
      const a = phase + i / 12 * Math.PI * 2;
      hem.push(new THREE.Vector3(x + Math.cos(a) * radius, y + height - .22 * scale, z + Math.sin(a) * radius));
    }
    line(hem, .018 * scale, colors.pearl, 'architecture', 24);
    for (const side of [-1, 1]) {
      const px = x + side * .72 * scale, pz = z + .8 * scale;
      box(px, y + .19 * scale, pz, .52 * scale, .1 * scale, 1.55 * scale, colors.pearl, 'textiles', -.12);
      const back = new THREE.BoxGeometry(.52 * scale, .09 * scale, .65 * scale);
      back.rotateX(-.52); back.rotateY(-.12); back.translate(px + .04, y + .4 * scale, pz - .64 * scale);
      part(back, colors.pearl, 'textiles');
      for (const offset of [-.5, .5]) post(px, y, pz + offset * scale, .18 * scale, .045 * scale, colors.wood, 'timber');
    }
    post(x, y, z + .8 * scale, .35 * scale, .11 * scale, colors.wood, 'timber');
    const top = new THREE.CylinderGeometry(.29 * scale, .29 * scale, .05, 10);
    top.translate(x, y + .37 * scale, z + .8 * scale); part(top, colors.pearl, 'architecture');
  }
  const parasolRows = [
    { x: -41, z: -44, count: 4, dx: 3.9, s: .85 },
    { x: 70, z: -69.3, count: 6, dx: 3.8, s: .9 },
    { x: -79, z: -68.3, count: 10, dx: 4.1, s: .88 },
    { x: 32, z: -94.5, count: 8, dx: 4, s: .82 },
    { x: 136, z: -146.7, count: 10, dx: 4.1, s: .9 },
  ];
  for (const row of parasolRows) for (let i = 0; i < row.count; i++) {
    parasol(row.x + i * row.dx, row.z + Math.sin(i * .72) * .6, row.s, i % 3 === 0 ? colors.pink : i % 3 === 1 ? colors.violet : colors.pearl, i * .31);
  }

  function deck(x: number, z: number, width: number, length: number, y = -11.2) {
    box(x, y, z, width, .18, length, colors.wood, 'timber');
    // Visible plank seams, posts and inset lights make the piers read at medium range.
    for (let i = 0; i < length / .48; i++) box(x, y + .095, z - length / 2 + i * .48, width - .08, .012, .022, 0x725d6c, 'timber');
    for (const side of [-1, 1]) {
      for (let offset = -length / 2 + .3; offset < length / 2; offset += 2) {
        post(x + side * (width / 2 - .15), y - .8, z + offset, 1.27, .067, colors.wood, 'timber');
        sphere(x + side * (width / 2 - .15), y + .53, z + offset, .075, .1, .075, 0xffcba2, 'glow', 6);
      }
      line([new THREE.Vector3(x + side * (width / 2 - .15), y + .44, z - length / 2 + .3), new THREE.Vector3(x + side * (width / 2 - .15), y + .44, z + length / 2 - .3)], .028, colors.gold, 'metal', 2);
    }
  }
  deck(-43, -41.5, 1.7, 8.5);
  deck(-43, -36.8, 5.7, 2.1);
  deck(94, -66.5, 1.8, 12.2);
  deck(94, -60, 7.2, 3.1);
  deck(-77, -65.7, 1.75, 8);
  deck(163, -141.8, 1.8, 10);

  function pavilion(x: number, z: number, radius: number, greenhouse = false) {
    const base = -11.08;
    const platform = new THREE.CylinderGeometry(radius + .4, radius + .5, .18, 36);
    platform.translate(x, base, z); part(platform, colors.pearl, 'architecture');
    if (greenhouse) {
      const dome = new THREE.SphereGeometry(radius, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2);
      dome.scale(1, .85, 1); dome.translate(x, base + .2, z); part(dome, 0xa2d9df, 'dome glass');
      for (let i = 0; i < 12; i++) {
        const a = i / 12 * Math.PI * 2;
        const rib: THREE.Vector3[] = [];
        for (let j = 0; j <= 16; j++) {
          const t = j / 16 * Math.PI / 2;
          rib.push(new THREE.Vector3(x + Math.cos(a) * Math.cos(t) * radius, base + .2 + Math.sin(t) * radius * .85, z + Math.sin(a) * Math.cos(t) * radius));
        }
        line(rib, .035, colors.pearl, 'architecture', 16);
      }
      for (const phi of [.22, .47, .7]) {
        const r = Math.cos(phi * Math.PI / 2) * radius;
        arcStrip(x, base + .2 + Math.sin(phi * Math.PI / 2) * radius * .85, z, r - .025, r + .025, 0, Math.PI * 2, colors.gold, 'metal');
      }
    } else {
      for (let i = 0; i < 8; i++) {
        const a = i / 8 * Math.PI * 2;
        post(x + Math.cos(a) * radius * .82, base, z + Math.sin(a) * radius * .82, 2.4, .06, colors.pearl);
      }
      const roof = new THREE.SphereGeometry(radius + .15, 32, 8, 0, Math.PI * 2, 0, Math.PI / 2);
      roof.scale(1, .24, 1); roof.translate(x, base + 2.4, z); part(roof, colors.pearl, 'architecture');
      const rim: THREE.Vector3[] = [];
      for (let i = 0; i <= 48; i++) {
        const a = i / 48 * Math.PI * 2;
        rim.push(new THREE.Vector3(x + Math.cos(a) * (radius + .14), base + 2.42, z + Math.sin(a) * (radius + .14)));
      }
      line(rim, .045, colors.pink, 'glow', 48);
      for (const side of [-1, 1]) box(x + side * radius * .61, base + .4, z, .55, .18, radius * .8, colors.rose, 'textiles');
    }
  }
  pavilion(-40.5, -51, 2.5);
  pavilion(94, -60, 2.25);
  pavilion(111, -154, 4.4, true);
  pavilion(-89, -79, 3.1, true);

  function shrub(x: number, z: number, radius: number, flowering = false) {
    const y = -11.1;
    sphere(x, y + radius * .3, z, radius, radius * .56, radius * .7, random() > .5 ? colors.green : colors.mint, 'gardens', 9);
    if (flowering) for (let i = 0; i < 5; i++) {
      const a = range(0, Math.PI * 2), r = range(0, radius * .8);
      sphere(x + Math.cos(a) * r, y + radius * range(.55, .8), z + Math.sin(a) * r * .7, .14, .12, .13, random() > .4 ? colors.pink : 0xe3b6a2, 'flowers', 5);
    }
  }
  for (const [cx, cz, rx, rz, count] of [[-35, -49, 9, 4.4, 18], [81, -76, 15, 6.4, 28], [-61, -79, 28, 9, 23], [147, -160, 39, 9, 29], [48, -102, 22, 6, 15]]) {
    for (let i = 0; i < count; i++) {
      const a = i / count * Math.PI * 2;
      shrub(cx + Math.cos(a) * rx, cz + Math.sin(a) * rz, range(.55, 1.15), i % 2 === 0);
    }
  }
  // A little more visible foreground planting has fern-like fan leaves, not block foliage.
  function smallPalm(x: number, z: number, h: number, phase: number) {
    const y = -11.18, lean = .35;
    line([new THREE.Vector3(x, y, z), new THREE.Vector3(x + lean * .25, y + h * .5, z), new THREE.Vector3(x + lean, y + h, z)], .085, 0x8b7c78, 'timber', 7);
    const leafPositions: number[] = [];
    for (let i = 0; i < 10; i++) {
      const a = phase + i / 10 * Math.PI * 2;
      for (let j = 0; j < 7; j++) {
        const t = j / 7, u = (j + 1) / 7;
        const makePoint = (v: number, sign: number) => {
          const len = h * .47, w = Math.sin(v * Math.PI) * len * .11 * sign;
          return new THREE.Vector3(x + lean + Math.cos(a) * v * len - Math.sin(a) * w, y + h + Math.sin(v * Math.PI) * .45 - v * v * len * .28, z + Math.sin(a) * v * len + Math.cos(a) * w);
        };
        const a0 = makePoint(t, -1), a1 = makePoint(t, 1), b0 = makePoint(u, -1), b1 = makePoint(u, 1);
        leafPositions.push(...a0.toArray(), ...a1.toArray(), ...b0.toArray(), ...a1.toArray(), ...b1.toArray(), ...b0.toArray());
      }
    }
    const leaves = new THREE.BufferGeometry(); leaves.setAttribute('position', new THREE.Float32BufferAttribute(leafPositions, 3));
    part(leaves, random() > .5 ? colors.green : 0x417b6b, 'palm leaves');
  }
  for (const [x, z, h] of [[-43, -50, 4.9], [-28, -50.5, 5.6], [-30, -53, 4.2], [-44, -53, 4.2], [69, -77, 6.1], [96, -78, 5.4], [93, -72, 4.5], [73, -80.5, 5.2], [86, -82, 5.7]]) smallPalm(x, z, h, random() * 6.28);

  // Rounded tide rocks and small stepping stones break up the smooth beach silhouette.
  for (const [cx, cz, rx, rz, count] of [[-35, -49, 13, 6.7, 18], [81, -76, 19, 9.4, 21], [-61, -70.5, 25, 4.1, 14], [46, -96.8, 19.5, 3.4, 11]]) {
    for (let i = 0; i < count; i++) {
      const a = range(0, Math.PI * 2), size = range(.28, .8);
      sphere(cx + Math.cos(a) * rx, -11.99, cz + Math.sin(a) * rz, size, size * .55, size * .72, i % 3 ? colors.stone : 0xb4a3ac, 'rocks', 8);
    }
  }
  // Low path lighting follows the beachfront; there are no point lights here.
  for (const [cx, cz, length] of [[-35, -43.8, 17], [81, -68.8, 28], [-61, -67.8, 40], [46, -93.8, 32]]) {
    for (let offset = -length / 2; offset <= length / 2; offset += 2.3) {
      post(cx + offset, -11.2, cz + Math.sin(offset * .17) * .35, .4, .045, colors.gold, 'metal');
      sphere(cx + offset, -10.75, cz + Math.sin(offset * .17) * .35, .09, .13, .09, 0xffd9a1, 'glow', 6);
    }
  }

  const materialOptions: Record<string, THREE.Material> = {
    architecture: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .52, metalness: .13, side: THREE.DoubleSide }),
    beaches: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .98 }),
    gardens: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .95 }),
    flowers: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .8, emissive: 0x6d344b, emissiveIntensity: .2 }),
    'palm leaves': new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .82, side: THREE.DoubleSide }),
    timber: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .78 }),
    metal: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .38, metalness: .58, side: THREE.DoubleSide }),
    glass: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .19, metalness: .58, emissive: 0x5f3d58, emissiveIntensity: .23 }),
    'dome glass': new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .14, metalness: .28, transparent: true, opacity: .32, depthWrite: false, side: THREE.DoubleSide }),
    textiles: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .85, side: THREE.DoubleSide }),
    rocks: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .94 }),
    shallows: new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: .17, depthWrite: false }),
    foam: new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: .24, depthWrite: false, side: THREE.DoubleSide }),
    glow: new THREE.MeshBasicMaterial({ vertexColors: true }),
  };
  // Shared shader supplies subtle animated pool caustics, with no texture downloads.
  const poolTime = { value: 0 };
  materialOptions['pool water'] = new THREE.ShaderMaterial({
    uniforms: { uTime: poolTime },
    vertexShader: /* glsl */ `
      varying vec3 vWorld;
      void main() {
        vec4 world = modelMatrix * vec4(position, 1.);
        vWorld = world.xyz;
        gl_Position = projectionMatrix * viewMatrix * world;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      varying vec3 vWorld;
      void main() {
        vec2 p = vWorld.xz;
        float a = sin(p.x * 4. + sin(p.y * 2.2 + uTime * .18));
        float b = sin(p.y * 4.4 - sin(p.x * 2. + uTime * .24));
        float caustic = pow(max(0., a * b), 5.);
        float slow = .5 + .5 * sin(p.x * .7 + p.y * 1.2 + uTime * .2);
        vec3 color = mix(vec3(.19, .38, .58), vec3(.35, .25, .59), slow);
        color += caustic * vec3(.21, .37, .34);
        gl_FragColor = vec4(color, 1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `,
  });
  for (const [name, geometries] of Object.entries(batches)) {
    const geometry = mergeGeometries(geometries, false);
    if (geometry) {
      const mesh = new THREE.Mesh(geometry, materialOptions[name]);
      mesh.name = `Island resorts · ${name}`; mesh.receiveShadow = name !== 'glow';
      if (materialOptions[name].transparent) mesh.renderOrder = 5;
      resorts.add(mesh);
    }
    geometries.forEach(geometry => geometry.dispose());
  }
  const foamMaterial = materialOptions.foam as THREE.MeshBasicMaterial;
  return {
    update(time: number) {
      poolTime.value = time;
      foamMaterial.opacity = .19 + Math.sin(time * .38) * .055;
    },
  };
}
