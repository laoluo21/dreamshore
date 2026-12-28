import * as THREE from 'three';
import type { DeskComputer, RoomSeat, ThemeRoom } from './room-kit.ts';
import type { TownMaterials } from './town-materials.ts';
import { reflectInWater } from './town-world.ts';
import { CYBER_ZONE, STORE_ZONE } from './town-plan.ts';

export interface TownInteriorsController {
  cyberSeat: RoomSeat;
  crtTvPos: THREE.Vector3;
  kiddieRidePos: THREE.Vector3;
  payphonePos: THREE.Vector3;
  keepsake: NonNullable<ThemeRoom['keepsake']>;
  cycleTvChannel(): string;
  triggerKiddieRide(): void;
  update(time: number, dt: number, nightFactor: number): void;
  dispose(): void;
}

/**
 * Builds the two deeply crafted, fully walkable 2000s interiors:
 * 1. 「极速时空」音像网吧 (Audio-Video Rental & Internet Cafe) with VCD/DVD racks,
 *    interactive CRT television, and clickable 3D Windows-2002 CRT desktop at Machine #07.
 * 2. 「清凉一夏」街角小卖部 (Corner Convenience Store) with snack shelves, blue glass
 *    freezer, interactive kiddie ride, IC payphone, and the chilled Orange Glass Soda keepsake.
 */
