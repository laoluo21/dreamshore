import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { EXRLoader } from 'three/addons/loaders/EXRLoader.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import type { ThemeRoom } from './room-kit.ts';

interface AquaBundle {
  template: THREE.Group;
  irradianceSource: THREE.DataTexture;
}

let bundlePromise: Promise<AquaBundle> | null = null;

async function loadAquaBundle(): Promise<AquaBundle> {
  if (!bundlePromise) {
    bundlePromise = (async () => {
      const gltfLoader = new GLTFLoader();
      const exrLoader = new EXRLoader();
      if (typeof window === 'undefined') {
        const nodeFsModule = 'node:fs/promises';
        const fs = await (import(/* @vite-ignore */ nodeFsModule) as Promise<{
          readFile(path: URL): Promise<Uint8Array>;
        }>);
        const [glbBuf, giBuf] = await Promise.all([
          fs.readFile(new URL('../public/assets/aqua-room/room.glb', import.meta.url)),
          fs.readFile(new URL('../public/assets/aqua-room/irradiance.exr', import.meta.url)),
        ]);
        const glbAb = glbBuf.buffer.slice(glbBuf.byteOffset, glbBuf.byteOffset + glbBuf.byteLength) as ArrayBuffer;
        const giAb = giBuf.buffer.slice(giBuf.byteOffset, giBuf.byteOffset + giBuf.byteLength) as ArrayBuffer;
        const gltf = await gltfLoader.parseAsync(glbAb, '');
        const parsed = exrLoader.parse(giAb);
        const irradianceSource = new THREE.DataTexture(
          parsed.data,
          parsed.width,
          parsed.height,
          THREE.RGBAFormat,
          parsed.type,
        );
        irradianceSource.needsUpdate = true;
        return { template: gltf.scene, irradianceSource };
      }
      const base = (import.meta as unknown as { env?: { BASE_URL?: string } }).env?.BASE_URL ?? '/';
      const [gltf, irradianceSource] = await Promise.all([
        gltfLoader.loadAsync(`${base}assets/aqua-room/room.glb?v=aqua-realism-v6`),
        exrLoader.loadAsync(`${base}assets/aqua-room/irradiance.exr?v=aqua-realism-v6`),
      ]);
      return { template: gltf.scene, irradianceSource };
    })().catch(err => {
      bundlePromise = null;
      throw err;
    });
  }
  return bundlePromise;
}

