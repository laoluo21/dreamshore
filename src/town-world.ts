import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import type { TownMaterials } from './town-materials.ts';
import type { TownStage } from './town-stage.ts';
import { TOWN_WATER_LAYER } from './town-stage.ts';
import {
  PARK_POND,
  PAVILION_DECK,
  RAIL_Z,
  ROUNDABOUT,
  WATER_Y,
  type CrossingState,
} from './town-plan.ts';

export interface TownWorldController {
  crossingSignalBox: THREE.Vector3;
  parkBenchSeat: { position: THREE.Vector3; yaw: number; pitch: number; keepsakePosition: THREE.Vector3 };
  update(time: number, crossing: CrossingState, nightFactor: number): void;
  dispose(): void;
}

/** Shared helper enabling planar water reflection visibility on tall landmarks & trees. */
export function reflectInWater(obj: THREE.Object3D) {
  obj.traverse(child => child.layers.enable(TOWN_WATER_LAYER));
}

function createWaterMaterial(stage: TownStage): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    uniforms: {
      uMirror: stage.mirrorMap,
      uMirrorOn: stage.mirrorOn,
      uTime: stage.skyUniforms.uTime,
      uSunDir: stage.skyUniforms.uSunDir,
      uSkyZenith: stage.skyUniforms.uZenith,
      uSkyHorizon: stage.skyUniforms.uHorizon,
      uNight: { value: 0 },
    },
    vertexShader: `
      varying vec3 vWorld;
      varying vec4 vClip;
      void main(){
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWorld = wp.xyz;
        vClip = projectionMatrix * viewMatrix * wp;
        gl_Position = vClip;
      }`,
    fragmentShader: `
      uniform sampler2D uMirror;
      uniform float uMirrorOn, uTime, uNight;
      uniform vec3 uSunDir, uSkyZenith, uSkyHorizon;
      varying vec3 vWorld;
      varying vec4 vClip;

      float wave(vec2 p, float t){
        float w = sin(p.x * 2.6 + t * 2.1) * cos(p.y * 2.3 - t * 1.7) * 0.5;
        w += sin((p.x * 1.4 - p.y * 2.9) + t * 3.1) * 0.35;
        w += sin((p.x * 4.8 + p.y * 4.2) - t * 3.8) * 0.15;
        return w;
      }

      void main(){
        vec2 p = vWorld.xz;
        float e = 0.08;
        float h0 = wave(p, uTime);
        float hx = wave(p + vec2(e, 0.0), uTime);
        float hz = wave(p + vec2(0.0, e), uTime);
        vec3 N = normalize(vec3((h0 - hx) * 0.24, 1.0, (h0 - hz) * 0.24));

        vec3 V = normalize(cameraPosition - vWorld);
        float NoV = max(dot(N, V), 0.02);
        float fresnel = clamp(0.14 + 0.86 * pow(1.0 - NoV, 3.8), 0.0, 1.0);

        // Screen-space mirrored UV (mirror camera matches main camera projection with inverted Y)
        vec2 ndc = vClip.xy / max(vClip.w, 0.0001) * 0.5 + 0.5;
        vec2 reflUv = clamp(vec2(ndc.x, 1.0 - ndc.y) + N.xz * 0.032, vec2(0.004), vec2(0.996));
        vec3 fallbackSky = mix(uSkyHorizon, uSkyZenith, 0.45);
        vec3 refl = uMirrorOn > 0.5 ? texture2D(uMirror, reflUv).rgb : fallbackSky;

        // Luminous Frutiger emerald-turquoise water body in daytime, deep teal at night
        vec3 deepCol = mix(vec3(0.06, 0.42, 0.48), vec3(0.02, 0.10, 0.18), uNight);
        vec3 shallowCol = mix(vec3(0.14, 0.64, 0.66), vec3(0.05, 0.18, 0.26), uNight);
        float rippleTint = 0.5 + 0.5 * sin(h0 * 4.0);
        vec3 waterCol = mix(deepCol, shallowCol, rippleTint * 0.45);

        vec3 col = mix(waterCol, refl * mix(1.04, 0.92, uNight), clamp(fresnel * 0.86 + 0.18, 0.0, 0.94));

        // Blazing summer sunlit diamond glints (波光粼粼)
        vec3 L = normalize(uSunDir);
        vec3 H = normalize(L + V);
        float specTight = pow(max(dot(N, H), 0.0), 180.0);
        float specBroad = pow(max(dot(N, H), 0.0), 28.0);
        vec3 sunSpark = mix(vec3(2.8, 2.6, 2.2), vec3(1.1, 1.35, 1.9), uNight);
        col += sunSpark * (specTight * 2.2 + specBroad * 0.22);

        gl_FragColor = vec4(col, 1.0);
      }`,
  });
}

/**
 * Builds the living ground plane, roads, railway level crossing & express train,
 * Century Roundabout chrome sculpture & fountain, Breeze Corner Park & lotus pond,
 * wind-swaying summer trees, perimeter 2000s flats with solar heaters, and distant hills.
 */
