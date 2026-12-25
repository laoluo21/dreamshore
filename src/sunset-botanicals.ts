import * as THREE from 'three';

/** Close-view, modelled foliage for the sunset lounge. No leaf photographs or billboards. */
export type SunsetPlantStyle = 'tropical' | 'monstera' | 'small';
type PlantOptions = { seed?: number; potColor?: THREE.ColorRepresentation };
type VineOptions = { seed?: number; strands?: number };

const foliage = new THREE.MeshPhysicalMaterial({
  name: 'Sunset · living leaf cuticle',
  color: '#ffffff', vertexColors: true, side: THREE.DoubleSide,
  roughness: 0.51, metalness: 0.0, clearcoat: 0.25, clearcoatRoughness: 0.44,
});
// Fine, close-view cellular variation is procedural; the principal veins are actual tubes.
foliage.onBeforeCompile = shader => {
  shader.vertexShader = 'varying vec2 botanicalUv;\n' + shader.vertexShader.replace('#include <uv_vertex>', '#include <uv_vertex>\n botanicalUv = uv;');
  shader.fragmentShader = 'varying vec2 botanicalUv;\n' + shader.fragmentShader.replace('#include <common>', `#include <common>
    float botanicalHash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
  `).replace('#include <color_fragment>', `#include <color_fragment>
    float micrograin = botanicalHash(floor(botanicalUv * vec2(430., 1100.)));
    float fineRibs = pow(.5 + .5 * cos((botanicalUv.y + abs(botanicalUv.x - .5) * .36) * 490.), 10.);
    float vein=exp(-abs(botanicalUv.x-.5)*230.);
    float margin=pow(abs(botanicalUv.x-.5)*2.,6.);
    diffuseColor.rgb *= .91 + micrograin * .075 + fineRibs * .045 + vein*.08;
    diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(1.16,1.04,.75),margin*.12);

  
  `).replace('#include <roughnessmap_fragment>',`#include <roughnessmap_fragment>\nroughnessFactor=clamp(roughnessFactor+(botanicalHash(floor(botanicalUv*200.))-.5)*.13,.32,.78);`).replace('#include <opaque_fragment>', `
    vec3 leafWorldNormal=inverseTransformDirection(normal,viewMatrix);
    float backLight=pow(max(dot(-leafWorldNormal,normalize(vec3(-30.,22.,-260.))),0.),2.);
    float lamina=1.-exp(-abs(botanicalUv.x-.5)*18.);
    outgoingLight+=diffuseColor.rgb*vec3(.95,.72,.24)*backLight*lamina*.42;
    #include <opaque_fragment>
  `);
};
foliage.customProgramCacheKey = () => 'sunset-modelled-botanical-surface-v2';
const stemMaterial = new THREE.MeshStandardMaterial({ color: '#536d28', roughness: 0.55 });
const veinMaterial = new THREE.MeshStandardMaterial({ color: '#668246', roughness: 0.57 });
const youngVeinMaterial = new THREE.MeshStandardMaterial({ color: '#7d9849', roughness: 0.58 });
const soilMaterial = new THREE.MeshStandardMaterial({ color: '#27221d', roughness: 1 });
const barkMaterial = new THREE.MeshStandardMaterial({ color: '#554134', roughness: 0.98 });
const potMaterials = new Map<string, THREE.MeshPhysicalMaterial>();
const v = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
const clamp = THREE.MathUtils.clamp;
function random(seed: number) {
  let s = seed >>> 0;
  return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
}
function mesh(g: THREE.BufferGeometry, m: THREE.Material, parent: THREE.Object3D) {
  const object = new THREE.Mesh(g, m); object.castShadow = true; object.receiveShadow = true;
  parent.add(object); return object;
}
function tube(points: THREE.Vector3[], radius: number, material: THREE.Material, parent: THREE.Object3D, detail = 13) {
  return mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points), detail, radius, 5, false), material, parent);
}

interface BladeSpec {
  length: number; width: number; kind: 'banana' | 'monstera' | 'pothos';
  seed: number; bend?: number; twist?: number; tint?: number;
  compact?: boolean;
}