function makeRng(seed0 = 2011) {
  let s = seed0 >>> 0;
  return () => {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function createCanvasTex(
  width: number,
  height: number,
  draw: (ctx: CanvasRenderingContext2D, w: number, h: number) => void,
  repeatX = 1,
  repeatY = 1,
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d')!;
  draw(ctx, width, height);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  if (repeatX !== 1 || repeatY !== 1) {
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(repeatX, repeatY);
  }
  tex.anisotropy = 8;
  return tex;
}

/** Fallback high-contrast equirectangular env map for Node tests (Browser upgrades to live 6-face CubeCamera PMREM probe). */
function createFallbackAquaEnvTexture(): THREE.DataTexture {
  const w = 128, h = 64;
  const data = new Uint8Array(w * h * 4);
  for (let y = 0; y < h; y++) {
    const v = y / (h - 1);
    for (let x = 0; x < w; x++) {
      const u = x / w;
      const az = (u - 0.5) * Math.PI * 2;
      const windowBeam = Math.exp(-((az / 0.42) ** 2)) * Math.exp(-(((v - 0.55) / 0.20) ** 2));
      const specBar = Math.exp(-(((v - 0.72) / 0.025) ** 2));
      const darkBand = Math.exp(-(((v - 0.84) / 0.065) ** 2));
      let r = v > 0.5 ? 105 + 140 * windowBeam : 186 + 52 * v;
      let g = v > 0.5 ? 168 + 84 * windowBeam : 142 + 80 * v;
      let b = v > 0.5 ? 236 + 18 * windowBeam : 94 + 135 * v;
      r = r + specBar * 95 - darkBand * 82;
      g = g + specBar * 95 - darkBand * 72;
      b = b + specBar * 95 - darkBand * 48;
      const idx = (y * w + x) * 4;
      data[idx] = Math.max(0, Math.min(255, Math.round(r)));
      data[idx + 1] = Math.max(0, Math.min(255, Math.round(g)));
      data[idx + 2] = Math.max(0, Math.min(255, Math.round(b)));
      data[idx + 3] = 255;
    }
  }
  const tex = new THREE.DataTexture(data, w, h, THREE.RGBAFormat);
  tex.mapping = THREE.EquirectangularReflectionMapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function buildAquaMaterials() {
  const rand = makeRng(1108);

  // 1. Natural Cathedral Honey-Oak Wood Planks
  const woodMap = createCanvasTex(1024, 1024, (c, w, h) => {
    c.fillStyle = '#dc9f62';
    c.fillRect(0, 0, w, h);
    const cols = 12;
    const pw = w / cols;
    const tones = ['#e1a66a', '#d99c5f', '#e5ac72', '#d6995d', '#dfa368', '#e7b077'];
    for (let col = 0; col < cols; col++) {
      const stagger = ((col * 43) % 100) / 100 * 420;
      for (let row = -1; row < 4; row++) {
        const y0 = row * 420 + stagger;
        const ph = 420;
        const x0 = col * pw;
        const plankGrad = c.createLinearGradient(x0, y0, x0 + pw, y0 + ph);
        const baseTone = tones[(col * 5 + row + 8) % tones.length];
        plankGrad.addColorStop(0, baseTone);
        plankGrad.addColorStop(0.5, '#e4a96e');
        plankGrad.addColorStop(1, baseTone);
        c.fillStyle = plankGrad;
        c.fillRect(x0, y0, pw, ph);

        const archCenterX = x0 + pw * (0.32 + rand() * 0.36);
        const archPeakY = y0 + ph * (0.25 + rand() * 0.50);
        for (let ring = 1; ring <= 9; ring++) {
          c.strokeStyle = ring % 2 === 0 ? 'rgba(136, 76, 28, 0.11)' : 'rgba(255, 234, 200, 0.13)';
          c.lineWidth = 1.1 + (ring % 3) * 0.4;
          c.beginPath();
          c.ellipse(archCenterX, archPeakY + ring * 18, pw * 0.06 * ring, ph * 0.055 * ring, 0, 0, Math.PI * 2);
          c.stroke();
        }
        for (let g = 0; g < 36; g++) {
          const gx = x0 + rand() * pw;
          c.strokeStyle = g % 2 === 0 ? 'rgba(255,238,210,0.14)' : 'rgba(135,76,28,0.09)';
          c.lineWidth = 0.6 + rand() * 1.1;
          c.beginPath();
          let cx = gx;
          c.moveTo(cx, y0);
          for (let yy = y0 + 30; yy <= y0 + ph; yy += 30) {
            cx += (rand() - 0.5) * 2.8;
            c.lineTo(cx, yy);
          }
          c.stroke();
        }
        c.fillStyle = 'rgba(116, 66, 26, 0.18)';
        c.fillRect(x0, y0, pw, 1.1);
      }
      c.fillStyle = 'rgba(112, 64, 24, 0.21)';
      c.fillRect(col * pw, 0, 1.2, h);
      c.fillStyle = 'rgba(255, 240, 214, 0.16)';
      c.fillRect(col * pw + 1.3, 0, 0.9, h);
    }
  });
  woodMap.wrapS = THREE.RepeatWrapping;
  woodMap.wrapT = THREE.RepeatWrapping;

  // 2. Shaggy Hand-Tufted Wool Cloud Rug (Albedo + High-Relief Tuft Bump)
  const rugBump = createCanvasTex(1024, 1024, (c, w, h) => {
    c.fillStyle = '#808080';
    c.fillRect(0, 0, w, h);
    for (let i = 0; i < 65000; i++) {
      const ang = rand() * Math.PI * 2;
      const rr = Math.sqrt(rand()) * (w * 0.495);
      const tx = w * 0.5 + Math.cos(ang) * rr;
      const ty = h * 0.5 + Math.sin(ang) * rr;
      const normR = rr / (w * 0.5);
      const isRim = normR > 0.78;
      const bright = rand() > 0.46;
      c.strokeStyle = bright ? (isRim ? '#f0f0f0' : '#d0d0d0') : (isRim ? '#343434' : '#505050');
      c.lineWidth = isRim ? 3.5 : 2.1;
      const tangent = ang + Math.PI * 0.5 + (rand() - 0.5) * 0.7;
      const len = isRim ? 7.8 : 4.4;
      c.beginPath();
      c.moveTo(tx, ty);
      c.lineTo(tx + Math.cos(tangent) * len, ty + Math.sin(tangent) * len);
      c.stroke();
    }
  });

  const rugMap = createCanvasTex(1024, 1024, (c, w, h) => {
    const grad = c.createRadialGradient(w * 0.44, h * 0.44, w * 0.04, w * 0.5, h * 0.5, w * 0.46);
    grad.addColorStop(0, '#5aacec');
    grad.addColorStop(0.55, '#3489d8');
    grad.addColorStop(1, '#2677c5');
    c.fillStyle = grad;
    c.fillRect(0, 0, w, h);

    for (let m = 0; m < 450; m++) {
      const mx = rand() * w, my = rand() * h, mr = 14 + rand() * 38;
      const mg = c.createRadialGradient(mx, my, 2, mx, my, mr);
      mg.addColorStop(0, m % 2 === 0 ? 'rgba(122,194,248,0.22)' : 'rgba(22,96,174,0.18)');
      mg.addColorStop(1, 'rgba(52,137,216,0)');
      c.fillStyle = mg;
      c.beginPath();
      c.arc(mx, my, mr, 0, Math.PI * 2);
      c.fill();
    }

    const cloudBanks = [
      [255, 290, 145, 75], [375, 250, 115, 62], [705, 355, 160, 82],
      [605, 330, 120, 65], [385, 705, 175, 88], [525, 735, 145, 72],
      [225, 555, 125, 64], [735, 625, 135, 70], [485, 480, 95, 48],
    ];
    for (const [cx, cy, rx, ry] of cloudBanks) {
      for (let dab = 0; dab < 42; dab++) {
        const a = rand() * Math.PI * 2;
        const d = Math.pow(rand(), 0.65);
        const px = cx + Math.cos(a) * rx * d;
        const py = cy + Math.sin(a) * ry * d;
        const pr = (12 + rand() * 34) * (1.05 - d * 0.45);
        const cg = c.createRadialGradient(px, py, pr * 0.1, px, py, pr);
        cg.addColorStop(0, `rgba(248, 250, 252, ${0.44 + rand() * 0.36})`);
        cg.addColorStop(0.58, `rgba(228, 240, 250, ${0.24 + rand() * 0.20})`);
        cg.addColorStop(1, 'rgba(215, 234, 250, 0)');
        c.fillStyle = cg;
        c.beginPath();
        c.arc(px, py, pr, 0, Math.PI * 2);
        c.fill();
      }
    }

    for (let i = 0; i < 4200; i++) {
      const ang = (i / 4200) * Math.PI * 2 + (rand() - 0.5) * 0.02;
      const scallop = 0.805 + 0.038 * Math.sin(ang * 9) + 0.024 * Math.cos(ang * 17 + 1.1) + 0.016 * Math.sin(ang * 29);
      const normR = scallop + Math.pow(rand(), 0.72) * (1.01 - scallop);
      const rr = normR * (w * 0.495);
      const px = w * 0.5 + Math.cos(ang) * rr;
      const py = h * 0.5 + Math.sin(ang) * rr;
      const tuftR = 7 + rand() * 15;
      c.fillStyle = i % 3 === 0 ? '#f6f2e9' : i % 3 === 1 ? '#ebe4d6' : '#dfd7c7';
      c.beginPath();
      c.ellipse(px, py, tuftR, tuftR * 0.62, ang + Math.PI * 0.5 + (rand() - 0.5) * 0.5, 0, Math.PI * 2);
      c.fill();
    }

    for (let t = 0; t < 45000; t++) {
      const ang = rand() * Math.PI * 2;
      const rr = Math.sqrt(rand()) * (w * 0.495);
      const tx = w * 0.5 + Math.cos(ang) * rr;
      const ty = h * 0.5 + Math.sin(ang) * rr;
      const isRim = rr > w * 0.395;
      c.fillStyle = t % 2 === 0
        ? (isRim ? 'rgba(255,253,248,0.34)' : 'rgba(255,255,255,0.18)')
        : (isRim ? 'rgba(138,124,104,0.22)' : 'rgba(16,64,118,0.14)');
      c.fillRect(tx, ty, isRim ? 3.2 : 2.2, 2.0);
    }
  });

  // 3. Soft Woven Sky-Blue & White Buffalo-Check Plaid Throw (Bolder cerulean-blue & snow-white checks matching reference!)
  const plaidMap = createCanvasTex(1024, 1024, (c, w, h) => {
    c.fillStyle = '#fafdff';
    c.fillRect(0, 0, w, h);
    const cell = 204.8;
    for (let x = 0; x < w; x += cell) {
      const g = c.createLinearGradient(x, 0, x + cell, 0);
      g.addColorStop(0.0, 'rgba(22, 122, 218, 0.68)');
      g.addColorStop(0.47, 'rgba(30, 132, 224, 0.68)');
      g.addColorStop(0.54, 'rgba(30, 132, 224, 0.04)');
      g.addColorStop(1.0, 'rgba(30, 132, 224, 0.0)');
      c.fillStyle = g;
      c.fillRect(x, 0, cell, h);
    }
    for (let y = 0; y < h; y += cell) {
      const g = c.createLinearGradient(0, y, 0, y + cell);
      g.addColorStop(0.0, 'rgba(18, 114, 212, 0.68)');
      g.addColorStop(0.47, 'rgba(26, 126, 220, 0.68)');
      g.addColorStop(0.54, 'rgba(26, 126, 220, 0.04)');
      g.addColorStop(1.0, 'rgba(26, 126, 220, 0.0)');
      c.fillStyle = g;
      c.fillRect(0, y, w, cell);
    }
    for (let k = 0; k < 28000; k++) {
      c.fillStyle = k % 2 ? 'rgba(255,255,255,0.28)' : 'rgba(16,66,128,0.13)';
      c.fillRect(rand() * w, rand() * h, 3.0, 1.3);
    }
  }, 1.35, 1.35);

  // 4. Cotton Duvet & Curtain Weave + Laundered Crinkle Micro-Bump
  const fabricWeave = createCanvasTex(512, 512, (c, w, h) => {
    c.fillStyle = '#fbfdff';
    c.fillRect(0, 0, w, h);
    for (let wv = 0; wv < 110; wv++) {
      const wx = rand() * w, wy = rand() * h, wr = 20 + rand() * 52;
      const wg = c.createRadialGradient(wx, wy, 2, wx, wy, wr);
      wg.addColorStop(0, wv % 2 ? 'rgba(255,255,255,0.36)' : 'rgba(155,184,212,0.18)');
      wg.addColorStop(1, 'rgba(240,248,255,0)');
      c.fillStyle = wg;
      c.beginPath();
      c.arc(wx, wy, wr, 0, Math.PI * 2);
      c.fill();
    }
    for (let i = 0; i < 18000; i++) {
      c.fillStyle = i % 2 ? 'rgba(255,255,255,0.36)' : 'rgba(130,160,190,0.13)';
      c.fillRect(rand() * w, rand() * h, 2.4, 1.2);
    }
  }, 3, 3);

  // 5. Glossy Variegated Pothos Heart-Leaf Texture
  const makeLeafTex = (baseHex: string, veinHex: string, variegationHex: string) =>
    createCanvasTex(256, 256, (c, w, h) => {
      const lg = c.createLinearGradient(0, 0, w, h);
      lg.addColorStop(0, baseHex);
      lg.addColorStop(0.55, variegationHex);
      lg.addColorStop(1, baseHex);
      c.fillStyle = lg;
      c.fillRect(0, 0, w, h);

      for (let p = 0; p < 16; p++) {
        const px = w * (0.22 + rand() * 0.56), py = h * (0.14 + rand() * 0.72);
        const pg = c.createRadialGradient(px, py, 2, px, py, 26 + rand() * 28);
        pg.addColorStop(0, 'rgba(182, 230, 80, 0.30)');
        pg.addColorStop(1, 'rgba(182, 230, 80, 0)');
        c.fillStyle = pg;
        c.beginPath();
        c.arc(px, py, 48, 0, Math.PI * 2);
        c.fill();
      }

      c.strokeStyle = veinHex;
      c.lineWidth = 3.2;
      c.beginPath();
      c.moveTo(w * 0.5, 8);
      c.lineTo(w * 0.5, h - 10);
      c.stroke();

      c.lineWidth = 1.8;
      for (let v = 1; v <= 6; v++) {
        const vy = h * (0.14 + v * 0.12);
        for (const dir of [-1, 1]) {
          c.beginPath();
          c.moveTo(w * 0.5, vy);
          c.quadraticCurveTo(w * (0.5 + dir * 0.22), vy + 8, w * (0.5 + dir * 0.42), vy + 28);
          c.stroke();
        }
      }
    });

  const leafDarkTex = makeLeafTex('#205816', 'rgba(142,204,84,0.58)', '#337620');
  const leafBrightTex = makeLeafTex('#3d8622', 'rgba(192,238,104,0.65)', '#63b030');

  // 6. Feathered Blown-Glass Dichroic Aqua-Lime Meniscus Texture (ZERO horizontal cutoff line!)
  const pendantMeniscusMap = createCanvasTex(512, 256, (c, w, h) => {
    // v=0 (bottom of canvas or top depending on flipY): create smooth aqua-cyan & lime-gold swirl fading cleanly to transparent at top edge!
    c.clearRect(0, 0, w, h);
    for (let y = 0; y < h; y++) {
      const v = 1 - y / (h - 1); // 0 at bottom pole, 1 at equator rim
      const edgeFade = Math.pow(Math.max(0, 1 - Math.max(0, (v - 0.52) / 0.48)), 1.8);
      const bellyLime = Math.exp(-(((v - 0.26) / 0.18) ** 2));
      for (let x = 0; x < w; x += 4) {
        const u = x / w;
        const swirl = 0.5 + 0.5 * Math.sin(u * Math.PI * 4 + v * 3.0);
        const limeAmt = bellyLime * (0.45 + 0.55 * swirl);
        const r = Math.round(22 + limeAmt * 175);
        const g = Math.round(176 + limeAmt * 72);
        const b = Math.round(244 - limeAmt * 130);
        const alpha = (0.16 + 0.52 * Math.sin(v * Math.PI * 0.85)) * edgeFade;
        c.fillStyle = `rgba(${r},${g},${b},${alpha.toFixed(3)})`;
        c.fillRect(x, y, 4, 1);
      }
    }
  });

  // 7. Printed Hardcover Art-Book Spine Texture (bottom-right trolley books!)
  const bookSpineMap = createCanvasTex(512, 96, (c, w, h) => {
    c.fillStyle = '#f3f4f1';
    c.fillRect(0, 0, w, h);
    c.fillStyle = '#1e354d';
    c.font = '600 22px Georgia, serif';
    c.fillText('AQUA ARCHITECTURE · 2004', 34, 45);
    c.font = '14px sans-serif';
    c.fillStyle = '#5a7896';
    c.fillText('VOL. II   FRUTIGER EDITION', 34, 72);
    c.fillStyle = '#2c94e8';
    c.fillRect(w - 58, 24, 24, 48);
  });

  // 8. High-Saturation Frutiger Aero Sunny Sky + Lighthouse Meadow CRT Wallpaper
  const imacScreenMap = createCanvasTex(512, 384, (c, w, h) => {
    const sky = c.createLinearGradient(0, 0, 0, h * 0.72);
    sky.addColorStop(0, '#0456d0');
    sky.addColorStop(0.45, '#249cf8');
    sky.addColorStop(1, '#b6eeff');
    c.fillStyle = sky;
    c.fillRect(0, 0, w, h);

    // Glossy Frutiger Aero sweeping aurora light-ribbon
    c.strokeStyle = 'rgba(255,255,255,0.78)';
    c.lineWidth = 16;
    c.beginPath();
    c.moveTo(22, h * 0.46);
    c.quadraticCurveTo(w * 0.46, h * 0.20, w - 16, h * 0.13);
    c.stroke();

    // Plump sunlit cumulus cloud puffs
    for (const [cx, cy, rw, rh] of [[125, 118, 72, 24], [162, 108, 48, 22], [352, 96, 86, 26], [392, 88, 52, 22], [248, 152, 62, 19]]) {
      c.fillStyle = 'rgba(255,255,255,0.92)';
      c.beginPath();
      c.ellipse(cx, cy, rw, rh, 0, 0, Math.PI * 2);
      c.fill();
    }

    // Lush sunlit rolling summer meadow + white coastal lighthouse
    const hill = c.createLinearGradient(0, h * 0.58, 0, h);
    hill.addColorStop(0, '#8ef452');
    hill.addColorStop(0.48, '#34be3a');
    hill.addColorStop(1, '#107228');
    c.fillStyle = hill;
    c.beginPath();
    c.moveTo(0, h * 0.72);
    c.bezierCurveTo(w * 0.30, h * 0.55, w * 0.65, h * 0.72, w, h * 0.60);
    c.lineTo(w, h);
    c.lineTo(0, h);
    c.closePath();
    c.fill();

    c.fillStyle = '#ffffff';
    c.fillRect(w * 0.54, h * 0.50, 12, 52);
    c.fillStyle = '#188cf0';
    c.fillRect(w * 0.533, h * 0.47, 16, 9);

    // Classic curved CRT glass specular window reflection + bottom taskbar strip
    c.fillStyle = 'rgba(18, 108, 218, 0.72)';
    c.fillRect(0, h - 20, w, 20);
    c.fillStyle = 'rgba(120, 232, 92, 0.90)';
    c.fillRect(0, h - 20, 56, 20);

    const glare = c.createLinearGradient(0, 0, w * 0.58, h * 0.60);
    glare.addColorStop(0, 'rgba(255,255,255,0.36)');
    glare.addColorStop(0.38, 'rgba(255,255,255,0.08)');
    glare.addColorStop(1, 'rgba(255,255,255,0)');
    c.fillStyle = glare;
    c.fillRect(0, 0, w, h);
  });

  // 9. Framed Coastal Ocean Wave Art Print
  const artMap = createCanvasTex(512, 640, (c, w, h) => {
    c.fillStyle = '#f5f9fd';
    c.fillRect(0, 0, w, h);
    const mx = 42, my = 48, iw = w - mx * 2, ih = h - my * 2;
    const og = c.createLinearGradient(0, my, 0, my + ih);
    og.addColorStop(0, '#2c95eb');
    og.addColorStop(0.44, '#8ed2ff');
    og.addColorStop(0.50, '#1074d0');
    og.addColorStop(1, '#064296');
    c.fillStyle = og;
    c.fillRect(mx, my, iw, ih);
    for (let wv = 0; wv < 8; wv++) {
      c.strokeStyle = `rgba(235,248,255,${0.66 - wv * 0.07})`;
      c.lineWidth = 5.5 - wv * 0.45;
      c.beginPath();
      const wy = my + ih * (0.52 + wv * 0.058);
      c.moveTo(mx, wy + 12);
      c.bezierCurveTo(mx + iw * 0.32, wy - 22, mx + iw * 0.66, wy + 16, mx + iw, wy - 10);
      c.stroke();
    }
  });

  // Water-clear cyan PMMA optical acrylic with physical Total-Internal-Reflection (TIR) deep-ocean dark rim + bright specular edge!
  const aquaAcrylic = new THREE.MeshPhysicalMaterial({
    name: 'AquaMat_AquaAcrylic',
    color: '#7cdfff',
    attenuationColor: new THREE.Color('#008ef0'),
    attenuationDistance: 0.52,
    roughness: 0.010,
    metalness: 0.0,
    transmission: 0.96,
    thickness: 0.085,
    ior: 1.50,
    clearcoat: 1.0,
    clearcoatRoughness: 0.008,
    envMapIntensity: 2.35,
    transparent: true,
    opacity: 1,
  });
  aquaAcrylic.userData.heroTransmission = true;
  aquaAcrylic.onBeforeCompile = shader => {
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <dithering_fragment>',
      `float ndv = clamp(abs(dot(normalize(vNormal), normalize(vViewPosition))), 0.0, 1.0);
      float tirBand = smoothstep(0.10, 0.42, 1.0 - ndv) * (1.0 - smoothstep(0.76, 0.96, 1.0 - ndv));
      float rimGlint = pow(clamp(1.0 - ndv, 0.0, 1.0), 3.6);
      // Deep cobalt-cerulean internal refractive dark core right next to razor-sharp cyan-white specular edge!
      gl_FragColor.rgb = mix(gl_FragColor.rgb, gl_FragColor.rgb * vec3(0.06, 0.42, 0.84), tirBand * 0.62);
      gl_FragColor.rgb += vec3(0.28, 0.88, 1.0) * rimGlint * 0.48;
      #include <dithering_fragment>`,
    );
  };
  aquaAcrylic.customProgramCacheKey = () => 'aqua-tir-acrylic-v5';

  const aquaEdge = new THREE.MeshPhysicalMaterial({
    name: 'AquaMat_AquaEdge',
    color: '#0cb6fc',
    attenuationColor: new THREE.Color('#005fd4'),
    attenuationDistance: 0.16,
    roughness: 0.012,
    metalness: 0.05,
    transmission: 0.84,
    thickness: 0.16,
    ior: 1.54,
    clearcoat: 1.0,
    clearcoatRoughness: 0.008,
    emissive: new THREE.Color('#0088ee'),
    emissiveIntensity: 0.36,
    envMapIntensity: 2.7,
    transparent: true,
    opacity: 1,
    side: THREE.DoubleSide,
  });
  aquaEdge.userData.heroTransmission = true;

  // High-Contrast Hand-Blown Crystal Ceiling Bubble Pendant (Cold dark-silver glass rim + window reflection + liquid aqua-lime crescent + 4-ray star-glint!)
  const pendantOrbGlass = new THREE.MeshPhysicalMaterial({
    name: 'AquaMat_PendantOuterOrb',
    color: '#eef8ff',
    roughness: 0.004,
    metalness: 0.0,
    transmission: 0.96,
    thickness: 0.09,
    ior: 1.55,
    clearcoat: 1.0,
    clearcoatRoughness: 0.004,
    envMapIntensity: 1.45,
    transparent: true,
    opacity: 1,
  });
  pendantOrbGlass.userData.heroTransmission = true;
  pendantOrbGlass.onBeforeCompile = shader => {
    shader.vertexShader = shader.vertexShader
      .replace(
        '#include <common>',
        `#include <common>
        varying vec3 vOrbWorldPos;`,
      )
      .replace(
        '#include <worldpos_vertex>',
        `#include <worldpos_vertex>
        vOrbWorldPos = (modelMatrix * vec4(transformed, 1.0)).xyz;`,
      );
    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
        varying vec3 vOrbWorldPos;`,
      )
      .replace(
        '#include <dithering_fragment>',
        `vec3 orbLocal = (vOrbWorldPos - vec3(0.18, 2.50, 0.56)) / 0.228;
        float orbAz = atan(orbLocal.z, orbLocal.x);
        float ndv = clamp(abs(dot(normalize(vNormal), normalize(vViewPosition))), 0.0, 1.0);
        float fresnel = pow(1.0 - ndv, 1.7);
        // 1. Cold blown-glass dark refractive absorption ring inside silhouette + crisp silver outer glass rim (eliminates milky balloon look!)
        float darkGlassBand = smoothstep(0.18, 0.58, 1.0 - ndv) * (1.0 - smoothstep(0.78, 0.97, 1.0 - ndv));
        gl_FragColor.rgb = mix(gl_FragColor.rgb, gl_FragColor.rgb * vec3(0.26, 0.36, 0.48), darkGlassBand * 0.72);
        // Curved balcony-window specular reflection arcs on upper crystal dome
        float winArcL = smoothstep(0.08, 0.52, orbLocal.y) * exp(-(((orbLocal.x + 0.52) * (orbLocal.x + 0.52)) / 0.022)) * smoothstep(0.15, 0.75, orbLocal.z);
        float winArcR = smoothstep(0.16, 0.62, orbLocal.y) * exp(-(((orbLocal.x - 0.50) * (orbLocal.x - 0.50)) / 0.018)) * smoothstep(0.15, 0.75, orbLocal.z);
        gl_FragColor.rgb += vec3(0.96, 0.99, 1.0) * (winArcL * 1.15 + winArcR * 0.95);
        // 2. Crystal-clear Dichroic liquid turquoise-aqua lower bowl + sunlit chartreuse-lime focal core
        float swirlY = orbLocal.y + 0.055 * sin(orbAz * 2.0 + 0.55) + 0.025 * cos(orbAz * 3.0);
        float bowlMask = 1.0 - smoothstep(-0.44, -0.02, swirlY);
        float aquaStrength = clamp(bowlMask * (0.72 + 0.42 * fresnel), 0.0, 0.95);
        vec3 deepAqua = mix(vec3(0.0, 0.38, 0.82), vec3(0.04, 0.78, 1.0), fresnel);
        gl_FragColor.rgb = mix(gl_FragColor.rgb, gl_FragColor.rgb * vec3(0.08, 0.58, 0.94) + deepAqua * 0.74, aquaStrength);
        float limeX = (orbLocal.x - 0.04) * 2.55;
        float limeY = (orbLocal.y + 0.54) * 2.45;
        float limeBelly = exp(-(limeX * limeX + limeY * limeY)) * smoothstep(-0.05, 0.55, orbLocal.z);
        gl_FragColor.rgb = mix(gl_FragColor.rgb, vec3(0.76, 1.0, 0.18), clamp(limeBelly * 0.90, 0.0, 0.92));
        gl_FragColor.rgb += vec3(0.72, 1.0, 0.22) * limeBelly * 0.95;
        // 3. Authentic 4-point optical camera diffraction star-glint on the lower-left crystal rim!
        float sx = orbLocal.x + 0.55;
        float sy = orbLocal.y + 0.44;
        float frontVis = smoothstep(0.05, 0.55, orbLocal.z);
        float starCore = exp(-((sx * sx + sy * sy) / 0.0045));
        float starRayH = exp(-abs(sy) * 34.0) * exp(-abs(sx) * 5.2);
        float starRayV = exp(-abs(sx) * 34.0) * exp(-abs(sy) * 5.2);
        float starGlint = (starCore * 2.2 + (starRayH + starRayV) * 1.45) * frontVis;
        gl_FragColor.rgb += vec3(1.0, 1.0, 1.0) * starGlint;
        #include <dithering_fragment>`,
      );
  };
  pendantOrbGlass.customProgramCacheKey = () => 'aqua-pendant-dichroic-orb-v6';

  // Feathered Dichroic aqua-lime refractive meniscus fallback
  const pendantTint = new THREE.MeshPhysicalMaterial({
    name: 'AquaMat_PendantTint',
    map: pendantMeniscusMap,
    color: '#ffffff',
    roughness: 0.015,
    metalness: 0.05,
    clearcoat: 1.0,
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
  });

  // Thick optical crystal outer glass for the spherical perfume flask (dark sapphire TIR rim + crisp specular highlight!)
  const perfumeCrystal = new THREE.MeshPhysicalMaterial({
    name: 'AquaMat_PerfumeCrystal',
    color: '#d8f6ff',
    attenuationColor: new THREE.Color('#008cf8'),
    attenuationDistance: 0.16,
    roughness: 0.006,
    metalness: 0.0,
    transmission: 0.95,
    thickness: 0.11,
    ior: 1.56,
    clearcoat: 1.0,
    clearcoatRoughness: 0.006,
    envMapIntensity: 1.75,
    transparent: true,
    opacity: 1,
  });
  perfumeCrystal.userData.heroTransmission = true;
  perfumeCrystal.onBeforeCompile = shader => {
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <dithering_fragment>',
      `float pNdv = clamp(abs(dot(normalize(vNormal), normalize(vViewPosition))), 0.0, 1.0);
      float pDarkRim = smoothstep(0.18, 0.62, 1.0 - pNdv) * (1.0 - smoothstep(0.82, 0.98, 1.0 - pNdv));
      float pSpec = pow(1.0 - pNdv, 4.0);
      gl_FragColor.rgb = mix(gl_FragColor.rgb, gl_FragColor.rgb * vec3(0.02, 0.34, 0.78), pDarkRim * 0.75);
      gl_FragColor.rgb += vec3(0.75, 0.96, 1.0) * pSpec * 0.65;
      #include <dithering_fragment>`,
    );
  };
  perfumeCrystal.customProgramCacheKey = () => 'aqua-perfume-crystal-v5';

  // Luminous clear turquoise-azure perfume liquid inside crystal flask (vivid cyan-blue, never dull purple!)
  const perfumeLiquid = new THREE.MeshPhysicalMaterial({
    name: 'AquaMat_PerfumeLiquid',
    color: '#0098f8',
    roughness: 0.018,
    metalness: 0.02,
    clearcoat: 1.0,
    clearcoatRoughness: 0.015,
    emissive: new THREE.Color('#0076e8'),
    emissiveIntensity: 0.56,
    envMapIntensity: 1.6,
    transparent: false,
  });

  // Crystal ice-blue Y2K AC translucent end capsules!
  const acCapsuleGlass = new THREE.MeshPhysicalMaterial({
    name: 'AquaMat_AcCapsuleGlass',
    color: '#bceaff',
    attenuationColor: new THREE.Color('#2caef8'),
    attenuationDistance: 0.42,
    roughness: 0.018,
    metalness: 0.0,
    transmission: 0.94,
    thickness: 0.07,
    ior: 1.50,
    clearcoat: 1.0,
    clearcoatRoughness: 0.015,
    envMapIntensity: 2.3,
    transparent: true,
    opacity: 1,
  });
  acCapsuleGlass.userData.heroTransmission = true;

  const aquaGlass = new THREE.MeshPhysicalMaterial({
    name: 'AquaMat_AquaGlass',
    color: '#92e5ff',
    attenuationColor: new THREE.Color('#18b0f5'),
    attenuationDistance: 0.52,
    roughness: 0.02,
    metalness: 0.0,
    transmission: 0.94,
    thickness: 0.08,
    ior: 1.50,
    clearcoat: 1.0,
    clearcoatRoughness: 0.02,
    envMapIntensity: 2.1,
    transparent: true,
    opacity: 1,
  });
  aquaGlass.userData.heroTransmission = true;

  const clearGlass = new THREE.MeshPhysicalMaterial({
    name: 'AquaMat_ClearGlass',
    color: '#f8fdff',
    roughness: 0.010,
    metalness: 0.0,
    transmission: 0.97,
    thickness: 0.06,
    ior: 1.54,
    clearcoat: 1.0,
    clearcoatRoughness: 0.008,
    envMapIntensity: 2.8,
    transparent: true,
    opacity: 1,
  });
  clearGlass.userData.heroTransmission = true;

  const cobaltGlass = new THREE.MeshPhysicalMaterial({
    name: 'AquaMat_CobaltGlass',
    color: '#145cf8',
    attenuationColor: new THREE.Color('#042cc4'),
    attenuationDistance: 0.11,
    roughness: 0.018,
    metalness: 0.04,
    transmission: 0.85,
    thickness: 0.18,
    ior: 1.53,
    clearcoat: 1.0,
    envMapIntensity: 2.4,
    transparent: true,
    opacity: 1,
  });
  cobaltGlass.userData.heroTransmission = true;

  const imacBlue = new THREE.MeshPhysicalMaterial({
    name: 'AquaMat_ImacBlue',
    color: '#1580ee',
    attenuationColor: new THREE.Color('#054cbe'),
    attenuationDistance: 0.20,
    roughness: 0.045,
    metalness: 0.03,
    transmission: 0.83,
    thickness: 0.12,
    ior: 1.49,
    clearcoat: 1.0,
    clearcoatRoughness: 0.03,
    envMapIntensity: 2.1,
    transparent: true,
    opacity: 1,
  });
  imacBlue.userData.heroTransmission = true;

  const materials: Record<string, THREE.Material> = {
    AquaMat_WoodFloor: new THREE.MeshPhysicalMaterial({
      map: woodMap,
      bumpMap: woodMap,
      bumpScale: 0.007,
      color: '#ebaf72',
      roughness: 0.16,
      metalness: 0.02,
      clearcoat: 0.82,
      clearcoatRoughness: 0.12,
      envMapIntensity: 0.90,
    }),
    AquaMat_WallWhite: new THREE.MeshStandardMaterial({
      color: '#ffffff',
      emissive: new THREE.Color('#e2effc'),
      emissiveIntensity: 0.06,
      roughness: 0.58,
      metalness: 0.01,
    }),
    AquaMat_CeilingWhite: new THREE.MeshStandardMaterial({
      color: '#ffffff',
      emissive: new THREE.Color('#e8f2fc'),
      emissiveIntensity: 0.17,
      roughness: 0.60,
      metalness: 0.01,
    }),
    AquaMat_GlossWhite: new THREE.MeshPhysicalMaterial({
      color: '#f9fcff',
      roughness: 0.13,
      metalness: 0.03,
      clearcoat: 0.94,
      clearcoatRoughness: 0.06,
      envMapIntensity: 1.45,
    }),
    AquaMat_PortalBlue: new THREE.MeshPhysicalMaterial({
      color: '#3aaef0',
      roughness: 0.13,
      metalness: 0.06,
      clearcoat: 0.96,
      clearcoatRoughness: 0.05,
      envMapIntensity: 1.6,
    }),
    AquaMat_TrimBlue: new THREE.MeshPhysicalMaterial({
      color: '#67c2f6',
      roughness: 0.18,
      metalness: 0.04,
      clearcoat: 0.80,
      clearcoatRoughness: 0.10,
      envMapIntensity: 1.35,
    }),
    AquaMat_CorniceBlue: new THREE.MeshStandardMaterial({ color: '#8ccff7', roughness: 0.40, metalness: 0.02 }),
    AquaMat_Chrome: (() => {
      const chromeMat = new THREE.MeshPhysicalMaterial({
        color: '#e4eef8',
        roughness: 0.016,
        metalness: 1.0,
        clearcoat: 0.9,
        clearcoatRoughness: 0.015,
        envMapIntensity: 2.75,
      });
      // High-contrast obsidian-dark core vs blazing white specular band characteristic of real mirror chrome indoors!
      chromeMat.onBeforeCompile = shader => {
        shader.fragmentShader = shader.fragmentShader.replace(
          '#include <dithering_fragment>',
          `vec3 cN = normalize(vNormal);
          vec3 cV = normalize(vViewPosition);
          float cNdv = clamp(abs(dot(cN, cV)), 0.0, 1.0);
          // Deep metallic reflection horizon dark band + sharp window specular highlight streak!
          float darkCore = exp(-(((cN.y + 0.08) * (cN.y + 0.08)) / 0.11)) * (0.35 + 0.65 * cNdv);
          float skySpec = pow(clamp(cN.y * 0.65 + 0.35, 0.0, 1.0), 4.0) * pow(1.0 - cNdv, 1.4);
          gl_FragColor.rgb = pow(max(gl_FragColor.rgb, vec3(0.0)), vec3(1.30)) * 1.26;
          gl_FragColor.rgb *= (1.0 - 0.64 * darkCore);
          gl_FragColor.rgb += vec3(0.95, 0.99, 1.0) * skySpec * 0.85;
          #include <dithering_fragment>`,
        );
      };
      chromeMat.customProgramCacheKey = () => 'aqua-mirror-chrome-v5';
      return chromeMat;
    })(),
    AquaMat_AquaAcrylic: aquaAcrylic,
    AquaMat_AquaEdge: aquaEdge,
    AquaMat_PendantOuterOrb: pendantOrbGlass,
    AquaMat_PendantTint: pendantTint,
    AquaMat_PerfumeCrystal: perfumeCrystal,
    AquaMat_PerfumeLiquid: perfumeLiquid,
    AquaMat_AcCapsuleGlass: acCapsuleGlass,
    AquaMat_AquaGlass: aquaGlass,
    AquaMat_ClearGlass: clearGlass,
    AquaMat_CobaltGlass: cobaltGlass,
    AquaMat_ImacBlue: imacBlue,
    AquaMat_WindowGlass: new THREE.MeshPhysicalMaterial({
      color: '#dcf4ff',
      roughness: 0.02,
      metalness: 0.05,
      clearcoat: 1.0,
      transparent: true,
      opacity: 0.05,
      depthWrite: false,
      side: THREE.DoubleSide,
    }),
    AquaMat_LimeGloss: new THREE.MeshPhysicalMaterial({
      color: '#bae24a',
      roughness: 0.13,
      metalness: 0.03,
      clearcoat: 0.96,
      clearcoatRoughness: 0.05,
      envMapIntensity: 1.55,
    }),
    AquaMat_LimeFabric: new THREE.MeshStandardMaterial({
      color: '#a8d252',
      map: fabricWeave,
      bumpMap: fabricWeave,
      bumpScale: 0.015,
      roughness: 0.84,
      side: THREE.DoubleSide,
    }),
    AquaMat_DuvetWhite: new THREE.MeshPhysicalMaterial({
      color: '#fbfdff',
      map: fabricWeave,
      bumpMap: fabricWeave,
      bumpScale: 0.016,
      roughness: 0.80,
      sheen: 0.50,
      sheenRoughness: 0.62,
      sheenColor: new THREE.Color('#ffffff'),
      side: THREE.DoubleSide,
    }),
    AquaMat_PlaidThrow: new THREE.MeshPhysicalMaterial({
      map: plaidMap,
      bumpMap: fabricWeave,
      bumpScale: 0.016,
      roughness: 0.82,
      sheen: 0.38,
      sheenRoughness: 0.68,
      sheenColor: new THREE.Color('#e8f4ff'),
      side: THREE.DoubleSide,
    }),
    AquaMat_CloudRug: new THREE.MeshStandardMaterial({
      map: rugMap,
      bumpMap: rugBump,
      bumpScale: 0.044,
      roughness: 0.94,
      side: THREE.DoubleSide,
    }),
    AquaMat_CurtainBlue: new THREE.MeshStandardMaterial({
      color: '#5ec4fc',
      map: fabricWeave,
      bumpMap: fabricWeave,
      bumpScale: 0.010,
      roughness: 0.68,
      emissive: new THREE.Color('#228ce2'),
      emissiveIntensity: 0.30,
      side: THREE.DoubleSide,
    }),
    AquaMat_CurtainSheer: new THREE.MeshPhysicalMaterial({
      color: '#fcfdff',
      map: fabricWeave,
      bumpMap: fabricWeave,
      bumpScale: 0.008,
      transparent: true,
      opacity: 0.64,
      roughness: 0.52,
      sheen: 0.55,
      depthWrite: false,
      side: THREE.DoubleSide,
      emissive: new THREE.Color('#e2f4ff'),
      emissiveIntensity: 0.30,
    }),
    AquaMat_ImacScreen: new THREE.MeshBasicMaterial({ map: imacScreenMap, toneMapped: false }),
    AquaMat_KbKeyBlue: new THREE.MeshPhysicalMaterial({
      color: '#52bcf8',
      roughness: 0.18,
      clearcoat: 0.78,
      clearcoatRoughness: 0.08,
    }),
    AquaMat_KbKeyCyan: new THREE.MeshPhysicalMaterial({
      color: '#2896e8',
      roughness: 0.18,
      clearcoat: 0.78,
      clearcoatRoughness: 0.08,
    }),
    AquaMat_WallArt: new THREE.MeshStandardMaterial({ map: artMap, roughness: 0.28 }),
    AquaMat_LeafGreen: (() => {
      const m = new THREE.MeshPhysicalMaterial({
        map: leafDarkTex,
        bumpMap: leafDarkTex,
        bumpScale: 0.007,
        roughness: 0.18,
        clearcoat: 0.68,
        clearcoatRoughness: 0.12,
        side: THREE.DoubleSide,
      });
      m.onBeforeCompile = shader => {
        shader.fragmentShader = shader.fragmentShader.replace(
          '#include <lights_fragment_end>',
          `#include <lights_fragment_end>
          // Living chlorophyll backlit subsurface translucency when afternoon sunlight pierces pothos leaves!
          vec3 leafSun = normalize(vec3(0.20, 0.32, -0.92));
          float backTrans = pow(clamp(dot(-geometryNormal, leafSun) * 0.55 + 0.45, 0.0, 1.0), 2.0);
          reflectedLight.directDiffuse += vec3(0.52, 0.92, 0.10) * (backTrans * 0.48) * BRDF_Lambert(diffuseColor.rgb);`,
        );
      };
      m.customProgramCacheKey = () => 'aqua-leaf-sss-dark-v5';
      return m;
    })(),
    AquaMat_LeafBright: (() => {
      const m = new THREE.MeshPhysicalMaterial({
        map: leafBrightTex,
        bumpMap: leafBrightTex,
        bumpScale: 0.007,
        roughness: 0.16,
        clearcoat: 0.72,
        clearcoatRoughness: 0.10,
        side: THREE.DoubleSide,
      });
      m.onBeforeCompile = shader => {
        shader.fragmentShader = shader.fragmentShader.replace(
          '#include <lights_fragment_end>',
          `#include <lights_fragment_end>
          vec3 leafSun = normalize(vec3(0.20, 0.32, -0.92));
          float backTrans = pow(clamp(dot(-geometryNormal, leafSun) * 0.60 + 0.48, 0.0, 1.0), 1.8);
          reflectedLight.directDiffuse += vec3(0.66, 0.98, 0.16) * (backTrans * 0.62) * BRDF_Lambert(diffuseColor.rgb);`,
        );
      };
      m.customProgramCacheKey = () => 'aqua-leaf-sss-bright-v5';
      return m;
    })(),
    AquaMat_StemGreen: new THREE.MeshStandardMaterial({ color: '#31661e', roughness: 0.44 }),
    AquaMat_Soil: new THREE.MeshStandardMaterial({ color: '#2e251e', roughness: 0.95 }),
    AquaMat_CeramicWhite: new THREE.MeshPhysicalMaterial({
      color: '#f7fafe',
      roughness: 0.16,
      clearcoat: 0.78,
      clearcoatRoughness: 0.09,
    }),
    AquaMat_BookWhite: new THREE.MeshStandardMaterial({ color: '#f3f5f4', roughness: 0.64 }),
    AquaMat_BookSpine: new THREE.MeshStandardMaterial({ map: bookSpineMap, roughness: 0.58 }),
    AquaMat_BookBlue: new THREE.MeshStandardMaterial({ color: '#4aa8e6', roughness: 0.54 }),
    AquaMat_BookPage: new THREE.MeshStandardMaterial({ color: '#ece6d8', roughness: 0.86 }),
    AquaMat_LampShade: new THREE.MeshPhysicalMaterial({
      color: '#f5faff',
      roughness: 0.14,
      transmission: 0.62,
      thickness: 0.04,
      clearcoat: 0.88,
      emissive: new THREE.Color('#e6f4ff'),
      emissiveIntensity: 0.42,
      transparent: true,
      opacity: 0.92,
      side: THREE.DoubleSide,
    }),
    AquaMat_BulbWarm: new THREE.MeshStandardMaterial({
      color: '#f2ffaa',
      emissive: new THREE.Color('#ddff66'),
      emissiveIntensity: 5.8,
      roughness: 0.10,
    }),
    AquaMat_BalconyTile: new THREE.MeshStandardMaterial({ color: '#e8eff4', roughness: 0.38, metalness: 0.04 }),
  };

  for (const [key, mat] of Object.entries(materials)) {
    mat.name = key;
  }
  (materials.AquaMat_LampShade as THREE.MeshPhysicalMaterial).userData.heroTransmission = true;

  return materials;
}

