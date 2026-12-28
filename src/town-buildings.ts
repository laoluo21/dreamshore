import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import type { TownMaterials } from './town-materials.ts';
import { reflectInWater } from './town-world.ts';
import { LEVEL2_Y, LEVEL3_Y, ROUNDABOUT } from './town-plan.ts';

export interface TownBuildingsController {
  clockWheelPos: THREE.Vector3;
  telescopePos: THREE.Vector3;
  rooftopBenchSeat: { position: THREE.Vector3; yaw: number; pitch: number; keepsakePosition: THREE.Vector3 };
  cinemaBenchSeat: { position: THREE.Vector3; yaw: number; pitch: number; keepsakePosition: THREE.Vector3 };
  busStopSeat: { position: THREE.Vector3; yaw: number; pitch: number; keepsakePosition: THREE.Vector3 };
  spinClockWheel(): void;
  update(time: number, clockHours: number, nightFactor: number): void;
  dispose(): void;
}

/**
 * Builds the defining 2000s Chinese county-town architectural landmarks:
 * 1. Century Department Store & walkable 3-story Clock Tower Roof Terrace (世纪商厦 & 镇口钟楼)
 * 2. West Avenue Millennium Archway & shaded colonnade Arcade Street (迎宾商业骑楼街)
 * 3. East Avenue Red Star Old Cinema with poster lightboxes & open lobby (红星电影院)
 * 4. South Gateway Boulevard, Bus Stop Shelter, Newsstand & Return Portico
 */
