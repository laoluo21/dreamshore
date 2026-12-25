import * as THREE from 'three';
import { StreetKit, ac, blue, concrete, feltRoof, porcelain, rail, steel, steps, windowBand } from './courtyard-kit.ts';
import { SignAtlas } from './millennium-kit.ts';
import { bicycle } from './courtyard-buildings.ts';
import { plant, sideWindow } from './courtyard-civic-buildings.ts';

type Solid = (x: number, z: number, w: number, d: number) => void;

const CREAM = '#d8d0bc';
const TEAL_TILE = '#4f7a82';
const COBALT = '#27537f';
const CORAL = '#b35348';
const AMBER_LIT = '#ffe3a8';
const CYAN_LIT = '#7fe0f4';
const PINK_LIT = '#f398bc';

/**
 * Landmark #1 · 「银河旱冰场」(Galaxy Roller Skating Rink)
 * Authentic Y2K Chinese county leisure palace:
 * - Double-wave arched barrel roof with exposed silver steel arch ribs
 * - Semi-circular glass-block corner rotunda glowing with sunset-pink & cyan tubes
 * - Peek-inside transparent glazed hall revealing checkered terrazzo skating oval,
 *   wooden rink railing, skate-rental benches & hanging disco mirror-ball
 * - Rooftop 3D ringed Saturn & golden star sculpture
 */