/** The fenestrations and edge splits are holes in the mesh, with a curved continuous midrib. */
function blade(spec: BladeSpec) {
  const { length: L, width: W, kind, seed } = spec;
  const rng = random(seed), bend = spec.bend ?? .12, twist = spec.twist ?? .14;
  const splitOffsets = kind === 'monstera' ? [.2, .34, .49, .64, .77] : [.18,.29,.42,.57,.68,.79];
  const sideWidths = (t: number, side: number) => {
    let width = W * Math.pow(Math.max(0, Math.sin(Math.PI * t)), kind === 'banana' ? .68 : .6);
    if (kind === 'monstera') width *= 1.12 - .36 * t;
    if (kind === 'pothos') width *= 1.22 - .55 * t;
    if (kind !== 'pothos') {
      for (let k = 0; k < splitOffsets.length; k++) {
        if(kind==='banana' && (seed+k*7+(side>0?2:0))%5>1)continue;
        const at = splitOffsets[k] + (side > 0 ? .024 : -.016)+Math.sin(seed+k*4.3)*.017;
        const notch = Math.exp(-Math.pow((t - at) / (kind === 'monstera' ? .019 : .008), 2));
        width *= 1 - notch * (kind === 'monstera' ? .67 + .09 * Math.sin(k * 2) : .05 + .30 * ((k + seed) % 3) / 2);
      }
    }
    return width * (1 + .045 * Math.sin(t * 27 + side+seed));
  };
  const outline = new THREE.Shape();
  const steps = kind === 'monstera' ? 110 : kind === 'pothos' ? 24 : 88;
  outline.moveTo(0, 0);
  for (let i = 1; i <= steps; i++) { const t = i / steps; outline.lineTo(-sideWidths(t, -1), t * L); }
  for (let i = steps - 1; i >= 1; i--) { const t = i / steps; outline.lineTo(sideWidths(t, 1), t * L); }
  outline.closePath();
  if (kind === 'monstera') {
    for (const side of [-1, 1]) for (let i = 0; i < 3; i++) {
      const t = .28 + i * .155 + (side > 0 ? .028 : 0), w = sideWidths(t, side);
      const hole = new THREE.Path();
      hole.absellipse(side * w * .32, t * L, W * .045, L * .022, 0, Math.PI * 2, true, side * -.43);
      outline.holes.push(hole);
    }
  }
  const flat = new THREE.ShapeGeometry(outline, 8);
  const p = flat.getAttribute('position'), index = flat.getIndex()!;
  const coords: number[] = [], normals: number[] = [], uvs: number[] = [], colors: number[] = [];
  const leafColor = new THREE.Color().setHSL(.265 + rng() * .035, .38 + rng() * .14, spec.tint ?? (.145 + rng() * .055));
  const edgeColor = new THREE.Color('#637a30');
  const point = (x: number, y: number) => {
    const t = clamp(y / L, 0, 1), side = x / W;
    const center = Math.sin(t * Math.PI) * bend - t*t*t*t * bend * (kind==='banana'?1.65:.85);
    const cup = -side * side * Math.sin(Math.PI * t) * W * .28;
    const wrinkle = Math.sin(t * 39 + side * 3) * Math.pow(Math.abs(side), 2) * W * .025;
    return v(x * Math.cos(t * twist) + Math.sin(t * Math.PI) * L * .018, y, center + cup + x * Math.sin(t * twist) + wrinkle);
  };
  const surfaceNormal = (x: number, y: number) => {
    const epsilon = .00015;
    return point(x + epsilon, y).sub(point(x - epsilon, y))
      .cross(point(x, y + epsilon).sub(point(x, y - epsilon))).normalize();
  };
  const append = (x: number, y: number) => {
    const pt = point(x, y), normal = surfaceNormal(x, y);
    const t = clamp(y / L, 0, 1), localWidth = Math.max(.01, sideWidths(t, Math.sign(x)));
    const lateral = clamp(Math.abs(x) / localWidth, 0, 1);
    const color = leafColor.clone().lerp(edgeColor, .13 * Math.pow(lateral, 4));
    color.multiplyScalar(.88 + .14 * Math.sin(t * Math.PI) + .07 * Math.sin(t * 16 + x * 28));
    coords.push(pt.x, pt.y, pt.z); normals.push(normal.x, normal.y, normal.z);
    uvs.push(.5 + x / W * .5, t); colors.push(color.r, color.g, color.b);
  };
  // Earcut triangles are adaptively split before bending, so large blades stay smooth in silhouette.
  const tessellate = (a: THREE.Vector2, b: THREE.Vector2, c: THREE.Vector2, depth = 0) => {
    const ab = a.distanceToSquared(b), bc = b.distanceToSquared(c), ca = c.distanceToSquared(a);
    const threshold = Math.pow(L * (kind === 'pothos' ? .25 : spec.compact ? .16 : .10), 2);
    if (Math.max(ab, bc, ca) <= threshold || depth >= 9) {
      // Curving a very thin Earcut triangle can reverse it locally. Keep the
      // geometric winding consistent with the analytic leaf normals so the
      // double-sided material cannot produce little dark tips or vein notches.
      const pa = point(a.x, a.y), pb = point(b.x, b.y), pc = point(c.x, c.y);
      const normal = surfaceNormal(a.x, a.y).add(surfaceNormal(b.x, b.y)).add(surfaceNormal(c.x, c.y));
      const reversed = pb.sub(pa).cross(pc.sub(pa)).dot(normal) < 0;
      append(a.x, a.y); append(reversed ? c.x : b.x, reversed ? c.y : b.y); append(reversed ? b.x : c.x, reversed ? b.y : c.y);
      return;
    }
    if (ab >= bc && ab >= ca) { const m = a.clone().add(b).multiplyScalar(.5); tessellate(a, m, c, depth + 1); tessellate(m, b, c, depth + 1); }
    else if (bc >= ca) { const m = b.clone().add(c).multiplyScalar(.5); tessellate(a, b, m, depth + 1); tessellate(a, m, c, depth + 1); }
    else { const m = c.clone().add(a).multiplyScalar(.5); tessellate(a, b, m, depth + 1); tessellate(m, b, c, depth + 1); }
  };
  for (let i = 0; i < index.count; i += 3) {
    const vertices = [0, 1, 2].map(k => { const n = index.getX(i + k); return new THREE.Vector2(p.getX(n), p.getY(n)); });
    tessellate(vertices[0], vertices[1], vertices[2]);
  }
  flat.dispose();
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(coords, 3));
  geometry.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  geometry.computeBoundingSphere();
  const group = new THREE.Group(); group.name = `Sunset · curved ${kind} blade`;
  mesh(geometry, foliage, group);
  const principal: THREE.Vector3[] = [];
  for (let i = 0; i <= 10; i++) { const pt = point(0, i / 10 * L); pt.z += .002; principal.push(pt); }
  const vein = tube(principal, kind === 'pothos' ? .0011 : .0024, veinMaterial, group, kind === 'pothos' || spec.compact ? 9 : 16); vein.castShadow = false;
  const secondaryCount = spec.compact ? 6 : 12;
  if (kind !== 'pothos') for (let j = 1; j <= secondaryCount; j++) for (const side of [-1, 1]) {
    const t = .06 + j / secondaryCount * .804;
    const branch: THREE.Vector3[] = [];
    for (let k = 0; k <= 4; k++) {
      const u = k / 4, endT = Math.min(.985, t + u * .058);
      const pt = point(side * sideWidths(endT, side) * u * .91, endT * L); pt.z += .002;
      branch.push(pt);
    }
    const secondary = tube(branch, .0008, youngVeinMaterial, group, 5); secondary.castShadow = false;
  }
  return group;
}