/** Photorealistic 3D Exterior: Alpha-Cutout Botanical Tree Canopies, Sculpted 3D Curtain-Wall Skyscrapers & Stepped Eco-Towers. */
function buildFrutigerAeroExterior(parent: THREE.Object3D) {
  const exterior = new THREE.Group();
  exterior.name = 'Frutiger Aero · 3D hanging-garden eco-city';
  parent.add(exterior);

  const rand = makeRng(2026);

  // 1. Rich Cerulean Sky Dome + Volumetric Sunlit Cumulus Clouds
  const skyGeo = new THREE.SphereGeometry(260, 48, 32);
  const skyMat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    fog: false,
    uniforms: {
      uSunDir: { value: new THREE.Vector3(0.38, 0.48, -0.79).normalize() },
      uTime: { value: 0 },
    },
    vertexShader: `
      varying vec3 vWorldPos;
      void main() {
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWorldPos = wp.xyz;
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: `
      varying vec3 vWorldPos;
      uniform vec3 uSunDir;
      uniform float uTime;

      float hash(vec2 p) {
        return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
      }
      float noise(vec2 p) {
        vec2 i = floor(p), f = fract(p);
        f = f * f * (3.0 - 2.0 * f);
        return mix(
          mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x),
          mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x),
          f.y
        );
      }
      float fbm(vec2 p) {
        float v = 0.0, a = 0.5;
        for (int i = 0; i < 5; i++) {
          v += a * noise(p);
          p *= 2.06;
          a *= 0.5;
        }
        return v;
      }

      void main() {
        vec3 d = normalize(vWorldPos);
        float h = clamp(d.y + 0.02, 0.0, 1.0);
        vec3 horizon = vec3(0.56, 0.84, 0.99);
        vec3 midSky  = vec3(0.09, 0.51, 0.93);
        vec3 zenith  = vec3(0.04, 0.31, 0.79);
        vec3 col = mix(horizon, midSky, smoothstep(0.0, 0.12, h));
        col = mix(col, zenith, smoothstep(0.12, 0.50, h));

        if (d.z < 0.1 && h > 0.015) {
          vec2 cuv = vec2(d.x / max(0.18, h + 0.14) * 1.55 + uTime * 0.004, (h * 4.4) - d.z * 0.45);
          float n = fbm(cuv * 2.1 + vec2(1.4, 0.7));
          float detail = fbm(cuv * 5.2 + 2.3);
          float density = smoothstep(0.43, 0.69, n * 0.78 + detail * 0.28) * smoothstep(0.015, 0.06, h) * smoothstep(0.48, 0.14, h);
          float topLight = smoothstep(0.38, 0.74, fbm(cuv * 2.1 + vec2(1.52, 0.88)));
          vec3 cloudCol = mix(vec3(0.76, 0.89, 0.99), vec3(1.0, 1.0, 1.0), topLight);
          col = mix(col, cloudCol, density * 0.96);
        }

        float sunAmt = max(dot(d, uSunDir), 0.0);
        col += vec3(0.85, 0.95, 1.0) * pow(sunAmt, 10.0) * 0.22;
        col += vec3(1.0, 0.99, 0.94) * pow(sunAmt, 64.0) * 0.36;
        gl_FragColor = vec4(col, 1.0);
      }
    `,
  });
  exterior.add(new THREE.Mesh(skyGeo, skyMat));

  // 2. Botanical Textures: Dense Dappled Canopy Surface + Alpha-Cutout Leaf-Bough Sprays!
  const canopyCoreTex = createCanvasTex(512, 512, (c, w, h) => {
    c.fillStyle = '#1d4c17';
    c.fillRect(0, 0, w, h);
    const leafPalette = ['#163f12', '#255e1c', '#3b8026', '#5aa232', '#86c43f', '#a8dc52'];
    for (let i = 0; i < 3400; i++) {
      const lx = rand() * w, ly = rand() * h;
      const lr = 5 + rand() * 11;
      const ang = rand() * Math.PI * 2;
      c.fillStyle = leafPalette[Math.min(leafPalette.length - 1, Math.floor(Math.pow(rand(), 1.15) * leafPalette.length))];
      c.beginPath();
      c.ellipse(lx, ly, lr, lr * 0.48, ang, 0, Math.PI * 2);
      c.fill();
    }
  }, 2, 2);

  // Alpha-cutout botanical leaf-spray bough texture (feathery individual summer leaves around every tree & terrace!)
  const leafBoughTex = createCanvasTex(512, 512, (c, w, h) => {
    c.clearRect(0, 0, w, h);
    // Thin twig stems radiating from center-bottom
    c.strokeStyle = '#2d4d1e';
    c.lineWidth = 5;
    for (let b = 0; b < 5; b++) {
      const a = -Math.PI * 0.5 + (b - 2) * 0.42;
      c.beginPath();
      c.moveTo(w * 0.5, h * 0.72);
      c.quadraticCurveTo(w * 0.5 + Math.cos(a) * 95, h * 0.52 + Math.sin(a) * 85, w * 0.5 + Math.cos(a) * 195, h * 0.5 + Math.sin(a) * 175);
      c.stroke();
    }
    const shades = ['#1e5218', '#2f7021', '#48942d', '#6db338', '#96d148', '#b4e45c'];
    for (let i = 0; i < 165; i++) {
      const a = rand() * Math.PI * 2;
      const dist = Math.pow(rand(), 0.62) * (w * 0.42);
      const lx = w * 0.5 + Math.cos(a) * dist;
      const ly = h * 0.5 + Math.sin(a) * dist * 0.92;
      const len = 24 + rand() * 26;
      const wid = len * (0.42 + rand() * 0.14);
      const rot = a + (rand() - 0.5) * 0.9;
      // Outer/upper leaves are sunlit golden-green; inner/lower leaves are deep forest shade!
      const sunFactor = THREE.MathUtils.clamp((lx / w) * 0.45 + (1 - ly / h) * 0.65 + (rand() - 0.5) * 0.3, 0, 0.99);
      c.save();
      c.translate(lx, ly);
      c.rotate(rot);
      c.fillStyle = shades[Math.floor(sunFactor * shades.length)];
      c.beginPath();
      c.moveTo(-len * 0.5, 0);
      c.quadraticCurveTo(0, -wid, len * 0.5, 0);
      c.quadraticCurveTo(0, wid, -len * 0.5, 0);
      c.closePath();
      c.fill();
      // Crisp sunlit midrib vein
      c.strokeStyle = 'rgba(205, 244, 120, 0.48)';
      c.lineWidth = 1.4;
      c.beginPath();
      c.moveTo(-len * 0.42, 0);
      c.lineTo(len * 0.42, 0);
      c.stroke();
      c.restore();
    }
  });

  // Reflective apartment glass facade texture
  const glassWindowTex = createCanvasTex(512, 256, (c, w, h) => {
    const g = c.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, '#8ad0fc');
    g.addColorStop(0.42, '#358ed8');
    g.addColorStop(0.54, '#184e82');
    g.addColorStop(1, '#0e2f52');
    c.fillStyle = g;
    c.fillRect(0, 0, w, h);
    const cols = 8;
    const cw = w / cols;
    for (let i = 0; i < cols; i++) {
      c.fillStyle = i % 3 === 0 ? 'rgba(220, 242, 255, 0.25)' : i % 3 === 1 ? 'rgba(12, 42, 74, 0.30)' : 'rgba(90, 175, 240, 0.18)';
      c.fillRect(i * cw + 4, 10, cw - 8, h - 20);
      c.fillStyle = '#dcebf7';
      c.fillRect(i * cw, 0, 4, h);
    }
    c.fillStyle = '#cbe0f2';
    c.fillRect(0, h * 0.30, w, 5);
  }, 2, 1);

  const slabWhite = new THREE.MeshStandardMaterial({ color: '#eff6fc', roughness: 0.34, metalness: 0.04 });
  const slabSoffit = new THREE.MeshStandardMaterial({ color: '#6e92b6', roughness: 0.55, metalness: 0.05 });
  const railGlassBlue = new THREE.MeshPhysicalMaterial({ color: '#38a6ee', roughness: 0.12, metalness: 0.20, clearcoat: 0.92 });
  const aptWindowMat = new THREE.MeshPhysicalMaterial({
    map: glassWindowTex,
    roughness: 0.09,
    metalness: 0.25,
    clearcoat: 0.95,
    envMapIntensity: 1.4,
  });

  // Distinct 3D materials for sculpted modern skyscrapers (high-contrast sunlit white mullions & sky-reflecting cerulean glass!)
  const towerMullionWhite = new THREE.MeshStandardMaterial({ color: '#f4f9ff', roughness: 0.28, metalness: 0.10 });
  const towerGlassDeep = new THREE.MeshPhysicalMaterial({
    color: '#1e6cc4',
    roughness: 0.08,
    metalness: 0.35,
    clearcoat: 0.92,
    envMapIntensity: 1.4,
  });
  const towerHazeBlue = new THREE.MeshStandardMaterial({ color: '#d4e9fd', roughness: 0.34, metalness: 0.12 });
  const towerHazeGlass = new THREE.MeshStandardMaterial({ color: '#2b78cc', roughness: 0.22, metalness: 0.26 });

  const canopyCoreSun = new THREE.MeshStandardMaterial({
    map: canopyCoreTex,
    bumpMap: canopyCoreTex,
    bumpScale: 0.06,
    color: '#cef06e',
    roughness: 0.58,
  });
  const canopyCoreShade = new THREE.MeshStandardMaterial({
    map: canopyCoreTex,
    bumpMap: canopyCoreTex,
    bumpScale: 0.06,
    color: '#2b6a22',
    roughness: 0.76,
  });
  const leafBoughMat = new THREE.MeshStandardMaterial({
    map: leafBoughTex,
    bumpMap: leafBoughTex,
    bumpScale: 0.028,
    alphaTest: 0.42,
    roughness: 0.44,
    side: THREE.DoubleSide,
  });
  const barkMat = new THREE.MeshStandardMaterial({ color: '#3e3125', roughness: 0.88 });
  const parkGroundMat = new THREE.MeshStandardMaterial({ color: '#1e4e16', roughness: 0.92 });

  // Crisp front-right summer sunlight key + realistic Aerial Perspective distance mist exclusively on 3D exterior!
  const exteriorDaylightMats: THREE.MeshStandardMaterial[] = [
    slabWhite,
    slabSoffit,
    railGlassBlue,
    aptWindowMat,
    towerMullionWhite,
    towerGlassDeep,
    towerHazeBlue,
    towerHazeGlass,
    canopyCoreSun,
    canopyCoreShade,
    leafBoughMat,
    barkMat,
  ];
  exteriorDaylightMats.forEach((m, idx) => {
    m.onBeforeCompile = shader => {
      shader.vertexShader = shader.vertexShader
        .replace(
          '#include <common>',
          `#include <common>
          varying vec3 vExtWorldPos;`,
        )
        .replace(
          '#include <worldpos_vertex>',
          `#include <worldpos_vertex>
          vExtWorldPos = (modelMatrix * vec4(transformed, 1.0)).xyz;`,
        );
      shader.fragmentShader = shader.fragmentShader
        .replace(
          '#include <common>',
          `#include <common>
          varying vec3 vExtWorldPos;`,
        )
        .replace(
          '#include <lights_fragment_end>',
          `#include <lights_fragment_end>
          vec3 extSun = normalize(vec3(0.58, 0.66, 0.48));
          float extNdotL = max(dot(geometryNormal, extSun), 0.0);
          float extSky = 0.34 + 0.66 * clamp(geometryNormal.y * 0.5 + 0.5, 0.0, 1.0);
          reflectedLight.directDiffuse += vec3(1.0, 0.97, 0.88) * (1.75 * extNdotL) * BRDF_Lambert(diffuseColor.rgb);
          reflectedLight.indirectDiffuse += vec3(0.54, 0.78, 0.98) * (0.38 * extSky) * BRDF_Lambert(diffuseColor.rgb);`,
        )
        .replace(
          '#include <dithering_fragment>',
          `// Genuine summer coastal aerial perspective haze dissolving distant skyline into cerulean sky!
          float extDist = max(0.0, -vExtWorldPos.z - 34.0);
          float aerialHaze = clamp(1.0 - exp(-extDist * 0.0085), 0.0, 0.46);
          vec3 mistColor = mix(vec3(0.56, 0.83, 0.99), vec3(0.38, 0.71, 0.96), clamp(vExtWorldPos.y * 0.06, 0.0, 1.0));
          gl_FragColor.rgb = mix(gl_FragColor.rgb, mistColor, aerialHaze);
          #include <dithering_fragment>`,
        );
    };
    m.customProgramCacheKey = () => `aqua-ext-daylight-aerial-v5-${idx}`;
  });

  const batches = new Map<THREE.Material, THREE.BufferGeometry[]>();
  const addPart = (geo: THREE.BufferGeometry, mat: THREE.Material) => {
    let g = geo;
    if (g.index) {
      const nonIdx = g.toNonIndexed();
      g.dispose();
      g = nonIdx;
    }
    // Strip uv1 if any primitive lacks it, keeping attribute signature uniform
    const list = batches.get(mat) ?? [];
    list.push(g);
    batches.set(mat, list);
  };

  const parkPlane = new THREE.BoxGeometry(220, 1, 180);
  parkPlane.translate(0, -8.5, -85);
  addPart(parkPlane, parkGroundMat);

  // Curved botanical bough card template (crossed 3D curved leaf sprays eliminate all "smooth balloon" silhouettes!)
  const boughCard = new THREE.PlaneGeometry(1, 1, 3, 3);
  const bPos = boughCard.getAttribute('position');
  for (let i = 0; i < bPos.count; i++) {
    const bx = bPos.getX(i), by = bPos.getY(i);
    bPos.setZ(i, 0.16 * (1 - bx * bx * 2.2) - 0.10 * by * by);
  }
  boughCard.computeVertexNormals();

  function addLeafSprayCluster(cx: number, cy: number, cz: number, radius: number, cards = 5) {
    for (let k = 0; k < cards; k++) {
      const card = boughCard.clone();
      const s = radius * (1.25 + rand() * 0.45);
      card.scale(s, s * 0.92, s);
      card.rotateX((rand() - 0.5) * 1.1);
      card.rotateY((k / cards) * Math.PI + rand() * 0.6);
      card.rotateZ((rand() - 0.5) * 0.5);
      card.translate(
        cx + (rand() - 0.5) * radius * 0.65,
        cy + (rand() - 0.5) * radius * 0.50,
        cz + (rand() - 0.5) * radius * 0.65,
      );
      addPart(card, leafBoughMat);
    }
  }

  // 3. Lush Botanical Street & Park Trees right outside the balcony railing!
  const subCrownGeo = new THREE.SphereGeometry(1, 12, 9);
  const scPos = subCrownGeo.getAttribute('position');
  for (let i = 0; i < scPos.count; i++) {
    const vx = scPos.getX(i), vy = scPos.getY(i), vz = scPos.getZ(i);
    const d = 0.84 + 0.24 * Math.sin(vx * 4.1 + vy * 3.2) * Math.cos(vz * 3.9 - vy * 2.5);
    scPos.setXYZ(i, vx * d, vy * d * 0.76, vz * d);
  }
  subCrownGeo.computeVertexNormals();

  for (let tIdx = 0; tIdx < 54; tIdx++) {
    const tx = -17 + (tIdx / 53) * 34 + (rand() - 0.5) * 1.1;
    const tz = -8.4 - rand() * 22;
    // Tall foreground park trees rising up to y = +1.85m right outside the balcony railing (grounding the apartments in deep summer canopy!)
    const nearBoost = tz > -16.0 ? 1.55 + 0.72 * Math.sin(tx * 0.65 + 1.1) : 0.30;
    const baseTreeY = -1.05 + nearBoost + (rand() - 0.5) * 0.70;

    // Tree trunk & forked upper branches below the leafy crown
    const trunk = new THREE.CylinderGeometry(0.14, 0.22, 4.4, 7);
    trunk.translate(tx, baseTreeY - 2.2, tz);
    addPart(trunk, barkMat);

    for (let c = 0; c < 7; c++) {
      const ang = c * 2.3999 + rand() * 0.4;
      const dist = c === 0 ? 0.12 : 0.52 + (c % 3) * 0.36;
      const r = (0.46 + rand() * 0.44) * (tz > -15.5 ? 1.25 : 1.0);
      const dy = c < 2 ? 0.46 + rand() * 0.24 : (c % 2 === 0 ? 0.06 : -0.32);
      const px = tx + Math.cos(ang) * dist;
      const py = baseTreeY + dy;
      const pz = tz + Math.sin(ang) * dist;

      const core = subCrownGeo.clone();
      core.scale(r * 1.18, r * 0.84, r * 1.12);
      core.rotateY(rand() * Math.PI * 2);
      core.translate(px, py, pz);
      addPart(core, dy > 0.12 ? canopyCoreSun : canopyCoreShade);

      // Surround every tree sub-crown with feathery alpha-cutout botanical leaf sprays!
      addLeafSprayCluster(px, py + r * 0.26, pz + r * 0.22, r * 1.02, tz > -16 ? 5 : 3);
    }
  }

  // 4. Organic Non-Repetitive Stepped "Hanging Garden" Eco-Apartments (Varied setbacks, structural pilasters & deep glass bays!)
  function addSteppedEcoApartment(
    baseX: number,
    baseZ: number,
    floors: number,
    baseW: number,
    baseD: number,
    stepDirX: number,
    yawAngle: number,
  ) {
    const floorH = 1.06;
    const startY = -1.15;
    for (let f = 0; f < floors; f++) {
      const t = f / Math.max(1, floors - 1);
      // Organic architectural massing variation per floor so slabs never look like uniform stacked pancakes!
      const asymW = ((f * 3) % 4 === 1 ? 0.55 : (f % 2 === 0 ? -0.18 : 0.22));
      const w = baseW * (1 - t * 0.42) + asymW;
      const d = baseD * (1 - t * 0.30) + ((f % 3) * 0.24);
      const fx = baseX + stepDirX * (t * 2.25 + Math.sin(f * 1.35) * 0.32);
      const fy = startY + f * floorH;
      const fz = baseZ - t * 1.45 + Math.cos(f * 1.7) * 0.18;
      const cornerR = Math.min(0.75, w * 0.22, d * 0.22);

      const slab = new RoundedBoxGeometry(w, 0.20, d, 3, cornerR);
      slab.rotateY(yawAngle);
      slab.translate(fx, fy + floorH, fz);
      addPart(slab, slabWhite);

      const soffit = new RoundedBoxGeometry(w * 0.96, 0.09, d * 0.96, 2, cornerR * 0.9);
      soffit.rotateY(yawAngle);
      soffit.translate(fx, fy + floorH - 0.13, fz);
      addPart(soffit, slabSoffit);

      const guard = new RoundedBoxGeometry(w * 0.98, 0.24, d * 0.98, 3, cornerR * 0.95);
      guard.rotateY(yawAngle);
      guard.translate(fx, fy + floorH + 0.20, fz);
      addPart(guard, railGlassBlue);

      // Vertical architectural white columns/fins tying floor plates together!
      for (const colU of [-0.34, 0.04, 0.36]) {
        const lx = colU * w;
        const lz = d * 0.38;
        const rx = lx * Math.cos(yawAngle) + lz * Math.sin(yawAngle);
        const rz = -lx * Math.sin(yawAngle) + lz * Math.cos(yawAngle);
        const pilaster = new THREE.BoxGeometry(0.14, floorH, 0.16);
        pilaster.rotateY(yawAngle);
        pilaster.translate(fx + rx, fy + floorH * 0.5, fz + rz);
        addPart(pilaster, slabWhite);
      }

      const cap = new RoundedBoxGeometry(w * 0.99, 0.04, d * 0.99, 2, cornerR * 0.95);
      cap.rotateY(yawAngle);
      cap.translate(fx, fy + floorH + 0.33, fz);
      addPart(cap, slabWhite);

      const core = new RoundedBoxGeometry(w * 0.80, floorH - 0.10, d * 0.80, 3, cornerR * 0.72);
      core.rotateY(yawAngle);
      core.translate(fx, fy + floorH * 0.48, fz);
      addPart(core, aptWindowMat);

      if (f % 2 === 0 && f < floors - 1) {
        const podW = w * 0.46, podD = d * 0.52;
        const podOffX = -stepDirX * w * 0.32;
        const podSlab = new RoundedBoxGeometry(podW, 0.20, podD, 3, 0.35);
        podSlab.rotateY(yawAngle);
        podSlab.translate(fx + podOffX, fy + floorH, fz + d * 0.18);
        addPart(podSlab, slabWhite);
        const podGuard = new RoundedBoxGeometry(podW * 0.98, 0.22, podD * 0.98, 3, 0.34);
        podGuard.rotateY(yawAngle);
        podGuard.translate(fx + podOffX, fy + floorH + 0.19, fz + d * 0.18);
        addPart(podGuard, railGlassBlue);
      }

      // Feathery botanical hanging-garden shrubs & trailing leaf sprays along every stepped balcony!
      const nClusters = 9 + (f % 3) * 3;
      for (let s = 0; s < nClusters; s++) {
        if ((s + f * 2) % 5 === 0) continue;
        const u = (s / nClusters) * 2 - 1;
        const localX = u * (w * 0.44);
        const localZ = (d * 0.45) * (1 - 0.18 * u * u);
        const rx = localX * Math.cos(yawAngle) + localZ * Math.sin(yawAngle);
        const rz = -localX * Math.sin(yawAngle) + localZ * Math.cos(yawAngle);
        const br = 0.20 + rand() * 0.18;
        const bx = fx + rx, by = fy + floorH + 0.28, bz = fz + rz;

        const bush = subCrownGeo.clone();
        bush.scale(br * 1.25, br * 0.75, br * 1.0);
        bush.rotateY(rand() * Math.PI);
        bush.translate(bx, by, bz);
        addPart(bush, s % 2 === 0 ? canopyCoreSun : canopyCoreShade);

        addLeafSprayCluster(bx, by + 0.04, bz + 0.08, br * 1.35, 3);
      }
    }

    const topY = startY + floors * floorH;
    const topX = baseX + stepDirX * 2.15;
    const topZ = baseZ - 1.35;
    const pentW = baseW * 0.44, pentD = baseD * 0.46;
    const pent = new RoundedBoxGeometry(pentW, 1.35, pentD, 4, Math.min(0.65, pentW * 0.35));
    pent.rotateY(yawAngle);
    pent.translate(topX, topY + 0.68, topZ);
    addPart(pent, aptWindowMat);
    const pentRoof = new RoundedBoxGeometry(pentW * 1.06, 0.16, pentD * 1.06, 4, Math.min(0.68, pentW * 0.36));
    pentRoof.rotateY(yawAngle);
    pentRoof.translate(topX, topY + 1.40, topZ);
    addPart(pentRoof, slabWhite);
  }

  addSteppedEcoApartment(-2.55, -19.2, 5, 5.2, 4.4, -0.42, 0.22);
  addSteppedEcoApartment(3.25, -18.5, 7, 5.5, 4.6, 0.50, -0.26);
  addSteppedEcoApartment(-11.8, -26.5, 6, 6.4, 5.0, -0.35, 0.15);
  addSteppedEcoApartment(12.2, -25.5, 8, 6.6, 5.2, 0.38, -0.18);

  // 5. True 3D Sculpted Curtain-Wall Modern High-Rises (Extruded 3D pilasters, recessed glass bays & crown fins!)
  function addSculptedSkyscraper(
    tx: number,
    tz: number,
    tw: number,
    th: number,
    td: number,
    rotY: number,
    distant = false,
  ) {
    const frameMat = distant ? towerHazeBlue : towerMullionWhite;
    const glassMat = distant ? towerHazeGlass : towerGlassDeep;
    const baseY = -1.8;
    const cy = baseY + th * 0.5;

    // Recessed reflective glass curtain-wall core
    const glassCore = new THREE.BoxGeometry(tw * 0.92, th, td * 0.92);
    glassCore.rotateY(rotY);
    glassCore.translate(tx, cy, tz);
    addPart(glassCore, glassMat);

    // 3D Vertical Architectural Structural Pilasters (6 slender high-rise mullions so glass bays read clearly instead of a solid white block!)
    for (const u of [-0.48, -0.28, -0.09, 0.09, 0.28, 0.48]) {
      const fin = new THREE.BoxGeometry(tw * 0.042, th + 0.15, td * 0.96);
      fin.translate(u * tw, 0, 0);
      fin.rotateY(rotY);
      fin.translate(tx, cy, tz);
      addPart(fin, frameMat);
    }
    for (const v of [-0.48, 0.48]) {
      const sideCol = new THREE.BoxGeometry(tw * 0.96, th + 0.15, td * 0.042);
      sideCol.translate(0, 0, v * td);
      sideCol.rotateY(rotY);
      sideCol.translate(tx, cy, tz);
      addPart(sideCol, frameMat);
    }

    // Fine 3D Horizontal Floor-Plate Spandrel Bands
    const nBands = Math.max(7, Math.floor(th / 0.52));
    for (let b = 1; b <= nBands; b++) {
      const by = baseY + (b / nBands) * th;
      const ledge = new THREE.BoxGeometry(tw * 0.95, 0.042, td * 0.95);
      ledge.rotateY(rotY);
      ledge.translate(tx, by, tz);
      addPart(ledge, frameMat);
    }

    // Stepped Rooftop Mechanical Crown & Spire Frame
    const crown1 = new THREE.BoxGeometry(tw * 0.72, 0.65, td * 0.72);
    crown1.rotateY(rotY);
    crown1.translate(tx, baseY + th + 0.32, tz);
    addPart(crown1, frameMat);

    const crownGlass = new THREE.BoxGeometry(tw * 0.56, 0.55, td * 0.56);
    crownGlass.rotateY(rotY);
    crownGlass.translate(tx, baseY + th + 0.82, tz);
    addPart(crownGlass, glassMat);
  }

  // Slender, refined curtain-wall high-rises recessed into atmospheric depth behind the left eco-apartment (zero boxy pillar!)
  addSculptedSkyscraper(-2.45, -56, 1.38, 8.6, 1.38, 0.34, false);
  addSculptedSkyscraper(-3.85, -64, 1.45, 7.0, 1.45, 0.22, true);

  // Varied slender sunlit white & cerulean downtown skyline spires receding into coastal horizon haze
  const distantTowers: [number, number, number, number, number][] = [
    [-1.12, -88, 0.92, 5.8, 0.92],
    [-0.36, -98, 0.88, 6.8, 0.88],
    [0.44, -90, 0.96, 5.1, 0.96],
    [1.38, -78, 1.25, 6.2, 1.25],
    [-7.8, -68, 2.5, 10.4, 2.4],
    [8.6, -66, 2.6, 11.4, 2.4],
  ];
  for (const [tx, tz, tw, th, td] of distantTowers) {
    addSculptedSkyscraper(tx, tz, tw, th, td, 0.16, true);
  }

  // Low distant tree belt tucked below near canopy
  for (let hIdx = 0; hIdx < 24; hIdx++) {
    const hx = -28 + hIdx * 2.4;
    const hz = -68 - (hIdx % 3) * 8;
    const hb = subCrownGeo.clone();
    hb.scale(3.2, 0.9, 2.2);
    hb.translate(hx, -1.85, hz);
    addPart(hb, canopyCoreShade);
  }

  subCrownGeo.dispose();
  boughCard.dispose();

  for (const [mat, parts] of batches) {
    const merged = mergeGeometries(parts, false);
    parts.forEach(p => p.dispose());
    if (!merged) continue;
    const mesh = new THREE.Mesh(merged, mat);
    mesh.castShadow = false;
    mesh.receiveShadow = true;
    exterior.add(mesh);
  }

  return {
    update(time: number) {
      skyMat.uniforms.uTime.value = time;
    },
  };
}