function buildRollerRink(k: StreetKit, solid: Solid) {
  const w = 12.2, d = 7.6, wallH = 5.4;
  // Raised mosaic entry terrace & rear/side masonry plinth.
  k.box(0, .16, .45, w + 1.2, .32, d + 1.8, '#beb7a4', 'paving');
  steps(k, 0, d / 2 + .85, 4.4, 3);

  // Back wall, side walls, and upper fascia framing the panoramic front glazing.
  k.box(0, wallH / 2 + .32, -d / 2 + .22, w, wallH, .44, CREAM, 'tile');
  k.box(-w / 2 + .22, wallH / 2 + .32, 0, .44, wallH, d, CREAM, 'tile');
  k.box(w / 2 - .22, wallH / 2 + .32, -.85, .44, wallH, d - 1.7, CREAM, 'tile');
  // Teal ceramic dado stripe wrapping the exterior base.
  k.box(0, .95, -d / 2 - .02, w + .08, 1.25, .08, TEAL_TILE, 'tile');
  k.box(-w / 2 - .02, .95, 0, .08, 1.25, d + .08, TEAL_TILE, 'tile');
  k.box(w / 2 + .02, .95, -.85, .08, 1.25, d - 1.6, TEAL_TILE, 'tile');

  // Peek-inside interior: warm checkered terrazzo skating rink oval & rink rail!
  k.box(0, .33, -.15, w - .9, .05, d - .9, '#cfc6ae', 'paving');
  for (let ix = -4; ix <= 4; ix++) {
    for (let iz = -2; iz <= 2; iz++) {
      if ((ix + iz) % 2 === 0) {
        k.box(ix * 1.12, .365, -.25 + iz * 1.12, 1.06, .02, 1.06, '#87a1a4', 'tile');
      }
    }
  }
  // Wooden rink bumper railing + skate-rental benches inside.
  for (const z of [-2.45, 1.95]) k.box(-.3, 1.02, z, 8.6, .08, .08, '#9b744f', 'paint');
  for (let x = -4.5; x <= 3.9; x += 1.4) {
    for (const z of [-2.45, 1.95]) k.box(x, .68, z, .07, .68, .07, steel, 'metal');
  }
  for (const x of [-3.6, -1.6, 1.8]) {
    k.box(x, .58, -3.1, 1.55, .09, .45, '#9d7955', 'paint');
    k.box(x - .62, .42, -3.1, .08, .32, .38, steel, 'metal');
    k.box(x + .62, .42, -3.1, .08, .32, .38, steel, 'metal');
  }
  // Suspended faceted disco mirror-ball + pastel neon strips glowing inside the hall!
  k.rod([0, wallH + .9, -.2], [0, 4.35, -.2], .028, steel);
  k.piece('ball', 0, 3.92, -.2, .46, .46, .46, '#d9e7ee', 'metal');
  for (let i = 0; i < 8; i++) {
    const a = i * Math.PI / 4;
    k.box(Math.cos(a) * .44, 3.92, -.2 + Math.sin(a) * .44, .09, .09, .09, i % 2 ? CYAN_LIT : PINK_LIT, 'lit');
  }
  k.box(0, 4.55, -d / 2 + .52, 9.2, .12, .08, PINK_LIT, 'lit');
  k.box(0, 3.95, -d / 2 + .52, 8.2, .09, .08, CYAN_LIT, 'lit');
  k.box(0, 4.90, 2.35, 8.8, .08, .10, AMBER_LIT, 'lit');

  // Front panoramic transparent storefront glazing + central ticket booth!
  k.box(0, 4.65, d / 2 - .18, w, 1.80, .38, CREAM, 'tile');
  k.box(0, 3.74, d / 2 + .18, w + .32, .14, .88, '#537e8a', 'metal');
  k.box(0, 3.66, d / 2 + .46, w - .2, .06, .08, AMBER_LIT, 'lit');
  // Left & right glazed viewing bays (transparent 'pane' lets players see the skating rink!).
  for (const [gx, gw] of [[-3.85, 3.6], [1.75, 2.5]] as const) {
    k.box(gx, 2.02, d / 2 - .12, gw, 3.25, .07, '#8bc5d4', 'pane');
    for (let i = -1; i <= 1; i++) k.box(gx + i * (gw / 2), 2.02, d / 2 - .08, .06, 3.3, .08, steel, 'metal');
    k.box(gx, 1.05, d / 2 - .08, gw, .05, .08, steel, 'metal');
  }
  // Twin glass entrance doors + projecting retro ticket booth (`售票处`).
  k.box(-.80, 1.62, d / 2 - .08, 1.85, 2.52, .07, '#9ed1dd', 'pane');
  k.box(-.80, 1.38, d / 2 - .02, .06, 2.5, .08, steel, 'metal');
  for (const dx of [-.14, .14]) k.box(-.80 + dx, 1.32, d / 2 + .03, .04, .42, .06, '#d1b06d', 'metal');
  // Ticket kiosk on the right of the doors
  k.box(3.85, 1.48, d / 2 + .26, 1.42, 2.28, .92, TEAL_TILE, 'tile');
  k.box(3.85, 1.88, d / 2 + .72, 1.06, .88, .06, '#8fc3d1', 'pane');
  k.box(3.85, 1.36, d / 2 + .84, 1.18, .08, .28, '#dcd3bd', 'tile');
  k.sign(['售票 · 2元/场'], 3.85, 2.52, d / 2 + .75, 1.24, .34, '#fff1cc', CORAL);

  // Iconic Y2K semi-circular glass-block corner rotunda on the East corner!
  const rotX = w / 2 - .45, rotZ = d / 2 - .75, rotR = 1.68;
  k.piece('post', rotX, 3.35, rotZ, rotR, 6.1, rotR, '#356c96', 'glass');
  for (const y of [.45, 1.85, 3.35, 4.85, 6.25]) {
    k.piece('post', rotX, y, rotZ, rotR + .08, .12, rotR + .08, '#c8c3b2', 'tile');
  }
  // Vertical chrome fins & vertical cyan/pink neon accent tubes on the rotunda.
  for (let i = 0; i < 10; i++) {
    const a = -Math.PI * .2 + (i / 9) * Math.PI * 1.1;
    const fx = rotX + Math.cos(a) * (rotR + .06), fz = rotZ + Math.sin(a) * (rotR + .06);
    k.piece('post', fx, 3.35, fz, .032, 5.85, .032, i % 3 === 0 ? CYAN_LIT : steel, i % 3 === 0 ? 'lit' : 'metal');
  }
  k.piece('post', rotX, 6.55, rotZ, rotR + .18, .22, rotR + .18, TEAL_TILE, 'tile');
  k.piece('ball', rotX, 6.95, rotZ, 1.15, .52, 1.15, '#2b5e87', 'glass');

  // Double-wave arched barrel vault roof (iconic 2000s Chinese gymnasium/rink roof!)
  const archShape = new THREE.Shape();
  archShape.moveTo(-w / 2 - .35, 0);
  for (let i = 0; i <= 28; i++) {
    const t = i / 28, x = -w / 2 - .35 + t * (w + .7);
    const wave = Math.sin(t * Math.PI) * 1.75 + Math.sin(t * Math.PI * 3) * .28;
    archShape.lineTo(x, wave + .28);
  }
  archShape.lineTo(w / 2 + .35, 0);
  archShape.closePath();
  const vaultGeo = new THREE.ExtrudeGeometry(archShape, { depth: d + .5, bevelEnabled: false });
  vaultGeo.translate(0, 0, -(d + .5) / 2);
  k.mesh(vaultGeo, 0, wallH + .22, -.05, 'metal', '#5e8894');
  // Exposed silver arch ribs across the vaulted roof for crisp silhouette from airship & street.
  for (let iz = -3.4; iz <= 3.4; iz += 1.7) {
    for (let i = 0; i < 14; i++) {
      const t0 = i / 14, t1 = (i + 1) / 14;
      const x0 = -w / 2 - .35 + t0 * (w + .7), x1 = -w / 2 - .35 + t1 * (w + .7);
      const y0 = wallH + .56 + Math.sin(t0 * Math.PI) * 1.75 + Math.sin(t0 * Math.PI * 3) * .28;
      const y1 = wallH + .56 + Math.sin(t1 * Math.PI) * 1.75 + Math.sin(t1 * Math.PI * 3) * .28;
      k.rod([x0, y0, iz], [x1, y1, iz], .055, '#c4c9c4');
    }
  }

  // Main retro fascia signboard + 3D Rooftop Ringed Saturn Sculpture!
  k.box(-.5, 4.95, d / 2 + .18, 7.6, 1.18, .22, '#284a68', 'metal');
  k.sign(['银 河 旱 冰 场'], -.5, 4.95, d / 2 + .32, 7.3, .96, '#ffeec2', COBALT);
  k.box(-.5, 5.58, d / 2 + .24, 7.5, .06, .08, PINK_LIT, 'lit');
  // 3D Ringed Saturn + Gold Star on roof crown (visible from down the lane & from airship!)
  k.rod([-.5, wallH + 1.85, 2.3], [-.5, wallH + 2.95, 2.3], .07, steel);
  k.piece('ball', -.5, wallH + 3.25, 2.3, .62, .62, .62, '#d88b55', 'paint');
  const ringGeo = new THREE.TorusGeometry(1.18, .085, 8, 36);
  ringGeo.rotateX(Math.PI * .36);
  ringGeo.rotateZ(-.22);
  k.mesh(ringGeo, -.5, wallH + 3.25, 2.3, 'lit', '#ffe399');

  // Side & Rear architectural details (windows, posters, exhaust fan, rear exit, bikes, planters).
  for (const sx of [-4.2, -1.6, 1.4, 4.0]) {
    windowBand(k, sx, 3.65, -d / 2 - .03, 1.85, 1.05, 3, blue);
  }
  // Rear steel service door + metal hood + exhaust louvers + AC units.
  k.box(-2.8, 1.45, -d / 2 - .06, 1.45, 2.25, .10, '#5a6a66', 'metal');
  k.piece('box', -2.8, 2.75, -d / 2 - .38, 1.95, .08, .72, '#697c78', 'metal', 0, -.12);
  ac(k, 2.6, 1.85, -d / 2 - .22);
  ac(k, 4.0, 1.85, -d / 2 - .22);
  // West wall retro poster board & side windows.
  for (const z of [-1.8, 1.4]) sideWindow(k, -1, -w / 2 - .03, 3.65, z, 1.9, 1.15);
  k.box(-w / 2 - .08, 1.85, .2, .12, 1.42, 2.15, '#3b595f', 'metal');
  k.sign(['银河迪斯科专场', '周五 / 周六 19:00', '自带旱冰鞋半价'], -w / 2 - .16, 1.85, .2, 1.98, 1.26, '#fff0c9', '#7d3f58', -Math.PI / 2);

  // Foreground potted palms & parked bicycles flanking the steps.
  for (const px of [-4.8, 2.9]) plant(k, px, .32, d / 2 + .65, .95);
  bicycle(k, -5.2, d / 2 + 1.35);
  solid(0, .1, w + .7, d + 1.2);
}

