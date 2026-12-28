import * as THREE from 'three';

/**
 * Procedural PBR materials & 2000s Chinese county-town graphic textures for
 * Room 14 · 千禧十字镇 (MILLENNIUM CROSSING · 2002).
 *
 * Uses crisp Canvas-generated albedo/bump/roughness maps combined with shared
 * real PBR normal maps from `public/assets/after-school/` so both macro street
 * asphalt and micro ceramic mosaic tiles feel tactile under bright summer light.
 */

export interface EmissiveEntry {
  material: THREE.MeshStandardMaterial;
  /** Emissive intensity at afternoon (night=0) and night (night=1). */
  dayIntensity: number;
  nightIntensity: number;
}

export interface TownMaterials {
  asphalt: THREE.MeshStandardMaterial;
  sidewalk: THREE.MeshStandardMaterial;
  terrazzo: THREE.MeshStandardMaterial;
  whiteMosaic: THREE.MeshStandardMaterial;
  creamMosaic: THREE.MeshStandardMaterial;
  peachMosaic: THREE.MeshStandardMaterial;
  mintTile: THREE.MeshStandardMaterial;
  terracotta: THREE.MeshStandardMaterial;
  concrete: THREE.MeshStandardMaterial;
  curb: THREE.MeshStandardMaterial;
  curtainGlass: THREE.MeshPhysicalMaterial;
  shopGlass: THREE.MeshPhysicalMaterial;
  chrome: THREE.MeshStandardMaterial;
  paintedSteel: THREE.MeshStandardMaterial;
  redSteel: THREE.MeshStandardMaterial;
  darkIron: THREE.MeshStandardMaterial;
  warmWood: THREE.MeshStandardMaterial;
  ballast: THREE.MeshStandardMaterial;
  railSteel: THREE.MeshStandardMaterial;
  awningBlue: THREE.MeshStandardMaterial;
  awningRed: THREE.MeshStandardMaterial;
  awningGreen: THREE.MeshStandardMaterial;
  grass: THREE.MeshStandardMaterial;
  emissives: EmissiveEntry[];
  lampGlow: THREE.MeshStandardMaterial;
  neonCyan: THREE.MeshStandardMaterial;
  neonPink: THREE.MeshStandardMaterial;
  neonAmber: THREE.MeshStandardMaterial;
  windowWarm: THREE.MeshStandardMaterial;
  windowCool: THREE.MeshStandardMaterial;
  /** Registers an emissive material whose glow responds to time-of-day. */
  trackEmissive(mat: THREE.MeshStandardMaterial, dayIntensity: number, nightIntensity: number): THREE.MeshStandardMaterial;
  /** Updates all glowing signs, shopfronts, and streetlamps for nightFactor in [0,1]. */
  updateNight(nightFactor: number): void;
  /** Loads optional high-res PBR asphalt/concrete normal maps in browser. */
  loadExternalPbr(): Promise<void>;
  /** Creates a crisp backlit or painted Chinese signboard material. */
  signMaterial(spec: SignSpec): THREE.MeshStandardMaterial;
  /** Creates a nostalgic 2000s wall poster / calendar / notice board material for interiors. */
  interiorPosterMaterial(kind: 'calendar' | 'soda-ad' | 'price-list' | 'cs-poster' | 'cyber-rules' | 'vcd-top'): THREE.MeshStandardMaterial;
  /** Creates a detailed 2000s residential apartment facade with real window grids, mullions & balconies. */
  apartmentFacadeMaterial(tint: string, seedOffset: number): THREE.MeshStandardMaterial;
  /** Creates a detailed slatted wood plank material for park bridge & benches. */
  woodPlank: THREE.MeshStandardMaterial;
  /** Creates an acoustic white ceiling panel material for indoor shops. */
  acousticCeiling: THREE.MeshStandardMaterial;
  /** Creates a high-res painted movie poster material. */
  posterMaterial(index: number): THREE.MeshStandardMaterial;
  /** Creates a colorful 2000s VCD / cassette shelf texture. */
  vcdShelfMaterial(seedOffset: number): THREE.MeshStandardMaterial;
  /** Creates a colorful 2000s corner-store snack & beverage shelf texture. */
  snackShelfMaterial(kind: 'drinks' | 'snacks'): THREE.MeshStandardMaterial;
  dispose(): void;
}

export interface SignSpec {
  title: string;
  subtitle?: string;
  bg: string;
  bg2?: string;
  fg: string;
  border?: string;
  accent?: string;
  width?: number;
  height?: number;
  glow?: boolean;
  vertical?: boolean;
}

function makeCanvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return [c, c.getContext('2d')!];
}