function pot(group: THREE.Group, color: THREE.ColorRepresentation, rng: () => number, small = false) {
  const key = new THREE.Color(color).getHexString();
  let material = potMaterials.get(key);
  if (!material) {
    material = new THREE.MeshPhysicalMaterial({ color, roughness: .28, metalness: .035, clearcoat: .32, clearcoatRoughness: .24 });
    potMaterials.set(key, material);
  }
  const height = small ? .34 : .48, width = small ? .25 : .295;
  const profile = [[.78,0],[.83,.025],[.85,.08],[.9,.4],[.98,.89],[1,.96],[.995,.995],[.975,1.012],[.945,1.005],[.93,.974],[.92,.9],[.88,.81]].map(([r,y]) => new THREE.Vector2(r * width, y * height));
  const vessel = mesh(new THREE.LatheGeometry(profile, 48), material, group); vessel.name = 'Glazed porcelain planter · rolled lip';
  const foot = mesh(new THREE.TorusGeometry(width * .80, .009, 5, 40), material, group); foot.rotation.x = Math.PI / 2; foot.position.y = .011;
  const soil = mesh(new THREE.CircleGeometry(width * .92, 40), soilMaterial, group); soil.rotation.x = -Math.PI / 2; soil.position.y = height * .91;
  for (let i = 0; i < 27; i++) {
    const a = rng() * Math.PI * 2, r = Math.sqrt(rng()) * width * .82;
    const bark = mesh(new THREE.IcosahedronGeometry(.015 + rng() * .009, 0), barkMaterial, group);
    bark.position.set(Math.cos(a) * r, height * .92, Math.sin(a) * r); bark.scale.set(1.5, .35, 1); bark.rotation.y = a;
  }
  return height;
}