function addAquaLighting(scene: THREE.Scene) {
  scene.userData.customLighting = true;

  // True photographic dynamic range: deeper cool sky-blue shadows vs blazing golden direct summer sun!
  const hemi = new THREE.HemisphereLight('#bce0ff', '#a8784c', 0.54);
  scene.add(hemi);

  // High-intensity afternoon direct sun slashing diagonally across the bed, cloud rug, lime-green fridge & foreground honey-oak planks!
  const sun = new THREE.DirectionalLight('#ffefc8', 7.35);
  sun.position.set(2.35, 4.35, -13.5);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, {
    left: -4.4,
    right: 4.4,
    top: 4.4,
    bottom: -3.8,
    near: 1.0,
    far: 28.0,
  });
  sun.shadow.bias = -0.00018;
  sun.shadow.normalBias = 0.014;
  sun.shadow.radius = 1.45;
  sun.target.position.set(-0.55, 0.25, 0.65);
  scene.add(sun, sun.target);

  // Directional sky-blue portal bounce (keeps balcony-facing surfaces crisp while allowing deep cool shadows in corners!)
  const skyPortalFill = new THREE.DirectionalLight('#9cd4ff', 0.44);
  skyPortalFill.position.set(-0.6, 2.25, -7.2);
  skyPortalFill.target.position.set(0.0, 1.65, 1.6);
  scene.add(skyPortalFill, skyPortalFill.target);

  const vestibuleFill = new THREE.PointLight('#eef7ff', 0.78, 5.8, 1.8);
  vestibuleFill.position.set(-0.08, 2.25, 2.65);
  scene.add(vestibuleFill);
}