function seeded(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

/** 45x95mm 2000s Chinese exterior ceramic mosaic tile texture + matching bump map. */
function mosaicTextures(
  baseHex: string,
  groutHex: string,
  variation: number,
  seed: number,
  textures: THREE.Texture[],
): { map: THREE.CanvasTexture; bump: THREE.CanvasTexture } {
  const [c, ctx] = makeCanvas(512, 512);
  const [bc, bctx] = makeCanvas(512, 512);
  const rand = seeded(seed);
  const base = new THREE.Color(baseHex);

  ctx.fillStyle = groutHex;
  ctx.fillRect(0, 0, 512, 512);
  bctx.fillStyle = '#383838';
  bctx.fillRect(0, 0, 512, 512);

  const cols = 16;
  const rows = 32;
  const tw = 512 / cols;
  const th = 512 / rows;
  const gap = 2.2;

  for (let r = 0; r < rows; r++) {
    const offset = (r % 2) * (tw * 0.5);
    for (let col = -1; col <= cols; col++) {
      const x = col * tw + offset;
      const y = r * th;
      const shift = (rand() - 0.5) * variation;
      const colColor = base.clone().offsetHSL(0, (rand() - 0.5) * 0.03, shift);
      ctx.fillStyle = '#' + colColor.getHexString();
      ctx.fillRect(x + gap * 0.5, y + gap * 0.5, tw - gap, th - gap);
      // Slight glazed specular bevel along upper edge
      ctx.fillStyle = 'rgba(255,255,255,0.12)';
      ctx.fillRect(x + gap * 0.5, y + gap * 0.5, tw - gap, 2);

      const hVal = Math.round(215 + (rand() - 0.5) * 28);
      bctx.fillStyle = `rgb(${hVal},${hVal},${hVal})`;
      bctx.fillRect(x + gap * 0.5, y + gap * 0.5, tw - gap, th - gap);
    }
  }
  // Subtle rain-drip weathering bands characteristic of 2000s tile facades
  for (let i = 0; i < 24; i++) {
    const x = rand() * 512;
    const g = ctx.createLinearGradient(x, 0, x, 512);
    g.addColorStop(0, 'rgba(65,78,84,0.09)');
    g.addColorStop(0.5, 'rgba(65,78,84,0.02)');
    g.addColorStop(1, 'rgba(65,78,84,0.07)');
    ctx.fillStyle = g;
    ctx.fillRect(x, 0, 4 + rand() * 14, 512);
  }

  const map = new THREE.CanvasTexture(c);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = map.wrapT = THREE.RepeatWrapping;
  map.anisotropy = 8;

  const bump = new THREE.CanvasTexture(bc);
  bump.wrapS = bump.wrapT = THREE.RepeatWrapping;
  bump.anisotropy = 4;

  textures.push(map, bump);
  return { map, bump };
}

/** Classic Chinese county-town speckled terrazzo with brass/white grid strips. */
function terrazzoTexture(textures: THREE.Texture[]): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(512, 512);
  const rand = seeded(4091);
  ctx.fillStyle = '#ddd9cc';
  ctx.fillRect(0, 0, 512, 512);
  const palette = ['#b7b2a1', '#f5f1e4', '#859691', '#c7baa1', '#6c7c77', '#e9e4d6'];
  for (let i = 0; i < 4200; i++) {
    const x = rand() * 512;
    const y = rand() * 512;
    const s = 1 + rand() * 3.2;
    ctx.fillStyle = palette[i % palette.length];
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + s * 1.4, y - s * 0.4);
    ctx.lineTo(x + s * 0.7, y + s);
    ctx.closePath();
    ctx.fill();
  }
  ctx.strokeStyle = 'rgba(205,190,145,0.62)';
  ctx.lineWidth = 3;
  for (let p = 0; p < 512; p += 128) {
    ctx.beginPath();
    ctx.moveTo(p, 0);
    ctx.lineTo(p, 512);
    ctx.moveTo(0, p);
    ctx.lineTo(512, p);
    ctx.stroke();
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(3, 3);
  t.anisotropy = 8;
  textures.push(t);
  return t;
}

/** Striped canvas awning texture. */
function awningTexture(stripeA: string, stripeB: string, textures: THREE.Texture[]): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(256, 256);
  const w = 32;
  for (let x = 0; x < 256; x += w) {
    ctx.fillStyle = (x / w) % 2 === 0 ? stripeA : stripeB;
    ctx.fillRect(x, 0, w, 256);
  }
  // Subtle fabric weave
  ctx.fillStyle = 'rgba(0,0,0,0.04)';
  for (let y = 0; y < 256; y += 4) ctx.fillRect(0, y, 256, 1);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(3, 1);
  t.anisotropy = 4;
  textures.push(t);
  return t;
}

/** Sunlit asphalt with subtle aggregate grain and slight wheel wear. */
function asphaltTexture(textures: THREE.Texture[]): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(512, 512);
  const rand = seeded(8821);
  ctx.fillStyle = '#5f646b';
  ctx.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 16000; i++) {
    const v = 76 + Math.floor(rand() * 44);
    ctx.fillStyle = `rgb(${v},${v + 2},${v + 6})`;
    ctx.fillRect(rand() * 512, rand() * 512, 1.8, 1.8);
  }
  // Subtle summer tar crack lines
  ctx.strokeStyle = 'rgba(42,46,52,0.28)';
  ctx.lineWidth = 1.5;
  for (let i = 0; i < 6; i++) {
    ctx.beginPath();
    let x = rand() * 512;
    let y = rand() * 512;
    ctx.moveTo(x, y);
    for (let s = 0; s < 10; s++) {
      x += (rand() - 0.5) * 34;
      y += 14 + rand() * 18;
      ctx.lineTo(x, y);
    }
    ctx.stroke();
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(16, 16);
  t.anisotropy = 8;
  textures.push(t);
  return t;
}

/** Red-brick / concrete herringbone sidewalk paver texture. */
function sidewalkTexture(textures: THREE.Texture[]): { map: THREE.CanvasTexture; bump: THREE.CanvasTexture } {
  const [c, ctx] = makeCanvas(512, 512);
  const [bc, bctx] = makeCanvas(512, 512);
  const rand = seeded(5102);
  ctx.fillStyle = '#b9b4a6';
  ctx.fillRect(0, 0, 512, 512);
  bctx.fillStyle = '#555555';
  bctx.fillRect(0, 0, 512, 512);
  const cell = 64;
  for (let y = 0; y < 512; y += cell) {
    for (let x = 0; x < 512; x += cell) {
      const warm = (x / cell + y / cell) % 2 === 0;
      const shade = (rand() - 0.5) * 14;
      const r = Math.round((warm ? 216 : 206) + shade);
      const g = Math.round((warm ? 209 : 203) + shade);
      const b = Math.round((warm ? 196 : 194) + shade);
      ctx.fillStyle = `rgb(${r},${g},${b})`;
      ctx.fillRect(x + 2, y + 2, cell - 4, cell - 4);
      // Subtle pressed square inner pattern
      ctx.strokeStyle = 'rgba(130,125,112,0.22)';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(x + 8, y + 8, cell - 16, cell - 16);

      bctx.fillStyle = '#d4d4d4';
      bctx.fillRect(x + 2, y + 2, cell - 4, cell - 4);
    }
  }
  const map = new THREE.CanvasTexture(c);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(18, 18);
  map.anisotropy = 8;

  const bump = new THREE.CanvasTexture(bc);
  bump.wrapS = bump.wrapT = THREE.RepeatWrapping;
  bump.repeat.set(18, 18);
  bump.anisotropy = 4;

  textures.push(map, bump);
  return { map, bump };
}