export function buildTownInteriors(scene: THREE.Scene, mats: TownMaterials): TownInteriorsController {
  const root = new THREE.Group();
  root.name = '千禧十字镇 · 可入内商铺';
  scene.add(root);

  const geos: THREE.BufferGeometry[] = [];
  const extraMats: THREE.Material[] = [];
  const extraTex: THREE.Texture[] = [];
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

  // ==================== 1. 「清凉一夏」街角小卖部 (STORE_ZONE: x=-20.5..-11.5, z=-23.0..-14.2) ====================
  const store = new THREE.Group();
  store.name = '清凉一夏小卖部';
  root.add(store);

  const sx0 = STORE_ZONE.x0;
  const sx1 = STORE_ZONE.x1;
  const sz0 = STORE_ZONE.z0;
  const sz1 = STORE_ZONE.z1;
  const scx = (sx0 + sx1) / 2; // -16.0
  const scz = (sz0 + sz1) / 2; // -18.6
  const sw = sx1 - sx0; // 9.0
  const sd = sz1 - sz0; // 8.8
  const sh = 3.85;

  // Floor, Suspended Acoustic Tile Ceiling & Exterior Roof
  box(sw, 0.16, sd, scx, 0.08, scz, mats.terrazzo, store, false);
  box(sw - 0.1, 0.12, sd - 0.1, scx, sh + 0.02, scz, mats.acousticCeiling, store, false);
  box(sw + 0.6, 0.26, sd + 0.6, scx, sh + 0.22, scz, mats.whiteMosaic, store);
  // Decorative 2000s turquoise parapet band above store roof
  box(sw + 0.8, 0.9, sd + 0.8, scx, sh + 0.72, scz, mats.mintTile, store);

  const storeWallMat = m(new THREE.MeshStandardMaterial({ color: '#f4faf5', roughness: 0.62 }));
  const storeDado = m(new THREE.MeshStandardMaterial({ color: '#c4e2d5', roughness: 0.52 }));
  // West, East, South back walls + mint wainscoting band
  box(0.32, sh, sd, sx0, sh / 2 + 0.14, scz, mats.whiteMosaic, store);
  box(0.32, sh, sd, sx1, sh / 2 + 0.14, scz, mats.whiteMosaic, store);
  box(sw, sh, 0.32, scx, sh / 2 + 0.14, sz1, storeWallMat, store);
  box(sw - 0.3, 1.15, 0.06, scx, 0.72, sz1 - 0.18, storeDado, store, false);
  // North storefront wall with wide open walkable doorway (x = -16.6..-13.6) & big display glass windows!
  box(3.8, sh, 0.28, -18.6, sh / 2 + 0.14, sz0, mats.whiteMosaic, store);
  box(2.1, sh, 0.28, -12.45, sh / 2 + 0.14, sz0, mats.whiteMosaic, store);
  box(3.4, 1.15, 0.28, -15.1, sh - 0.42, sz0, mats.whiteMosaic, store);
  // Clear glass storefront panes flanking doorway
  box(2.8, 2.2, 0.06, -18.5, 1.85, sz0 - 0.02, mats.shopGlass, store, false);
  box(1.5, 2.2, 0.06, -12.45, 1.85, sz0 - 0.02, mats.shopGlass, store, false);
  // Bright red-and-white striped corner store awning + glowing signboard!
  const storeAwn = new THREE.Mesh(g(new THREE.PlaneGeometry(sw + 0.4, 1.95)), mats.awningRed);
  storeAwn.position.set(scx, 3.32, sz0 - 0.92);
  storeAwn.rotation.x = Math.PI / 2 - 0.34;
  storeAwn.castShadow = true;
  store.add(storeAwn);
  const storeSignMat = mats.signMaterial({
    title: '清凉一夏 · 小卖部',
    subtitle: '冰镇汽水 · 老冰棍 · 零食烟酒 · IC卡公话',
    bg: '#e03e36',
    bg2: '#ff7b3b',
    fg: '#fffce8',
    border: '#ffe570',
    glow: true,
    width: 896,
    height: 208,
  });
  const storePlaque = new THREE.Mesh(g(new THREE.PlaneGeometry(sw - 0.4, 1.48)), storeSignMat);
  storePlaque.position.set(scx, sh + 0.68, sz0 - 0.44);
  storePlaque.rotation.y = Math.PI;
  store.add(storePlaque);
  // Side east signboard facing the main roundabout avenue!
  const sidePlaque = new THREE.Mesh(g(new THREE.PlaneGeometry(5.6, 1.25)), storeSignMat);
  sidePlaque.position.set(sx1 + 0.44, sh + 0.68, scz);
  sidePlaque.rotation.y = Math.PI / 2;
  store.add(sidePlaque);

  // Cool white fluorescent ceiling tubes + interior point light
  const fluoMat = mats.trackEmissive(
    m(new THREE.MeshStandardMaterial({ color: '#f2ffff', emissive: '#dffaff', roughness: 0.2 })),
    1.2,
    2.4,
  );
  for (const fx of [-18.2, -13.8]) {
    box(0.14, 0.08, 3.8, fx, sh - 0.06, scz, fluoMat, store, false);
  }
  const storeLight = new THREE.PointLight('#eefcff', 5.2, 12.5, 1.4);
  storeLight.position.set(scx, sh - 0.45, scz);
  store.add(storeLight);

  // Spinning ceiling fan inside the convenience store
  const storeFan = new THREE.Group();
  storeFan.position.set(scx, sh - 0.42, scz - 0.4);
  store.add(storeFan);
  storeFan.add(new THREE.Mesh(g(new THREE.CylinderGeometry(0.04, 0.04, 0.42, 8)), mats.curb));
  for (let b = 0; b < 3; b++) {
    const blade = new THREE.Mesh(g(new THREE.BoxGeometry(0.16, 0.02, 0.72)), mats.paintedSteel);
    const a = (b / 3) * Math.PI * 2;
    blade.position.set(Math.sin(a) * 0.4, -0.18, Math.cos(a) * 0.4);
    blade.rotation.y = a;
    storeFan.add(blade);
  }

  // Tall colorful Beverage & Snack Shelves along West & South walls
  const drinkMat = mats.snackShelfMaterial('drinks');
  const snackMat = mats.snackShelfMaterial('snacks');
  box(0.75, 2.35, 4.4, -19.65, 1.33, -19.4, mats.curb, store);
  const westShelfFace = new THREE.Mesh(g(new THREE.PlaneGeometry(4.2, 2.15)), drinkMat);
  westShelfFace.position.set(-19.25, 1.36, -19.4);
  westShelfFace.rotation.y = Math.PI / 2;
  store.add(westShelfFace);

  // Back wall snack counter + 3D framed shelf + candy jars with lids + 2002 July Calendar & Soda Posters!
  box(3.4, 0.96, 1.35, -18.0, 0.64, -15.5, mats.warmWood, store);
  box(3.52, 0.08, 1.46, -18.0, 1.14, -15.5, mats.terrazzo, store);
  // Decorative wood slats on front of counter
  for (let i = 0; i < 9; i++) box(0.05, 0.84, 0.05, -19.5 + i * 0.38, 0.62, -16.18, mats.darkIron, store, false);
  const backRack = new THREE.Mesh(g(new THREE.PlaneGeometry(3.4, 2.2)), snackMat);
  backRack.position.set(-18.0, 1.85, -14.42);
  backRack.rotation.y = Math.PI;
  store.add(backRack);
  // Rich nostalgic 2000s wall posters filling the south back wall above the freezer & counter!
  const calMesh = new THREE.Mesh(g(new THREE.PlaneGeometry(0.76, 1.02)), mats.interiorPosterMaterial('calendar'));
  calMesh.position.set(-15.55, 2.22, -14.40);
  calMesh.rotation.y = Math.PI;
  const sodaAdMesh = new THREE.Mesh(g(new THREE.PlaneGeometry(1.12, 1.48)), mats.interiorPosterMaterial('soda-ad'));
  sodaAdMesh.position.set(-14.15, 2.32, -14.40);
  sodaAdMesh.rotation.y = Math.PI;
  const priceMesh = new THREE.Mesh(g(new THREE.PlaneGeometry(1.06, 1.42)), mats.interiorPosterMaterial('price-list'));
  priceMesh.position.set(-12.70, 2.30, -14.40);
  priceMesh.rotation.y = Math.PI;
  store.add(calMesh, sodaAdMesh, priceMesh);

  // Real 3D glass candy jars with metal lids + colorful snack boxes on counter!
  const jarColors = ['#ff5964', '#ffd23f', '#42c97a', '#ff82b2'];
  jarColors.forEach((hex, idx) => {
    const jx = -19.1 + idx * 0.34;
    const jar = new THREE.Mesh(
      g(new THREE.CylinderGeometry(0.11, 0.11, 0.24, 14)),
      m(new THREE.MeshStandardMaterial({ color: hex, roughness: 0.24 })),
    );
    jar.position.set(jx, 1.30, -15.65);
    const lid = new THREE.Mesh(g(new THREE.CylinderGeometry(0.115, 0.115, 0.035, 14)), mats.chrome);
    lid.position.set(jx, 1.435, -15.65);
    store.add(jar, lid);
  });
  // Stacked 3D drink cartons & soda bottles on the right half of the counter
  for (let b = 0; b < 4; b++) {
    const col = ['#ff7c1f', '#27ae60', '#e74c3c', '#2980b9'][b];
    const can = new THREE.Mesh(
      g(new THREE.CylinderGeometry(0.055, 0.055, 0.18, 12)),
      m(new THREE.MeshStandardMaterial({ color: col, roughness: 0.28, metalness: 0.35 })),
    );
    can.position.set(-17.45 + b * 0.18, 1.27, -15.72);
    store.add(can);
  }
  // 3D shelf ledges projecting from the west beverage wall so it feels truly dimensional
  for (let ly = 0.65; ly <= 2.25; ly += 0.52) {
    box(0.24, 0.04, 4.25, -19.18, ly, -19.4, mats.chrome, store, false);
  }

  // ---- Iconic Blue Glass-Lid Chest Freezer (卧式冰柜) holding Ice Pops & Orange Glass Sodas! ----
  const freezerX = -13.75;
  const freezerZ = -16.05;
  box(2.7, 0.88, 1.28, freezerX, 0.60, freezerZ, mats.whiteMosaic, store);
  box(2.76, 0.14, 1.34, freezerX, 1.05, freezerZ, mats.paintedSteel, store);
  // Cold inner tray visible beneath sliding clear glass lid
  box(2.42, 0.06, 1.02, freezerX, 0.88, freezerZ, m(new THREE.MeshStandardMaterial({ color: '#c8f4ff', emissive: '#6ad8f5', emissiveIntensity: 0.35 })), store, false);
  // Colorful rows of popsicles inside freezer
  const popColors = ['#5de874', '#ffdf59', '#ff7b89', '#fff7dc', '#ff9d3b'];
  for (let i = 0; i < 12; i++) {
    const px = freezerX - 0.95 + (i % 6) * 0.34;
    const pz = freezerZ - 0.24 + Math.floor(i / 6) * 0.42;
    box(0.22, 0.08, 0.12, px, 0.95, pz, m(new THREE.MeshStandardMaterial({ color: popColors[i % popColors.length], roughness: 0.35 })), store, false);
  }
  // Sliding glass lid
  box(2.55, 0.03, 1.12, freezerX, 1.11, freezerZ, mats.shopGlass, store, false);
  const freezerLabel = mats.signMaterial({
    title: '冷饮冰柜 · 橘子汽水 1元',
    bg: '#1c86d1',
    fg: '#ffffff',
    border: '#a6f1ff',
    glow: true,
    width: 512,
    height: 128,
  });
  const fl = new THREE.Mesh(g(new THREE.PlaneGeometry(2.4, 0.52)), freezerLabel);
  fl.position.set(freezerX, 0.58, freezerZ - 0.66);
  fl.rotation.y = Math.PI;
  store.add(fl);

  // ---- Keepsake Hero Object: Sculpted Chilled Orange Glass Soda Bottle (冰镇橘子玻璃瓶汽水) ----
  const bottle = new THREE.Group();
  bottle.name = '冰镇橘子汽水';
  const bottleProfile = [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(0.036, 0.0),
    new THREE.Vector2(0.038, 0.015),
    new THREE.Vector2(0.038, 0.13),
    new THREE.Vector2(0.032, 0.165),
    new THREE.Vector2(0.016, 0.215),
    new THREE.Vector2(0.015, 0.255),
    new THREE.Vector2(0.018, 0.262),
    new THREE.Vector2(0.013, 0.264),
  ];
  const bottleGlass = new THREE.Mesh(
    g(new THREE.LatheGeometry(bottleProfile, 20)),
    m(
      new THREE.MeshPhysicalMaterial({
        color: '#e5fbff',
        roughness: 0.08,
        metalness: 0.05,
        transparent: true,
        opacity: 0.44,
        clearcoat: 1,
        depthWrite: false,
      }),
    ),
  );
  bottle.add(bottleGlass);
  // Glowing golden-orange soda liquid inside
  const sodaLiquid = new THREE.Mesh(
    g(new THREE.CylinderGeometry(0.029, 0.033, 0.175, 16)),
    m(
      new THREE.MeshStandardMaterial({
        color: '#ff851b',
        emissive: '#ff5d00',
        emissiveIntensity: 0.35,
        roughness: 0.18,
      }),
    ),
  );
  sodaLiquid.position.y = 0.095;
  bottle.add(sodaLiquid);
  // Retro soda paper label & crimped gold cap
  const sodaLabelCanvas = document.createElement('canvas');
  sodaLabelCanvas.width = 256;
  sodaLabelCanvas.height = 96;
  const slc = sodaLabelCanvas.getContext('2d')!;
  slc.fillStyle = '#fff5d9';
  slc.fillRect(0, 0, 256, 96);
  slc.fillStyle = '#ff7214';
  slc.fillRect(0, 0, 256, 20);
  slc.fillRect(0, 76, 256, 20);
  slc.fillStyle = '#d94012';
  slc.font = 'bold 34px "PingFang SC", sans-serif';
  slc.textAlign = 'center';
  slc.fillText('橘子汽水', 128, 58);
  const sodaLabelTex = new THREE.CanvasTexture(sodaLabelCanvas);
  sodaLabelTex.colorSpace = THREE.SRGBColorSpace;
  extraTex.push(sodaLabelTex);
  const sodaLabel = new THREE.Mesh(
    g(new THREE.CylinderGeometry(0.039, 0.039, 0.068, 20, 1, true)),
    m(new THREE.MeshStandardMaterial({ map: sodaLabelTex, roughness: 0.45 })),
  );
  sodaLabel.position.y = 0.092;
  bottle.add(sodaLabel);
  const bottleCap = new THREE.Mesh(
    g(new THREE.CylinderGeometry(0.017, 0.019, 0.014, 14)),
    m(new THREE.MeshStandardMaterial({ color: '#ffd147', metalness: 0.72, roughness: 0.25 })),
  );
  bottleCap.position.y = 0.268;
  bottle.add(bottleCap);

  const pickupPos = new THREE.Vector3(freezerX - 0.65, 1.13, freezerZ - 0.36);
  bottle.position.copy(pickupPos);
  scene.add(bottle);

  // ---- Outside Store: Classic 2000s Yellow-Red Coin Kiddie Ride (摇摇车) & Green IC Payphone Booth ----
  const kiddieRidePos = new THREE.Vector3(-18.4, 0.85, -24.1);
  const kiddie = new THREE.Group();
  kiddie.position.set(kiddieRidePos.x, 0.14, kiddieRidePos.z);
  store.add(kiddie);
  box(0.82, 0.46, 0.56, 0, 0.23, 0, mats.paintedSteel, kiddie);
  const rideBody = new THREE.Group();
  rideBody.position.set(0, 0.52, 0);
  kiddie.add(rideBody);
  const rideYellow = m(new THREE.MeshStandardMaterial({ color: '#ffd13b', roughness: 0.26 }));
  const rideCar = new THREE.Mesh(g(new THREE.BoxGeometry(1.18, 0.54, 0.66)), rideYellow);
  rideCar.position.y = 0.26;
  rideCar.castShadow = true;
  rideBody.add(rideCar);
  box(0.68, 0.36, 0.62, -0.08, 0.66, 0, mats.redSteel, rideBody);
  // Headlights & steering wheel
  for (const dz of [-0.2, 0.2]) {
    const hl = new THREE.Mesh(g(new THREE.SphereGeometry(0.08, 10, 8)), mats.lampGlow);
    hl.position.set(0.61, 0.30, dz);
    rideBody.add(hl);
  }

  // Green 2000s China Telecom IC Card Payphone Booth (x=-11.0, z=-23.5)
  const payphonePos = new THREE.Vector3(-10.85, 1.35, -23.5);
  const phoneBooth = new THREE.Group();
  phoneBooth.position.set(payphonePos.x, 0.14, payphonePos.z);
  store.add(phoneBooth);
  const telGreen = m(new THREE.MeshStandardMaterial({ color: '#19875c', roughness: 0.38, metalness: 0.2 }));
  box(0.96, 2.38, 0.96, 0, 1.19, 0, mats.shopGlass, phoneBooth, false);
  for (const sx of [-0.46, 0.46]) for (const sz of [-0.46, 0.46]) box(0.08, 2.42, 0.08, sx, 1.21, sz, telGreen, phoneBooth);
  box(1.06, 0.28, 1.06, 0, 2.46, 0, telGreen, phoneBooth);
  box(0.32, 0.48, 0.16, 0, 1.38, -0.34, mats.paintedSteel, phoneBooth);
  const telSign = mats.signMaterial({ title: 'IC 公话', bg: '#13754e', fg: '#fff', border: '#a3ffd4', glow: true, width: 256, height: 128 });
  const tp = new THREE.Mesh(g(new THREE.PlaneGeometry(0.92, 0.24)), telSign);
  tp.position.set(0, 2.46, -0.54);
  tp.rotation.y = Math.PI;
  phoneBooth.add(tp);

  // ==================== 2. 「极速时空」音像网吧 (CYBER_ZONE: x=-41.5..-24.5, z=-28.0..-17.5) ====================
  const cyber = new THREE.Group();
  cyber.name = '极速时空音像网吧';
  root.add(cyber);

  const cx0 = CYBER_ZONE.x0;
  const cx1 = CYBER_ZONE.x1;
  const cz0 = CYBER_ZONE.z0;
  const cz1 = CYBER_ZONE.z1;
  const ccx = (cx0 + cx1) / 2; // -33.0
  const ccz = (cz0 + cz1) / 2; // -22.75
  const cw = cx1 - cx0; // 17.0
  const cd = cz1 - cz0; // 10.5
  const ch = 4.05;

  // Floor, Suspended Acoustic Ceiling & Cool Teal Walls with Wainscoting
  box(cw, 0.16, cd, ccx, 0.08, ccz, mats.terrazzo, cyber, false);
  box(cw - 0.1, 0.14, cd - 0.1, ccx, ch + 0.06, ccz, mats.acousticCeiling, cyber, false);
  const cyberWall = m(new THREE.MeshStandardMaterial({ color: '#d7ecee', roughness: 0.65 }));
  const cyberDado = m(new THREE.MeshStandardMaterial({ color: '#9bc4d1', roughness: 0.52 }));
  box(0.32, ch, cd, cx0, ch / 2 + 0.14, ccz, cyberWall, cyber);
  box(0.32, ch, cd, cx1, ch / 2 + 0.14, ccz, cyberWall, cyber);
  box(cw, ch, 0.32, ccx, ch / 2 + 0.14, cz1, cyberWall, cyber);
  box(cw - 0.3, 1.15, 0.06, ccx, 0.72, cz1 - 0.18, cyberDado, cyber, false);
  // Front North Glass Wall with wide open central doorway (x = -34.6..-31.0)
  box(6.7, ch, 0.26, -38.15, ch / 2 + 0.14, cz0, mats.whiteMosaic, cyber);
  box(6.3, ch, 0.26, -27.65, ch / 2 + 0.14, cz0, mats.whiteMosaic, cyber);
  box(4.0, 1.25, 0.26, -32.8, ch - 0.45, cz0, mats.whiteMosaic, cyber);
  // Large storefront glass panes showing VCD racks & glowing CRT monitors from outside!
  box(5.4, 2.35, 0.06, -38.1, 1.85, cz0 - 0.04, mats.shopGlass, cyber, false);
  box(5.1, 2.35, 0.06, -27.6, 1.85, cz0 - 0.04, mats.shopGlass, cyber, false);

  // Iconic fluttering clear PVC air-conditioning strip curtains at the top of the doorway!
  const pvcStrips: THREE.Mesh[] = [];
  const pvcMat = m(
    new THREE.MeshPhysicalMaterial({
      color: '#ccf7ff',
      transparent: true,
      opacity: 0.36,
      roughness: 0.12,
      side: THREE.DoubleSide,
      depthWrite: false,
    }),
  );
  for (let i = 0; i < 12; i++) {
    const strip = new THREE.Mesh(g(new THREE.PlaneGeometry(0.24, 0.85)), pvcMat);
    strip.position.set(-34.25 + i * 0.27, 2.52, cz0 - 0.02);
    cyber.add(strip);
    pvcStrips.push(strip);
  }

  // Grand glowing neon fascia signboard over the Cybercafe & VCD arcade entrance!
  const cyberSignMat = mats.signMaterial({
    title: '极速时空 · 音像网吧',
    subtitle: '正版 VCD/DVD 租借 1元/天  ★  宽带冲浪 2元/小时 · 空调开放',
    bg: '#133b87',
    bg2: '#0c7a9c',
    fg: '#7ff8ff',
    border: '#ff6ba9',
    accent: '#ffe878',
    glow: true,
    width: 1024,
    height: 224,
  });
  const cyberPlaque = new THREE.Mesh(g(new THREE.PlaneGeometry(15.8, 1.65)), cyberSignMat);
  cyberPlaque.position.set(ccx, 4.68, -29.52);
  cyberPlaque.rotation.y = Math.PI;
  cyber.add(cyberPlaque);
  // Glowing pink & cyan neon tube accents framing the shopfront
  box(15.6, 0.08, 0.08, ccx, 3.78, -29.55, mats.neonCyan, cyber, false);
  box(15.6, 0.08, 0.08, ccx, 5.56, -29.55, mats.neonPink, cyber, false);

  // Interior cool air-conditioned lighting + spinning ceiling fans
  for (const fx of [-38.0, -33.0, -28.0]) {
    box(0.14, 0.08, 6.4, fx, ch - 0.05, ccz, fluoMat, cyber, false);
  }
  const cyberLightA = new THREE.PointLight('#bdf4ff', 5.8, 16, 1.4);
  cyberLightA.position.set(-37.2, ch - 0.5, ccz);
  const cyberLightB = new THREE.PointLight('#9ce6ff', 5.8, 16, 1.4);
  cyberLightB.position.set(-28.4, ch - 0.5, ccz);
  cyber.add(cyberLightA, cyberLightB);

  const cyberFan = new THREE.Group();
  cyberFan.position.set(ccx, ch - 0.42, ccz - 0.5);
  cyber.add(cyberFan);
  cyberFan.add(new THREE.Mesh(g(new THREE.CylinderGeometry(0.04, 0.04, 0.42, 8)), mats.curb));
  for (let b = 0; b < 3; b++) {
    const blade = new THREE.Mesh(g(new THREE.BoxGeometry(0.18, 0.02, 0.85)), mats.curb);
    const a = (b / 3) * Math.PI * 2;
    blade.position.set(Math.sin(a) * 0.45, -0.18, Math.cos(a) * 0.45);
    blade.rotation.y = a;
    cyberFan.add(blade);
  }

  // ---- Left Bay: VCD / DVD / Cassette Rental Shelves ----
  const vcdA = mats.vcdShelfMaterial(1);
  const vcdB = mats.vcdShelfMaterial(2);
  // West wall full-height VCD rack
  box(0.75, 2.45, 8.0, -40.2, 1.38, -22.6, mats.warmWood, cyber);
  const westVcdFace = new THREE.Mesh(g(new THREE.PlaneGeometry(7.7, 2.2)), vcdA);
  westVcdFace.position.set(-39.78, 1.42, -22.6);
  westVcdFace.rotation.y = Math.PI / 2;
  cyber.add(westVcdFace);
  // Center double-sided walkable VCD island rack (x = -36.5, z = -24.5..-19.9)
  box(0.82, 1.82, 4.4, -36.5, 1.07, -22.2, mats.warmWood, cyber);
  const midVcdE = new THREE.Mesh(g(new THREE.PlaneGeometry(4.2, 1.62)), vcdB);
  midVcdE.position.set(-36.06, 1.12, -22.2);
  midVcdE.rotation.y = Math.PI / 2;
  const midVcdW = new THREE.Mesh(g(new THREE.PlaneGeometry(4.2, 1.62)), vcdA);
  midVcdW.position.set(-36.94, 1.12, -22.2);
  midVcdW.rotation.y = -Math.PI / 2;
  cyber.add(midVcdE, midVcdW);

  // ---- Center Back Counter + Interactive 21-inch Silver CRT TV + Iconic 2002 Wall Posters! ----
  box(3.2, 0.98, 1.25, -32.8, 0.65, -18.7, mats.warmWood, cyber);
  box(3.32, 0.08, 1.36, -32.8, 1.16, -18.7, mats.paintedSteel, cyber);
  // VCD player deck & stacked jewel cases on counter beside CRT TV
  box(0.56, 0.11, 0.36, -31.85, 1.26, -18.65, mats.darkIron, cyber);
  for (let s = 0; s < 5; s++) {
    box(0.18, 0.025, 0.18, -33.75, 1.22 + s * 0.028, -18.62, m(new THREE.MeshStandardMaterial({ color: ['#ff6b6b', '#4ecdc4', '#ffe66d', '#4ea8de', '#f78fb3'][s] })), cyber, false);
  }
  // Glowing indoor neon sign + 3 iconic 2002 posters on the rear wall behind the reception desk!
  const indoorBanner = mats.signMaterial({
    title: '极速时空 · 宽带网吧 / 音像租借',
    bg: '#112f6e',
    bg2: '#0f6a8c',
    fg: '#7ff8ff',
    border: '#ff6ba9',
    glow: true,
    width: 768,
    height: 144,
  });
  const ibMesh = new THREE.Mesh(g(new THREE.PlaneGeometry(4.4, 0.78)), indoorBanner);
  ibMesh.position.set(-32.8, 3.32, cz1 - 0.21);
  ibMesh.rotation.y = Math.PI;
  const posterVcd = new THREE.Mesh(g(new THREE.PlaneGeometry(1.18, 1.56)), mats.interiorPosterMaterial('vcd-top'));
  posterVcd.position.set(-36.2, 2.22, cz1 - 0.21);
  posterVcd.rotation.y = Math.PI;
  const posterRules = new THREE.Mesh(g(new THREE.PlaneGeometry(1.06, 1.38)), mats.interiorPosterMaterial('cyber-rules'));
  posterRules.position.set(-30.9, 2.04, cz1 - 0.21);
  posterRules.rotation.y = Math.PI;
  const posterCs = new THREE.Mesh(g(new THREE.PlaneGeometry(1.22, 1.62)), mats.interiorPosterMaterial('cs-poster'));
  posterCs.position.set(-28.4, 2.28, cz1 - 0.21);
  posterCs.rotation.y = Math.PI;
  const posterCsEast = new THREE.Mesh(g(new THREE.PlaneGeometry(1.18, 1.56)), mats.interiorPosterMaterial('cs-poster'));
  posterCsEast.position.set(cx1 - 0.20, 2.38, -21.4);
  posterCsEast.rotation.y = -Math.PI / 2;
  cyber.add(ibMesh, posterVcd, posterRules, posterCs, posterCsEast);
  const crtTvPos = new THREE.Vector3(-32.8, 1.56, -18.7);
  const tvSilver = m(new THREE.MeshStandardMaterial({ color: '#b4bcc2', roughness: 0.32, metalness: 0.42 }));
  box(0.86, 0.68, 0.56, crtTvPos.x, crtTvPos.y, crtTvPos.z, tvSilver, cyber);
  // Dynamic animated CRT TV Screen Canvas (4 switchable nostalgic 2002 channels!)
  const tvCanvas = document.createElement('canvas');
  tvCanvas.width = 320;
  tvCanvas.height = 240;
  const tvCtx = tvCanvas.getContext('2d')!;
  const tvTex = new THREE.CanvasTexture(tvCanvas);
  tvTex.colorSpace = THREE.SRGBColorSpace;
  extraTex.push(tvTex);
  const tvScreenMat = m(new THREE.MeshBasicMaterial({ map: tvTex, toneMapped: false }));
  const tvScreen = new THREE.Mesh(g(new THREE.PlaneGeometry(0.68, 0.50)), tvScreenMat);
  tvScreen.position.set(crtTvPos.x, crtTvPos.y + 0.02, crtTvPos.z - 0.29);
  tvScreen.rotation.y = Math.PI;
  cyber.add(tvScreen);

  let tvChannel = 0;
  const tvChannelNames = [
    'CH-01 · 音乐频道 《千禧夏日金曲榜》',
    'CH-02 · 体育频道 《2002 盛夏绿茵集锦》',
    'CH-03 · 小城气象 《今日晴 34℃ · 晚风宜人》',
    'CH-04 · 录像机蓝屏 · AV1 无信号',
  ];
  let lastTvDraw = -1;

  function drawTv(time: number) {
    tvCtx.fillStyle = '#0e1726';
    tvCtx.fillRect(0, 0, 320, 240);
    if (tvChannel === 0) {
      // MTV pastel sunset music bars
      const gr = tvCtx.createLinearGradient(0, 0, 0, 240);
      gr.addColorStop(0, '#3a4bd6');
      gr.addColorStop(0.6, '#ff77a8');
      gr.addColorStop(1, '#ffd978');
      tvCtx.fillStyle = gr;
      tvCtx.fillRect(0, 0, 320, 240);
      for (let i = 0; i < 16; i++) {
        const bh = 25 + Math.abs(Math.sin(time * 4.5 + i * 0.7)) * 90;
        tvCtx.fillStyle = 'rgba(255,255,255,0.75)';
        tvCtx.fillRect(18 + i * 18, 195 - bh, 12, bh);
      }
      tvCtx.fillStyle = '#fff';
      tvCtx.font = 'bold 18px "PingFang SC", sans-serif';
      tvCtx.fillText('MTV · 2002盛夏金曲榜', 16, 32);
      tvCtx.font = '14px sans-serif';
      tvCtx.fillText('♪ 正在播放：晴天与橘子汽水', 16, 224);
    } else if (tvChannel === 1) {
      // 2002 summer football pitch
      tvCtx.fillStyle = '#1e8a43';
      tvCtx.fillRect(0, 48, 320, 192);
      tvCtx.fillStyle = '#6ec6ff';
      tvCtx.fillRect(0, 0, 320, 48);
      tvCtx.strokeStyle = '#ffffff';
      tvCtx.lineWidth = 3;
      tvCtx.strokeRect(20, 68, 280, 148);
      tvCtx.beginPath();
      tvCtx.arc(160, 142, 34, 0, Math.PI * 2);
      tvCtx.stroke();
      const bx = 160 + Math.sin(time * 2.2) * 85;
      const by = 142 + Math.cos(time * 3.1) * 45;
      tvCtx.fillStyle = '#fff';
      tvCtx.beginPath();
      tvCtx.arc(bx, by, 7, 0, Math.PI * 2);
      tvCtx.fill();
      tvCtx.fillStyle = '#0e2845';
      tvCtx.fillRect(10, 10, 140, 26);
      tvCtx.fillStyle = '#ffe566';
      tvCtx.font = 'bold 15px sans-serif';
      tvCtx.fillText('2002 盛夏杯 LIVE', 18, 28);
    } else if (tvChannel === 2) {
      // County weather forecast
      const gr = tvCtx.createLinearGradient(0, 0, 320, 240);
      gr.addColorStop(0, '#1366b5');
      gr.addColorStop(1, '#36b9de');
      tvCtx.fillStyle = gr;
      tvCtx.fillRect(0, 0, 320, 240);
      tvCtx.fillStyle = '#ffe35c';
      tvCtx.beginPath();
      tvCtx.arc(246, 86, 34, 0, Math.PI * 2);
      tvCtx.fill();
      tvCtx.fillStyle = '#fff';
      tvCtx.font = 'bold 24px "PingFang SC", sans-serif';
      tvCtx.fillText('十字镇天气预报', 20, 56);
      tvCtx.font = 'bold 42px sans-serif';
      tvCtx.fillText('34°C 晴', 20, 130);
      tvCtx.font = '16px sans-serif';
      tvCtx.fillStyle = '#d9fbff';
      tvCtx.fillText('东南风 2 级 · 午后微热', 20, 178);
      tvCtx.fillText('2002年7月18日 星期四', 20, 210);
    } else {
      // Classic VCR Blue Screen AV1
      tvCtx.fillStyle = '#1539c7';
      tvCtx.fillRect(0, 0, 320, 240);
      tvCtx.fillStyle = '#7dff86';
      tvCtx.font = 'bold 26px monospace';
      tvCtx.fillText('AV 1', 26, 48);
      tvCtx.font = '18px monospace';
      tvCtx.fillText(Math.floor(time * 2) % 2 === 0 ? 'PLAY ▶  00:14:40' : 'PLAY    00:14:40', 26, 206);
    }
    // Classic CRT scanlines
    tvCtx.fillStyle = 'rgba(0,0,0,0.12)';
    for (let y = 0; y < 240; y += 3) tvCtx.fillRect(0, y, 320, 1);
    tvTex.needsUpdate = true;
  }
  drawTv(0);

  // ---- Right Bay: 2000s Internet Cafe CRT Booths & Interactive Clickable 3D Desktop (Machine #07)! ----
  const deskWood = m(new THREE.MeshStandardMaterial({ color: '#c7a479', roughness: 0.56 }));
  const beigePlastic = m(new THREE.MeshStandardMaterial({ color: '#dfd8c5', roughness: 0.48 }));
  const screenGlowMat = m(
    new THREE.MeshBasicMaterial({ color: '#61c2ff', toneMapped: false }),
  );
  const stoolBlue = m(new THREE.MeshStandardMaterial({ color: '#2b7cc9', roughness: 0.42 }));

  // Hero clickable 3D CRT monitor canvas for Machine #07 (x = -25.7, z = -22.6, facing West -X toward seated player!)
  const pcCanvas = document.createElement('canvas');
  pcCanvas.width = 512;
  pcCanvas.height = 384;
  const pcCtx = pcCanvas.getContext('2d')!;
  const pcTex = new THREE.CanvasTexture(pcCanvas);
  pcTex.colorSpace = THREE.SRGBColorSpace;
  extraTex.push(pcTex);
  const pcScreenMat = m(new THREE.MeshBasicMaterial({ map: pcTex, toneMapped: false }));

  let pcApp = 0; // 0=Bliss desktop, 1=OICQ 2002, 2=千千静听 (headphones!), 3=2002夏镇相册
  let pcActive = false;
  let pcHeadphones = false;

  function drawPcDesktop(time = 0) {
    // Classic Bliss blue sky & bright green rolling hill wallpaper
    const sky = pcCtx.createLinearGradient(0, 0, 0, 230);
    sky.addColorStop(0, '#1f6fd4');
    sky.addColorStop(1, '#9be0ff');
    pcCtx.fillStyle = sky;
    pcCtx.fillRect(0, 0, 512, 350);
    pcCtx.fillStyle = '#ffffff';
    pcCtx.beginPath();
    pcCtx.ellipse(150, 74, 72, 24, 0, 0, Math.PI * 2);
    pcCtx.ellipse(360, 96, 86, 26, 0, 0, Math.PI * 2);
    pcCtx.fill();
    pcCtx.fillStyle = '#4fb336';
    pcCtx.beginPath();
    pcCtx.moveTo(0, 235);
    pcCtx.quadraticCurveTo(160, 175, 320, 225);
    pcCtx.quadraticCurveTo(420, 250, 512, 210);
    pcCtx.lineTo(512, 350);
    pcCtx.lineTo(0, 350);
    pcCtx.closePath();
    pcCtx.fill();

    // Left column clickable desktop icons (hit-mapped by UV regions 0,1,2,3!)
    const icons = [
      { id: 0, label: '我的桌面', col: '#5ec9ff', sym: '💻' },
      { id: 1, label: 'QQ 2002', col: '#ffbe3d', sym: '🐧' },
      { id: 2, label: '千千静听', col: '#48e59b', sym: '🎧' },
      { id: 3, label: '盛夏相册', col: '#ff8fb8', sym: '📷' },
    ];
    icons.forEach((ic, idx) => {
      const iy = 22 + idx * 78;
      if (pcApp === ic.id) {
        pcCtx.fillStyle = 'rgba(28, 98, 214, 0.55)';
        pcCtx.fillRect(14, iy - 4, 86, 68);
        pcCtx.strokeStyle = '#ffffff';
        pcCtx.strokeRect(14, iy - 4, 86, 68);
      }
      pcCtx.fillStyle = ic.col;
      pcCtx.fillRect(36, iy + 2, 42, 36);
      pcCtx.fillStyle = '#ffffff';
      pcCtx.font = 'bold 20px sans-serif';
      pcCtx.textAlign = 'center';
      pcCtx.fillText(ic.sym, 57, iy + 27);
      pcCtx.font = 'bold 13px "PingFang SC", sans-serif';
      pcCtx.fillText(ic.label, 57, iy + 56);
    });

    // Active Application Window on right side
    if (pcApp === 1) {
      // Classic OICQ / QQ 2002 Window
      pcCtx.fillStyle = '#ece9d8';
      pcCtx.fillRect(124, 28, 362, 294);
      pcCtx.fillStyle = '#185fc9';
      pcCtx.fillRect(124, 28, 362, 32);
      pcCtx.fillStyle = '#ffffff';
      pcCtx.textAlign = 'left';
      pcCtx.font = 'bold 15px "PingFang SC", sans-serif';
      pcCtx.fillText('QQ 2002 · 与 橘子汽水 聊天中', 136, 49);
      pcCtx.fillStyle = '#ffffff';
      pcCtx.fillRect(136, 72, 338, 178);
      pcCtx.fillStyle = '#1462b8';
      pcCtx.font = '14px "PingFang SC", sans-serif';
      pcCtx.fillText('橘子汽水  14:32:18', 148, 98);
      pcCtx.fillStyle = '#222222';
      pcCtx.fillText('你在极速网吧 07 号机吗？', 158, 122);
      pcCtx.fillText('红星电影院三点那场票买好啦！', 158, 146);
      pcCtx.fillText('出门记得去小卖部拿两瓶橘子汽水 🍊', 158, 170);
      pcCtx.fillStyle = '#178a4e';
      pcCtx.fillText('我  14:35:04', 148, 204);
      pcCtx.fillStyle = '#222222';
      pcCtx.fillText('收到！听完这首歌就过去找你！', 158, 228);
      pcCtx.fillStyle = '#d4d0c8';
      pcCtx.fillRect(390, 266, 84, 34);
      pcCtx.fillStyle = '#222';
      pcCtx.textAlign = 'center';
      pcCtx.fillText('发送(S)', 432, 288);
    } else if (pcApp === 2) {
      // Classic TTPlayer / 千千静听 with animated spectrum & headphone mode toggle
      pcCtx.fillStyle = '#1c2430';
      pcCtx.fillRect(136, 48, 344, 250);
      pcCtx.fillStyle = '#2894d4';
      pcCtx.fillRect(136, 48, 344, 30);
      pcCtx.fillStyle = '#fff';
      pcCtx.textAlign = 'left';
      pcCtx.font = 'bold 15px sans-serif';
      pcCtx.fillText('千千静听 · 耳机沉浸模式 ' + (pcHeadphones ? '[已戴上]' : '[外放]'), 148, 68);
      pcCtx.fillStyle = '#09121a';
      pcCtx.fillRect(152, 92, 312, 118);
      for (let i = 0; i < 18; i++) {
        const v = 16 + Math.abs(Math.sin(time * 5.2 + i * 0.65)) * 78;
        pcCtx.fillStyle = i % 2 === 0 ? '#3ef098' : '#56d9ff';
        pcCtx.fillRect(164 + i * 16, 200 - v, 11, v);
      }
      pcCtx.fillStyle = '#8ef5ff';
      pcCtx.font = '15px "PingFang SC", sans-serif';
      pcCtx.fillText('♪ 01. 千禧盛夏 · 2002 (128kbps MP3)', 154, 240);
      pcCtx.fillStyle = '#ffd666';
      pcCtx.font = '13px sans-serif';
      pcCtx.fillText('按数字 0–3 或轻点左侧图标切换桌面程序', 154, 272);
    } else if (pcApp === 3) {
      // 2002 Small Town Photo Viewer
      pcCtx.fillStyle = '#ece9d8';
      pcCtx.fillRect(126, 30, 358, 290);
      pcCtx.fillStyle = '#185fc9';
      pcCtx.fillRect(126, 30, 358, 30);
      pcCtx.fillStyle = '#fff';
      pcCtx.textAlign = 'left';
      pcCtx.font = 'bold 15px sans-serif';
      pcCtx.fillText('图片查看器 · 2002_盛夏道口.JPG', 138, 50);
      const pg = pcCtx.createLinearGradient(0, 72, 0, 260);
      pg.addColorStop(0, '#1975d2');
      pg.addColorStop(0.65, '#bfeaff');
      pg.addColorStop(1, '#68b36b');
      pcCtx.fillStyle = pg;
      pcCtx.fillRect(144, 72, 322, 196);
      // Mini painted roundabout & red-white crossing gate
      pcCtx.strokeStyle = '#ffffff';
      pcCtx.lineWidth = 4;
      pcCtx.beginPath();
      pcCtx.arc(305, 165, 34, 0, Math.PI * 2);
      pcCtx.stroke();
      pcCtx.fillStyle = '#e03b3b';
      pcCtx.fillRect(160, 214, 290, 10);
      pcCtx.fillStyle = '#222';
      pcCtx.font = '14px "PingFang SC", sans-serif';
      pcCtx.fillText('拍摄于 2002.07.18 · 世纪商厦钟楼天台', 148, 296);
    }

    // Classic XP blue/green Start Taskbar at bottom
    pcCtx.fillStyle = '#245edb';
    pcCtx.fillRect(0, 348, 512, 36);
    pcCtx.fillStyle = '#3b9c43';
    pcCtx.fillRect(0, 348, 92, 36);
    pcCtx.fillStyle = '#ffffff';
    pcCtx.textAlign = 'center';
    pcCtx.font = 'bold 16px "PingFang SC", sans-serif';
    pcCtx.fillText('开始', 46, 372);
    pcCtx.textAlign = 'right';
    pcCtx.font = '15px monospace';
    pcCtx.fillText('14:40', 498, 372);
    pcTex.needsUpdate = true;
  }
  drawPcDesktop(0);

  let heroScreenMesh!: THREE.Mesh;

  // Build 8 CRT computer stations (4 along East wall x=-25.7, 4 on center island x=-29.4)
  const stationRows: { x: number; dir: number; zs: number[]; heroIndex: number }[] = [
    { x: -25.7, dir: -1, zs: [-25.6, -23.6, -21.6, -19.6], heroIndex: 1 }, // Machine #07 at z=-23.6!
    { x: -29.4, dir: 1, zs: [-24.0, -22.2, -20.6], heroIndex: -1 },
  ];

  for (const row of stationRows) {
    const len = row.zs[row.zs.length - 1] - row.zs[0] + 1.8;
    const midZ = (row.zs[0] + row.zs[row.zs.length - 1]) / 2;
    box(1.15, 0.08, len, row.x, 0.88, midZ, deskWood, cyber);
    box(1.15, 0.72, 0.08, row.x, 0.50, row.zs[0] - 0.85, deskWood, cyber);
    box(1.15, 0.72, 0.08, row.x, 0.50, row.zs[row.zs.length - 1] + 0.85, deskWood, cyber);

    row.zs.forEach((sz, idx) => {
      const isHero = idx === row.heroIndex;
      // Privacy divider between booths
      box(1.05, 0.52, 0.05, row.x, 1.15, sz - 0.92, mats.paintedSteel, cyber, false);
      // Beige CRT monitor body + curved back housing
      box(0.42, 0.44, 0.48, row.x - row.dir * 0.14, 1.16, sz, beigePlastic, cyber);
      box(0.26, 0.28, 0.30, row.x - row.dir * 0.34, 1.14, sz, beigePlastic, cyber);
      const scr = new THREE.Mesh(
        g(new THREE.PlaneGeometry(0.40, 0.32)),
        isHero ? pcScreenMat : screenGlowMat,
      );
      scr.position.set(row.x + row.dir * 0.08, 1.17, sz);
      scr.rotation.y = row.dir > 0 ? Math.PI / 2 : -Math.PI / 2;
      cyber.add(scr);
      if (isHero) heroScreenMesh = scr;

      // Keyboard & Mouse
      box(0.18, 0.03, 0.44, row.x + row.dir * 0.30, 0.93, sz - 0.06, beigePlastic, cyber, false);
      box(0.10, 0.03, 0.07, row.x + row.dir * 0.32, 0.93, sz + 0.28, beigePlastic, cyber, false);
      // Blue plastic net-cafe stool
      const stoolX = row.x + row.dir * 1.05;
      const seatTop = new THREE.Mesh(g(new THREE.CylinderGeometry(0.22, 0.22, 0.06, 14)), stoolBlue);
      seatTop.position.set(stoolX, 0.56, sz);
      cyber.add(seatTop);
      const leg = new THREE.Mesh(g(new THREE.CylinderGeometry(0.05, 0.18, 0.42, 10)), mats.chrome);
      leg.position.set(stoolX, 0.34, sz);
      cyber.add(leg);
    });
  }

  // Clickable 3D Desktop controller for Machine #07!
  const desktop: DeskComputer = {
    setActive(active: boolean) {
      pcActive = active;
      if (!active) pcHeadphones = false;
      drawPcDesktop(0);
    },
    get headphones() {
      return pcHeadphones;
    },
    pick(ray: THREE.Raycaster): number | undefined {
      const hits = ray.intersectObject(heroScreenMesh, false);
      if (!hits.length || !hits[0].uv) return undefined;
      const uv = hits[0].uv;
      // Left icon strip (u < 0.28) selects apps 0..3 vertically; clicking right area cycles apps!
      if (uv.x < 0.32) {
        const row = Math.min(3, Math.max(0, Math.floor((1 - uv.y) * 4.4)));
        return row;
      }
      return (pcApp + 1) % 4;
    },
    choose(id: number) {
      pcApp = ((id % 4) + 4) % 4;
      pcHeadphones = pcApp === 2 ? !pcHeadphones : false;
      drawPcDesktop(performance.now() / 1000);
    },
  };

  const cyberSeat: RoomSeat = {
    position: new THREE.Vector3(-26.52, 1.24, -23.6),
    yaw: -Math.PI / 2, // Facing East (+X) directly at Machine #07 CRT screen!
    pitch: -0.05,
    label: '在 07 号机前坐下（可点击桌面 / 按 0–3 键操作）',
    caption: '极速网吧 07 号机 · 轻点屏幕图标或按 0–3 键切换，按 E 起身',
    keepsakePosition: new THREE.Vector3(-25.98, 0.93, -24.18),
    desktop,
  };

  reflectInWater(store);
  reflectInWater(cyber);

  // ---- Keepsake State & Smooth First-Person Carry Animation (Chilled Orange Glass Soda Bottle) ----
  let holding = false;
  let carryAge = 0;
  let stepPhase = 0;
  let restBlend = 0;
  const lastCam = new THREE.Vector3();
  const aimPos = new THREE.Vector3();
  const tablePos = new THREE.Vector3();
  const wristQ = new THREE.Quaternion();
  const tiltEuler = new THREE.Euler(0, 0, 0, 'YXZ');
  const uprightQ = new THREE.Quaternion();

  const keepsake: NonNullable<ThemeRoom['keepsake']> = {
    get carrying() {
      return holding;
    },
    get reading() {
      return false; // No counter-letter overlay!
    },
    reset() {
      holding = false;
      carryAge = stepPhase = restBlend = 0;
      bottle.position.copy(pickupPos);
      bottle.quaternion.copy(uprightQ);
      bottle.scale.setScalar(1);
    },
    prompt(p: THREE.Vector3, forward: THREE.Vector3) {
      const dx = pickupPos.x - p.x;
      const dz = pickupPos.z - p.z;
      const dist = Math.hypot(dx, dz);
      if (dist > 2.35 || p.y > 2.6) return undefined;
      if (dist > 0.9 && (forward.x * dx + forward.z * dz) / dist < 0.25) return undefined;
      return holding ? '把橘子汽水放回冰柜' : '拿起一瓶冰镇橘子汽水';
    },
    use() {
      holding = !holding;
      if (holding) {
        carryAge = 0;
      } else {
        bottle.position.copy(pickupPos);
        bottle.quaternion.copy(uprightQ);
        bottle.scale.setScalar(1);
        restBlend = 0;
      }
    },
    follow(camera: THREE.PerspectiveCamera, dt: number, seat?: RoomSeat, touch = false) {
      if (!holding) return;
      const p = camera.position;
      if (carryAge > 0) stepPhase += Math.min(0.18, p.distanceTo(lastCam)) * 5.2;
      lastCam.copy(p);
      carryAge += dt;
      const rise = THREE.MathUtils.smoothstep(carryAge, 0, 0.45);
      const depth = 0.38;
      const h = Math.tan((camera.fov * Math.PI) / 360) * depth;
      const side = touch ? 1 : -1;
      const across = Math.min(camera.aspect * 0.62, 1.18);
      aimPos.set(
        side * h * across,
        -h * 0.88 + 0.014 * Math.cos(stepPhase) + 0.08 * Math.sin(Math.PI * rise),
        -depth,
      );
      aimPos.applyQuaternion(camera.quaternion).add(p);
      tiltEuler.set(0.06, -side * 0.12, -side * 0.08 + 0.02 * Math.sin(stepPhase * 0.5));
      wristQ.setFromEuler(tiltEuler).premultiply(camera.quaternion);

      if (seat?.keepsakePosition) tablePos.copy(seat.keepsakePosition);
      restBlend = THREE.MathUtils.clamp(restBlend + (seat?.keepsakePosition ? 1 : -1) * dt * 2.1, 0, 1);
      const down = THREE.MathUtils.smoothstep(restBlend, 0, 1);
      aimPos.lerp(tablePos, down);
      aimPos.y += 0.08 * Math.sin(down * Math.PI);
      wristQ.slerp(uprightQ, down);

      bottle.position.lerpVectors(pickupPos, aimPos, rise);
      bottle.quaternion.slerpQuaternions(uprightQ, wristQ, rise);
      bottle.scale.setScalar(THREE.MathUtils.lerp(1, 0.72, rise * (1 - down)));
    },
  };

  let rideBounce = 0;

  return {
    cyberSeat,
    crtTvPos,
    kiddieRidePos,
    payphonePos,
    keepsake,
    cycleTvChannel() {
      tvChannel = (tvChannel + 1) % tvChannelNames.length;
      drawTv(performance.now() / 1000);
      return tvChannelNames[tvChannel];
    },
    triggerKiddieRide() {
      rideBounce = 6.5;
    },
    update(time: number, dt: number, nightFactor: number) {
      // Gentle spinning fans & fluttering air-conditioning PVC strips
      storeFan.rotation.y = time * 4.4;
      cyberFan.rotation.y = time * 3.8;
      for (let i = 0; i < pvcStrips.length; i++) {
        pvcStrips[i].rotation.x = Math.sin(time * 2.3 + i * 0.55) * 0.06;
      }

      // Interior lights brighten nicely when evening falls
      const boost = 1 + nightFactor * 0.75;
      storeLight.intensity = 5.2 * boost;
      cyberLightA.intensity = 5.8 * boost;
      cyberLightB.intensity = 5.8 * boost;

      // Kiddie ride playful rocking when triggered
      if (rideBounce > 0) {
        rideBounce = Math.max(0, rideBounce - dt);
        const amp = Math.min(1, rideBounce / 1.5);
        rideBody.rotation.z = Math.sin(time * 7.5) * 0.14 * amp;
        rideBody.position.y = 0.52 + Math.abs(Math.sin(time * 7.5)) * 0.06 * amp;
      } else {
        rideBody.rotation.z = 0;
        rideBody.position.y = 0.52;
      }

      // Live CRT TV & TTPlayer equalizer animation (~6 fps for crisp retro feel & low CPU)
      if (time - lastTvDraw > 0.16) {
        lastTvDraw = time;
        drawTv(time);
        if (pcActive && pcApp === 2) drawPcDesktop(time);
      }
    },
    dispose() {
      geos.forEach(geo => geo.dispose());
      extraMats.forEach(mat => mat.dispose());
      extraTex.forEach(t => t.dispose());
    },
  };
}
