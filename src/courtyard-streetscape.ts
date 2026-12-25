import * as THREE from 'three';
import { StreetKit, tree } from './courtyard-kit.ts';
import { drawDistrictMap, type DirectoryPlace } from './courtyard-districts.ts';
import { bicycle } from './courtyard-buildings.ts';

type Solid = (x: number, z: number, w: number, d: number) => void;

const IRON = '#4b5c58';
const GRANITE = '#b4aea0';
const BRICK_WALK = '#beb7a2';
const ASPHALT = '#878a81';
const GLOBE_GLOW = '#ffe0a3';

/**
 * Authentic 2000s Chinese county street-sign totem:
 * slim round galvanized post with cast-iron plinth and elevated dual-band enamel plaque
 * mounted above eye level (2.42 m) so sightlines down the boulevard stay wide open.
 */
export function streetSignPost(
  k: StreetKit,
  x: number,
  z: number,
  yaw: number,
  title: string,
  subtitle: string,
  band = '#24557a',
  obstacle?: Solid,
  doubleSided = true,
) {
  const w = Math.min(2.05, Math.max(1.38, title.length * .19 + .42));
  const h = .52;
  // Stepped cast-iron collar & slender galvanized pole.
  k.piece('post', x, .10, z, .11, .20, .11, IRON, 'metal');
  k.piece('post', x, 1.38, z, .042, 2.76, .042, '#8b9694', 'metal');
  k.piece('ball', x, 2.80, z, .072, .072, .072, '#c8b27c', 'metal');
  // Trim frame housing the elevated plaque.
  k.box(x, 2.42, z, w + .08, h + .07, .075, '#dad5c5', 'metal', yaw);
  const sin = Math.sin(yaw), cos = Math.cos(yaw);
  const front = k.plaque(title, subtitle, x + sin * .043, 2.42, z + cos * .043, w, h, band, yaw);
  if (doubleSided) {
    const flipped = title.includes('→') ? title.replace('→', '←') : title.includes('←') ? title.replace('←', '→') : title;
    if (flipped === title) {
      // Reuse the exact same atlas slot on the reverse face to save atlas capacity.
      const back = front.clone();
      back.position.set(x - sin * .043, 2.42, z - cos * .043);
      back.rotation.y = yaw + Math.PI;
      k.group.add(back);
    } else {
      k.plaque(flipped, subtitle, x - sin * .043, 2.42, z - cos * .043, w, h, band, yaw + Math.PI);
    }
  }
  obstacle?.(x, z, .22, .22);
}

/**
 * Architectural glass-and-tile community showcase kiosk for the five-district map.
 * Replaces the old naked metal sheet board at the gate.
 */
export function buildMapKiosk(
  scene: THREE.Scene,
  yard: StreetKit,
  addresses: DirectoryPlace[],
  x: number,
  z: number,
  yaw: number,
  obstacle: Solid,
) {
  const k = new StreetKit(scene, '槐树里 · 街坊导览亭', yard.atlas, yard.surfaces);
  k.group.position.set(x, 0, z);
  k.group.rotation.y = yaw;
  // Stepped sandstone plinth & low brick planter base.
  k.box(0, .07, 0, 3.65, .14, .95, GRANITE, 'paving');
  k.box(0, .44, 0, 3.30, .62, .62, '#b99c83', 'brick');
  k.box(0, .77, 0, 3.42, .08, .72, GRANITE, 'tile');
  // Four dark-teal structural columns supporting a pitched tiled rain eaves.
  for (const sx of [-1.48, 1.48]) {
    for (const sz of [-.22, .22]) {
      k.piece('post', sx, 1.88, sz, .045, 2.22, .045, IRON, 'metal');
    }
  }
  // Showcase cabinet with warm under-eave light bar.
  k.box(0, 1.72, 0, 2.94, 1.86, .18, '#3d544f', 'metal');
  k.box(0, 2.66, .14, 2.74, .055, .055, GLOBE_GLOW, 'lit');
  // Sloped overhanging terracotta-slate canopy.
  k.box(0, 2.95, 0, 3.85, .10, 1.28, '#5f6f6d', 'metal');
  k.piece('box', 0, 3.09, -.26, 3.92, .08, .78, '#8d5b49', 'roofTile', 0, -.24);
  k.piece('box', 0, 3.09, .26, 3.92, .08, .78, '#8d5b49', 'roofTile', 0, .24);
  k.box(0, 3.21, 0, 3.94, .09, .14, '#7d4d3d', 'tile');
  // Crisp header strip under the eave.
  k.plaque('槐树里 · 五街坊总览', 'HUAI SHU LI NEIGHBOURHOOD MAP', 0, 2.80, .14, 2.40, .24, '#2d5852', 0);

  const canvas = document.createElement('canvas');
  canvas.width = 896;
  canvas.height = 612;
  drawDistrictMap(canvas, addresses, { x, z });
  const mapTex = new THREE.CanvasTexture(canvas);
  mapTex.colorSpace = THREE.SRGBColorSpace;
  mapTex.anisotropy = 4;
  const board = new THREE.Mesh(
    new THREE.PlaneGeometry(2.74, 1.70),
    new THREE.MeshBasicMaterial({ map: mapTex }),
  );
  board.name = '槐树里五街坊总图';
  board.position.set(0, 1.71, .105);
  k.group.add(board);
  k.finish();
  const c = Math.abs(Math.cos(yaw)), s = Math.abs(Math.sin(yaw));
  obstacle(x, z, 3.65 * c + .95 * s, 3.65 * s + .95 * c);
}

