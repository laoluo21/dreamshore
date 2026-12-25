import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { DreamGallery } from '../src/dream-gallery.ts';
import { ROOM_DIRECTORY } from '../src/portals.ts';
import { footstepSurface } from '../src/footsteps.ts';
import { setGlassMode } from '../src/optimized-glass.ts';

const gradient = { addColorStop() {} };
const context = new Proxy({}, {
  get: (_target, name) => {
    if (name === 'createLinearGradient' || name === 'createRadialGradient') return () => gradient;
    if (name === 'measureText') return text => ({ width: String(text).length * 8 });
    return () => {};
  },
  set: () => true,
});
globalThis.document ??= { createElement: () => ({ width: 1, height: 1, getContext: () => context }) };

test('Room 03 (琉璃晴夏) loads Blender-authored GLB assets, transmissive acrylics, 3D eco-city and wood/rug footsteps', async () => {
  const entry = ROOM_DIRECTORY.find(r => r.id === 'aqua');
  assert.ok(entry, 'Room 03 is registered in ROOM_DIRECTORY');
  assert.equal(entry.number, '03');
  assert.equal(entry.name, '琉璃晴夏');

  const gallery = new DreamGallery(new THREE.Scene(), [], undefined);
  const arrival = await gallery.travel('aqua');
  assert.equal(gallery.location, 'aqua');
  assert.equal(arrival.name, '琉璃晴夏');
  assert.equal(gallery.collides(arrival.position.x, arrival.position.z), false, 'arrival threshold is walkable');

  const names = new Set();
  let heroGlassCount = 0;
  arrival.scene.traverse(obj => {
    if (obj.name) names.add(obj.name);
    if (obj instanceof THREE.Mesh && obj.material instanceof THREE.MeshPhysicalMaterial && obj.material.userData.heroTransmission) {
      heroGlassCount++;
    }
  });

  for (const expected of [
    'Room_WoodFloor',
    'Balcony_SkyBluePortalArch',
    'Bed_SculptedDuvet',
    'Bed_PlaidThrow',
    'Bed_LimeAccentPillow',
    'Rug_CloudCenter',
    'Desk_WaterfallAcrylic',
    'Fridge_LimeBody',
    'Imac_TranslucentBlueShell',
    'Imac_AeroScreen',
    'AC_WhiteMainBody',
    'Trolley_PerfumeGlassOrb',
    'Pendant_OuterClearOrb',
    'FloorLamp_TranslucentDome',
    'Curtain_OuterBlue_Left',
    'Curtain_SheerWhite_Left',
    'Frutiger Aero · 3D hanging-garden eco-city',
  ]) {
    assert.ok(names.has(expected), `authored Room 03 includes ${expected}`);
  }
  assert.ok(heroGlassCount >= 10, 'Room 03 uses genuine transmissive physical acrylic/glass on hero furniture');

  // Verify default balanced glass preset preserves heroTransmission refraction on the cyan desk & glass orb
  setGlassMode(arrival.scene, 'balanced');
  let preservedAfterBalanced = 0;
  arrival.scene.traverse(obj => {
    if (obj instanceof THREE.Mesh && obj.material instanceof THREE.MeshPhysicalMaterial && obj.material.transmission > 0) {
      preservedAfterBalanced++;
    }
  });
  assert.equal(preservedAfterBalanced, heroGlassCount, 'balanced preset keeps heroTransmission refraction');

  // Verify furniture blocks walking through desk, bed and foreground trolley while central aisle stays open
  assert.equal(gallery.collides(-1.25, -0.30), true, 'cyan waterfall desk blocks collision');
  assert.equal(gallery.collides(1.00, -1.20), true, 'sculpted bed blocks collision');
  assert.equal(gallery.collides(0.86, 0.72), true, 'foreground 3-tier chrome trolley blocks collision');
  assert.equal(gallery.collides(0, 0), false, 'central honey-oak walkway is clear');
  assert.equal(gallery.collides(0, -3.6), false, 'balcony glass approach is clear');

  // Verify wood floor vs cloud rug footstep surface detection
  assert.equal(footstepSurface('aqua', 0.14, 1.7, -1.05), 'rug', 'cloud rug triggers soft rug footsteps');
  assert.equal(footstepSurface('aqua', -0.15, 1.7, 1.20), 'wood', 'honey-oak floor triggers warm wood footsteps');
});