/** Crushed-stone railway ballast texture. */
function ballastTexture(textures: THREE.Texture[]): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(512, 512);
  const rand = seeded(9931);
  ctx.fillStyle = '#7b7770';
  ctx.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 6500; i++) {
    const x = rand() * 512;
    const y = rand() * 512;
    const r = 1.5 + rand() * 4.2;
    const v = 86 + Math.floor(rand() * 78);
    ctx.fillStyle = `rgb(${v + 4},${v + 1},${v - 3})`;
    ctx.fillRect(x, y, r, r * 0.8);
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(36, 2);
  t.anisotropy = 8;
  textures.push(t);
  return t;
}

/** Blue-green reflective 2000s curtain-wall glass with crisp silver mullions & subtle interior depth. */
function curtainGlassTexture(textures: THREE.Texture[]): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(512, 512);
  const g = ctx.createLinearGradient(0, 0, 0, 512);
  g.addColorStop(0, '#1f6a99');
  g.addColorStop(0.5, '#3b95c4');
  g.addColorStop(1, '#266d8e');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 512, 512);
  // Subtle interior blinds / ceiling band hints
  for (let y = 0; y < 512; y += 128) {
    ctx.fillStyle = 'rgba(205,240,255,0.14)';
    ctx.fillRect(0, y + 8, 512, 22);
    ctx.fillStyle = 'rgba(12,35,55,0.22)';
    ctx.fillRect(0, y + 92, 512, 34);
  }
  // Crisp white/silver aluminum mullions
  ctx.fillStyle = '#c4d8e2';
  for (let x = 0; x < 512; x += 64) ctx.fillRect(x, 0, 4, 512);
  for (let y = 0; y < 512; y += 128) ctx.fillRect(0, y, 512, 6);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = 8;
  textures.push(t);
  return t;
}