/**
 * Low-profile retro timber & brass mooring station for the Huaiyin sightseeing airship.
 * Sits gracefully off-axis so the spawn vista down the main boulevard stays clear.
 */
export function buildAirshipPavilion(yard: StreetKit, x: number, z: number, obstacle: Solid) {
  // Raised octagonal-style boarding pad.
  yard.box(x, .045, z, 2.20, .09, 1.45, GRANITE, 'paving');
  // Waist-high retro timber & teal-iron ticketing console (never blocks skyline!).
  yard.box(x, .58, z, 1.56, .98, .44, '#4c655e', 'metal');
  yard.box(x, 1.09, z, 1.66, .065, .54, '#a88763', 'paint');
  // Brass mooring bollard next to the console.
  yard.piece('post', x - .94, .36, z + .34, .085, .64, .085, '#b69862', 'metal');
  yard.piece('ball', x - .94, .71, z + .34, .11, .09, .11, '#cfb377', 'metal');
  // Slender vintage lantern pole with glowing milk-glass globe.
  yard.piece('post', x + .94, 1.55, z - .32, .044, 3.02, .044, IRON, 'metal');
  yard.piece('ball', x + .94, 3.16, z - .32, .19, .20, .19, GLOBE_GLOW, 'lit');
  // Clean elevated plaque above eye level + waist-height route notice.
  yard.plaque('槐荫号 · 观景飞艇站', '84 处地标低空环游 · 按 E 登艇', x, .76, z + .235, 1.42, .52, '#2d5a53', 0);
  obstacle(x, z, 2.10, 1.15);
}

/**
 * Authentic 2000s Chinese county concrete-pole gooseneck streetlamp (老式水泥杆单臂搪瓷罩钠灯):
 * weathered tapered cement post, rusted iron collar & cable box, curved galvanized arm
 * with diagonal brace, shallow green-gray enamel hood, and warm amber-sodium bulb.
 */
function vintageCountyLamp(k: StreetKit, x: number, z: number, armAngle: number, obstacle?: Solid) {
  const dx = Math.sin(armAngle), dz = Math.cos(armAngle);
  // Concrete pole base sleeve + weathered tall cement column.
  k.piece('post', x, .30, z, .115, .60, .115, '#8a877c', 'paving');
  k.piece('post', x, 2.85, z, .082, 5.55, .082, '#9e9a8d', 'paving');
  // Small iron junction box & rusted mounting collar bands.
  k.box(x + dx * .11, 2.25, z + dz * .11, .14, .26, .12, '#626862', 'metal', armAngle);
  for (const y of [4.82, 5.38]) k.piece('post', x, y, z, .098, .08, .098, '#5a605a', 'metal');
  // Curved galvanized single gooseneck pipe arm & diagonal iron brace.
  const elbowX = x + dx * .52, elbowZ = z + dz * .52;
  const tipX = x + dx * 1.18, tipZ = z + dz * 1.18;
  k.rod([x, 5.38, z], [elbowX, 5.74, elbowZ], .028, '#8a918c');
  k.rod([elbowX, 5.74, elbowZ], [tipX, 5.66, tipZ], .026, '#8a918c');
  k.rod([x, 4.82, z], [elbowX, 5.66, elbowZ], .020, '#6a706b');
  // Classic shallow enamel shade hood + inner pale reflector + warm hazy sodium bulb.
  k.piece('post', tipX, 5.60, tipZ, .29, .08, .29, '#566a62', 'metal');
  k.piece('ball', tipX, 5.64, tipZ, .24, .10, .24, '#4e615a', 'metal');
  k.piece('post', tipX, 5.55, tipZ, .24, .025, .24, '#dcd4bd', 'paint');
  k.piece('ball', tipX, 5.50, tipZ, .13, .09, .13, GLOBE_GLOW, 'lit');
  obstacle?.(x, z, .24, .24);
}