/**
 * Landmark #2 · 「蓝鲸音像店」(Blue Whale Audio & VCD Store)
 * Iconic 2000s Chinese county music/cassette/VCD/Walkman corner store:
 * - Stepped two-storey mosaic-tile facade with cobalt-blue ceramic ribbon bands
 * - Cantilevered circular "CD Disc" entrance overhang canopy & giant rooftop silver-blue CD sculpture
 * - Transparent backlit ground-floor showcase revealing colorful cassette/VCD racks & silver stereo counter
 * - Second-floor curved listening-lounge balcony, eave-mounted PA speakers, rear fire escape & solar heater
 */
function buildAudioStore(k: StreetKit, solid: Solid) {
  const w = 9.6, d = 6.6;
  // Tiled forecourt apron & twin steps.
  k.box(0, .12, .55, w + 1.1, .24, d + 1.9, '#c2baaa', 'paving');
  steps(k, -1.2, d / 2 + .78, 3.2, 2);

  // Main two-storey mass: hollow ground-floor showroom under 2F block + right corner tower.
  k.box(-1.2, 5.02, -.25, 7.2, 3.32, d - .5, CREAM, 'tile');
  k.box(-1.2, 1.75, -d / 2 + .22, 7.2, 3.22, .44, CREAM, 'tile');
  k.box(-4.58, 1.75, -.25, .44, 3.22, d - .5, CREAM, 'tile');
  k.box(3.1, 4.10, -.10, 2.8, 7.72, d - .2, '#ced7d6', 'tile');
  // Cobalt ceramic accent bands wrapping the storeys.
  k.box(-1.2, 3.35, -.25, 7.28, .44, d - .42, COBALT, 'tile');
  k.box(3.1, 3.35, -.10, 2.88, .48, d - .12, COBALT, 'tile');
  k.box(3.1, 6.70, -.10, 2.88, .38, d - .12, '#3c7a96', 'tile');

  // Peek-inside ground-floor Audio/VCD showroom (genuinely hollow behind panoramic clear glass!).
  k.box(-1.2, .26, .15, 6.6, .06, 5.4, '#d8d0be', 'paving');
  k.box(-1.2, 3.12, .15, 6.6, .08, 5.4, '#ede5d2', 'paint');
  k.box(-1.2, 1.70, -2.55, 6.5, 2.85, .10, '#e8dfc9', 'paint');
  // Warm indoor ceiling tube lights visible through the glass.
  for (const x of [-3.0, -.6, 1.1]) k.box(x, 3.04, 1.35, 1.45, .06, .14, AMBER_LIT, 'lit');
  // Colorful rows of Cassette / VCD / CD display racks inside the front showcase!
  const caseColors = ['#c9554b', '#4d8ca8', '#e2b24c', '#639676', '#9869a6', '#d87b4a'];
  for (let rack = 0; rack < 3; rack++) {
    const rx = -3.65 + rack * 1.28;
    k.box(rx, 1.24, 1.35, 1.04, 1.68, .28, '#4a5a64', 'metal');
    for (let shelf = 0; shelf < 4; shelf++) {
      for (let col = 0; col < 5; col++) {
        k.box(rx - .37 + col * .185, .68 + shelf * .36, 1.52, .14, .24, .06, caseColors[(rack * 7 + shelf * 3 + col) % caseColors.length]);
      }
    }
  }
  // Glass listening counter + vintage silver double-deck boombox.
  k.box(1.05, .74, 1.60, 1.68, .96, .58, '#a6cdd9', 'pane');
  k.box(1.05, 1.24, 1.60, 1.74, .06, .62, '#dcd5c3', 'tile');
  k.box(1.05, 1.44, 1.60, .66, .32, .22, '#7d8890', 'metal');
  for (const dx of [-.19, .19]) k.piece('ball', 1.05 + dx, 1.44, 1.73, .11, .11, .03, '#2d373f', 'metal');

  // Front transparent glazing & glass entrance doors.
  k.box(-2.95, 1.62, d / 2 - .28, 3.15, 2.75, .05, '#9ad0df', 'pane');
  k.box(-1.20, 1.45, d / 2 - .28, 1.65, 2.42, .05, '#a8d5e2', 'pane');
  k.box(-1.20, 1.45, d / 2 - .22, .05, 2.42, .08, steel, 'metal');
  k.box(1.05, 1.62, d / 2 - .28, 2.15, 2.75, .05, '#9ad0df', 'pane');
  for (const x of [-4.52, -1.36, -.36, 2.12]) k.box(x, 1.62, d / 2 - .24, .06, 2.8, .08, steel, 'metal');

  // Iconic Cantilevered Circular "CD Disc" Entrance Canopy projecting over the corner!
  k.piece('post', -1.2, 3.12, d / 2 + .58, 2.35, .14, 1.75, '#427b9b', 'metal');
  k.piece('post', -1.2, 3.21, d / 2 + .58, 1.95, .04, 1.45, '#b8d7e3', 'metal');
  k.piece('post', -1.2, 3.23, d / 2 + .58, .58, .05, .45, '#2b4d68', 'metal');
  k.piece('post', -1.2, 3.04, d / 2 + .58, 1.65, .03, 1.15, AMBER_LIT, 'lit');
  // Pair of black vintage PA loudspeakers mounted under the eave angled toward the street!
  for (const sx of [-4.0, 1.5]) {
    k.piece('box', sx, 2.92, d / 2 + .18, .36, .52, .30, '#363c42', 'metal', sx < 0 ? .24 : -.24, .22);
    k.piece('ball', sx, 2.84, d / 2 + .33, .11, .11, .03, '#22262a', 'metal');
  }

  // Second-floor Listening Balcony, curved blue glass railing & album-window bays.
  k.box(-1.2, 3.62, d / 2 + .22, 6.4, .18, 1.05, '#b7b2a2', 'tile');
  k.box(-1.2, 4.24, d / 2 + .70, 6.3, .92, .06, '#5897b8', 'pane');
  rail(k, -1.2, 3.74, d / 2 + .72, 6.35);
  windowBand(k, -2.55, 5.10, d / 2 - .48, 2.65, 1.72, 3, blue);
  windowBand(k, .75, 5.10, d / 2 - .48, 2.45, 1.72, 3, blue);
  // Corner tower glazed bay + vertical cobalt neon lightbox (`磁带 · CD · VCD`)!
  windowBand(k, 3.1, 1.65, d / 2 - .12, 1.85, 2.35, 2, '#3a6f94');
  windowBand(k, 3.1, 5.10, d / 2 - .12, 1.85, 1.85, 2, '#3a6f94');
  k.box(4.56, 4.35, 1.65, .26, 3.35, .74, '#244b73', 'metal');
  k.sign(['磁带', 'CD', 'VCD', '金曲'], 4.71, 4.35, 1.65, .64, 3.15, '#fff0c4', COBALT, Math.PI / 2);
  k.box(4.56, 6.08, 1.65, .28, .07, .76, CYAN_LIT, 'lit');

  // Main Fascia Signboard (`蓝 鲸 音 像 店`) mounted cleanly on the outer face of the 2F balcony!
  k.box(-1.2, 3.74, d / 2 + .78, 6.2, .84, .16, '#244d73', 'metal');
  k.sign(['蓝 鲸 音 像 店'], -1.2, 3.74, d / 2 + .88, 5.95, .68, '#fff4cf', COBALT);
  k.box(-1.2, 3.28, d / 2 + .82, 6.1, .05, .07, CYAN_LIT, 'lit');

  // Roof decks + giant vertical 3D iridescent CD Disc Sculpture atop the corner tower!
  feltRoof(k, -1.2, 6.68, -.25, 7.05, d - .65);
  feltRoof(k, 3.1, 7.98, -.10, 2.68, d - .35);
  // Giant sculpted CD disc mounted upright on steel cradle atop the corner tower!
  k.rod([2.4, 8.0, 1.2], [2.4, 9.2, 1.2], .075, steel);
  k.rod([3.8, 8.0, 1.2], [3.8, 9.2, 1.2], .075, steel);
  const disc = new THREE.Shape();
  disc.absarc(0, 0, 1.48, 0, Math.PI * 2, false);
  const spindle = new THREE.Path();
  spindle.absarc(0, 0, .36, 0, Math.PI * 2, true);
  disc.holes.push(spindle);
  const discGeo = new THREE.ExtrudeGeometry(disc, { depth: .16, bevelEnabled: true, bevelSize: .04, bevelThickness: .04, curveSegments: 32 });
  discGeo.translate(0, 0, -.08);
  k.mesh(discGeo, 3.1, 9.55, 1.2, 'glass', '#5ca6cc');
  const discRim = new THREE.TorusGeometry(1.48, .055, 8, 36);
  k.mesh(discRim, 3.1, 9.55, 1.2, 'metal', '#d4d9d5');
  const innerRim = new THREE.TorusGeometry(.42, .045, 8, 24);
  k.mesh(innerRim, 3.1, 9.55, 1.2, 'lit', CYAN_LIT);

  // Rooftop 2000s Solar Water Heater (太阳能热水器) & water tank on the left roof!
  k.piece('post', -2.6, 7.55, -1.35, .28, 1.75, .28, '#cbd1ce', 'metal', Math.PI / 2, Math.PI / 2);
  for (let i = -3; i <= 3; i++) {
    k.rod([-2.6 + i * .22, 7.45, -1.25], [-2.6 + i * .22, 6.76, -.15], .038, '#263a52');
  }
  k.rod([-3.3, 6.70, -1.35], [-3.3, 7.55, -1.35], .035, steel);
  k.rod([-1.9, 6.70, -1.35], [-1.9, 7.55, -1.35], .035, steel);

  // Rear & side authentic details (windows, steel fire-escape stair, AC units, posters).
  for (const x of [-3.2, -.4, 2.8]) {
    windowBand(k, x, 5.10, -d / 2 - .03, 1.65, 1.35, 2, blue);
  }
  // Rear service door + exterior metal fire-escape landing & stair.
  k.box(2.4, 1.35, -d / 2 - .05, 1.25, 2.15, .10, '#5a6b68', 'metal');
  k.box(-1.6, 3.55, -d / 2 - .55, 2.2, .12, .95, '#6a7471', 'metal');
  rail(k, -1.6, 3.62, -d / 2 - 1.0, 2.2);
  k.rod([-2.6, .25, -d / 2 - .95], [-.55, 3.55, -d / 2 - .95], .045, steel);
  k.rod([-2.6, .95, -d / 2 - .95], [-.55, 4.25, -d / 2 - .95], .032, steel);
  for (const z of [-1.2, 1.2]) sideWindow(k, -1, -4.83, 5.10, z, 1.75, 1.35);
  ac(k, -4.98, 3.72, .4);
  ac(k, 4.65, 1.92, -1.3);
  k.sign(['新碟上架 · 正版试听', '周杰伦 · 孙燕姿 · 怀旧金曲'], -4.86, 1.95, 1.1, 1.85, 1.15, '#fff0c8', '#335975', -Math.PI / 2);

  // Entrance potted greenery & parked bicycle.
  for (const px of [-4.2, 2.4]) plant(k, px, .24, d / 2 + .65, .85);
  bicycle(k, 3.8, d / 2 + 1.25);
  solid(0, 0, w + .6, d + 1.1);
}