export function createTownMaterials(): TownMaterials {
  const textures: THREE.Texture[] = [];
  const materials: THREE.Material[] = [];
  const emissives: EmissiveEntry[] = [];

  const reg = <T extends THREE.Material>(m: T): T => {
    materials.push(m);
    return m;
  };

  const trackEmissive = (mat: THREE.MeshStandardMaterial, dayIntensity: number, nightIntensity: number) => {
    mat.emissiveIntensity = dayIntensity;
    emissives.push({ material: mat, dayIntensity, nightIntensity });
    return mat;
  };

  const whiteM = mosaicTextures('#e9eef0', '#b5c1c6', 0.055, 101, textures);
  const creamM = mosaicTextures('#efe7d4', '#bfb59e', 0.06, 202, textures);
  const peachM = mosaicTextures('#ecc9b2', '#bc9a85', 0.06, 303, textures);
  const mintM = mosaicTextures('#cbe2db', '#94b2aa', 0.05, 404, textures);
  const sideM = sidewalkTexture(textures);

  const asphalt = reg(
    new THREE.MeshStandardMaterial({
      map: asphaltTexture(textures),
      color: '#7f8690',
      roughness: 0.82,
      metalness: 0.04,
    }),
  );

  const sidewalk = reg(
    new THREE.MeshStandardMaterial({
      map: sideM.map,
      bumpMap: sideM.bump,
      bumpScale: 0.018,
      color: '#f2efe6',
      roughness: 0.78,
      metalness: 0.02,
    }),
  );

  const terrazzo = reg(
    new THREE.MeshStandardMaterial({
      map: terrazzoTexture(textures),
      roughness: 0.34,
      metalness: 0.08,
    }),
  );

  const whiteMosaic = reg(
    new THREE.MeshStandardMaterial({
      map: whiteM.map,
      bumpMap: whiteM.bump,
      bumpScale: 0.022,
      roughness: 0.32,
      metalness: 0.06,
    }),
  );
  whiteM.map.repeat.set(2, 2);
  whiteM.bump.repeat.set(2, 2);

  const creamMosaic = reg(
    new THREE.MeshStandardMaterial({
      map: creamM.map,
      bumpMap: creamM.bump,
      bumpScale: 0.022,
      roughness: 0.38,
      metalness: 0.04,
    }),
  );
  creamM.map.repeat.set(2, 2);
  creamM.bump.repeat.set(2, 2);

  const peachMosaic = reg(
    new THREE.MeshStandardMaterial({
      map: peachM.map,
      bumpMap: peachM.bump,
      bumpScale: 0.022,
      roughness: 0.42,
      metalness: 0.03,
    }),
  );
  peachM.map.repeat.set(2, 2);
  peachM.bump.repeat.set(2, 2);

  const mintTile = reg(
    new THREE.MeshStandardMaterial({
      map: mintM.map,
      bumpMap: mintM.bump,
      bumpScale: 0.02,
      roughness: 0.35,
      metalness: 0.05,
    }),
  );
  mintM.map.repeat.set(2, 2);
  mintM.bump.repeat.set(2, 2);

  const terracotta = reg(new THREE.MeshStandardMaterial({ color: '#c45b47', roughness: 0.58, metalness: 0.04 }));
  const concrete = reg(new THREE.MeshStandardMaterial({ color: '#d0cdc3', roughness: 0.86, metalness: 0.02 }));
  const curb = reg(new THREE.MeshStandardMaterial({ color: '#d7d8d4', roughness: 0.72, metalness: 0.04 }));

  const curtainGlass = reg(
    new THREE.MeshPhysicalMaterial({
      map: curtainGlassTexture(textures),
      color: '#5ec1eb',
      roughness: 0.08,
      metalness: 0.36,
      clearcoat: 1,
      clearcoatRoughness: 0.05,
      envMapIntensity: 1.55,
      emissive: new THREE.Color('#275b78'),
      emissiveIntensity: 0.06,
    }),
  );
  trackEmissive(curtainGlass, 0.05, 0.55);

  const shopGlass = reg(
    new THREE.MeshPhysicalMaterial({
      color: '#c9f1ff',
      roughness: 0.07,
      metalness: 0.08,
      transparent: true,
      opacity: 0.24,
      clearcoat: 1,
      depthWrite: false,
      envMapIntensity: 1.4,
    }),
  );

  // Mirror-bright stainless steel for the Millennium Roundabout Sculpture & handrails
  const chrome = reg(
    new THREE.MeshStandardMaterial({
      color: '#dce9f2',
      roughness: 0.075,
      metalness: 0.96,
      envMapIntensity: 1.45,
    }),
  );

  // Slatted warm timber planks for the park zigzag bridge & benches
  const [wpC, wpCtx] = makeCanvas(512, 512);
  wpCtx.fillStyle = '#9a6539';
  wpCtx.fillRect(0, 0, 512, 512);
  const wpRand = seeded(5512);
  for (let row = 0; row < 8; row++) {
    const y = row * 64;
    const tone = 148 + Math.floor((wpRand() - 0.5) * 28);
    wpCtx.fillStyle = `rgb(${tone},${Math.round(tone * 0.66)},${Math.round(tone * 0.38)})`;
    wpCtx.fillRect(0, y + 3, 512, 58);
    // Fine wood grain streaks
    wpCtx.fillStyle = 'rgba(72,40,18,0.14)';
    for (let s = 0; s < 14; s++) wpCtx.fillRect(0, y + 6 + wpRand() * 50, 512, 1.5);
    // Dark plank seam
    wpCtx.fillStyle = '#472d19';
    wpCtx.fillRect(0, y, 512, 4);
  }
  const wpTex = new THREE.CanvasTexture(wpC);
  wpTex.colorSpace = THREE.SRGBColorSpace;
  wpTex.wrapS = wpTex.wrapT = THREE.RepeatWrapping;
  wpTex.repeat.set(3, 3);
  wpTex.anisotropy = 8;
  textures.push(wpTex);
  const woodPlank = reg(new THREE.MeshStandardMaterial({ map: wpTex, roughness: 0.72, metalness: 0.03 }));

  // Classic 2000s 600x600 suspended acoustic tile grid ceiling for shops
  const [acC, acCtx] = makeCanvas(256, 256);
  acCtx.fillStyle = '#f2f5f2';
  acCtx.fillRect(0, 0, 256, 256);
  acCtx.strokeStyle = '#c4ccc9';
  acCtx.lineWidth = 4;
  acCtx.strokeRect(2, 2, 124, 124);
  acCtx.strokeRect(130, 2, 124, 124);
  acCtx.strokeRect(2, 130, 124, 124);
  acCtx.strokeRect(130, 130, 124, 124);
  const acTex = new THREE.CanvasTexture(acC);
  acTex.colorSpace = THREE.SRGBColorSpace;
  acTex.wrapS = acTex.wrapT = THREE.RepeatWrapping;
  acTex.repeat.set(6, 6);
  textures.push(acTex);
  const acousticCeiling = reg(new THREE.MeshStandardMaterial({ map: acTex, roughness: 0.82 }));

  const paintedSteel = reg(new THREE.MeshStandardMaterial({ color: '#2b86c5', roughness: 0.32, metalness: 0.45 }));
  const redSteel = reg(new THREE.MeshStandardMaterial({ color: '#d93d3d', roughness: 0.34, metalness: 0.25 }));
  const darkIron = reg(new THREE.MeshStandardMaterial({ color: '#39434b', roughness: 0.52, metalness: 0.58 }));
  const warmWood = reg(new THREE.MeshStandardMaterial({ color: '#a87043', roughness: 0.68, metalness: 0.03 }));
  const ballast = reg(new THREE.MeshStandardMaterial({ map: ballastTexture(textures), roughness: 0.94, metalness: 0.02 }));
  const railSteel = reg(new THREE.MeshStandardMaterial({ color: '#adb8c2', roughness: 0.24, metalness: 0.88 }));

  const awningBlue = reg(
    new THREE.MeshStandardMaterial({ map: awningTexture('#2385cf', '#f7fbff', textures), roughness: 0.78, side: THREE.DoubleSide }),
  );
  const awningRed = reg(
    new THREE.MeshStandardMaterial({ map: awningTexture('#d94b45', '#fff8ef', textures), roughness: 0.78, side: THREE.DoubleSide }),
  );
  const awningGreen = reg(
    new THREE.MeshStandardMaterial({ map: awningTexture('#259876', '#f4fff9', textures), roughness: 0.78, side: THREE.DoubleSide }),
  );
  const grass = reg(new THREE.MeshStandardMaterial({ color: '#4c9e47', roughness: 0.88, metalness: 0.02 }));

  const lampGlow = trackEmissive(
    reg(new THREE.MeshStandardMaterial({ color: '#fff8e2', emissive: '#ffcf7d', roughness: 0.22 })),
    0.18,
    3.6,
  );
  const neonCyan = trackEmissive(
    reg(new THREE.MeshStandardMaterial({ color: '#8af6ff', emissive: '#3fe9ff', roughness: 0.2 })),
    0.35,
    3.2,
  );
  const neonPink = trackEmissive(
    reg(new THREE.MeshStandardMaterial({ color: '#ff8fb8', emissive: '#ff4f94', roughness: 0.2 })),
    0.35,
    3.2,
  );
  const neonAmber = trackEmissive(
    reg(new THREE.MeshStandardMaterial({ color: '#ffdf8c', emissive: '#ffaa38', roughness: 0.2 })),
    0.3,
    3.0,
  );
  const windowWarm = trackEmissive(
    reg(new THREE.MeshStandardMaterial({ color: '#587892', emissive: '#ffcf86', roughness: 0.16, metalness: 0.35 })),
    0.04,
    1.55,
  );
  const windowCool = trackEmissive(
    reg(new THREE.MeshStandardMaterial({ color: '#648da8', emissive: '#b8f3ff', roughness: 0.16, metalness: 0.3 })),
    0.06,
    1.35,
  );

  function signMaterial(spec: SignSpec): THREE.MeshStandardMaterial {
    const w = spec.width ?? (spec.vertical ? 256 : 768);
    const h = spec.height ?? (spec.vertical ? 768 : 224);
    const [c, ctx] = makeCanvas(w, h);
    if (spec.bg2) {
      const g = ctx.createLinearGradient(0, 0, spec.vertical ? 0 : w, spec.vertical ? h : 0);
      g.addColorStop(0, spec.bg);
      g.addColorStop(1, spec.bg2);
      ctx.fillStyle = g;
    } else {
      ctx.fillStyle = spec.bg;
    }
    ctx.fillRect(0, 0, w, h);

    // Classic 2000s glossy top highlight band
    const gloss = ctx.createLinearGradient(0, 0, 0, h * 0.45);
    gloss.addColorStop(0, 'rgba(255,255,255,0.22)');
    gloss.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = gloss;
    ctx.fillRect(0, 0, w, h * 0.45);

    if (spec.border) {
      ctx.strokeStyle = spec.border;
      ctx.lineWidth = 10;
      ctx.strokeRect(10, 10, w - 20, h - 20);
    }

    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    if (spec.vertical) {
      const chars = [...spec.title];
      const step = (h - 60) / Math.max(1, chars.length);
      ctx.font = `bold ${Math.min(116, Math.round(step * 0.78))}px "PingFang SC", "Noto Sans SC", sans-serif`;
      chars.forEach((ch, idx) => {
        const cy = 44 + step * (idx + 0.5);
        ctx.fillStyle = 'rgba(0,0,0,0.28)';
        ctx.fillText(ch, w / 2 + 4, cy + 4);
        ctx.fillStyle = spec.fg;
        ctx.fillText(ch, w / 2, cy);
      });
    } else {
      const hasSub = Boolean(spec.subtitle);
      const titleSize = Math.round(h * (hasSub ? 0.46 : 0.56));
      ctx.font = `bold ${titleSize}px "PingFang SC", "Hiragino Sans GB", sans-serif`;
      const ty = hasSub ? h * 0.42 : h * 0.52;
      ctx.fillStyle = 'rgba(0,0,0,0.26)';
      ctx.fillText(spec.title, w / 2 + 4, ty + 4, w - 48);
      ctx.fillStyle = spec.fg;
      ctx.fillText(spec.title, w / 2, ty, w - 48);
      if (spec.subtitle) {
        ctx.font = `600 ${Math.round(h * 0.2)}px "PingFang SC", sans-serif`;
        ctx.fillStyle = spec.accent ?? spec.fg;
        ctx.fillText(spec.subtitle, w / 2, h * 0.78, w - 56);
      }
    }

    const map = new THREE.CanvasTexture(c);
    map.colorSpace = THREE.SRGBColorSpace;
    map.anisotropy = 4;
    textures.push(map);

    const mat = reg(
      new THREE.MeshStandardMaterial({
        map,
        emissiveMap: spec.glow ? map : null,
        emissive: spec.glow ? new THREE.Color('#ffffff') : new THREE.Color('#000000'),
        roughness: 0.34,
        metalness: 0.08,
      }),
    );
    if (spec.glow) trackEmissive(mat, 0.26, 1.48);
    return mat;
  }

  /** Detailed 2000s indoor posters, July 2002 calendar, price boards & cybercafe notices. */
  function interiorPosterMaterial(
    kind: 'calendar' | 'soda-ad' | 'price-list' | 'cs-poster' | 'cyber-rules' | 'vcd-top',
  ): THREE.MeshStandardMaterial {
    const [c, ctx] = makeCanvas(384, 512);
    if (kind === 'calendar') {
      ctx.fillStyle = '#fffcf2';
      ctx.fillRect(0, 0, 384, 512);
      ctx.fillStyle = '#d42f2f';
      ctx.fillRect(0, 0, 384, 152);
      ctx.fillStyle = '#ffe57a';
      ctx.textAlign = 'center';
      ctx.font = 'bold 42px "PingFang SC", sans-serif';
      ctx.fillText('2002年 · 7月', 192, 68);
      ctx.font = '24px sans-serif';
      ctx.fillStyle = '#ffffff';
      ctx.fillText('壬午年 · 盛夏', 192, 118);
      ctx.fillStyle = '#c82828';
      ctx.font = 'bold 170px Georgia, serif';
      ctx.fillText('18', 192, 336);
      ctx.fillStyle = '#244b7a';
      ctx.font = 'bold 30px "PingFang SC", sans-serif';
      ctx.fillText('星期四 · 宜喝冰汽水', 192, 430);
      ctx.strokeStyle = '#d42f2f';
      ctx.lineWidth = 8;
      ctx.strokeRect(10, 10, 364, 492);
    } else if (kind === 'soda-ad') {
      const g = ctx.createLinearGradient(0, 0, 0, 512);
      g.addColorStop(0, '#ff8e1c');
      g.addColorStop(0.6, '#ffcb3d');
      g.addColorStop(1, '#fff3b8');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, 384, 512);
      ctx.fillStyle = 'rgba(255,255,255,0.45)';
      for (const [bx, by, r] of [[80, 120, 26], [310, 90, 34], [290, 270, 22], [70, 310, 18]]) {
        ctx.beginPath();
        ctx.arc(bx, by, r, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = '#d93118';
      ctx.textAlign = 'center';
      ctx.font = 'bold 62px "PingFang SC", sans-serif';
      ctx.fillText('橘子汽水', 192, 165);
      ctx.fillStyle = '#1264b5';
      ctx.font = 'bold 34px "PingFang SC", sans-serif';
      ctx.fillText('冰爽一夏 · 只要 1 元', 192, 236);
      // Painted glass bottle silhouette
      ctx.fillStyle = '#ff6a00';
      ctx.fillRect(156, 290, 72, 165);
      ctx.fillRect(174, 255, 36, 40);
      ctx.fillStyle = '#fff';
      ctx.fillRect(160, 345, 64, 48);
      ctx.fillStyle = '#d93118';
      ctx.font = 'bold 20px sans-serif';
      ctx.fillText('2002', 192, 376);
    } else if (kind === 'price-list') {
      ctx.fillStyle = '#1d6952';
      ctx.fillRect(0, 0, 384, 512);
      ctx.strokeStyle = '#ffd97a';
      ctx.lineWidth = 8;
      ctx.strokeRect(14, 14, 356, 484);
      ctx.fillStyle = '#ffe580';
      ctx.textAlign = 'center';
      ctx.font = 'bold 38px "PingFang SC", sans-serif';
      ctx.fillText('冷饮零食价目表', 192, 74);
      ctx.textAlign = 'left';
      ctx.fillStyle = '#ffffff';
      ctx.font = '26px "PingFang SC", sans-serif';
      const rows = [
        ['冰镇橘子汽水', '1.0 元'],
        ['绿豆老冰棍', '0.5 元'],
        ['小布丁雪糕', '0.5 元'],
        ['小浣熊干脆面', '1.0 元'],
        ['大白兔奶糖', '2.0 元'],
        ['娃哈哈AD钙奶', '1.5 元'],
        ['健力宝橙蜜', '2.5 元'],
        ['IC 电话卡', '20 元'],
      ];
      rows.forEach(([k, v], i) => {
        const y = 138 + i * 44;
        ctx.fillText(k, 38, y);
        ctx.textAlign = 'right';
        ctx.fillStyle = '#ffe580';
        ctx.fillText(v, 346, y);
        ctx.textAlign = 'left';
        ctx.fillStyle = '#ffffff';
      });
    } else if (kind === 'cs-poster') {
      const g = ctx.createLinearGradient(0, 0, 0, 512);
      g.addColorStop(0, '#13243b');
      g.addColorStop(0.55, '#2b5876');
      g.addColorStop(1, '#c97834');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, 384, 512);
      ctx.strokeStyle = '#6be5ff';
      ctx.lineWidth = 6;
      ctx.strokeRect(12, 12, 360, 488);
      ctx.fillStyle = '#ffd84d';
      ctx.textAlign = 'center';
      ctx.font = 'bold 54px sans-serif';
      ctx.fillText('极速战队', 192, 118);
      ctx.fillStyle = '#7ff5ff';
      ctx.font = 'bold 28px monospace';
      ctx.fillText('LAN PARTY · 2002', 192, 170);
      // Stylized sci-fi cyber grid
      ctx.strokeStyle = 'rgba(120,240,255,0.45)';
      ctx.lineWidth = 2;
      for (let y = 260; y <= 460; y += 28) {
        ctx.beginPath();
        ctx.moveTo(20, y);
        ctx.lineTo(364, y);
        ctx.stroke();
      }
      for (let x = 20; x <= 364; x += 38) {
        ctx.beginPath();
        ctx.moveTo(192, 240);
        ctx.lineTo(x, 480);
        ctx.stroke();
      }
      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 26px "PingFang SC", sans-serif';
      ctx.fillText('百兆光纤 · 周末通宵 10 元', 192, 464);
    } else if (kind === 'cyber-rules') {
      ctx.fillStyle = '#eef6fc';
      ctx.fillRect(0, 0, 384, 512);
      ctx.fillStyle = '#1856a8';
      ctx.fillRect(0, 0, 384, 96);
      ctx.fillStyle = '#ffffff';
      ctx.textAlign = 'center';
      ctx.font = 'bold 38px "PingFang SC", sans-serif';
      ctx.fillText('文明上网须知', 192, 62);
      ctx.fillStyle = '#1d3247';
      ctx.textAlign = 'left';
      ctx.font = '22px "PingFang SC", sans-serif';
      const lines = [
        '1. 上网费 2 元/小时，会员 1.5 元',
        '2. 爱护键盘鼠标与耳机设备',
        '3. 严禁未成年人通宵逗留',
        '4. 下机请记得退出 QQ 账号',
        '5. 柜台提供冰镇汽水与泡面',
        '6. 正版 VCD/DVD 凭押金借阅',
      ];
      lines.forEach((l, i) => ctx.fillText(l, 28, 152 + i * 52));
      ctx.strokeStyle = '#1856a8';
      ctx.lineWidth = 6;
      ctx.strokeRect(8, 8, 368, 496);
    } else {
      const g = ctx.createLinearGradient(0, 0, 0, 512);
      g.addColorStop(0, '#5a1e78');
      g.addColorStop(1, '#1e88b5');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, 384, 512);
      ctx.fillStyle = '#ffe570';
      ctx.textAlign = 'center';
      ctx.font = 'bold 42px "PingFang SC", sans-serif';
      ctx.fillText('本周金曲推荐', 192, 74);
      ctx.fillStyle = '#ffffff';
      ctx.font = '25px "PingFang SC", sans-serif';
      const songs = ['★ 01. 晴天与橘子汽水', '★ 02. 八度夏风', '★ 03. 铁道边的单车', '★ 04. 半岛晚风', '★ 05. 千禧纪念册', '★ 06. 星光电影院'];
      songs.forEach((s, i) => ctx.fillText(s, 192, 152 + i * 54));
    }
    const map = new THREE.CanvasTexture(c);
    map.colorSpace = THREE.SRGBColorSpace;
    textures.push(map);
    return reg(new THREE.MeshStandardMaterial({ map, roughness: 0.42, metalness: 0.04 }));
  }

  /** Architectural 2000s Chinese apartment facade texture with real tiled walls, window frames, balconies & emissive glow! */
  function apartmentFacadeMaterial(tint: string, seedOffset: number): THREE.MeshStandardMaterial {
    const [c, ctx] = makeCanvas(512, 512);
    const [ec, ectx] = makeCanvas(512, 512);
    const rand = seeded(9100 + seedOffset * 131);
    ctx.fillStyle = tint;
    ctx.fillRect(0, 0, 512, 512);
    ectx.fillStyle = '#000000';
    ectx.fillRect(0, 0, 512, 512);

    // Horizontal concrete floor slabs & tile grid
    ctx.fillStyle = 'rgba(0,0,0,0.06)';
    for (let y = 0; y < 512; y += 16) ctx.fillRect(0, y, 512, 1.5);
    for (let x = 0; x < 512; x += 32) ctx.fillRect(x, 0, 1.5, 512);

    const floors = 6;
    const cols = 4;
    const fh = 512 / floors;
    const cw = 512 / cols;
    for (let r = 0; r < floors; r++) {
      const fy = r * fh;
      // Floor concrete ledge band
      ctx.fillStyle = 'rgba(255,255,255,0.35)';
      ctx.fillRect(0, fy, 512, 5);
      ctx.fillStyle = 'rgba(40,52,64,0.16)';
      ctx.fillRect(0, fy + 5, 512, 4);

      for (let col = 0; col < cols; col++) {
        const fx = col * cw + 14;
        const ww = cw - 28;
        const wh = fh * 0.56;
        const wy = fy + fh * 0.22;
        const isBalcony = col % 2 === 1;
        // Dark window interior cavity + cyan-blue glass reflection
        ctx.fillStyle = '#294861';
        ctx.fillRect(fx, wy, ww, wh);
        const wg = ctx.createLinearGradient(fx, wy, fx, wy + wh);
        wg.addColorStop(0, '#5a99bf');
        wg.addColorStop(1, '#26455c');
        ctx.fillStyle = wg;
        ctx.fillRect(fx + 3, wy + 3, ww - 6, wh - 6);
        // White aluminum window frames & mullions
        ctx.strokeStyle = '#edf4f7';
        ctx.lineWidth = 3;
        ctx.strokeRect(fx + 2, wy + 2, ww - 4, wh - 4);
        ctx.beginPath();
        ctx.moveTo(fx + ww * 0.5, wy);
        ctx.lineTo(fx + ww * 0.5, wy + wh);
        ctx.stroke();

        // Balcony railing bars on alternating bays
        if (isBalcony) {
          ctx.fillStyle = '#dbe4e8';
          ctx.fillRect(fx - 4, wy + wh * 0.58, ww + 8, wh * 0.44);
          ctx.fillStyle = '#5a788a';
          for (let bx = fx; bx < fx + ww; bx += 9) ctx.fillRect(bx, wy + wh * 0.58, 2, wh * 0.44);
        }

        // Small white AC unit beside some windows
        if (rand() > 0.45) {
          ctx.fillStyle = '#e8eceb';
          ctx.fillRect(fx + ww + 2, wy + wh - 18, 12, 14);
        }

        // Nighttime warm/cool lit apartment windows (~55% lit realistically, not uniform strips!)
        if (rand() > 0.42) {
          ectx.fillStyle = rand() > 0.3 ? '#ffd085' : '#9ee8ff';
          ectx.fillRect(fx + 4, wy + 4, ww - 8, isBalcony ? wh * 0.52 : wh - 8);
        }
      }
    }
    const map = new THREE.CanvasTexture(c);
    map.colorSpace = THREE.SRGBColorSpace;
    map.wrapS = map.wrapT = THREE.RepeatWrapping;
    map.anisotropy = 4;
    const emap = new THREE.CanvasTexture(ec);
    emap.colorSpace = THREE.SRGBColorSpace;
    emap.wrapS = emap.wrapT = THREE.RepeatWrapping;
    textures.push(map, emap);
    const mat = reg(
      new THREE.MeshStandardMaterial({
        map,
        emissiveMap: emap,
        emissive: new THREE.Color('#ffffff'),
        roughness: 0.46,
        metalness: 0.05,
      }),
    );
    trackEmissive(mat, 0.04, 1.45);
    return mat;
  }

  /** Four nostalgic 2000s illustrated cinema posters for Red Star Cinema lightboxes. */
  function posterMaterial(index: number): THREE.MeshStandardMaterial {
    const [c, ctx] = makeCanvas(384, 540);
    const themes = [
      { top: '#1875c7', bot: '#99e2ff', sun: '#fff4b8', title: '盛夏往事', sub: '2002 暑期温情献映', tag: '彩色宽银幕' },
      { top: '#e46854', bot: '#ffd79b', sun: '#fff7d4', title: '蓝风筝与海', sub: '青春励志 · 原声带同步发行', tag: '今日 15:00 / 19:30' },
      { top: '#243c7a', bot: '#6bc4d6', sun: '#ff9cc6', title: '千禧快车', sub: '开往2000年的最后一班车', tag: '立体声巨幕' },
      { top: '#27846c', bot: '#c5f0a4', sun: '#ffe985', title: '单车少年', sub: '蝉鸣与汽水的那个夏天', tag: '学生凭票半价' },
    ];
    const th = themes[index % themes.length];
    const g = ctx.createLinearGradient(0, 0, 0, 540);
    g.addColorStop(0, th.top);
    g.addColorStop(1, th.bot);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 384, 540);
    // Painted sun / moon & horizon silhouettes
    ctx.fillStyle = th.sun;
    ctx.beginPath();
    ctx.arc(192, 185, 68, 0, Math.PI * 2);
    ctx.fill();
    // Clouds
    ctx.fillStyle = 'rgba(255,255,255,0.75)';
    for (const [cx, cy, rx, ry] of [[95, 165, 58, 18], [275, 225, 66, 20], [160, 260, 72, 16]]) {
      ctx.beginPath();
      ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    // Stylized hills & rooftops silhouette
    ctx.fillStyle = 'rgba(22,38,62,0.52)';
    ctx.beginPath();
    ctx.moveTo(0, 380);
    ctx.quadraticCurveTo(96, 300, 192, 355);
    ctx.quadraticCurveTo(290, 290, 384, 360);
    ctx.lineTo(384, 540);
    ctx.lineTo(0, 540);
    ctx.closePath();
    ctx.fill();
    // Bottom film typography band
    ctx.fillStyle = 'rgba(18,24,40,0.72)';
    ctx.fillRect(0, 392, 384, 148);
    ctx.strokeStyle = '#ffd97d';
    ctx.lineWidth = 4;
    ctx.strokeRect(14, 14, 356, 512);
    ctx.fillStyle = '#fff5d8';
    ctx.textAlign = 'center';
    ctx.font = 'bold 52px "Songti SC", "PingFang SC", serif';
    ctx.fillText(th.title, 192, 448);
    ctx.font = '500 20px "PingFang SC", sans-serif';
    ctx.fillStyle = '#9be8ff';
    ctx.fillText(th.sub, 192, 488);
    ctx.fillStyle = '#ffd478';
    ctx.font = '600 18px sans-serif';
    ctx.fillText(th.tag, 192, 516);

    const map = new THREE.CanvasTexture(c);
    map.colorSpace = THREE.SRGBColorSpace;
    textures.push(map);
    const mat = reg(
      new THREE.MeshStandardMaterial({
        map,
        emissiveMap: map,
        emissive: new THREE.Color('#ffffff'),
        roughness: 0.25,
      }),
    );
    trackEmissive(mat, 0.22, 1.35);
    return mat;
  }

  /** Colorful rows of 2000s VCD / DVD jewel cases & cassette spines. */
  function vcdShelfMaterial(seedOffset: number): THREE.MeshStandardMaterial {
    const [c, ctx] = makeCanvas(512, 512);
    const rand = seeded(6020 + seedOffset * 97);
    ctx.fillStyle = '#243447';
    ctx.fillRect(0, 0, 512, 512);
    const hues = ['#ff6b6b', '#4ecdc4', '#ffe66d', '#4ea8de', '#f78fb3', '#a3de83', '#ff9f43', '#d0a2f7', '#ffffff'];
    const labels = ['金曲', '港片', '动画', '新歌', 'MTV', '喜剧', '武侠', '精选', 'VCD'];
    for (let row = 0; row < 5; row++) {
      const y = row * 102 + 12;
      ctx.fillStyle = '#d6d0c0';
      ctx.fillRect(0, y + 84, 512, 10);
      let x = 8;
      while (x < 492) {
        const facingFront = rand() > 0.45;
        const cw = facingFront ? 54 : 16;
        if (x + cw > 504) break;
        const bg = hues[Math.floor(rand() * hues.length)];
        ctx.fillStyle = bg;
        ctx.fillRect(x, y + 4, cw - 3, 78);
        // Jewel case glossy diagonal
        ctx.fillStyle = 'rgba(255,255,255,0.28)';
        ctx.fillRect(x, y + 4, cw - 3, 18);
        if (facingFront) {
          ctx.fillStyle = 'rgba(18,28,44,0.68)';
          ctx.fillRect(x + 4, y + 54, cw - 11, 22);
          ctx.fillStyle = '#fff';
          ctx.font = 'bold 13px sans-serif';
          ctx.textAlign = 'center';
          ctx.fillText(labels[Math.floor(rand() * labels.length)], x + (cw - 3) / 2, y + 69);
        }
        x += cw;
      }
    }
    const map = new THREE.CanvasTexture(c);
    map.colorSpace = THREE.SRGBColorSpace;
    textures.push(map);
    return reg(new THREE.MeshStandardMaterial({ map, roughness: 0.35, metalness: 0.1 }));
  }

  /** Colorful 2000s convenience-store beverage & snack shelf graphics. */
  function snackShelfMaterial(kind: 'drinks' | 'snacks'): THREE.MeshStandardMaterial {
    const [c, ctx] = makeCanvas(512, 512);
    const rand = seeded(kind === 'drinks' ? 7301 : 7399);
    ctx.fillStyle = '#edf3f0';
    ctx.fillRect(0, 0, 512, 512);
    const palette =
      kind === 'drinks'
        ? ['#ff8b26', '#21a65b', '#e53935', '#2a9df4', '#ffd33d', '#8dd6ff']
        : ['#ff5c5c', '#ffb830', '#48b86b', '#4d96ff', '#f378b5', '#fff2b2'];
    for (let row = 0; row < 4; row++) {
      const y = row * 124 + 14;
      ctx.fillStyle = '#8fa4ad';
      ctx.fillRect(0, y + 102, 512, 10);
      for (let x = 10; x < 486; x += kind === 'drinks' ? 36 : 56) {
        const col = palette[Math.floor(rand() * palette.length)];
        const h = kind === 'drinks' ? 74 + rand() * 18 : 82;
        ctx.fillStyle = col;
        ctx.fillRect(x, y + 100 - h, kind === 'drinks' ? 28 : 48, h);
        // White paper label stripe
        ctx.fillStyle = 'rgba(255,255,255,0.86)';
        ctx.fillRect(x + 3, y + 100 - h * 0.62, (kind === 'drinks' ? 28 : 48) - 6, 20);
        // Bottle neck
        if (kind === 'drinks') {
          ctx.fillStyle = '#eef8ff';
          ctx.fillRect(x + 9, y + 86 - h, 10, 14);
        }
      }
    }
    const map = new THREE.CanvasTexture(c);
    map.colorSpace = THREE.SRGBColorSpace;
    textures.push(map);
    return reg(new THREE.MeshStandardMaterial({ map, roughness: 0.42, metalness: 0.06 }));
  }

  async function loadExternalPbr() {
    if (typeof window === 'undefined') return;
    const base = import.meta.env.BASE_URL + 'assets/after-school/';
    const loader = new THREE.TextureLoader();
    const load = (name: string) =>
      loader.loadAsync(base + name).then(t => {
        t.wrapS = t.wrapT = THREE.RepeatWrapping;
        t.anisotropy = 4;
        textures.push(t);
        return t;
      });
    try {
      const [roadNor, wallNor] = await Promise.all([load('asphalt_02-nor_gl.jpg'), load('concrete_wall_004-nor_gl.jpg')]);
      roadNor.repeat.set(16, 16);
      asphalt.normalMap = roadNor;
      asphalt.normalScale.set(0.52, 0.52);
      asphalt.needsUpdate = true;

      wallNor.repeat.set(6, 6);
      concrete.normalMap = wallNor;
      concrete.normalScale.set(0.32, 0.32);
      concrete.needsUpdate = true;
    } catch {
      // Procedural surfaces stay crisp if external PBR maps are unavailable.
    }
  }

  return {
    asphalt,
    sidewalk,
    terrazzo,
    whiteMosaic,
    creamMosaic,
    peachMosaic,
    mintTile,
    terracotta,
    concrete,
    curb,
    curtainGlass,
    shopGlass,
    chrome,
    paintedSteel,
    redSteel,
    darkIron,
    warmWood,
    woodPlank,
    acousticCeiling,
    ballast,
    railSteel,
    awningBlue,
    awningRed,
    awningGreen,
    grass,
    emissives,
    lampGlow,
    neonCyan,
    neonPink,
    neonAmber,
    windowWarm,
    windowCool,
    trackEmissive,
    updateNight(nightFactor: number) {
      for (const e of emissives) {
        e.material.emissiveIntensity = THREE.MathUtils.lerp(e.dayIntensity, e.nightIntensity, nightFactor);
      }
    },
    loadExternalPbr,
    signMaterial,
    interiorPosterMaterial,
    apartmentFacadeMaterial,
    posterMaterial,
    vcdShelfMaterial,
    snackShelfMaterial,
    dispose() {
      textures.forEach(t => t.dispose());
      materials.forEach(m => m.dispose());
    },
  };
}