/** Iconic dark-green China Post cylindrical pillar mailbox (邮政绿邮筒). */
function postBox(k: StreetKit, x: number, z: number, obstacle: Solid) {
  k.piece('post', x, .14, z, .24, .28, .24, '#244d38', 'metal');
  k.piece('post', x, .76, z, .21, .98, .21, '#2b6143', 'metal');
  k.piece('post', x, 1.29, z, .25, .10, .25, '#244d38', 'metal');
  k.piece('ball', x, 1.38, z, .23, .11, .23, '#2b6143', 'metal');
  k.box(x, 1.04, z + .20, .24, .065, .05, '#d9cb9e', 'metal');
  obstacle(x, z, .52, .52);
}

/** Retro 2000s blue-and-silver IC card public phone booth. */
function phoneBooth(k: StreetKit, x: number, z: number, yaw: number, obstacle: Solid) {
  const c = Math.cos(yaw), s = Math.sin(yaw);
  const put = (lx: number, y: number, lz: number, w: number, h: number, d: number, color: string, finish: 'metal' | 'glass' | 'lit' | 'paint' = 'metal') =>
    k.box(x + lx * c + lz * s, y, z - lx * s + lz * c, w, h, d, color, finish, yaw);
  put(0, .06, 0, 1.10, .12, 1.10, GRANITE, 'paint');
  put(0, 2.26, 0, 1.16, .22, 1.16, '#2e648a', 'metal');
  put(0, 2.13, 0, .86, .04, .86, GLOBE_GLOW, 'lit');
  for (const sx of [-.48, .48]) {
    for (const sz of [-.48, .48]) put(sx, 1.14, sz, .06, 2.08, .06, '#a9b5b8', 'metal');
  }
  put(0, 1.14, -.48, .92, 1.88, .05, '#4b7fa1', 'glass');
  put(-.48, 1.14, 0, .05, 1.88, .92, '#4b7fa1', 'glass');
  put(.48, 1.14, 0, .05, 1.88, .92, '#4b7fa1', 'glass');
  put(0, 1.24, -.36, .34, .44, .18, '#385f78', 'metal');
  put(0, .94, -.30, .58, .06, .30, '#adb5b4', 'metal');
  obstacle(x, z, 1.16, 1.16);
}

/** Classic county bus stop shelter (公交候车亭) with translucent blue canopy & warm lightbox. */
function busShelter(k: StreetKit, x: number, z: number, yaw: number, obstacle: Solid) {
  const c = Math.cos(yaw), s = Math.sin(yaw);
  const put = (lx: number, y: number, lz: number, w: number, h: number, d: number, color: string, finish: 'metal' | 'glass' | 'lit' | 'paint' = 'metal') =>
    k.box(x + lx * c + lz * s, y, z - lx * s + lz * c, w, h, d, color, finish, yaw);
  put(0, .05, 0, 4.60, .10, 1.55, GRANITE, 'paint');
  for (const lx of [-2.05, 0, 2.05]) put(lx, 1.32, -.55, .09, 2.48, .09, '#4c6776', 'metal');
  // Sloped blue awning roof.
  put(0, 2.58, .02, 4.86, .11, 1.68, '#3a6c8b', 'metal');
  put(0, 2.48, .02, 4.40, .04, .22, GLOBE_GLOW, 'lit');
  // Back glass & illuminated route ad panel.
  put(-1.02, 1.30, -.55, 1.88, 1.65, .07, '#4d7c98', 'glass');
  put(1.02, 1.32, -.52, 1.72, 1.48, .16, '#395564', 'metal');
  put(1.02, 1.32, -.43, 1.54, 1.30, .03, '#f7ecc9', 'lit');
  // Wooden waiting bench.
  put(-.85, .44, -.16, 2.10, .08, .44, '#9b7b56', 'paint');
  for (const lx of [-1.65, -.05]) put(lx, .24, -.16, .08, .38, .38, IRON, 'metal');
  // Bus route sign post beside shelter.
  k.plaque('1 路 · 县城环线', '槐树里中心广场站', x + 2.10 * c + .25 * s, 2.10, z - 2.10 * s + .25 * c, 1.26, .42, '#285a7d', yaw);
  obstacle(x, z, 4.6 * Math.abs(c) + 1.55 * Math.abs(s), 4.6 * Math.abs(s) + 1.55 * Math.abs(c));
}