export function buildTownBuildings(scene: THREE.Scene, mats: TownMaterials): TownBuildingsController {
  const root = new THREE.Group();
  root.name = '千禧十字镇 · 建筑群';
  scene.add(root);

  const geos: THREE.BufferGeometry[] = [];
  const extraMats: THREE.Material[] = [];
  const g = <T extends THREE.BufferGeometry>(geo: T): T => {
    geos.push(geo);
    return geo;
  };
  const m = <T extends THREE.Material>(mat: T): T => {
    extraMats.push(mat);
    return mat;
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
    cast = true,
  ) {
    const mesh = new THREE.Mesh(g(new THREE.BoxGeometry(w, h, d)), mat);
    mesh.position.set(x, y, z);
    mesh.castShadow = cast;
    mesh.receiveShadow = true;
    parent.add(mesh);
    return mesh;
  }

  // ==================== 1. CENTURY DEPARTMENT STORE & 3-STORY CLOCK TOWER ROOFTOP ====================
  const mall = new THREE.Group();
  mall.name = '世纪商厦与钟楼天台';
  root.add(mall);

  // Main 2-story department store volume (x=-13.2..+11.0, z=-73.5..-56.0, roof at y=LEVEL3_Y=8.4)
  box(24.2, LEVEL3_Y, 17.5, -1.1, LEVEL3_Y / 2, -64.75, mats.whiteMosaic, mall);
  // Sweeping curved blue-green 2000s reflective curtain glass facade facing South onto roundabout
  const curvedGlass = new THREE.Mesh(
    g(new THREE.CylinderGeometry(8.6, 8.6, 7.2, 28, 1, true, -Math.PI * 0.34, Math.PI * 0.68)),
    mats.curtainGlass,
  );
  curvedGlass.position.set(-1.1, 4.1, -61.8);
  mall.add(curvedGlass);

  // White aluminum horizontal ribbon cornices at Level 2 & Level 3
  box(25.2, 0.45, 18.2, -1.1, LEVEL2_Y - 0.1, -64.75, mats.curb, mall);
  box(31.8, 0.48, 19.2, 2.2, LEVEL3_Y - 0.22, -64.3, mats.curb, mall);

  // Grand entrance canopy + embossed red-and-gold signage 「世纪商厦」
  box(11.5, 0.55, 3.6, -1.1, 3.9, -54.8, mats.paintedSteel, mall);
  for (const sx of [-5.8, 3.6]) box(0.45, 3.9, 0.45, sx, 1.95, -53.4, mats.whiteMosaic, mall);
  const mallSign = mats.signMaterial({
    title: '世 纪 商 厦',
    subtitle: 'CENTURY PLAZA · 2002 百货 · 家电 · 钟表',
    bg: '#1c6ab5',
    bg2: '#0f4787',
    fg: '#fff7d6',
    border: '#ffd666',
    accent: '#9cebff',
    glow: true,
    width: 1024,
    height: 256,
  });
  const mallPlaque = new THREE.Mesh(g(new THREE.PlaneGeometry(10.8, 2.2)), mallSign);
  mallPlaque.position.set(-1.1, 5.45, -53.05);
  mall.add(mallPlaque);

  // ---- Walkable Multi-Level Glazed Staircase (East Wing: x=11.0..17.9, z=-72.8..-55.2) ----
  // Staircase enclosure pillars & blue-tinted glass windbreak walls
  box(7.2, 0.32, 5.6, 14.5, LEVEL2_Y - 0.16, -70.0, mats.terrazzo, mall); // Level 2 East landing
  box(4.6, 0.32, 17.5, 9.1, LEVEL2_Y - 0.16, -64.0, mats.terrazzo, mall); // Level 2 Link gallery
  box(24.4, 0.32, 4.1, -0.8, LEVEL2_Y - 0.16, -57.3, mats.terrazzo, mall); // Level 2 Front viewing balcony!

  // Level 2 Front Balcony safety glass & stainless handrail
  box(23.8, 1.02, 0.08, -1.1, LEVEL2_Y + 0.51, -55.3, mats.shopGlass, mall, false);
  box(23.8, 0.07, 0.09, -1.1, LEVEL2_Y + 1.05, -55.3, mats.chrome, mall, false);

  // Flight 1 steps (x=11.2..14.3, z=-57.2 -> -67.4, y=0.14 -> 4.20)
  const f1Steps = 22;
  for (let i = 0; i < f1Steps; i++) {
    const t0 = i / f1Steps;
    const t1 = (i + 1) / f1Steps;
    const sz = THREE.MathUtils.lerp(-57.2, -67.4, (t0 + t1) / 2);
    const sy = THREE.MathUtils.lerp(0.14, LEVEL2_Y, t1);
    box(3.15, 0.24, 10.2 / f1Steps + 0.06, 12.75, sy - 0.12, sz, mats.terrazzo, mall);
  }
  // Flight 2 steps (x=14.7..17.8, z=-67.4 -> -57.2, y=4.20 -> 8.40)
  const f2Steps = 22;
  for (let i = 0; i < f2Steps; i++) {
    const t0 = i / f2Steps;
    const t1 = (i + 1) / f2Steps;
    const sz = THREE.MathUtils.lerp(-67.4, -57.2, (t0 + t1) / 2);
    const sy = THREE.MathUtils.lerp(LEVEL2_Y, LEVEL3_Y, t1);
    box(3.15, 0.24, 10.2 / f2Steps + 0.06, 16.25, sy - 0.12, sz, mats.terrazzo, mall);
  }
  // Staircase solid base support block under Flight 2 & east glass enclosure curtain
  box(3.3, LEVEL2_Y, 17.5, 16.25, LEVEL2_Y / 2, -64.0, mats.whiteMosaic, mall);
  box(0.12, LEVEL3_Y + 1.2, 18.0, 17.85, (LEVEL3_Y + 1.2) / 2, -64.1, mats.shopGlass, mall, false);
  for (const sz of [-55.2, -61.2, -67.2, -72.8]) {
    box(0.24, LEVEL3_Y + 1.2, 0.24, 17.85, (LEVEL3_Y + 1.2) / 2, sz, mats.chrome, mall);
  }
  // Entry sign above the ground stair entrance inviting players upstairs!
  const stairSign = mats.signMaterial({
    title: '钟楼天台观景台 ↑',
    subtitle: '沿阶登顶 · 俯瞰千禧十字镇',
    bg: '#16877a',
    fg: '#fffbe6',
    border: '#a5f5e5',
    glow: true,
    width: 512,
    height: 160,
  });
  const stairPlaque = new THREE.Mesh(g(new THREE.PlaneGeometry(3.2, 0.95)), stairSign);
  stairPlaque.position.set(12.75, 3.25, -55.15);
  mall.add(stairPlaque);

  // ---- Level 3 Clock Tower Roof Terrace (y = LEVEL3_Y = 8.40) ----
  // Terrazzo rooftop deck: main roof + wide south panoramic promenade (z=-57.4..-54.8) + north landing
  box(24.6, 0.22, 18.6, -1.0, LEVEL3_Y - 0.11, -64.2, mats.terrazzo, mall);
  box(7.2, 0.22, 2.7, 14.5, LEVEL3_Y - 0.11, -56.15, mats.terrazzo, mall);
  box(7.2, 0.22, 5.8, 14.5, LEVEL3_Y - 0.11, -70.6, mats.terrazzo, mall);
  // Roof safety parapet railings (low stone curb + clear glass + slim brushed steel top rail for open views!)
  const railH = 0.98;
  const roofRail = (w: number, d: number, x: number, z: number) => {
    box(w, 0.24, d, x, LEVEL3_Y + 0.12, z, mats.whiteMosaic, mall);
    box(w, 0.68, Math.min(d, 0.06), x, LEVEL3_Y + 0.58, z, mats.shopGlass, mall, false);
    box(w, 0.055, Math.max(d * 0.35, 0.07), x, LEVEL3_Y + railH, z, mats.chrome, mall, false);
  };
  roofRail(30.8, 0.2, 2.3, -54.9); // South panoramic front rail!
  roofRail(30.8, 0.2, 2.3, -73.4); // North rear rail
  roofRail(0.2, 18.5, -13.1, -64.15); // West rail
  roofRail(0.2, 18.5, 17.7, -64.15); // East rail
  // Internal safety guard around staircase wells behind the south promenade (z < -57.5)
  box(0.14, 1.05, 10.2, 14.55, LEVEL3_Y + 0.52, -62.6, mats.chrome, mall, false);
  box(3.5, 1.05, 0.14, 12.75, LEVEL3_Y + 0.52, -57.5, mats.chrome, mall, false);
  box(0.14, 1.05, 10.2, 11.0, LEVEL3_Y + 0.52, -62.6, mats.chrome, mall, false);

  // Shaded rooftop pergola on West terrace + sittable Wooden Viewing Bench
  for (const px of [-10.8, -6.2]) {
    for (const pz of [-61.0, -56.6]) {
      box(0.18, 2.75, 0.18, px, LEVEL3_Y + 1.38, pz, mats.curb, mall);
    }
  }
  for (let s = 0; s < 8; s++) {
    box(5.0, 0.1, 0.16, -8.5, LEVEL3_Y + 2.78, -61.0 + s * 0.62, mats.warmWood, mall);
  }
  // Rooftop viewing bench (facing South over the entire roundabout, railway & park!)
  const rBenchX = -8.5;
  const rBenchZ = -58.2;
  box(2.4, 0.1, 0.56, rBenchX, LEVEL3_Y + 0.48, rBenchZ, mats.warmWood, mall);
  box(2.4, 0.44, 0.08, rBenchX, LEVEL3_Y + 0.74, rBenchZ - 0.25, mats.warmWood, mall);
  for (const dx of [-0.95, 0.95]) box(0.12, 0.46, 0.48, rBenchX + dx, LEVEL3_Y + 0.23, rBenchZ, mats.darkIron, mall);
  const rTable = new THREE.Mesh(g(new THREE.CylinderGeometry(0.32, 0.26, 0.6, 14)), mats.terrazzo);
  rTable.position.set(rBenchX + 1.6, LEVEL3_Y + 0.3, rBenchZ + 0.12);
  mall.add(rTable);

  // Coin-operated panoramic binoculars mounted near front south railing (x = 5.2, z = -55.6)
  const telescopePos = new THREE.Vector3(5.2, LEVEL3_Y + 1.38, -55.65);
  const telePost = new THREE.Mesh(g(new THREE.CylinderGeometry(0.07, 0.11, 1.32, 10)), mats.chrome);
  telePost.position.set(telescopePos.x, LEVEL3_Y + 0.66, telescopePos.z);
  mall.add(telePost);
  for (const dx of [-0.09, 0.09]) {
    const barrel = new THREE.Mesh(g(new THREE.CylinderGeometry(0.065, 0.085, 0.46, 12).rotateX(Math.PI / 2)), mats.paintedSteel);
    barrel.position.set(telescopePos.x + dx, telescopePos.y, telescopePos.z + 0.06);
    mall.add(barrel);
  }

  // ---- Iconic Four-Faced Century Clock Tower rising from Roof Terrace (x = 0, z = -69.0) ----
  const towerBase = new THREE.Group();
  towerBase.position.set(0, LEVEL3_Y, -69.0);
  mall.add(towerBase);
  box(7.8, 10.6, 7.8, 0, 5.3, 0, mats.whiteMosaic, towerBase);
  // Corner cyan glass flutes & vertical trim
  for (const sx of [-3.95, 3.95]) {
    for (const sz of [-3.95, 3.95]) {
      box(0.65, 11.2, 0.65, sx, 5.6, sz, mats.paintedSteel, towerBase);
    }
  }
  // Stepped modernist millennium lantern cap + gleaming spire
  box(8.5, 0.5, 8.5, 0, 10.8, 0, mats.curb, towerBase);
  const cap = new THREE.Mesh(g(new THREE.ConeGeometry(5.2, 3.6, 4)), mats.curtainGlass);
  cap.position.y = 12.8;
  cap.rotation.y = Math.PI / 4;
  towerBase.add(cap);
  const spire = new THREE.Mesh(g(new THREE.CylinderGeometry(0.06, 0.18, 4.6, 10)), mats.chrome);
  spire.position.y = 16.4;
  towerBase.add(spire);
  const spireBall = new THREE.Mesh(g(new THREE.SphereGeometry(0.32, 14, 10)), mats.lampGlow);
  spireBall.position.y = 18.7;
  towerBase.add(spireBall);

  // Four illuminated Clock Faces with live rotating Hour & Minute hands!
  const clockDialCanvas = document.createElement('canvas');
  clockDialCanvas.width = clockDialCanvas.height = 512;
  const dctx = clockDialCanvas.getContext('2d')!;
  dctx.fillStyle = '#fff9eb';
  dctx.fillRect(0, 0, 512, 512);
  dctx.strokeStyle = '#1b5d99';
  dctx.lineWidth = 22;
  dctx.beginPath();
  dctx.arc(256, 256, 236, 0, Math.PI * 2);
  dctx.stroke();
  for (let h = 0; h < 12; h++) {
    const a = (h / 12) * Math.PI * 2;
    dctx.strokeStyle = h % 3 === 0 ? '#c9382e' : '#25415c';
    dctx.lineWidth = h % 3 === 0 ? 14 : 8;
    dctx.beginPath();
    dctx.moveTo(256 + Math.sin(a) * 182, 256 - Math.cos(a) * 182);
    dctx.lineTo(256 + Math.sin(a) * 218, 256 - Math.cos(a) * 218);
    dctx.stroke();
  }
  dctx.fillStyle = '#25415c';
  dctx.font = 'bold 34px Georgia, serif';
  dctx.textAlign = 'center';
  dctx.fillText('2002', 256, 360);
  const dialTex = new THREE.CanvasTexture(clockDialCanvas);
  dialTex.colorSpace = THREE.SRGBColorSpace;
  const dialMat = mats.trackEmissive(
    m(new THREE.MeshStandardMaterial({ map: dialTex, emissiveMap: dialTex, emissive: '#ffebb8', roughness: 0.28 })),
    0.25,
    1.55,
  );
  const handMat = m(new THREE.MeshStandardMaterial({ color: '#1b2733', roughness: 0.35 }));

  const hourHands: THREE.Object3D[] = [];
  const minHands: THREE.Object3D[] = [];
  const faceDirs: [number, number, number][] = [
    [0, 3.96, 0],
    [0, -3.96, Math.PI],
    [3.96, 0, Math.PI / 2],
    [-3.96, 0, -Math.PI / 2],
  ];
  for (const [fx, fz, rotY] of faceDirs) {
    const face = new THREE.Group();
    face.position.set(fx, 6.8, fz);
    face.rotation.y = rotY;
    towerBase.add(face);
    const dial = new THREE.Mesh(g(new THREE.CircleGeometry(2.45, 36)), dialMat);
    face.add(dial);
    const bezel = new THREE.Mesh(g(new THREE.TorusGeometry(2.48, 0.12, 10, 36)), mats.chrome);
    face.add(bezel);

    const hPivot = new THREE.Group();
    hPivot.position.z = 0.06;
    const hMesh = new THREE.Mesh(g(new THREE.BoxGeometry(0.18, 1.35, 0.05)), handMat);
    hMesh.position.y = 0.55;
    hPivot.add(hMesh);
    face.add(hPivot);
    hourHands.push(hPivot);

    const mPivot = new THREE.Group();
    mPivot.position.z = 0.11;
    const mMesh = new THREE.Mesh(g(new THREE.BoxGeometry(0.11, 1.92, 0.04)), handMat);
    mMesh.position.y = 0.82;
    mPivot.add(mMesh);
    face.add(mPivot);
    minHands.push(mPivot);
  }

  // Interactive Time-of-Day Clock Wheel right in front of the Clock Tower on the roof!
  const clockWheelPos = new THREE.Vector3(0, LEVEL3_Y + 1.25, -63.6);
  const wheelPedestal = new THREE.Mesh(g(new THREE.CylinderGeometry(0.45, 0.58, 1.15, 16)), mats.whiteMosaic);
  wheelPedestal.position.set(clockWheelPos.x, LEVEL3_Y + 0.58, clockWheelPos.z);
  mall.add(wheelPedestal);
  const wheelRing = new THREE.Group();
  wheelRing.position.set(clockWheelPos.x, LEVEL3_Y + 1.32, clockWheelPos.z);
  mall.add(wheelRing);
  const brassMat = m(new THREE.MeshStandardMaterial({ color: '#d4a652', metalness: 0.78, roughness: 0.24 }));
  wheelRing.add(new THREE.Mesh(g(new THREE.TorusGeometry(0.48, 0.055, 12, 28)), brassMat));
  for (let i = 0; i < 6; i++) {
    const spoke = new THREE.Mesh(g(new THREE.CylinderGeometry(0.025, 0.025, 0.96, 8)), brassMat);
    spoke.rotation.z = (i / 6) * Math.PI;
    wheelRing.add(spoke);
  }
  const wheelPlaqueMat = mats.signMaterial({
    title: '镇钟时辰轮',
    subtitle: '午后 14:40 · 黄昏 18:20 · 夏夜 20:30',
    bg: '#1c4466',
    fg: '#ffe6a3',
    border: '#d4a652',
    glow: true,
    width: 512,
    height: 160,
  });
  const wheelSign = new THREE.Mesh(g(new THREE.PlaneGeometry(1.75, 0.52)), wheelPlaqueMat);
  wheelSign.position.set(clockWheelPos.x, LEVEL3_Y + 2.15, clockWheelPos.z - 0.1);
  mall.add(wheelSign);

  // Flanking North Avenue buildings: Xinhua Bookshop / Post Office (West) & Optics / Bank (East)
  box(12.2, 10.2, 16.5, -21.8, 5.1, -64.8, mats.creamMosaic, mall);
  box(12.4, 0.6, 16.8, -21.8, 10.4, -64.8, mats.paintedSteel, mall);
  const postSign = mats.signMaterial({
    title: '新华书店 · 中国邮政',
    subtitle: 'XINHUA BOOKSTORE · 邮政储蓄',
    bg: '#167a48',
    fg: '#ffffff',
    border: '#ffd859',
    glow: true,
  });
  const postPlaque = new THREE.Mesh(g(new THREE.PlaneGeometry(9.6, 1.75)), postSign);
  postPlaque.position.set(-21.8, 4.4, -56.45);
  mall.add(postPlaque);

  box(14.5, 11.0, 16.5, 27.5, 5.5, -64.8, mats.peachMosaic, mall);
  box(14.7, 0.6, 16.8, 27.5, 11.2, -64.8, mats.terracotta, mall);
  const bankSign = mats.signMaterial({
    title: '光明眼镜 · 信用社',
    subtitle: '电脑验光 · 太阳镜八折',
    bg: '#1f5aa6',
    fg: '#fff7d9',
    border: '#7fe2ff',
    glow: true,
  });
  const bankPlaque = new THREE.Mesh(g(new THREE.PlaneGeometry(10.5, 1.75)), bankSign);
  bankPlaque.position.set(27.5, 4.4, -56.45);
  mall.add(bankPlaque);

  reflectInWater(mall);

  // ==================== 2. WEST AVENUE: MILLENNIUM ARCHWAY & SHADED ARCADES ====================
  const west = new THREE.Group();
  west.name = '迎宾商业骑楼街';
  root.add(west);

  // Iconic 2000s Tubular-Steel Archway Gate spanning West Avenue at x = -17.5, z = -36
  const arch = new THREE.Group();
  arch.position.set(-17.5, 0, ROUNDABOUT.z);
  west.add(arch);
  for (const sz of [-6.4, 6.4]) {
    box(1.1, 0.9, 1.1, 0, 0.45, sz, mats.whiteMosaic, arch);
    for (const dx of [-0.28, 0.28]) {
      const col = new THREE.Mesh(g(new THREE.CylinderGeometry(0.14, 0.16, 6.4, 12)), mats.chrome);
      col.position.set(dx, 3.6, sz);
      col.castShadow = true;
      arch.add(col);
    }
  }
  // Sweeping twin parabolic arch tubes overhead
  for (const [dx, yPeak, mat] of [
    [-0.3, 8.6, mats.chrome],
    [0.3, 8.6, mats.chrome],
    [0, 9.2, mats.paintedSteel],
  ] as const) {
    const pts = Array.from({ length: 17 }, (_, i) => {
      const t = i / 16;
      const z = THREE.MathUtils.lerp(-6.4, 6.4, t);
      const y = 6.2 + Math.sin(t * Math.PI) * (yPeak - 6.2);
      return new THREE.Vector3(dx, y, z);
    });
    const tube = new THREE.Mesh(g(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 28, 0.14, 10, false)), mat);
    tube.castShadow = true;
    arch.add(tube);
  }
  const archSignMat = mats.signMaterial({
    title: '迎 宾 商 业 街',
    subtitle: 'YINGBIN MILLENNIUM ARCADE · 2002',
    bg: '#1270c9',
    bg2: '#23a6d5',
    fg: '#ffffff',
    border: '#ffe57a',
    accent: '#fff5b8',
    glow: true,
    width: 1024,
    height: 224,
  });
  for (const side of [-1, 1]) {
    const signMesh = new THREE.Mesh(g(new THREE.PlaneGeometry(9.6, 1.78)), archSignMat);
    signMesh.position.set(side * 0.44, 6.95, 0);
    signMesh.rotation.y = side > 0 ? Math.PI / 2 : -Math.PI / 2;
    arch.add(signMesh);
  }

  // Gently swaying festive colorful pennant banners strung across West Avenue!
  const pennants: THREE.Mesh[] = [];
  const penMats = [
    m(new THREE.MeshStandardMaterial({ color: '#ff4f5e', side: THREE.DoubleSide, roughness: 0.6 })),
    m(new THREE.MeshStandardMaterial({ color: '#ffd23f', side: THREE.DoubleSide, roughness: 0.6 })),
    m(new THREE.MeshStandardMaterial({ color: '#39b8ff', side: THREE.DoubleSide, roughness: 0.6 })),
    m(new THREE.MeshStandardMaterial({ color: '#5be38c', side: THREE.DoubleSide, roughness: 0.6 })),
  ];
  const triGeo = g(new THREE.ConeGeometry(0.24, 0.52, 3));
  for (const px of [-24, -34, -44, -54]) {
    // Overhead cable
    const cable = new THREE.Mesh(g(new THREE.CylinderGeometry(0.016, 0.016, 12.6, 6).rotateX(Math.PI / 2)), mats.darkIron);
    cable.position.set(px, 6.2, ROUNDABOUT.z);
    west.add(cable);
    for (let k = -5; k <= 5; k++) {
      const flag = new THREE.Mesh(triGeo, penMats[Math.abs(k + px) % penMats.length]);
      flag.position.set(px, 5.92 - (1 - Math.abs(k) / 6) * 0.35, ROUNDABOUT.z + k * 1.02);
      flag.rotation.x = Math.PI;
      west.add(flag);
      pennants.push(flag);
    }
  }

  // ---- North Row of West Arcade Shaded Colonnade Buildings (x = -19..-60, z = -42.6..-54.5) ----
  const northShops = [
    { x: -24.5, w: 11, h: 11.2, mat: mats.whiteMosaic, title: '东方大药房', sub: '医保定点 · 24小时售药', bg: '#16876a', awn: mats.awningGreen },
    { x: -35.5, w: 11, h: 12.6, mat: mats.creamMosaic, title: '新华照相馆', sub: '柯达富士冲印 · 艺术彩照', bg: '#e6b822', awn: mats.awningRed },
    { x: -46.5, w: 11, h: 10.6, mat: mats.mintTile, title: '新世纪文具行', sub: '学生用品 · 贴纸 · 漫画书', bg: '#217cc9', awn: mats.awningBlue },
    { x: -56.0, w: 8.5, h: 11.8, mat: mats.peachMosaic, title: '金龙钟表行', sub: '精修名表 · 电池配镜', bg: '#a83c36', awn: mats.awningRed },
  ];
  for (const s of northShops) {
    // Recessed ground-floor shopfront (leaves a deep cool 3.2m shaded colonnade at z=-42.6..-45.6!)
    box(s.w - 0.1, 3.8, 8.6, s.x, 2.04, -50.1, s.mat, west);
    // Upper 2nd-3rd story overhanging over the shaded walkway to z = -42.3!
    box(s.w - 0.08, s.h - 3.8, 12.2, s.x, 3.8 + (s.h - 3.8) / 2, -48.4, s.mat, west);
    // Terrazzo arcade floor
    box(s.w, 0.16, 3.4, s.x, 0.08, -44.1, mats.terrazzo, west, false);
    // Upper story glazed windows with crisp aluminum frames, sills & mullions + hanging AC outdoor units!
    for (let fl = 0; fl < 2; fl++) {
      const wy = 5.6 + fl * 3.1;
      for (const dx of [-s.w * 0.28, 0, s.w * 0.28]) {
        box(2.26, 1.72, 0.12, s.x + dx, wy, -42.28, mats.curb, west, false);
        box(2.04, 1.50, 0.16, s.x + dx, wy, -42.24, fl === 0 ? mats.windowCool : mats.windowWarm, west, false);
        box(0.06, 1.52, 0.18, s.x + dx, wy, -42.22, mats.curb, west, false);
        box(2.38, 0.10, 0.24, s.x + dx, wy - 0.88, -42.20, mats.curb, west, false);
      }
      // Classic dripping white AC outdoor unit with dark fan grille
      box(0.86, 0.56, 0.36, s.x + s.w * 0.34, wy - 0.6, -42.08, mats.curb, west);
      box(0.38, 0.38, 0.05, s.x + s.w * 0.34 - 0.14, wy - 0.6, -41.88, mats.darkIron, west, false);
    }
    // Shopfront glowing display window
    box(s.w * 0.72, 2.5, 0.14, s.x, 1.55, -45.72, mats.windowWarm, west, false);
    // Striped canvas awning projecting over the sidewalk
    const awn = new THREE.Mesh(g(new THREE.PlaneGeometry(s.w - 0.6, 1.85)), s.awn);
    awn.position.set(s.x, 3.65, -41.55);
    awn.rotation.x = -Math.PI / 2 + 0.36;
    awn.castShadow = true;
    west.add(awn);
    // Crisp glossy 2000s signboard along arcade fascia
    const smat = mats.signMaterial({
      title: s.title,
      subtitle: s.sub,
      bg: s.bg,
      fg: '#ffffff',
      border: '#fff2b2',
      glow: true,
    });
    const sign = new THREE.Mesh(g(new THREE.PlaneGeometry(s.w - 0.8, 1.38)), smat);
    sign.position.set(s.x, 4.48, -42.22);
    west.add(sign);
  }
  // Colonnade pillars along North arcade (z = -42.6)
  for (let cx = -21; cx >= -57; cx -= 6) {
    box(0.58, 3.85, 0.58, cx, 2.06, -42.6, mats.whiteMosaic, west);
  }

  // ---- South Row of West Arcade (West of Cybercafe: x=-42.5..-60, plus upper stories OVER Cybercafe!) ----
  // Upper floors sitting seamlessly above our walkable Cybercafe (y = 4.2..11.2, x = -24.5..-41.5, z = -29.8..-17.4)
  box(17.2, 6.8, 12.2, -33.0, 7.6, -23.6, mats.whiteMosaic, west);
  box(17.2, 0.25, 2.2, -33.0, 4.18, -28.9, mats.curb, west);
  for (const dx of [-6, -2, 2, 6]) {
    for (const [wy, wmat] of [[6.2, mats.windowCool], [9.2, mats.windowWarm]] as const) {
      box(2.34, 1.72, 0.12, -33.0 + dx, wy, -29.72, mats.curb, west, false);
      box(2.12, 1.50, 0.16, -33.0 + dx, wy, -29.76, wmat, west, false);
      box(0.06, 1.52, 0.18, -33.0 + dx, wy, -29.78, mats.curb, west, false);
      box(2.44, 0.10, 0.22, -33.0 + dx, wy - 0.88, -29.80, mats.curb, west, false);
    }
    box(0.84, 0.54, 0.34, -33.0 + dx + 1.2, 5.5, -29.86, mats.curb, west);
  }
  // Colonnade pillars along South arcade (z = -29.4, skipping doorway x = -33)
  for (let cx = -21; cx >= -57; cx -= 6) {
    if (cx === -33) continue;
    box(0.58, 4.15, 0.58, cx, 2.15, -29.4, mats.whiteMosaic, west);
  }

  // Further West South shops: Youth Barbershop (青春理发店) & Golden Dragon Billiards (金龙台球厅)
  const southShops = [
    { x: -46.8, w: 9.0, h: 10.8, mat: mats.peachMosaic, title: '青春美发屋', sub: '洗剪吹 5 元 · 焗油烫发', bg: '#d9457c', awn: mats.awningRed },
    { x: -55.8, w: 8.8, h: 11.6, mat: mats.creamMosaic, title: '金龙台球厅', sub: '斯诺克 · 冰镇啤酒 · 空调开放', bg: '#235c9c', awn: mats.awningBlue },
  ];
  for (const s of southShops) {
    box(s.w - 0.1, 3.9, 10.8, s.x, 2.08, -21.0, s.mat, west);
    box(s.w - 0.08, s.h - 3.9, 13.8, s.x, 3.9 + (s.h - 3.9) / 2, -22.5, s.mat, west);
    box(s.w, 0.16, 3.4, s.x, 0.08, -28.0, mats.terrazzo, west, false);
    box(s.w * 0.72, 2.45, 0.14, s.x, 1.55, -26.48, mats.windowCool, west, false);
    const awn = new THREE.Mesh(g(new THREE.PlaneGeometry(s.w - 0.6, 1.85)), s.awn);
    awn.position.set(s.x, 3.65, -30.3);
    awn.rotation.x = Math.PI / 2 - 0.36;
    west.add(awn);
    const smat = mats.signMaterial({ title: s.title, subtitle: s.sub, bg: s.bg, fg: '#fff', border: '#ffe8a8', glow: true });
    const sign = new THREE.Mesh(g(new THREE.PlaneGeometry(s.w - 0.8, 1.38)), smat);
    sign.position.set(s.x, 4.55, -29.48);
    sign.rotation.y = Math.PI;
    west.add(sign);
  }

  // Rotating classic red-white-blue Barber Pole outside 青春美发屋!
  const barberCanvas = document.createElement('canvas');
  barberCanvas.width = barberCanvas.height = 128;
  const bctx = barberCanvas.getContext('2d')!;
  bctx.fillStyle = '#ffffff';
  bctx.fillRect(0, 0, 128, 128);
  bctx.lineWidth = 18;
  for (let i = -2; i < 6; i++) {
    bctx.strokeStyle = i % 2 === 0 ? '#e33b44' : '#2576d9';
    bctx.beginPath();
    bctx.moveTo(i * 44, 0);
    bctx.lineTo(i * 44 + 128, 128);
    bctx.stroke();
  }
  const barberTex = new THREE.CanvasTexture(barberCanvas);
  barberTex.wrapS = barberTex.wrapT = THREE.RepeatWrapping;
  barberTex.colorSpace = THREE.SRGBColorSpace;
  const barberPole = new THREE.Mesh(
    g(new THREE.CylinderGeometry(0.13, 0.13, 1.15, 16)),
    mats.trackEmissive(m(new THREE.MeshStandardMaterial({ map: barberTex, emissiveMap: barberTex, emissive: '#ffffff', roughness: 0.22 })), 0.2, 1.25),
  );
  barberPole.position.set(-43.4, 2.15, -29.85);
  west.add(barberPole);

  // West end closing T-junction residential block with full window facade
  const flankAptA = mats.apartmentFacadeMaterial('#eee6d8', 5);
  const flankAptB = mats.apartmentFacadeMaterial('#e8eff2', 6);
  const flankAptC = mats.apartmentFacadeMaterial('#ebd8c8', 7);
  box(9.0, 14.2, 28.0, -65.5, 7.1, ROUNDABOUT.z, flankAptA, west);
  box(9.4, 0.6, 28.4, -65.5, 14.4, ROUNDABOUT.z, mats.paintedSteel, west);

  // Parked 28-inch bicycles along the arcade edge
  const addBicycle = (bx: number, bz: number, rotY: number, frameMat: THREE.Material) => {
    const bike = new THREE.Group();
    bike.position.set(bx, 0.14, bz);
    bike.rotation.y = rotY;
    west.add(bike);
    for (const dx of [-0.54, 0.54]) {
      const wheel = new THREE.Mesh(g(new THREE.TorusGeometry(0.32, 0.035, 8, 18)), mats.darkIron);
      wheel.position.set(dx, 0.34, 0);
      bike.add(wheel);
    }
    box(0.88, 0.05, 0.05, 0, 0.68, 0, frameMat, bike);
    box(0.05, 0.64, 0.05, -0.18, 0.56, 0, frameMat, bike);
    box(0.05, 0.72, 0.05, 0.42, 0.62, 0, mats.chrome, bike);
    box(0.05, 0.05, 0.52, 0.42, 0.96, 0, mats.chrome, bike);
    box(0.24, 0.08, 0.16, -0.22, 0.90, 0, mats.darkIron, bike);
  };
  addBicycle(-23.2, -30.8, 0.35, mats.paintedSteel);
  addBicycle(-24.4, -30.9, 0.5, mats.redSteel);
  addBicycle(-37.8, -41.1, -0.3, mats.paintedSteel);
  addBicycle(-10.2, -22.5, 1.2, mats.redSteel);

  // Concrete utility poles + sagging bundled black summer cables along West & East avenues
  const poles: [number, number][] = [
    [-19, -41.9], [-36, -41.9], [-53, -41.9],
    [19, -41.9], [44, -41.9],
    [-8.0, -14.0], [-8.0, 2.0],
  ];
  for (const [px, pz] of poles) {
    const pole = new THREE.Mesh(g(new THREE.CylinderGeometry(0.11, 0.16, 8.6, 10)), mats.concrete);
    pole.position.set(px, 4.3, pz);
    pole.castShadow = true;
    west.add(pole);
    box(1.5, 0.12, 0.12, px, 7.9, pz, mats.darkIron, west);
    // Warm sodium streetlamp arm projecting over road
    const arm = new THREE.Mesh(g(new THREE.CylinderGeometry(0.035, 0.04, 1.8, 8).rotateX(Math.PI / 2)), mats.chrome);
    arm.position.set(px, 7.25, pz + (pz < -36 ? 0.85 : -0.85));
    west.add(arm);
    const bulb = new THREE.Mesh(g(new THREE.BoxGeometry(0.45, 0.16, 0.28)), mats.lampGlow);
    bulb.position.set(px, 7.15, pz + (pz < -36 ? 1.68 : -1.68));
    west.add(bulb);
  }
  // Sagging cables connecting West avenue poles
  const wirePairs: [[number, number], [number, number]][] = [
    [[-19, -41.9], [-36, -41.9]],
    [[-36, -41.9], [-53, -41.9]],
    [[19, -41.9], [44, -41.9]],
    [[-8.0, -14.0], [-8.0, 2.0]],
  ];
  for (const [[x1, z1], [x2, z2]] of wirePairs) {
    for (const dy of [0, -0.35]) {
      const pts = Array.from({ length: 11 }, (_, i) => {
        const t = i / 10;
        return new THREE.Vector3(
          THREE.MathUtils.lerp(x1, x2, t),
          7.85 + dy - Math.sin(t * Math.PI) * 0.72,
          THREE.MathUtils.lerp(z1, z2, t),
        );
      });
      const wire = new THREE.Mesh(g(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 14, 0.022, 5, false)), mats.darkIron);
      west.add(wire);
    }
  }
  reflectInWater(west);

  // ==================== 3. EAST AVENUE: RED STAR OLD CINEMA (红星电影院) ====================
  const cinema = new THREE.Group();
  cinema.name = '红星电影院';
  root.add(cinema);

  // Grand auditorium rear hall (x=23..43, z=-66..-51.4, height 13.8m)
  box(20.0, 13.8, 14.8, 33.0, 6.9, -58.8, mats.creamMosaic, cinema);
  // Decorative red terracotta horizontal ribs & true extruded 5-pointed Red Star emblem on top!
  box(20.6, 0.75, 15.2, 33.0, 13.8, -58.8, mats.terracotta, cinema);
  const starShape = new THREE.Shape();
  for (let i = 0; i < 10; i++) {
    const rad = i % 2 === 0 ? 1.42 : 0.58;
    const a = (i / 10) * Math.PI * 2 + Math.PI / 2;
    if (i === 0) starShape.moveTo(Math.cos(a) * rad, Math.sin(a) * rad);
    else starShape.lineTo(Math.cos(a) * rad, Math.sin(a) * rad);
  }
  starShape.closePath();
  const starGeo = g(new THREE.ExtrudeGeometry(starShape, { depth: 0.34, bevelEnabled: true, bevelSize: 0.06, bevelThickness: 0.06 }));
  starGeo.center();
  const starMat = mats.trackEmissive(m(new THREE.MeshStandardMaterial({ color: '#e62e2e', emissive: '#ff4438', roughness: 0.25 })), 0.35, 2.8);
  const starCrest = new THREE.Mesh(starGeo, starMat);
  starCrest.position.set(33.0, 15.65, -51.4);
  cinema.add(starCrest);

  // Open covered terrazzo lobby (x=25..41, z=-51.4..-44.2, raised y=0.56) + wide entrance steps
  box(16.6, 0.56, 7.6, 33.0, 0.28, -47.8, mats.terrazzo, cinema);
  for (let st = 0; st < 3; st++) {
    box(16.2, 0.14, 0.65, 33.0, 0.21 + st * 0.14, -43.0 - st * 0.62, mats.curb, cinema);
  }
  // Wing piers framing the open lobby + overhanging curved marquee canopy
  box(3.2, 9.6, 7.4, 23.2, 4.8, -47.8, mats.whiteMosaic, cinema);
  box(3.2, 9.6, 7.4, 42.8, 4.8, -47.8, mats.whiteMosaic, cinema);
  box(23.0, 4.2, 8.2, 33.0, 7.6, -47.4, mats.terracotta, cinema);
  // Iconic glowing marquee header 「红星电影院」 + glowing amber light-bulb rim
  const cinemaSign = mats.signMaterial({
    title: '★  红 星 电 影 院  ★',
    subtitle: 'RED STAR CINEMA · 立体声宽银幕 · 票价 5 元',
    bg: '#b52424',
    bg2: '#8a1616',
    fg: '#fff2b2',
    border: '#ffd65c',
    accent: '#9cf0ff',
    glow: true,
    width: 1024,
    height: 224,
  });
  const cinemaPlaque = new THREE.Mesh(g(new THREE.PlaneGeometry(15.6, 2.6)), cinemaSign);
  cinemaPlaque.position.set(33.0, 7.65, -43.22);
  cinema.add(cinemaPlaque);
  for (let b = -14; b <= 14; b++) {
    const bulb = new THREE.Mesh(g(new THREE.SphereGeometry(0.085, 8, 6)), mats.neonAmber);
    bulb.position.set(33.0 + b * 0.56, 5.75, -43.25);
    cinema.add(bulb);
  }
  // Four large backlit 2000s Movie Poster Lightboxes along the rear lobby wall!
  for (let i = 0; i < 4; i++) {
    const px = 27.6 + i * 3.6;
    box(2.45, 3.35, 0.16, px, 2.55, -51.32, mats.darkIron, cinema, false);
    const poster = new THREE.Mesh(g(new THREE.PlaneGeometry(2.22, 3.12)), mats.posterMaterial(i));
    poster.position.set(px, 2.55, -51.22);
    cinema.add(poster);
  }
  // Warm cinema lobby ceiling glow strips + sittable waiting bench
  for (const lx of [28.5, 33.0, 37.5]) {
    box(2.2, 0.12, 0.45, lx, 5.42, -47.5, mats.lampGlow, cinema, false);
  }
  box(2.4, 0.1, 0.56, 33.0, 1.04, -49.6, mats.warmWood, cinema);
  box(2.4, 0.42, 0.08, 33.0, 1.3, -49.85, mats.warmWood, cinema);
  for (const dx of [-0.95, 0.95]) box(0.12, 0.46, 0.46, 33.0 + dx, 0.8, -49.6, mats.darkIron, cinema);
  const cTable = new THREE.Mesh(g(new THREE.CylinderGeometry(0.32, 0.25, 0.58, 14)), mats.terrazzo);
  cTable.position.set(34.6, 0.85, -49.55);
  cinema.add(cTable);

  // Far East buildings closing East Avenue nicely with real architectural window facades
  box(15.5, 10.6, 13.0, 54.5, 5.3, -51.2, flankAptB, cinema);
  box(9.5, 13.5, 28.0, 67.2, 6.75, ROUNDABOUT.z, flankAptA, cinema);
  box(9.9, 0.6, 28.4, 67.2, 13.7, ROUNDABOUT.z, mats.paintedSteel, cinema);
  const eastSign = mats.signMaterial({ title: '东街百货商场', subtitle: '针织日用 · 凉席电扇', bg: '#2877a8', fg: '#fff', border: '#ffd966', glow: true });
  const eastPlaque = new THREE.Mesh(g(new THREE.PlaneGeometry(9.2, 1.65)), eastSign);
  eastPlaque.position.set(54.5, 4.4, -44.62);
  cinema.add(eastPlaque);

  reflectInWater(cinema);

  // ==================== 4. SOUTH GATEWAY BOULEVARD, BUS STOP & NEWSSTAND ====================
  const south = new THREE.Group();
  south.name = '十字镇南街入口';
  root.add(south);

  // Flanking south avenue buildings (full windowed residential facades visible from entry & rooftop!)
  box(10.8, 10.4, 11.4, -18.5, 5.2, 2.2, flankAptA, south);
  box(11.2, 0.55, 11.8, -18.5, 10.6, 2.2, mats.paintedSteel, south);
  box(13.0, 9.8, 11.4, 17.2, 4.9, 2.2, flankAptC, south);
  box(13.4, 0.55, 11.8, 17.2, 10.0, 2.2, mats.terracotta, south);

  // Green-and-yellow 2000s County Newsstand (十字街报刊亭) at x=-10.4, z=0.9
  const kiosk = new THREE.Group();
  kiosk.position.set(-10.4, 0.14, 0.9);
  south.add(kiosk);
  const kioskGreen = m(new THREE.MeshStandardMaterial({ color: '#1f7a56', roughness: 0.44 }));
  box(3.4, 2.55, 2.4, 0, 1.28, 0, kioskGreen, kiosk);
  box(3.9, 0.34, 2.95, 0, 2.66, 0, mats.curb, kiosk);
  const kioskSign = mats.signMaterial({
    title: '邮政报刊亭',
    subtitle: '故事会 · 读者 · 足球周刊 · 话费充值',
    bg: '#146947',
    fg: '#fff6c4',
    border: '#ffd64d',
    glow: true,
    width: 640,
    height: 160,
  });
  const kp = new THREE.Mesh(g(new THREE.PlaneGeometry(3.2, 0.68)), kioskSign);
  kp.position.set(1.72, 2.35, 0);
  kp.rotation.y = Math.PI / 2;
  kiosk.add(kp);
  box(0.08, 1.15, 1.85, 1.71, 1.42, 0, mats.snackShelfMaterial('snacks'), kiosk, false);

  // Bus Stop Shelter (1路 · 世纪广场站) on East curb (x=7.8, z=-0.6) with sittable waiting bench!
  const busStop = new THREE.Group();
  busStop.position.set(7.8, 0.14, -0.6);
  south.add(busStop);
  box(0.14, 2.65, 4.4, 0.9, 1.32, 0, mats.shopGlass, busStop, false);
  for (const dz of [-2.1, 0, 2.1]) box(0.12, 2.75, 0.12, 0.9, 1.38, dz, mats.paintedSteel, busStop);
  box(1.9, 0.14, 4.8, 0.15, 2.78, 0, mats.paintedSteel, busStop);
  const busSignMat = mats.signMaterial({
    title: '1路 · 世纪广场站',
    subtitle: '火车站 — 十字道口 — 世纪商厦 — 红星影院 — 汽车总站',
    bg: '#1c78c8',
    fg: '#ffffff',
    border: '#a8ecff',
    glow: true,
    width: 768,
    height: 192,
  });
  const busPlaque = new THREE.Mesh(g(new THREE.PlaneGeometry(3.8, 0.92)), busSignMat);
  busPlaque.position.set(0.82, 1.85, 0);
  busPlaque.rotation.y = -Math.PI / 2;
  busStop.add(busPlaque);
  // Waiting bench facing West onto the railway crossing!
  box(0.48, 0.08, 2.2, 0.36, 0.5, 0, mats.warmWood, busStop);
  for (const dz of [-0.9, 0.9]) box(0.42, 0.48, 0.1, 0.36, 0.24, dz, mats.darkIron, busStop);

  // South Return-Door Gateway Portico (framing the return door to Dream Rotunda at x=0, z=6.08)
  box(11.8, 4.4, 1.8, -7.1, 2.2, 6.45, mats.whiteMosaic, south);
  box(9.8, 4.4, 1.8, 6.1, 2.2, 6.45, mats.whiteMosaic, south);
  box(4.6, 1.4, 2.0, 0, 4.35, 6.45, mats.paintedSteel, south);
  const gateBanner = mats.signMaterial({
    title: '千 禧 十 字 镇 · 2002',
    subtitle: '返回梦境圆厅 ↩',
    bg: '#1a659e',
    fg: '#fff7d6',
    border: '#ffd670',
    glow: true,
    width: 640,
    height: 160,
  });
  const gatePlaque = new THREE.Mesh(g(new THREE.PlaneGeometry(4.2, 0.95)), gateBanner);
  gatePlaque.position.set(0, 4.35, 5.42);
  gatePlaque.rotation.y = Math.PI;
  south.add(gatePlaque);

  let wheelSpin = 0;
  let targetWheelSpin = 0;

  return {
    clockWheelPos,
    telescopePos,
    rooftopBenchSeat: {
      position: new THREE.Vector3(rBenchX, LEVEL3_Y + 1.24, rBenchZ + 0.2),
      yaw: Math.PI, // Facing South (+Z) over the roundabout, railway, and park!
      pitch: -0.14,
      keepsakePosition: new THREE.Vector3(rBenchX + 1.6, LEVEL3_Y + 0.64, rBenchZ + 0.12),
    },
    cinemaBenchSeat: {
      position: new THREE.Vector3(33.0, 1.72, -49.35),
      yaw: Math.PI,
      pitch: -0.02,
      keepsakePosition: new THREE.Vector3(34.6, 1.18, -49.55),
    },
    busStopSeat: {
      position: new THREE.Vector3(7.95, 1.26, -0.6),
      yaw: Math.PI * 0.42, // Looking northwest toward the railway crossing & roundabout!
      pitch: 0.0,
      keepsakePosition: new THREE.Vector3(7.95, 0.68, 0.35),
    },
    spinClockWheel() {
      targetWheelSpin += Math.PI * 0.667;
    },
    update(time: number, clockHours: number, _nightFactor: number) {
      // Sway summer pennants & rotate barber pole
      for (let i = 0; i < pennants.length; i++) {
        pennants[i].rotation.z = Math.sin(time * 2.8 + i * 0.6) * 0.14;
      }
      barberPole.rotation.y = time * 1.9;
      starCrest.rotation.y = time * 0.55;

      // Update live 4-faced Clock Tower hands
      const hAngle = -((clockHours % 12) / 12) * Math.PI * 2;
      const mAngle = -((clockHours % 1) * Math.PI * 2);
      for (const h of hourHands) h.rotation.z = hAngle;
      for (const mHand of minHands) mHand.rotation.z = mAngle;

      // Smoothly rotate the interactive brass clock wheel when wound
      wheelSpin += (targetWheelSpin - wheelSpin) * 0.12;
      wheelRing.rotation.z = wheelSpin;
    },
    dispose() {
      geos.forEach(geo => geo.dispose());
      extraMats.forEach(mat => mat.dispose());
      dialTex.dispose();
      barberTex.dispose();
    },
  };
}