export function buildTownWorld(scene: THREE.Scene, mats: TownMaterials, stage: TownStage): TownWorldController {
  const root = new THREE.Group();
  root.name = '千禧十字镇 · 地面铁道与公园';
  scene.add(root);

  const extraGeos: THREE.BufferGeometry[] = [];
  const extraMats: THREE.Material[] = [];

  const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    extraGeos.push(g);
    return g;
  };
  const trackMat = <T extends THREE.Material>(m: T): T => {
    extraMats.push(m);
    return m;
  };

  function box(
    w: number,
    h: number,
    d: number,
    x: number,
    y: number,
    z: number,
    mat: THREE.Material,
    parent: THREE.Object3D = root,
    cast = false,
  ) {
    const m = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(w, h, d)), mat);
    m.position.set(x, y, z);
    m.castShadow = cast;
    m.receiveShadow = true;
    parent.add(m);
    return m;
  }

  // ==================== 1. BASE GROUND, AVENUES & ROUNDABOUT ROAD ====================
  // Far meadow / valley base
  box(420, 0.3, 420, 0, -0.35, -36, mats.grass);

  // Single unified sun-bleached asphalt roadbed (surface y = 0.01) — zero overlapping meshes, zero Z-fighting!
  const roadY = 0.01;
  box(156, 0.24, 112, 0, roadY - 0.12, -36, mats.asphalt);

  // Raised sidewalks (surface y = 0.14) extruded around ONE clean simple non-self-intersecting
  // crossroads + roundabout + railway-corridor polygon (zero touching holes -> flawless triangulation!).
  // Rotating XY shape by -PI/2 around X maps shape (sx, sy) -> world (sx, 0, -sy), so wz in [-90, +18] is sy in [-18, +90].
  const sidewalkShape = new THREE.Shape();
  sidewalkShape.moveTo(-78, -18);
  sidewalkShape.lineTo(78, -18);
  sidewalkShape.lineTo(78, 90);
  sidewalkShape.lineTo(-78, 90);
  sidewalkShape.closePath();

  const roadCut = new THREE.Path();
  const rR = ROUNDABOUT.roadOuterR;
  const cx = ROUNDABOUT.x;
  const cz = ROUNDABOUT.z;
  const halfNS = 6.3;
  const halfWE = 5.65;
  const toShape = (wx: number, wz: number): [number, number] => [wx, -wz];
  const arcPts = (aStart: number, aEnd: number, steps = 12) => {
    const pts: [number, number][] = [];
    for (let i = 0; i <= steps; i++) {
      const a = THREE.MathUtils.lerp(aStart, aEnd, i / steps);
      pts.push(toShape(cx + Math.cos(a) * rR, cz + Math.sin(a) * rR));
    }
    return pts;
  };
  const angNS = Math.asin(halfNS / rR);
  const angWE = Math.asin(halfWE / rR);
  const outline: [number, number][] = [
    toShape(-halfNS, 14),
    // West railway track corridor branches cleanly off the South avenue
    toShape(-halfNS, RAIL_Z + 3.1),
    toShape(-76, RAIL_Z + 3.1),
    toShape(-76, RAIL_Z - 3.1),
    toShape(-halfNS, RAIL_Z - 3.1),
    toShape(-halfNS, cz + Math.cos(angNS) * rR),
    ...arcPts(Math.PI / 2 + angNS, Math.PI - angWE),
    toShape(-66, cz + halfWE),
    toShape(-66, cz - halfWE),
    ...arcPts(Math.PI + angWE, Math.PI * 1.5 - angNS),
    toShape(-halfNS, -56),
    toShape(halfNS, -56),
    ...arcPts(-Math.PI / 2 + angNS, -angWE),
    toShape(66, cz - halfWE),
    toShape(66, cz + halfWE),
    ...arcPts(angWE, Math.PI / 2 - angNS),
    // East railway track corridor branches cleanly off the South avenue
    toShape(halfNS, RAIL_Z - 3.1),
    toShape(76, RAIL_Z - 3.1),
    toShape(76, RAIL_Z + 3.1),
    toShape(halfNS, RAIL_Z + 3.1),
    toShape(halfNS, 14),
  ];
  roadCut.moveTo(outline[0][0], outline[0][1]);
  for (let i = 1; i < outline.length; i++) roadCut.lineTo(outline[i][0], outline[i][1]);
  roadCut.closePath();
  sidewalkShape.holes.push(roadCut);

  const sidewalkGeo = trackGeo(new THREE.ExtrudeGeometry(sidewalkShape, { depth: 0.14, bevelEnabled: false }));
  sidewalkGeo.rotateX(-Math.PI / 2);
  // Normalize UVs to world metres so paver tiles scale identically to before
  const swPos = sidewalkGeo.attributes.position;
  const swUv = sidewalkGeo.attributes.uv;
  for (let i = 0; i < swPos.count; i++) {
    swUv.setXY(i, swPos.getX(i) * 0.085, swPos.getZ(i) * 0.085);
  }
  const sidewalkMesh = new THREE.Mesh(sidewalkGeo, mats.sidewalk);
  sidewalkMesh.position.y = 0.002;
  sidewalkMesh.receiveShadow = true;
  root.add(sidewalkMesh);

  // Crisp stone curbstones lining only the 4 roundabout corner quadrants (leaving all 4 avenues flush & clear!)
  for (const [aStart, aEnd] of [
    [Math.PI / 2 + angNS, Math.PI - angWE],
    [Math.PI + angWE, Math.PI * 1.5 - angNS],
    [-Math.PI / 2 + angNS, -angWE],
    [angWE, Math.PI / 2 - angNS],
  ] as const) {
    const pts = Array.from({ length: 13 }, (_, i) => {
      const a = THREE.MathUtils.lerp(aStart, aEnd, i / 12);
      return new THREE.Vector3(cx + Math.cos(a) * (rR + 0.08), 0.11, cz + Math.sin(a) * (rR + 0.08));
    });
    const curbArc = new THREE.Mesh(trackGeo(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 14, 0.10, 6, false)), mats.curb);
    curbArc.receiveShadow = true;
    root.add(curbArc);
  }

  // Crisp road paint markings (zebra crosswalks, double-yellow lines, roundabout lane ring)
  const paintWhite = trackMat(new THREE.MeshStandardMaterial({ color: '#f3f5f0', roughness: 0.58 }));
  const paintYellow = trackMat(new THREE.MeshStandardMaterial({ color: '#f4c43f', roughness: 0.52 }));

  const stripe = (w: number, d: number, x: number, z: number, mat = paintWhite) => {
    const m = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(w, d).rotateX(-Math.PI / 2)), mat);
    m.position.set(x, 0.028, z);
    m.receiveShadow = true;
    root.add(m);
  };

  // South & North avenue double yellow centerlines
  for (const dx of [-0.15, 0.15]) {
    stripe(0.11, 10.2, dx, 0.4, paintYellow);
    stripe(0.11, 6.8, dx, -16.2, paintYellow);
    stripe(0.11, 4.6, dx, -53.6, paintYellow);
  }
  // West & East avenue double yellow centerlines
  for (const dz of [-0.15, 0.15]) {
    stripe(42, 0.11, -39.5, ROUNDABOUT.z + dz, paintYellow);
    stripe(42, 0.11, 39.5, ROUNDABOUT.z + dz, paintYellow);
  }
  // Zebra crossings on all 4 arms entering the roundabout
  for (let i = -4; i <= 4; i++) {
    stripe(0.54, 3.0, i * 1.15, -19.8);
    stripe(0.54, 3.0, i * 1.15, -52.2);
    stripe(3.0, 0.54, -16.8, ROUNDABOUT.z + i * 1.1);
    stripe(3.0, 0.54, 16.8, ROUNDABOUT.z + i * 1.1);
  }
  // Roundabout dashed guide circle
  for (let i = 0; i < 36; i++) {
    const a = (i / 36) * Math.PI * 2;
    const dash = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(0.18, 1.38).rotateX(-Math.PI / 2)), paintWhite);
    dash.position.set(Math.sin(a) * 11.4, 0.028, ROUNDABOUT.z + Math.cos(a) * 11.4);
    dash.rotation.y = a;
    root.add(dash);
  }
  // Railway warning yellow stop lines on road
  stripe(11.6, 0.36, 0, RAIL_Z + 3.5, paintYellow);
  stripe(11.6, 0.36, 0, RAIL_Z - 3.5, paintYellow);

  // ==================== 2. CENTURY ROUNDABOUT FOUNTAIN & CHROME SCULPTURE ====================
  const plaza = new THREE.Group();
  plaza.position.set(ROUNDABOUT.x, 0, ROUNDABOUT.z);
  root.add(plaza);

  // Hollow annular granite outer curb & green flowerbed collar (leaves center pool completely open for mirrored water!)
  const ringShape = new THREE.Shape();
  ringShape.absarc(0, 0, 7.62, 0, Math.PI * 2, false);
  const ringHole = new THREE.Path();
  ringHole.absarc(0, 0, 5.58, 0, Math.PI * 2, true);
  ringShape.holes.push(ringHole);
  const outerRimGeo = trackGeo(new THREE.ExtrudeGeometry(ringShape, { depth: 0.44, bevelEnabled: true, bevelSize: 0.04, bevelThickness: 0.04, curveSegments: 56 }));
  outerRimGeo.rotateX(-Math.PI / 2);
  const outerRim = new THREE.Mesh(outerRimGeo, mats.curb);
  outerRim.castShadow = outerRim.receiveShadow = true;
  plaza.add(outerRim);

  // Inner blue-mosaic fountain coping wall (hollow ring r=5.42..5.88, height 0.56 so water at WATER_Y=0.24 gleams inside!)
  const copingShape = new THREE.Shape();
  copingShape.absarc(0, 0, 5.88, 0, Math.PI * 2, false);
  const copingHole = new THREE.Path();
  copingHole.absarc(0, 0, 5.42, 0, Math.PI * 2, true);
  copingShape.holes.push(copingHole);
  const copingGeo = trackGeo(new THREE.ExtrudeGeometry(copingShape, { depth: 0.54, bevelEnabled: true, bevelSize: 0.03, bevelThickness: 0.03, curveSegments: 56 }));
  copingGeo.rotateX(-Math.PI / 2);
  const basinWall = new THREE.Mesh(copingGeo, mats.mintTile);
  basinWall.castShadow = basinWall.receiveShadow = true;
  plaza.add(basinWall);

  // Recessed mosaic pool floor BELOW WATER_Y
  const poolFloor = new THREE.Mesh(trackGeo(new THREE.CircleGeometry(5.5, 48).rotateX(-Math.PI / 2)), mats.mintTile);
  poolFloor.position.y = 0.04;
  plaza.add(poolFloor);

  // Planted flowerbed ring between outerRim (7.55) and basinWall (5.85)
  const hedgeRing = new THREE.Mesh(
    trackGeo(new THREE.TorusGeometry(6.72, 0.68, 10, 48)),
    trackMat(new THREE.MeshStandardMaterial({ color: '#3b8c42', roughness: 0.85 })),
  );
  hedgeRing.rotation.x = Math.PI / 2;
  hedgeRing.scale.set(1, 1, 0.68);
  hedgeRing.position.y = 0.48;
  hedgeRing.castShadow = hedgeRing.receiveShadow = true;
  plaza.add(hedgeRing);

  // Bright summer red & gold salvia flower accents around the roundabout collar
  const flowerMatRed = trackMat(new THREE.MeshStandardMaterial({ color: '#e84955', roughness: 0.72 }));
  const flowerMatGold = trackMat(new THREE.MeshStandardMaterial({ color: '#ffcb47', roughness: 0.72 }));
  for (let i = 0; i < 32; i++) {
    const a = (i / 32) * Math.PI * 2;
    const f = new THREE.Mesh(trackGeo(new THREE.DodecahedronGeometry(0.24, 0)), i % 2 === 0 ? flowerMatRed : flowerMatGold);
    f.position.set(Math.cos(a) * 6.72, 0.74, Math.sin(a) * 6.72);
    f.scale.set(1.2, 0.65, 1.2);
    plaza.add(f);
  }

  // Planar-reflected water surface inside roundabout fountain (y = WATER_Y)
  const waterMat = trackMat(createWaterMaterial(stage));
  const fountainWater = new THREE.Mesh(trackGeo(new THREE.CircleGeometry(5.52, 56).rotateX(-Math.PI / 2)), waterMat);
  fountainWater.position.y = WATER_Y;
  plaza.add(fountainWater);

  // Iconic 2000s Chinese County Town Sculpture: 「腾飞 · 2000」 Mirror Stainless Steel Ribbon & Orbiting Spheres!
  const sculpture = new THREE.Group();
  plaza.add(sculpture);
  const plinth = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(1.75, 2.25, 1.45, 32)), mats.whiteMosaic);
  plinth.position.y = 0.72;
  plinth.castShadow = plinth.receiveShadow = true;
  sculpture.add(plinth);
  const plinthRing = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(1.88, 0.12, 12, 36).rotateX(Math.PI / 2)), mats.chrome);
  plinthRing.position.y = 1.44;
  sculpture.add(plinthRing);

  // Three soaring stainless-steel S-ribbons spiraling skyward to y = 11.2m
  for (let i = 0; i < 3; i++) {
    const baseAngle = (i / 3) * Math.PI * 2;
    const pts: THREE.Vector3[] = [];
    for (let k = 0; k <= 16; k++) {
      const t = k / 16;
      const a = baseAngle + t * Math.PI * 1.45;
      const r = THREE.MathUtils.lerp(1.45, 0.25, t) + Math.sin(t * Math.PI) * 1.35;
      pts.push(new THREE.Vector3(Math.cos(a) * r, 1.4 + t * 9.2, Math.sin(a) * r));
    }
    const curve = new THREE.CatmullRomCurve3(pts);
    const tube = new THREE.Mesh(trackGeo(new THREE.TubeGeometry(curve, 36, 0.22, 12, false)), mats.chrome);
    tube.castShadow = true;
    sculpture.add(tube);
  }
  // Iconic mirrored central orb + tilted orbital millennium ring + crimson sail accent
  const mainOrb = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(1.18, 32, 24)), mats.chrome);
  mainOrb.position.set(0, 7.6, 0);
  mainOrb.castShadow = true;
  sculpture.add(mainOrb);

  const orbitRing = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(2.85, 0.13, 14, 56)), mats.chrome);
  orbitRing.position.set(0, 7.4, 0);
  orbitRing.rotation.set(0.58, 0.35, -0.42);
  orbitRing.castShadow = true;
  sculpture.add(orbitRing);

  const orbitRing2 = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(2.15, 0.085, 12, 48)), mats.redSteel);
  orbitRing2.position.set(0, 7.4, 0);
  orbitRing2.rotation.set(-0.62, -0.4, 0.55);
  sculpture.add(orbitRing2);

  // Small orbiting chrome pearl
  const miniOrb = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.42, 20, 16)), mats.chrome);
  miniOrb.position.set(2.3, 8.7, 0.9);
  sculpture.add(miniOrb);

  // Animated sparkling fountain water arcs (12 jets around basin)
  const jetMat = trackMat(
    new THREE.MeshBasicMaterial({
      color: '#e8fbff',
      transparent: true,
      opacity: 0.62,
      depthWrite: false,
    }),
  );
  const jetMeshes: THREE.Mesh[] = [];
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    const pts = Array.from({ length: 10 }, (_, k) => {
      const t = k / 9;
      const r = THREE.MathUtils.lerp(4.65, 2.25, t);
      const y = WATER_Y + Math.sin(t * Math.PI) * 2.15;
      return new THREE.Vector3(Math.cos(a) * r, y, Math.sin(a) * r);
    });
    const m = new THREE.Mesh(trackGeo(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 14, 0.042, 6, false)), jetMat);
    plaza.add(m);
    jetMeshes.push(m);
  }
  reflectInWater(sculpture);

  // Four classic 2000s 5-globe white high-mast streetlamps ringing the roundabout island
  const streetLights: THREE.PointLight[] = [];
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
    const lx = Math.cos(a) * 6.55;
    const lz = Math.sin(a) * 6.55;
    const pole = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.08, 0.13, 6.2, 10)), mats.curb);
    pole.position.set(lx, 3.1, lz);
    pole.castShadow = true;
    plaza.add(pole);
    for (let g = 0; g < 5; g++) {
      const ga = (g / 5) * Math.PI * 2;
      const dx = g === 0 ? 0 : Math.cos(ga) * 0.45;
      const dz = g === 0 ? 0 : Math.sin(ga) * 0.45;
      const dy = g === 0 ? 6.45 : 6.15;
      const globe = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.21, 12, 10)), mats.lampGlow);
      globe.position.set(lx + dx, dy, lz + dz);
      plaza.add(globe);
    }
    if (i < 2) {
      const pt = new THREE.PointLight('#ffce82', 0, 34, 1.5);
      pt.position.set(ROUNDABOUT.x + lx, 6.2, ROUNDABOUT.z + lz);
      root.add(pt);
      streetLights.push(pt);
    }
  }
  reflectInWater(plaza);

  // ==================== 3. LIVE RAILWAY LEVEL CROSSING & EXPRESS TRAIN ====================
  const railway = new THREE.Group();
  railway.name = '铁道平交道口';
  root.add(railway);

  // Crushed-stone ballast strip stretching E-W across the entire valley
  box(320, 0.14, 6.0, 0, 0.01, RAIL_Z, mats.ballast, railway);
  // Smooth concrete crossing deck where the main road intersects the tracks
  box(13.2, 0.14, 5.2, 0, 0.02, RAIL_Z, mats.concrete, railway);

  // Instanced timber sleepers (every 0.85m along 240m)
  const sleeperGeo = trackGeo(new THREE.BoxGeometry(0.24, 0.12, 2.35));
  const sleeperMat = trackMat(new THREE.MeshStandardMaterial({ color: '#5c4b3c', roughness: 0.9 }));
  const sleeperCount = 260;
  const sleepers = new THREE.InstancedMesh(sleeperGeo, sleeperMat, sleeperCount);
  const dummy = new THREE.Object3D();
  let si = 0;
  for (let x = -112; x <= 112 && si < sleeperCount; x += 0.86) {
    if (Math.abs(x) < 6.4) continue;
    dummy.position.set(x, 0.04, RAIL_Z);
    dummy.rotation.set(0, 0, 0);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    sleepers.setMatrixAt(si++, dummy.matrix);
  }
  sleepers.count = si;
  sleepers.receiveShadow = true;
  railway.add(sleepers);

  // Twin gleaming steel rails (gauge ~1.45m)
  for (const dz of [-0.74, 0.74]) {
    box(320, 0.11, 0.095, 0, 0.115, RAIL_Z + dz, mats.railSteel, railway);
  }

  // Railway Crossing Guard Booth (铁道道口值班室) on West side (x=-10.7, z=-5.4)
  const booth = new THREE.Group();
  booth.position.set(-10.7, 0.14, -5.4);
  railway.add(booth);
  box(3.4, 2.75, 2.8, 0, 1.38, 0, mats.creamMosaic, booth, true);
  // Classic yellow-and-black hazard dado stripe around booth base
  box(3.48, 0.56, 2.88, 0, 0.28, 0, paintYellow, booth);
  box(3.85, 0.22, 3.25, 0, 2.82, 0, mats.paintedSteel, booth, true);
  // Corner observation window facing crossing
  box(1.9, 1.1, 0.08, 0.3, 1.65, -1.41, mats.windowCool, booth);
  box(0.08, 1.1, 1.5, 1.71, 1.65, -0.2, mats.windowCool, booth);
  // Red enamel safety slogan plaque
  const boothSign = mats.signMaterial({
    title: '一停二看三通过',
    subtitle: '铁道平交道口 · 注意列车',
    bg: '#c9332b',
    fg: '#fff6d6',
    border: '#ffd86b',
    glow: true,
  });
  const plaque = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(3.2, 0.72)), boothSign);
  plaque.position.set(0, 3.28, 1.42);
  booth.add(plaque);
  const plaqueN = plaque.clone();
  plaqueN.position.set(0, 3.28, -1.42);
  plaqueN.rotation.y = Math.PI;
  booth.add(plaqueN);

  // Interactive crossing signal box right beside the booth (press E to summon the express train early!)
  const signalBoxPos = new THREE.Vector3(-8.5, 1.2, -5.2);
  box(0.55, 1.45, 0.42, signalBoxPos.x, 0.86, signalBoxPos.z, mats.paintedSteel, railway, true);
  const bellCap = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.16, 0.18, 0.1, 16)), mats.chrome);
  bellCap.position.set(signalBoxPos.x, 1.66, signalBoxPos.z);
  railway.add(bellCap);

  // Four Mechanical Red-White Striped Level Crossing Barrier Arms + Alternating Flashing Red Lamps
  const barrierArms: { pivot: THREE.Group; side: number }[] = [];
  const warningLamps: THREE.MeshStandardMaterial[] = [];

  for (const [bx, bz, side] of [
    [-6.65, RAIL_Z + 3.0, 1],
    [6.65, RAIL_Z + 3.0, -1],
    [-6.65, RAIL_Z - 3.0, 1],
    [6.65, RAIL_Z - 3.0, -1],
  ] as const) {
    const post = new THREE.Group();
    post.position.set(bx, 0.14, bz);
    railway.add(post);
    // Yellow-black pedestal & signal mast
    box(0.46, 1.15, 0.46, 0, 0.58, 0, paintYellow, post, true);
    const mast = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.065, 0.08, 3.6, 10)), mats.curb);
    mast.position.set(0, 1.8, -side * 0.25);
    mast.castShadow = true;
    post.add(mast);

    // Classic St. Andrew's X railway cross sign
    for (const ang of [0.68, -0.68]) {
      const bar = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.15, 0.14, 0.04)), mats.redSteel);
      bar.position.set(0, 3.22, -side * 0.16);
      bar.rotation.z = ang;
      post.add(bar);
    }

    // Twin alternating warning red lamps
    for (const dx of [-0.28, 0.28]) {
      const lMat = trackMat(
        new THREE.MeshStandardMaterial({
          color: '#521414',
          emissive: '#ff1f1f',
          emissiveIntensity: 0.05,
          roughness: 0.25,
        }),
      );
      warningLamps.push(lMat);
      const housing = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.14, 0.14, 0.16, 14).rotateX(Math.PI / 2)), mats.darkIron);
      housing.position.set(dx, 2.55, -side * 0.16);
      post.add(housing);
      const bulb = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.105, 12, 10)), lMat);
      bulb.position.set(dx, 2.55, -side * 0.10);
      post.add(bulb);
    }

    // Pivoting red-and-white striped barrier arm (length 6.3m so twin gates meet cleanly across the road!)
    const pivot = new THREE.Group();
    pivot.position.set(0, 1.05, 0);
    post.add(pivot);
    const armLen = 6.2;
    const segs = 10;
    for (let s = 0; s < segs; s++) {
      const seg = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(armLen / segs, 0.11, 0.075)),
        s % 2 === 0 ? mats.redSteel : paintWhite,
      );
      seg.position.set(side * ((s + 0.5) * (armLen / segs)), 0, 0);
      seg.castShadow = true;
      pivot.add(seg);
    }
    // Cast-iron counterweight on opposite side of hinge
    const weight = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.55, 0.34, 0.24)), mats.darkIron);
    weight.position.set(-side * 0.72, 0, 0);
    pivot.add(weight);
    barrierArms.push({ pivot, side });
  }

  // ---- Detailed 2000s Chinese Express Train (DF4B Locomotive + 5 Classic 25G/22B Coaches) ----
  const train = new THREE.Group();
  train.name = '千禧特快列车';
  train.position.set(-220, 0.15, RAIL_Z);
  railway.add(train);

  const locoGreen = trackMat(new THREE.MeshStandardMaterial({ color: '#1b6d54', roughness: 0.38, metalness: 0.18 }));
  const locoCream = trackMat(new THREE.MeshStandardMaterial({ color: '#f2ead2', roughness: 0.42, metalness: 0.1 }));
  const locoOrange = trackMat(new THREE.MeshStandardMaterial({ color: '#e6632d', roughness: 0.36, metalness: 0.14 }));
  const roofGray = trackMat(new THREE.MeshStandardMaterial({ color: '#8f989e', roughness: 0.65, metalness: 0.22 }));
  const coachWindow = mats.trackEmissive(
    trackMat(new THREE.MeshStandardMaterial({ color: '#274659', emissive: '#ffdf9e', roughness: 0.15, metalness: 0.4 })),
    0.15,
    1.6,
  );
  const headlightMat = trackMat(new THREE.MeshBasicMaterial({ color: '#fff8d4' }));
  const taillightMat = trackMat(new THREE.MeshBasicMaterial({ color: '#ff3636' }));

  // Locomotive at front (+X end of train, x = +38 in train-local coords)
  const loco = new THREE.Group();
  loco.position.set(38, 0, 0);
  train.add(loco);
  const locoBody = new THREE.Mesh(trackGeo(new RoundedBoxGeometry(16.4, 3.25, 3.05, 3, 0.18)), locoGreen);
  locoBody.position.y = 2.45;
  locoBody.castShadow = true;
  loco.add(locoBody);
  // Iconic cream upper cab band & vibrant orange nose stripe
  box(16.52, 0.72, 3.1, 0, 2.75, 0, locoCream, loco);
  box(16.56, 0.34, 3.12, 0, 1.52, 0, locoOrange, loco);
  box(15.6, 0.36, 2.6, 0, 4.18, 0, roofGray, loco);
  // Front & side cab glass + blazing twin headlights
  box(0.08, 0.92, 2.2, 8.22, 2.9, 0, coachWindow, loco);
  for (const dz of [-0.72, 0.72]) {
    const hl = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.18, 0.18, 0.12, 12).rotateZ(Math.PI / 2)), headlightMat);
    hl.position.set(8.22, 1.72, dz);
    loco.add(hl);
  }
  const topHl = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.22, 0.22, 0.14, 14).rotateZ(Math.PI / 2)), headlightMat);
  topHl.position.set(8.22, 3.72, 0);
  loco.add(topHl);
  // Underframe & bogies
  box(15.8, 0.65, 2.6, 0, 0.72, 0, mats.darkIron, loco);

  // 5 Passenger Coaches trailing behind the locomotive
  for (let c = 0; c < 5; c++) {
    const coach = new THREE.Group();
    coach.position.set(20.6 - c * 16.4, 0, 0);
    train.add(coach);
    const body = new THREE.Mesh(trackGeo(new RoundedBoxGeometry(15.7, 3.15, 2.98, 2, 0.14)), locoGreen);
    body.position.y = 2.38;
    body.castShadow = true;
    coach.add(body);
    // Classic yellow stripe below windows
    box(15.76, 0.24, 3.02, 0, 1.72, 0, paintYellow, coach);
    box(15.76, 0.18, 3.02, 0, 3.45, 0, locoCream, coach);
    // Roof + twin air-conditioning pods
    box(15.2, 0.28, 2.55, 0, 4.04, 0, roofGray, coach);
    for (const dx of [-4.2, 4.2]) box(2.4, 0.32, 1.7, dx, 4.24, 0, locoCream, coach);
    // 9 passenger windows along both flanks
    for (let w = -4; w <= 4; w++) {
      box(1.12, 0.92, 3.03, w * 1.52, 2.58, 0, coachWindow, coach);
    }
    // Bogies & coupler bellows
    box(14.8, 0.55, 2.4, 0, 0.66, 0, mats.darkIron, coach);
    box(0.75, 2.5, 2.1, 8.2, 2.35, 0, mats.darkIron, coach);
    if (c === 4) {
      for (const dz of [-0.75, 0.75]) {
        const tl = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.14, 10, 8)), taillightMat);
        tl.position.set(-7.88, 1.75, dz);
        coach.add(tl);
      }
    }
  }
  reflectInWater(train);

  // ==================== 4. BREEZE CORNER PARK, LOTUS POND, BRIDGE & PAVILION ====================
  const park = new THREE.Group();
  park.name = '清风街角公园';
  root.add(park);

  // Lush grass lawn framing the southeast park quadrant (x=17..58, z=-28..-3)
  box(40, 0.16, 25, 37.5, 0.08, -15.5, mats.grass, park);

  // Park Lotus Pond (PARK_POND: x=22..49, z=-23..-8.5)
  const pw = PARK_POND.x1 - PARK_POND.x0;
  const pd = PARK_POND.z1 - PARK_POND.z0;
  const pcx = (PARK_POND.x0 + PARK_POND.x1) / 2;
  const pcz = (PARK_POND.z0 + PARK_POND.z1) / 2;

  // Stone pond border rim
  box(pw + 0.9, 0.34, 0.55, pcx, 0.22, PARK_POND.z0, mats.curb, park);
  box(pw + 0.9, 0.34, 0.55, pcx, 0.22, PARK_POND.z1, mats.curb, park);
  box(0.55, 0.34, pd + 0.9, PARK_POND.x0, 0.22, pcz, mats.curb, park);
  box(0.55, 0.34, pd + 0.9, PARK_POND.x1, 0.22, pcz, mats.curb, park);

  // Planar-reflected emerald-turquoise lotus pond water at identical WATER_Y!
  const pondWater = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(pw, pd).rotateX(-Math.PI / 2)), waterMat);
  pondWater.position.set(pcx, WATER_Y, pcz);
  park.add(pondWater);

  // Floating lotus pads & sculpted multi-petal summer lotus blossoms!
  const padMat = trackMat(new THREE.MeshStandardMaterial({ color: '#2b8a4b', roughness: 0.52, side: THREE.DoubleSide }));
  const lotusPink = trackMat(new THREE.MeshStandardMaterial({ color: '#ffa8cc', roughness: 0.42, side: THREE.DoubleSide }));
  const lotusTip = trackMat(new THREE.MeshStandardMaterial({ color: '#ff70a6', roughness: 0.42, side: THREE.DoubleSide }));
  const lotusCore = trackMat(new THREE.MeshStandardMaterial({ color: '#ffd94a', roughness: 0.5 }));
  const petalGeo = trackGeo(new THREE.SphereGeometry(0.11, 8, 6));
  petalGeo.scale(0.55, 1.35, 0.25);

  const lotusSpots: [number, number, number][] = [
    [25.2, -11.4, 0.56],
    [26.4, -12.1, 0.44],
    [24.3, -12.5, 0.40],
    [27.5, -20.5, 0.58],
    [29.1, -21.0, 0.46],
    [33.8, -11.2, 0.50],
    [35.0, -10.5, 0.58],
    [45.8, -11.4, 0.52],
    [46.9, -19.8, 0.56],
    [45.1, -20.9, 0.44],
    [32.0, -20.8, 0.52],
  ];
  lotusSpots.forEach(([lx, lz, r], idx) => {
    const pad = new THREE.Mesh(trackGeo(new THREE.CircleGeometry(r, 20, 0.2, Math.PI * 1.88).rotateX(-Math.PI / 2)), padMat);
    pad.position.set(lx, WATER_Y + 0.025, lz);
    pad.rotation.y = idx * 1.1;
    park.add(pad);
    if (idx % 2 === 0) {
      const flower = new THREE.Group();
      flower.position.set(lx, WATER_Y + 0.07, lz);
      park.add(flower);
      for (let p = 0; p < 7; p++) {
        const a = (p / 7) * Math.PI * 2;
        const pet = new THREE.Mesh(petalGeo, p % 2 === 0 ? lotusPink : lotusTip);
        pet.position.set(Math.cos(a) * 0.11, 0.06, Math.sin(a) * 0.11);
        pet.rotation.set(Math.sin(a) * 0.55, -a, -Math.cos(a) * 0.55);
        flower.add(pet);
      }
      const core = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.055, 0.04, 0.09, 10)), lotusCore);
      core.position.y = 0.07;
      flower.add(core);
    }
  });

  // Animated orange/white Koi fish gliding just beneath the lotus pond surface
  const koiMatOrange = trackMat(new THREE.MeshStandardMaterial({ color: '#ff6d2e', roughness: 0.3 }));
  const koiMatWhite = trackMat(new THREE.MeshStandardMaterial({ color: '#fff2e0', roughness: 0.3 }));
  const kois: { mesh: THREE.Mesh; cx: number; cz: number; rx: number; rz: number; speed: number; phase: number }[] = [];
  for (let i = 0; i < 6; i++) {
    const koi = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.14, 10, 8)), i % 3 === 0 ? koiMatWhite : koiMatOrange);
    koi.scale.set(0.75, 0.45, 2.6);
    park.add(koi);
    kois.push({
      mesh: koi,
      cx: i < 3 ? 29.5 : 46.2,
      cz: i < 3 ? -12.0 : -19.2,
      rx: 2.2 + (i % 3) * 0.7,
      rz: 1.4 + (i % 2) * 0.6,
      speed: 0.38 + i * 0.06,
      phase: i * 1.3,
    });
  }

  // Zigzag Wood-and-Stone Bridge (九曲桥) across the lotus pond with real slatted timber planks!
  const deckY = 0.56;
  const rampW = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.8, 0.12, 2.7)), mats.woodPlank);
  rampW.position.set(21.5, 0.35, -15.5);
  rampW.rotation.z = 0.15;
  rampW.receiveShadow = true;
  park.add(rampW);
  box(7.2, 0.14, 2.7, 26.1, deckY - 0.05, -15.5, mats.woodPlank, park, true);
  box(9.6, 0.14, 2.75, 32.1, deckY - 0.05, -16.75, mats.woodPlank, park, true);
  box(4.4, 0.14, 2.65, 46.3, deckY - 0.05, -15.4, mats.woodPlank, park, true);
  const rampE = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.8, 0.12, 2.65)), mats.woodPlank);
  rampE.position.set(49.5, 0.35, -15.4);
  rampE.rotation.z = -0.15;
  rampE.receiveShadow = true;
  park.add(rampE);
  // Bridge support pilings & white railings
  for (const [px, pz] of [
    [23.2, -14.2], [26.2, -14.2], [29.2, -14.2],
    [23.2, -16.8], [26.2, -16.8], [28.0, -18.0], [32.0, -18.0], [35.8, -18.0],
    [32.0, -15.4], [35.8, -15.4], [45.2, -14.1], [48.2, -14.1], [45.2, -16.7], [48.2, -16.7],
  ]) {
    box(0.14, 1.3, 0.14, px, 0.62, pz, mats.curb, park, true);
  }
  // Horizontal rail bars
  box(6.4, 0.08, 0.09, 26.2, deckY + 0.68, -14.2, mats.curb, park);
  box(8.0, 0.08, 0.09, 32.0, deckY + 0.68, -18.0, mats.curb, park);
  box(3.4, 0.08, 0.09, 46.7, deckY + 0.68, -14.1, mats.curb, park);
  box(3.4, 0.08, 0.09, 46.7, deckY + 0.68, -16.7, mats.curb, park);

  // Waterside Pavilion (湖心亭) on PAVILION_DECK (x=36.5..44.5, z=-19.5..-11.5)
  const pavCx = (PAVILION_DECK.x0 + PAVILION_DECK.x1) / 2;
  const pavCz = (PAVILION_DECK.z0 + PAVILION_DECK.z1) / 2;
  const pav = new THREE.Group();
  pav.position.set(pavCx, 0, pavCz);
  park.add(pav);
  box(8.0, 0.66, 8.0, 0, 0.26, 0, mats.terrazzo, pav, true);
  // Four vermilion-lacquered octagonal columns + sweeping teal-glazed roof
  const pavRed = trackMat(new THREE.MeshStandardMaterial({ color: '#b83c32', roughness: 0.44 }));
  const pavTeal = trackMat(new THREE.MeshStandardMaterial({ color: '#1f7f82', roughness: 0.36, metalness: 0.15 }));
  for (const sx of [-2.8, 2.8]) {
    for (const sz of [-2.8, 2.8]) {
      const col = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.17, 0.19, 3.6, 12)), pavRed);
      col.position.set(sx, 2.38, sz);
      col.castShadow = true;
      pav.add(col);
    }
  }
  const roofLower = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(5.6, 1.55, 4)), pavTeal);
  roofLower.position.y = 4.95;
  roofLower.rotation.y = Math.PI / 4;
  roofLower.castShadow = true;
  pav.add(roofLower);
  const roofUpper = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(3.2, 1.15, 4)), pavTeal);
  roofUpper.position.y = 5.95;
  roofUpper.rotation.y = Math.PI / 4;
  pav.add(roofUpper);
  const finial = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.22, 14, 10)), mats.chrome);
  finial.position.y = 6.62;
  pav.add(finial);
  // Warm lantern hanging inside pavilion ceiling
  const pavLantern = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.24, 14, 10)), mats.lampGlow);
  pavLantern.position.y = 3.85;
  pav.add(pavLantern);
  // Sittable wooden bench & tea table inside pavilion (looking West toward roundabout & cinema!)
  box(2.2, 0.1, 0.56, 0, 1.05, -2.55, mats.warmWood, pav, true);
  box(2.2, 0.45, 0.08, 0, 1.32, -2.8, mats.warmWood, pav);
  for (const dx of [-0.9, 0.9]) box(0.12, 0.46, 0.48, dx, 0.82, -2.55, mats.darkIron, pav);
  // Small round stone stool/table beside bench for setting down the chilled soda keepsake!
  const sideTable = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.36, 0.28, 0.62, 16)), mats.terrazzo);
  sideTable.position.set(1.55, 0.9, -2.35);
  pav.add(sideTable);

  reflectInWater(park);

  // Classic 2000s bright yellow-and-blue community outdoor fitness bars along East edge of park (x=52..56, z=-22..-10)
  for (const fz of [-21.5, -18.5, -12.5]) {
    box(0.1, 2.2, 0.1, 53.2, 1.24, fz - 0.8, mats.paintedSteel, park, true);
    box(0.1, 2.2, 0.1, 53.2, 1.24, fz + 0.8, mats.paintedSteel, park, true);
    box(0.08, 0.08, 1.7, 53.2, 2.26, fz, paintYellow, park);
    box(0.12, 1.15, 0.12, 54.4, 0.72, fz, paintYellow, park, true);
  }

  // ==================== 5. WIND-SWAYING SUMMER TREES & HORIZON ENCLOSURE ====================
  // Placed thoughtfully so they cast dappled shadows across boulevards & park without blocking shop/cinema signs!
  const treePositions: [number, number, number][] = [
    // South entry boulevard plane trees (法桐)
    [-9.2, 3.6, 1.15],
    [9.2, 3.6, 1.15],
    [-9.2, -2.0, 1.05],
    // Park perimeter trees (clear of cinema marquee sightlines!)
    [17.5, -5.0, 1.25],
    [28.5, -5.2, 1.28],
    [40.5, -5.2, 1.32],
    [52.0, -6.4, 1.26],
    [54.6, -24.5, 1.28],
    [19.2, -25.4, 1.12],
    [34.5, -26.2, 1.05],
    // West arcade street shade trees (shifted south/spaced so pharmacy & photo signs stay legible!)
    [-29.2, -40.8, 0.92],
    [-42.0, -40.8, 0.94],
    [-54.5, -40.8, 0.96],
    // North avenue trees flanking Century Department Store
    [-14.6, -54.5, 1.08],
    [19.2, -54.5, 1.08],
    // East avenue trees flanking Red Star Cinema cleanly
    [45.8, -43.2, 1.12],
    [57.2, -43.2, 1.16],
  ];

  // Painted alpha-cutout botanical leaf-sprig cluster texture so tree canopies look airy & dappled, NOT green spheres!
  const sprigCanvas = document.createElement('canvas');
  sprigCanvas.width = sprigCanvas.height = 256;
  const sctx = sprigCanvas.getContext('2d')!;
  sctx.clearRect(0, 0, 256, 256);
  let lSeed = 4421;
  const lRand = () => {
    lSeed = (Math.imul(lSeed, 1664525) + 1013904223) >>> 0;
    return lSeed / 4294967296;
  };
  for (let i = 0; i < 64; i++) {
    const a = lRand() * Math.PI * 2;
    const rad = Math.sqrt(lRand()) * 88;
    const cx = 128 + Math.cos(a) * rad;
    const cy = 128 + Math.sin(a) * rad;
    const rx = 14 + lRand() * 14;
    const ry = 8 + lRand() * 8;
    const shade = 195 + Math.floor(lRand() * 60);
    sctx.save();
    sctx.translate(cx, cy);
    sctx.rotate(lRand() * Math.PI * 2);
    sctx.fillStyle = `rgb(${Math.round(shade * 0.86)},${shade},${Math.round(shade * 0.80)})`;
    sctx.beginPath();
    sctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
    sctx.fill();
    sctx.restore();
  }
  const sprigTex = new THREE.CanvasTexture(sprigCanvas);
  sprigTex.colorSpace = THREE.SRGBColorSpace;
  const trunkMat = trackMat(new THREE.MeshStandardMaterial({ color: '#6b5643', roughness: 0.92 }));
  const leafColors = ['#26783d', '#37964a', '#53b556', '#72c962'];
  const leafMats = leafColors.map(hex => {
    const m = trackMat(
      new THREE.MeshStandardMaterial({
        color: hex,
        map: sprigTex,
        alphaTest: 0.42,
        side: THREE.DoubleSide,
        roughness: 0.68,
      }),
    );
    m.onBeforeCompile = shader => {
      shader.uniforms.uTime = stage.skyUniforms.uTime;
      shader.vertexShader = 'uniform float uTime;\n' + shader.vertexShader;
      shader.vertexShader = shader.vertexShader.replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
         vec4 wp = modelMatrix * instanceMatrix * vec4(transformed, 1.0);
         float sway = sin(uTime * 1.65 + wp.x * 0.35 + wp.z * 0.28 + wp.y * 0.6) * 0.085 * smoothstep(2.2, 5.5, wp.y);
         transformed.x += sway;
         transformed.z += sway * 0.65;`,
      );
    };
    m.customProgramCacheKey = () => 'town-summer-leaf-cards';
    return m;
  });

  const treeGroup = new THREE.Group();
  treeGroup.name = '盛夏行道树';
  root.add(treeGroup);

  const trunkGeo = trackGeo(new THREE.CylinderGeometry(0.16, 0.28, 3.6, 8));
  const branchGeo = trackGeo(new THREE.CylinderGeometry(0.06, 0.12, 1.9, 6));
  const trunkInst = new THREE.InstancedMesh(trunkGeo, trunkMat, treePositions.length);
  const branchInst = new THREE.InstancedMesh(branchGeo, trunkMat, treePositions.length * 3);
  // Crossed 3-plane botanical sprig geometry so foliage reads lush from every 3D angle (ground & rooftop!)
  const p1 = new THREE.PlaneGeometry(2.05, 2.05);
  const p2 = new THREE.PlaneGeometry(2.05, 2.05).rotateY(Math.PI / 3);
  const p3 = new THREE.PlaneGeometry(2.05, 2.05).rotateX(Math.PI / 2.6).rotateY(-Math.PI / 3);
  const cardGeos = [p1, p2, p3];
  const mergedPos: number[] = [];
  const mergedNor: number[] = [];
  const mergedUv: number[] = [];
  const mergedIdx: number[] = [];
  let vOff = 0;
  for (const cg of cardGeos) {
    const pos = cg.attributes.position;
    const nor = cg.attributes.normal;
    const uv = cg.attributes.uv;
    for (let i = 0; i < pos.count; i++) {
      mergedPos.push(pos.getX(i), pos.getY(i), pos.getZ(i));
      // Soft spherical foliage normals so sunlight wraps naturally across the crown!
      const nx = pos.getX(i) * 0.5;
      const ny = pos.getY(i) * 0.5 + 0.65;
      const nz = pos.getZ(i) * 0.5;
      const len = Math.hypot(nx, ny, nz) || 1;
      mergedNor.push(nx / len, ny / len, nz / len);
      mergedUv.push(uv.getX(i), uv.getY(i));
    }
    const idx = cg.index!;
    for (let i = 0; i < idx.count; i++) mergedIdx.push(idx.getX(i) + vOff);
    vOff += pos.count;
    cg.dispose();
  }
  const sprigGeo = trackGeo(new THREE.BufferGeometry());
  sprigGeo.setAttribute('position', new THREE.Float32BufferAttribute(mergedPos, 3));
  sprigGeo.setAttribute('normal', new THREE.Float32BufferAttribute(mergedNor, 3));
  sprigGeo.setAttribute('uv', new THREE.Float32BufferAttribute(mergedUv, 2));
  sprigGeo.setIndex(mergedIdx);

  const clustersPerTree = 16;
  const crownInsts = leafMats.map(m => new THREE.InstancedMesh(sprigGeo, m, treePositions.length * 6));
  const crownCounts = leafMats.map(() => 0);

  let bi = 0;
  treePositions.forEach(([tx, tz, sc], idx) => {
    dummy.position.set(tx, 1.8 * sc, tz);
    dummy.rotation.set(0, idx * 0.7, 0);
    dummy.scale.set(sc, sc, sc);
    dummy.updateMatrix();
    trunkInst.setMatrixAt(idx, dummy.matrix);

    // 3 forked upper wooden limbs rising into the leafy canopy
    for (let b = 0; b < 3; b++) {
      const ba = idx * 1.1 + (b / 3) * Math.PI * 2;
      dummy.position.set(tx + Math.cos(ba) * 0.42 * sc, 3.65 * sc, tz + Math.sin(ba) * 0.42 * sc);
      dummy.rotation.set(Math.sin(ba) * 0.55, ba, -Math.cos(ba) * 0.55);
      dummy.scale.set(sc, sc, sc);
      dummy.updateMatrix();
      branchInst.setMatrixAt(bi++, dummy.matrix);
    }

    // 16 layered leaf-cluster tufts: darker shade at core/bottom, bright sunlit emerald-gold at top!
    for (let c = 0; c < clustersPerTree; c++) {
      const phi = c * 2.39996 + idx * 0.7;
      const tier = c / clustersPerTree;
      const rad = (0.35 + Math.sin(tier * Math.PI) * 1.65) * sc;
      const cy = (3.45 + tier * 2.45) * sc;
      const mi = tier < 0.25 ? 0 : tier < 0.58 ? 1 : tier < 0.84 ? 2 : 3;
      const k = crownCounts[mi]++;
      if (k >= crownInsts[mi].count) continue;
      const s = (0.82 + ((idx + c) % 4) * 0.14) * sc;
      dummy.position.set(tx + Math.cos(phi) * rad, cy, tz + Math.sin(phi) * rad);
      dummy.rotation.set(((c * 17) % 10) * 0.12, phi, ((c * 11) % 10) * 0.08);
      dummy.scale.set(s, s * 0.85, s);
      dummy.updateMatrix();
      crownInsts[mi].setMatrixAt(k, dummy.matrix);
    }
  });
  trunkInst.castShadow = trunkInst.receiveShadow = true;
  branchInst.castShadow = true;
  treeGroup.add(trunkInst, branchInst);
  crownInsts.forEach((inst, i) => {
    inst.count = crownCounts[i];
    inst.castShadow = inst.receiveShadow = true;
    treeGroup.add(inst);
  });
  reflectInWater(treeGroup);

  // ---- Perimeter 2000s Residential Blocks (real window grids, balconies & Solar Water Heaters!) ----
  const skyline = new THREE.Group();
  skyline.name = '县城外围楼群与远山';
  root.add(skyline);

  const aptA = mats.apartmentFacadeMaterial('#ece8dc', 1);
  const aptB = mats.apartmentFacadeMaterial('#e9eef0', 2);
  const aptC = mats.apartmentFacadeMaterial('#ebd4c2', 3);
  const aptD = mats.apartmentFacadeMaterial('#d7e6e0', 4);
  const flatSpecs: [number, number, number, number, number, THREE.Material][] = [
    [-76, -66, 20, 18, 13, aptA],
    [-46, -86, 24, 21, 13, aptB],
    [-12, -96, 26, 23, 14, aptC],
    [26, -94, 22, 20, 13, aptA],
    [60, -82, 24, 19, 13, aptB],
    [82, -52, 16, 22, 20, aptC],
    [82, -16, 16, 17, 22, aptA],
    [-82, -16, 16, 19, 22, aptB],
    [-56, 24, 22, 18, 14, aptC],
    [-18, 30, 20, 17, 13, aptA],
    [22, 28, 22, 19, 14, aptB],
    [60, 20, 22, 17, 14, aptD],
  ];

  for (const [fx, fz, fw, fh, fd, fmat] of flatSpecs) {
    box(fw, fh, fd, fx, fh / 2, fz, fmat, skyline);
    // Blue/terracotta 2000s decorative roof parapet & stair-penthouse
    box(fw + 0.5, 0.9, fd + 0.5, fx, fh + 0.45, fz, mats.paintedSteel, skyline);
    box(4.2, 2.4, 3.8, fx - fw * 0.2, fh + 1.6, fz, mats.whiteMosaic, skyline);
    // Iconic 2000s Chinese rooftop Solar Water Heaters (太阳能热水器: silver tank + angled collector tubes!)
    for (const sx of [-fw * 0.25, 0.8, fw * 0.28]) {
      const tank = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.28, 0.28, 1.65, 10).rotateZ(Math.PI / 2)), mats.chrome);
      tank.position.set(fx + sx, fh + 2.15, fz);
      skyline.add(tank);
      const panel = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.5, 0.08, 1.7)), mats.darkIron);
      panel.position.set(fx + sx, fh + 1.52, fz + 0.65);
      panel.rotation.x = 0.52;
      skyline.add(panel);
    }
  }

  // Iconic county-town concrete Water Tower rising in the northwest skyline!
  const tower = new THREE.Group();
  tower.position.set(-64, 0, -78);
  skyline.add(tower);
  const shaft = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(1.8, 2.3, 21, 14)), mats.concrete);
  shaft.position.y = 10.5;
  tower.add(shaft);
  const tankTop = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(4.4, 3.6, 5.2, 18)), mats.whiteMosaic);
  tankTop.position.y = 22.8;
  tower.add(tankTop);
  const tankRoof = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(4.6, 2.0, 18)), mats.paintedSteel);
  tankRoof.position.y = 26.4;
  tower.add(tankRoof);

  // Smooth continuous 360-degree rolling summer mountain ridges (two layered bands — zero sharp pyramid cones!)
  for (const [radius, baseH, amp, colHex, seedOff] of [
    [188, 12, 18, '#4e967c', 1.3],
    [248, 20, 28, '#6ca9ba', 3.7],
  ] as const) {
    const segs = 128;
    const ridgeGeo = trackGeo(new THREE.CylinderGeometry(radius, radius + 16, 1, segs, 6, true));
    const rPos = ridgeGeo.attributes.position;
    for (let i = 0; i < rPos.count; i++) {
      const vx = rPos.getX(i);
      const vy = rPos.getY(i); // -0.5..+0.5
      const vz = rPos.getZ(i);
      const ang = Math.atan2(vz, vx);
      const h =
        baseH +
        amp *
          (0.45 * Math.sin(ang * 3.0 + seedOff) +
            0.30 * Math.sin(ang * 7.0 - seedOff * 1.4) +
            0.16 * Math.sin(ang * 13.0 + seedOff * 2.1) +
            0.09 * Math.cos(ang * 21.0)) +
        amp * 0.45;
      const frac = vy + 0.5; // 0 at ground, 1 at crest
      rPos.setY(i, -1.5 + frac * Math.max(6, h));
    }
    ridgeGeo.scale(-1, 1, 1);
    ridgeGeo.computeVertexNormals();
    const ridge = new THREE.Mesh(ridgeGeo, trackMat(new THREE.MeshStandardMaterial({ color: colHex, roughness: 0.96 })));
    ridge.position.set(0, 0, -36);
    skyline.add(ridge);
  }
  reflectInWater(skyline);

  return {
    crossingSignalBox: signalBoxPos,
    parkBenchSeat: {
      position: new THREE.Vector3(pavCx, 1.56, pavCz - 2.35),
      yaw: Math.PI * 0.65,
      pitch: -0.02,
      keepsakePosition: new THREE.Vector3(pavCx + 1.55, 1.25, pavCz - 2.35),
    },
    update(time: number, crossing: CrossingState, nightFactor: number) {
      waterMat.uniforms.uNight.value = nightFactor;

      // Animate roundabout chrome sculpture mini-orb & fountain water jet shimmer
      miniOrb.position.set(Math.cos(time * 0.45) * 2.55, 7.6 + Math.sin(time * 0.9) * 0.9, Math.sin(time * 0.45) * 2.55);
      jetMat.opacity = 0.52 + 0.18 * Math.sin(time * 6.0);
      for (let i = 0; i < jetMeshes.length; i++) {
        jetMeshes[i].scale.y = 0.92 + 0.1 * Math.sin(time * 5.2 + i * 0.7);
      }

      // Streetlamp point lights warm up smoothly at dusk/night
      const lightPower = THREE.MathUtils.smoothstep(nightFactor, 0.25, 0.92) * 42;
      for (const l of streetLights) l.intensity = lightPower;

      // Railway barriers swing smoothly from upright (PI/2) to horizontal (0)
      const armAngle = (1 - crossing.gate) * (Math.PI * 0.47);
      for (const { pivot, side } of barrierArms) {
        pivot.rotation.z = side * armAngle;
      }

      // Alternating twin red crossing warning lights
      const flash = Math.sin(time * 10.5) > 0;
      warningLamps.forEach((mat, i) => {
        if (!crossing.warning) {
          mat.emissiveIntensity = 0.04;
        } else {
          const on = (i % 2 === 0) === flash;
          mat.emissiveIntensity = on ? 4.2 : 0.08;
        }
      });

      // Live Express Train gliding across the town!
      if (crossing.trainX !== null) {
        train.visible = true;
        train.position.x = crossing.trainX;
      } else {
        train.visible = false;
      }

      // Graceful koi swimming under the lotus leaves
      for (const k of kois) {
        const a = time * k.speed + k.phase;
        const nx = k.cx + Math.cos(a) * k.rx;
        const nz = k.cz + Math.sin(a) * k.rz;
        const dx = -Math.sin(a) * k.rx;
        const dz = Math.cos(a) * k.rz;
        k.mesh.position.set(nx, WATER_Y - 0.05, nz);
        k.mesh.rotation.y = Math.atan2(dx, dz);
      }
    },
    dispose() {
      extraGeos.forEach(g => g.dispose());
      extraMats.forEach(m => m.dispose());
      sprigTex.dispose();
    },
  };
}