const CAUSTIC_RECEIVER_MATS = new Set([
  'AquaMat_WoodFloor',
  'AquaMat_LimeGloss',
  'AquaMat_WallWhite',
  'AquaMat_GlossWhite',
  'AquaMat_DuvetWhite',
  'AquaMat_PlaidThrow',
  'AquaMat_CloudRug',
]);

/**
 * Apply denoised single-pass Cycles ray-traced contact AO (`aoMap` on `uv1`), Dappled Balcony/Foliage
 * Sun Gobo streaks, and NaN-free World-Space Aqua-Cyan Acrylic & Perfume Flask Caustics!
 */
function makeCyclesGiVariant(baseMat: THREE.MeshStandardMaterial, irradianceMap: THREE.DataTexture): THREE.MeshStandardMaterial {
  const giMat = baseMat.clone();
  giMat.aoMap = irradianceMap;
  const isBedding = baseMat.name === 'AquaMat_DuvetWhite' || baseMat.name === 'AquaMat_PlaidThrow' || baseMat.name === 'AquaMat_LimeFabric';
  giMat.aoMapIntensity = isBedding ? 0.94 : 0.80;

  if (CAUSTIC_RECEIVER_MATS.has(baseMat.name)) {
    giMat.onBeforeCompile = shader => {
      shader.vertexShader = shader.vertexShader
        .replace(
          '#include <common>',
          `#include <common>
          varying vec3 vAquaWorldPos;`,
        )
        .replace(
          '#include <worldpos_vertex>',
          `#include <worldpos_vertex>
          vAquaWorldPos = (modelMatrix * vec4(transformed, 1.0)).xyz;`,
        );
      shader.fragmentShader = shader.fragmentShader
        .replace(
          '#include <common>',
          `#include <common>
          varying vec3 vAquaWorldPos;
          float aquaBoxMask(vec2 p, vec2 bmin, vec2 bmax, float feather) {
            vec2 d = max(bmin - p, p - bmax);
            return 1.0 - smoothstep(0.0, feather, max(d.x, d.y));
          }`,
        )
        .replace(
          '#include <lights_fragment_end>',
          `#include <lights_fragment_end>
          // 1. Balcony Mullion & Dappled Summer Tree-Leaf Sun Gobo streaks across direct sunbeams!
          vec3 sDir = normalize(vec3(2.90, 4.10, -14.15));
          float tPortal = max(0.0, (-4.24 - vAquaWorldPos.z) / sDir.z);
          vec2 portalXY = vAquaWorldPos.xy + sDir.xy * tPortal;
          float mullionBar = 1.0 - 0.52 * exp(-((portalXY.x * portalXY.x) / 0.0042));
          float railBar = 1.0 - 0.36 * exp(-(((portalXY.y - 1.08) * (portalXY.y - 1.08)) / 0.0055));
          float leafDapple = 0.84 + 0.28 * sin(portalXY.x * 7.5 + portalXY.y * 5.8) * cos(portalXY.y * 9.2 - portalXY.x * 6.4);
          float gobo = mix(1.0, mullionBar * railBar * mix(1.0, leafDapple, smoothstep(1.9, 0.5, portalXY.y)), smoothstep(-3.8, -1.2, vAquaWorldPos.z));
          reflectedLight.directDiffuse *= gobo;

          // 2. NaN-Free Analytic Aqua-Cyan PMMA Acrylic Caustics (using x*x, zero negative-base pow!)
          vec3 cRay = normalize(vec3(0.18, 0.86, -0.47));
          float tDesk = max(0.0, (0.74 - vAquaWorldPos.y) / cRay.y);
          vec2 deskHit = vAquaWorldPos.xz + cRay.xz * tDesk;
          float deskPool = aquaBoxMask(deskHit, vec2(-1.56, -1.24), vec2(-0.80, 0.30), 0.16) * smoothstep(0.76, 0.66, vAquaWorldPos.y);
          float dfy = (deskHit.y - 0.25) / 0.075;
          float dfx = (deskHit.x + 0.83) / 0.068;
          float frontRibbon = exp(-(dfy * dfy)) * aquaBoxMask(deskHit, vec2(-1.56, 0.04), vec2(-0.78, 0.44), 0.09);
          float rightRibbon = exp(-(dfx * dfx)) * aquaBoxMask(deskHit, vec2(-0.98, -1.24), vec2(-0.68, 0.34), 0.09);
          float fridgeCaustic = aquaBoxMask(vAquaWorldPos.xz, vec2(-1.56, 0.14), vec2(-0.82, 0.58), 0.18) * smoothstep(0.72, 0.02, vAquaWorldPos.y);
          float tTrolley = max(0.0, (0.52 - vAquaWorldPos.y) / cRay.y);
          vec2 trolleyHit = vAquaWorldPos.xz + cRay.xz * tTrolley;
          float trolleyPool = aquaBoxMask(trolleyHit, vec2(0.48, 0.28), vec2(1.20, 0.88), 0.16) * smoothstep(0.46, 0.0, vAquaWorldPos.y);
          // Focused jewel-cyan caustic focal spot directly beneath the spherical perfume bottle on the middle trolley shelf!
          vec2 perfDelta = (vAquaWorldPos.xz - vec2(0.69, 0.58)) / 0.12;
          float perfumeFocal = exp(-dot(perfDelta, perfDelta)) * smoothstep(0.56, 0.44, vAquaWorldPos.y) * smoothstep(0.38, 0.47, vAquaWorldPos.y);
          float ripple = 0.74 + 0.26 * sin(vAquaWorldPos.x * 23.0 + vAquaWorldPos.z * 17.0) * cos(vAquaWorldPos.z * 27.0 - vAquaWorldPos.x * 14.0);
          float causticAmt = (deskPool * 0.72 + (frontRibbon + rightRibbon) * 1.15 + fridgeCaustic * 0.62 + trolleyPool * 0.64) * ripple + perfumeFocal * 1.45;
          reflectedLight.directDiffuse += vec3(0.0, 0.82, 1.0) * causticAmt * BRDF_Lambert(diffuseColor.rgb);`,
        );
    };
  }
  giMat.customProgramCacheKey = () => `aqua-cycles-ao-caustics-v5-${baseMat.name}`;
  return giMat;
}