/** Base at y=0. Tropical reaches ~1.65 m, monstera ~1.35 m, small ~1.05 m. */
export function createPottedPlant(style: SunsetPlantStyle = 'tropical', options: PlantOptions = {}) {
  const seed = options.seed ?? 36, rng = random(seed), group = new THREE.Group();
  group.name = `Sunset · porcelain ${style} arrangement`;
  const small = style === 'small';
  const potHeight = pot(group, options.potColor ?? '#e5e3d8', rng, small);
  const count = style === 'tropical' ? 9 : style === 'monstera' ? 8 : 8;
  for (let i = 0; i < count; i++) {
    const a = i * 2.399963 + .23 + rng() * .58;
    const radial = v(Math.sin(a), 0, Math.cos(a));
    const tall = i >= count - 3;
    const stemY = small ? .39 + rng() * .17 : style === 'monstera' ? .55 + rng() * .25 : tall ? .94 + rng() * .11 : .68 + rng() * .19;
    const spread = small ? .105 + rng() * .06 : .10 + rng() * .22;
    const endpoint = radial.clone().multiplyScalar(spread); endpoint.y = stemY;
    const start = radial.clone().multiplyScalar(.045); start.y = potHeight * .83;
    const middle = radial.clone().multiplyScalar(spread * .30); middle.y = potHeight + (stemY - potHeight) * .62;
    tube([start, middle, endpoint], small ? .007 : .0095, stemMaterial, group, 14);
    const kind = style === 'monstera' ? 'monstera' : style === 'small' && i % 3 === 0 ? 'pothos' : 'banana';
    const leaf = blade({
      kind, length: small ? .35 + rng() * .13 : style === 'monstera' ? .45 + rng() * .35 : .48 + rng() * .51,
      width: small ? .11 + rng() * .045 : style === 'monstera' ? .27 + rng() * .05 : .15 + rng() * .055,
      seed: seed + i * 71, bend: small ? .06 : .10 + rng() * .15,
      twist: (rng() - .5) * .90, tint: .13 + rng() * .055,
      compact: small,
    });
    leaf.position.copy(endpoint);
    leaf.rotation.set(tall && style === 'tropical' ? .42 + rng() * .23 : .65 + rng() * .9, a, (rng() - .5) * .28, 'YXZ');
    group.add(leaf);
  }
  // A furled central spear breaks the radial rosette and gives the plant a growing habit.
  if (!small) {
    const spear = new THREE.Group(); group.add(spear);
    const stemTop = style === 'tropical' ? 1.19 : .97;
    tube([v(.045,potHeight*.85,-.018),v(.025,.8,-.035),v(.08,stemTop,-.06)], .011, stemMaterial, spear, 15);
    const shoot = blade({ kind:'banana', length:.34, width:.026, seed:seed+2000, bend:.028, twist:.48, tint:.21 });
    shoot.position.set(.08,stemTop,-.06); shoot.rotation.set(.17,-.5,-.16); spear.add(shoot);
  }
  return group;
}

/** Attach at the shelf front; stems meander downward along -y and leaves face out toward +z. */
export function createTrailingVine(length = 1.2, options: VineOptions = {}) {
  const group = new THREE.Group(); group.name = 'Sunset · trailing living pothos';
  const seed = options.seed ?? 472, rng = random(seed), count = options.strands ?? 3;
  for (let s = 0; s < count; s++) {
    const reach = length * (s === 0 ? 1 : .62 + rng() * .32);
    const x = (s - (count - 1) / 2) * .15;
    const pts: THREE.Vector3[] = [];
    for (let i = 0; i <= 9; i++) {
      const t = i / 9;
      pts.push(v(x + Math.sin(t * 6.5 + s * 1.6) * (.035 + t * .09), -t * reach, .04 + Math.sin(t * 4.8 + s) * .055 + t * .045));
    }
    const curve = new THREE.CatmullRomCurve3(pts);
    mesh(new THREE.TubeGeometry(curve, 35, .0045, 5, false), stemMaterial, group);
    const leaves = Math.ceil(reach * 10);
    for (let i = 0; i < leaves; i++) {
      const t = clamp(.025 + i / leaves * .94, 0, 1), point = curve.getPoint(t);
      const side = i % 2 ? -1 : 1, leafLength = .115 + rng() * .06;
      const leaf = blade({kind:'pothos', length:leafLength, width:leafLength*.43, seed:seed+s*71+i*19, bend:.023, twist:(rng()-.5)*.4,tint:.155+rng()*.06});
      leaf.position.copy(point).add(v(side*.025,-.012,.018));
      leaf.rotation.set(.24+rng()*.5, (rng()-.5)*.65, Math.PI+side*(.48+rng()*.40)); group.add(leaf);
      tube([point,point.clone().add(v(side*.014,-.008,.012)),leaf.position.clone()],.0025,veinMaterial,group,5);
    }
  }
  return group;
}