export const newLandmarkLots = [
  { name: '银河旱冰场', x: 51.0, z: -55.2, angle: Math.PI, build: buildRollerRink },
  { name: '蓝鲸音像店', x: -35.0, z: 6.5, angle: -Math.PI / 2, build: buildAudioStore },
] as const;

export function addNewLandmarks(
  scene: THREE.Scene,
  yard: StreetKit,
  surfaces: StreetKit['surfaces'],
  obstacle: Solid,
) {
  const compact = Boolean(scene.userData.appleMobile);
  const atlas = new SignAtlas(compact ? .25 : .5);
  // Flush stone paving aprons connecting both new storefronts cleanly to their adjacent lanes.
  yard.box(51.0, -.006, -59.5, 6.4, .042, 4.4, '#b8b19e', 'paving');
  yard.box(-41.2, -.006, 6.5, 6.2, .042, 5.8, '#b8b19e', 'paving');

  return newLandmarkLots.map(lot => {
    const k = new StreetKit(scene, lot.name, atlas, surfaces);
    k.group.position.set(lot.x, 0, lot.z);
    k.group.rotation.y = lot.angle;
    const cos = Math.round(Math.cos(lot.angle));
    const sin = Math.round(Math.sin(lot.angle));
    const solid: Solid = (lx, lz, w, d) =>
      obstacle(lot.x + lx * cos + lz * sin, lot.z - lx * sin + lz * cos, cos ? w : d, cos ? d : w);
    lot.build(k, solid);
    return k.finish();
  });
}