export async function loadAquaRoomFactory(): Promise<(scene: THREE.Scene) => ThemeRoom> {
  const { template, irradianceSource } = await loadAquaBundle();
  return (scene: THREE.Scene): ThemeRoom => {
    scene.userData.sceneryMode = 'geometry';
    scene.background = new THREE.Color('#1d7fe4');
    scene.fog = new THREE.FogExp2('#9ad2ff', 0.00032);

    const envTex = createFallbackAquaEnvTexture();
    scene.environment = envTex;
    scene.userData.environmentTexture = envTex;

    // Per-visit clone of denoised Cycles ray-traced contact AO EXR texture
    const irradianceMap = irradianceSource.clone();
    irradianceMap.needsUpdate = true;
    irradianceMap.flipY = false;
    irradianceMap.repeat.y = -1;
    irradianceMap.offset.y = 1;
    irradianceMap.channel = 1;
    irradianceMap.colorSpace = THREE.NoColorSpace;
    irradianceMap.minFilter = THREE.LinearFilter;
    irradianceMap.magFilter = THREE.LinearFilter;

    const root = new THREE.Group();
    root.name = '琉璃晴夏 · Blender authored Frutiger Aero suite';
    scene.add(root);

    const mats = buildAquaMaterials();
    const giVariants = new Map<THREE.Material, THREE.Material>();
    const getWithGi = (baseMat: THREE.MeshStandardMaterial): THREE.Material => {
      let v = giVariants.get(baseMat);
      if (!v) {
        v = makeCyclesGiVariant(baseMat, irradianceMap);
        giVariants.set(baseMat, v);
      }
      return v;
    };

    const glassSet: Set<THREE.Material> = (scene.userData.glassMaterials ??= new Set<THREE.Material>());
    for (const m of Object.values(mats)) {
      if (m instanceof THREE.MeshPhysicalMaterial && m.transmission > 0) {
        glassSet.add(m);
      }
    }

    const instance = template.clone(true);
    instance.traverse(obj => {
      if (!(obj instanceof THREE.Mesh)) return;
      if (obj.name === 'Pendant_InnerAquaBowl') {
        obj.visible = false;
        return;
      }
      obj.geometry = obj.geometry.clone();
      const srcMat = Array.isArray(obj.material) ? obj.material[0] : obj.material;
      const matName = srcMat?.name ?? '';
      const baseMapped =
        obj.name === 'Pendant_OuterClearOrb'
          ? mats.AquaMat_PendantOuterOrb
          : obj.name === 'Trolley_PerfumeGlassOrb' || obj.name === 'Trolley_PerfumeNeck'
            ? mats.AquaMat_PerfumeCrystal
            : (mats[matName] ?? mats.AquaMat_WallWhite);
      const hasUv1 = obj.geometry.hasAttribute('uv1');
      const mapped =
        hasUv1 && baseMapped instanceof THREE.MeshStandardMaterial && !(baseMapped instanceof THREE.MeshPhysicalMaterial && baseMapped.transmission > 0)
          ? getWithGi(baseMapped)
          : baseMapped;
      obj.material = mapped;

      const isTransmissive =
        (mapped instanceof THREE.MeshPhysicalMaterial && mapped.transmission > 0) || mapped.transparent;
      obj.castShadow = !isTransmissive && !obj.name.startsWith('Ceiling_') && !obj.name.startsWith('Room_WoodFloor');
      obj.receiveShadow = !mapped.transparent || obj.name.includes('Curtain');
    });
    root.add(instance);

    const exterior = buildFrutigerAeroExterior(root);
    addAquaLighting(scene);

    // Furniture colliders preserving central walkway x = 0 from z = 6.55 down to z = -4.08
    const colliders: THREE.Box3[] = [];
    const addBox = (x1: number, z1: number, x2: number, z2: number) => {
      colliders.push(new THREE.Box3(new THREE.Vector3(x1, 0, z1), new THREE.Vector3(x2, 2.4, z2)));
    };

    addBox(-1.70, 2.28, -0.78, 2.48);
    addBox(1.04, 2.28, 1.70, 2.48);
    addBox(-0.88, 1.72, -0.54, 2.40);
    addBox(1.24, 3.30, 1.68, 4.40);

    addBox(-1.56, 0.20, -1.00, 0.68);
    addBox(-1.58, -1.26, -0.80, 0.30);
    addBox(-0.94, -0.68, -0.42, -0.18);
    addBox(-1.58, -2.30, -1.12, -1.74);
    addBox(-1.22, -2.98, -0.75, -2.52);

    addBox(0.45, 0.24, 1.28, 0.90);
    addBox(0.35, -2.56, 1.62, 0.08);
    addBox(1.16, -3.04, 1.54, -2.68);

    return {
      id: 'aqua',
      name: '琉璃晴夏',
      english: 'AQUA BREEZE',
      time: '14:20',
      bounds: { minX: -1.50, maxX: 1.50, minZ: -4.08, maxZ: 5.72 },
      // Match the 1.54m handheld camera horizon of the reference photograph (1.70 - 0.16 = 1.54m)
      groundAt: () => -0.16,
      colliders,
      update(time: number) {
        exterior.update(time);
      },
    };
  };
}