/** Twin-compartment retro county trash bin (可回收 / 其他). */
function trashBin(k: StreetKit, x: number, z: number, obstacle: Solid) {
  k.box(x, .42, z, .72, .78, .34, '#6f7976', 'metal');
  k.box(x - .17, .44, z + .16, .28, .60, .04, '#396f91', 'metal');
  k.box(x + .17, .44, z + .16, .28, .60, .04, '#a65744', 'metal');
  k.box(x, .85, z, .78, .08, .40, IRON, 'metal');
  obstacle(x, z, .76, .42);
}

/** Cast-iron road manhole cover. */
function manhole(k: StreetKit, x: number, z: number) {
  k.piece('post', x, .022, z, .38, .015, .38, '#5a605b', 'metal');
  k.piece('post', x, .030, z, .32, .008, .32, '#6b7069', 'metal');
}

/**
 * Builds narrow, authentic 2000s Chinese county lanes (南北槐荫路 × 东西老街):
 * worn cement/asphalt carriageways with low weathered curbs, narrow stone footpaths,
 * sparse vintage concrete-pole streetlamps, and human-scale 2000s street props —
 * no modern zebra crossings or wide highway lane markings.
 */
export function addCentralBoulevardAndLife(yard: StreetKit, obstacle: Solid) {
  // 1. Narrow North-South County Lane (南北槐荫路, x = 0, z = +5.5 .. -81)
  // 3.6 m worn asphalt lane + narrow 1.25 m weathered stone footpaths (total 6.1 m).
  yard.box(0, -.016, -37.5, 6.2, .034, 87.5, BRICK_WALK, 'paving');
  yard.box(0, .005, -37.5, 3.6, .022, 87.0, ASPHALT, 'asphalt');
  // Low, weathered granite curb edges broken naturally across alleys & intersections.
  for (const side of [-1, 1]) {
    const cx = side * 1.92;
    for (const [z0, z1] of [[-6.5, 1.5], [-20.5, -9.5], [-45.5, -29.8], [-58.5, -51.5], [-76.0, -64.5]] as const) {
      yard.box(cx, .030, (z0 + z1) / 2, .16, .062, z1 - z0, GRANITE, 'paving');
    }
  }

  // 2. Narrow East-West County Lane (东西老街, z = -25.0, x = -74 .. +112)
  // 3.5 m worn lane + narrow 1.15 m stone edges (total 5.8 m).
  yard.box(19, -.018, -25.0, 188, .034, 5.8, BRICK_WALK, 'paving');
  yard.box(19, .004, -25.0, 188, .022, 3.5, ASPHALT, 'asphalt');
  for (const side of [-1, 1]) {
    const cz = -25.0 + side * 1.86;
    for (const [x0, x1] of [[-40, -5.2], [5.2, 22.0], [27.5, 40.0], [45.0, 56.5], [62.0, 81.5], [88.5, 110.0]] as const) {
      yard.box((x0 + x1) / 2, .030, cz, x1 - x0, .062, .16, GRANITE, 'paving');
    }
  }

  // 3. Lived-in Crossroads Junction (x = 0, z = -25.0) — weathered poured concrete & asphalt patches, no modern markings.
  yard.box(0, .006, -25.0, 6.8, .020, 6.4, '#8d9087', 'asphalt');
  yard.box(-1.6, .011, -23.6, 2.2, .010, 1.8, '#97988e', 'asphalt');
  yard.box(1.9, .011, -26.3, 2.5, .010, 1.9, '#93948a', 'asphalt');

  // 4. Sparse Authentic 2000s Concrete-Pole Streetlamps (7 lamps spaced ~25–30 m apart, alternating sides).
  const vintageLamps: readonly [number, number, number][] = [
    [-3.4, -4.5, Math.PI / 2],      // West curb, facing East into Huaiyin Lane
    [3.4, -19.2, -Math.PI / 2],     // East curb near crossroads, facing West
    [-3.4, -34.5, Math.PI / 2],     // West curb north of crossroads, facing East
    [3.4, -54.5, -Math.PI / 2],     // East curb approaching School Lane, facing West
    [-23.5, -28.2, 0],              // North curb of West Lane, facing South
    [14.5, -21.8, Math.PI],         // South curb of East Civic Lane, facing North
    [54.5, -28.2, 0],               // North curb near Market/Youth Palace, facing South
  ];
  for (const [lx, lz, armDir] of vintageLamps) {
    vintageCountyLamp(yard, lx, lz, armDir, obstacle);
  }

  // 5. Lush Street Trees framing the Lanes (placed organically outside the narrow footpaths).
  const avenueTrees: readonly [number, number, number][] = [
    [-6.6, -6.5, 1.78],
    [-6.6, -17.5, 1.82],
    [6.8, -17.5, 1.72],
    [-24.2, -20.2, 1.95],
    [-24.2, -30.5, 1.90],
    [22.8, -42.5, 1.82],
    [-6.4, -44.2, 1.75],
    [6.6, -44.2, 1.75],
    [-19.5, -54.5, 2.05],
    [22.5, -52.5, 2.00],
  ];
  avenueTrees.forEach(([x, z, s], i) => {
    tree(yard, x, z, s, i * 1.7 + 3);
    obstacle(x, z, s * 1.58, s * 1.08);
  });

  // 6. Iconic 2000s Chinese County Street Props hugging the narrow lane edges.
  postBox(yard, -4.4, -3.2, obstacle);
  postBox(yard, 21.8, -21.0, obstacle);
  phoneBooth(yard, 5.2, -20.6, Math.PI, obstacle);
  busShelter(yard, -10.5, -20.6, 0, obstacle);
  busShelter(yard, 18.0, -20.6, 0, obstacle);
  trashBin(yard, -4.1, -19.2, obstacle);
  trashBin(yard, 4.1, -30.5, obstacle);
  trashBin(yard, 21.0, -29.0, obstacle);

  // Parked 2000s bicycles outside storefronts & apartments (never blocking doors or main walks).
  const bikeSpots: readonly [number, number][] = [
    [-7.6, -1.6],
    [-7.6, -.6],
    [-10.4, -10.2],
    [-10.4, -14.8],
    [9.4, -6.5],
    [9.4, -12.5],
    [-19.5, -31.4],
    [18.8, -31.4],
    [-7.8, -48.2],
    [17.6, 1.4],
  ];
  for (const [bx, bz] of bikeSpots) {
    bicycle(yard, bx, bz);
    obstacle(bx, bz, .95, .95);
  }

  // Road manhole covers along the narrow lanes.
  for (const [mx, mz] of [[.85, -7.0], [-.90, -17.0], [.90, -37.0], [-.85, -49.5], [-16, -24.4], [18, -25.6], [46, -24.6]]) {
    manhole(yard, mx, mz);
  }

  // 7. Redesigned Clean Street-Sign Totems at Key Lane Corners (elevated, slim, uncluttered).
  streetSignPost(yard, -3.9, -21.2, 0, '槐荫路 · 人民路', '西行邮局/水杉西里 · 东行少年宫/图书馆', '#24557a', obstacle);
  streetSignPost(yard, 3.9, -29.0, 0, '人民路 · 北行学府巷', '电子城 · 县城宾馆 · 红星小学', '#2b6156', obstacle);
  streetSignPost(yard, 21.8, -28.4, Math.PI / 2, '东院文化街 →', '社区活动室 · 少年宫 · 图书馆 · 副食商场', '#2d5c55', obstacle);
  streetSignPost(yard, -3.9, -46.8, 0, '学府巷 · 电脑班', '向北 → 新华书店 · 照相馆 · 红星小学', '#24557a', obstacle);
}
