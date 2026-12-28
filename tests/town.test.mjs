import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { DreamGallery } from '../src/dream-gallery.ts';
import { createDreamDoor } from '../src/portals.ts';
import {
  LEVEL2_Y,
  LEVEL3_Y,
  RAIL_Z,
  ROUNDABOUT,
  crossingStateAt,
  townGroundAt,
  townSurfaceAt,
} from '../src/town-plan.ts';

// Headless canvas shim for Three.js procedural texture creation under Node.
const gradient = { addColorStop() {} };
const ctxShim = new Proxy({}, {
  get(_t, name) {
    if (name === 'createLinearGradient' || name === 'createRadialGradient') return () => gradient;
    if (name === 'measureText') return text => ({ width: String(text).length * 8 });
    return () => {};
  },
  set: () => true,
});
globalThis.document = {
  createElement: () => ({
    width: 1,
    height: 1,
    getContext() {
      return new Proxy(ctxShim, { get: (t, k) => (k === 'canvas' ? this : t[k]) });
    },
  }),
};

function walkRoute(gallery, waypoints, startFloor = 0) {
  let floor = startFloor;
  for (let i = 1; i < waypoints.length; i++) {
    const [x0, z0] = waypoints[i - 1];
    const [x1, z1] = waypoints[i];
    const dist = Math.hypot(x1 - x0, z1 - z0);
    const steps = Math.max(1, Math.ceil(dist / 0.12));
    for (let s = 1; s <= steps; s++) {
      const t = s / steps;
      const x = THREE.MathUtils.lerp(x0, z0 === z1 ? x1 : x1, t);
      const z = THREE.MathUtils.lerp(z0, z1, t);
      assert.equal(
        gallery.collides(x, z, 0.23, floor),
        false,
        `route segment ${i} blocked at (${x.toFixed(2)}, ${z.toFixed(2)}, floor=${floor.toFixed(2)})`,
      );
      floor = gallery.theme.groundAt(x, z, floor);
      assert.ok(Number.isFinite(floor), 'ground elevation remains finite');
    }
  }
  return floor;
}

test('room 14 builds finite 3D town geometry, connects all landmarks, interiors, and 3-story Clock Tower rooftop', async () => {
  const sunset = new THREE.Scene();
  const door = createDreamDoor(sunset, 0, 6, Math.PI, '01', 'Sunset', '#efbf98');
  const gallery = new DreamGallery(sunset, [], door, 0);

  const arrival = await gallery.travel('millennium-town');
  assert.equal(arrival.name, '千禧十字镇');
  assert.equal(arrival.time, '14:40');
  assert.equal(arrival.scene.userData.sceneryMode, 'geometry');

  // Verify all meshes have valid finite geometry
  let meshCount = 0;
  arrival.scene.updateMatrixWorld(true);
  arrival.scene.traverse(obj => {
    assert.ok(obj.matrixWorld.elements.every(Number.isFinite));
    if (obj.isMesh) {
      meshCount++;
      const pos = obj.geometry.getAttribute('position');
      assert.ok(pos && pos.count > 0);
    }
  });
  assert.ok(meshCount > 120, `expected rich town geometry, got ${meshCount} meshes`);

  // 1) Entry -> across open railway crossing -> around Roundabout -> into Corner Store freezer
  const storeFloor = walkRoute(gallery, [
    [0, 4.4],
    [0, -18],
    [-9.8, -26],
    [-15.1, -26],
    [-15.1, -18.5],
    [-14.2, -17.5],
  ]);
  assert.ok(Math.abs(storeFloor - 0.16) < 0.05);
  assert.equal(townSurfaceAt(-15.1, 1.86, -18.5), 'tile');

  // Soda keepsake pickup & putback
  const sodaPos = new THREE.Vector3(-14.2, 1.86, -17.5);
  const sodaDir = new THREE.Vector3(0, 0, 1);
  assert.ok(gallery.theme.keepsake.prompt(sodaPos, sodaDir)?.includes('橘子汽水'));
  gallery.theme.keepsake.use();
  assert.equal(gallery.theme.keepsake.carrying, true);
  assert.equal(gallery.theme.keepsake.reading, false);

  // 2) Corner Store -> West Arcade -> inside Cybercafe & VCD Shop -> Machine #07 seat & clickable desktop
  walkRoute(gallery, [
    [-15.1, -18.5],
    [-15.1, -33.5],
    [-32.8, -33.5],
    [-32.8, -25.5],
    [-27.2, -25.5],
    [-27.2, -23.6],
  ]);
  const cyberSeat = gallery.theme.seat(new THREE.Vector3(-27.0, 1.86, -23.6));
  assert.ok(cyberSeat?.desktop, 'Machine #07 provides a clickable 3D desktop');
  cyberSeat.desktop.choose(2);
  assert.equal(cyberSeat.desktop.headphones, true, 'TTPlayer toggles headphone immersion');
  cyberSeat.desktop.choose(1);
  assert.equal(cyberSeat.desktop.headphones, false);

  // 3) Cybercafe -> Roundabout -> climb Flight 1 -> Level 2 Balcony -> climb Flight 2 -> Level 3 Clock Tower Roof!
  const roofFloor = walkRoute(gallery, [
    [-32.8, -25.5],
    [-32.8, -36],
    [-12, -36],
    [0, -49],
    [12.75, -52],
    [12.75, -55.4],
    [12.75, -69.5],
    [16.25, -69.5],
    [16.25, -56.2],
    [15.6, -56.0],
    [0, -56.2],
    [0, -61.8],
  ]);
  assert.ok(Math.abs(roofFloor - LEVEL3_Y) < 0.1, `reached Clock Tower rooftop at y=${roofFloor}`);
  // Parapet keeps player safely on the rooftop
  assert.equal(gallery.collides(0, -54.0, 0.23, roofFloor), true, 'south rooftop parapet blocks fall');
  assert.equal(gallery.collides(0, -68.0, 0.23, roofFloor), true, 'clock tower core blocks entry');

  // Wind the Clock Tower wheel across all 3 time-of-day phases (14:40 -> 18:20 -> 20:30 -> 14:40)
  const wheelUser = new THREE.Vector3(0, LEVEL3_Y + 1.7, -62.2);
  const wheelLook = new THREE.Vector3(0, 0, -1);
  assert.equal(gallery.theme.clockLabel(), '14:40');
  assert.equal(gallery.theme.daylight(), true);
  assert.ok(gallery.theme.props.prompt(wheelUser, wheelLook)?.text.includes('拨动镇钟'));
  assert.equal(gallery.theme.props.use().townSound, 'clock');
  assert.equal(gallery.theme.clockLabel(), '18:20');
  gallery.theme.props.prompt(wheelUser, wheelLook);
  gallery.theme.props.use();
  assert.equal(gallery.theme.clockLabel(), '20:30');
  // Advance time so nightFactor settles
  for (let i = 1; i <= 40; i++) gallery.theme.update(i * 0.1);
  assert.equal(gallery.theme.daylight(), false);

  // 4) East Avenue -> Red Star Cinema open lobby & Breeze Park Zigzag Bridge -> Pavilion!
  const cinemaFloor = walkRoute(gallery, [
    [12.75, -50],
    [15, -36],
    [33, -36],
    [33, -47.5],
  ]);
  assert.ok(cinemaFloor > 0.5, 'cinema lobby steps rise cleanly');

  const pavFloor = walkRoute(gallery, [
    [33, -36],
    [18, -30],
    [18, -15.5],
    [28.5, -15.5],
    [28.5, -16.7],
    [40.5, -16.7],
    [40.5, -15.5],
  ]);
  assert.ok(Math.abs(pavFloor - 0.58) < 0.05, 'park zigzag bridge reaches waterside pavilion');
  assert.equal(townSurfaceAt(40.5, 2.28, -15.5), 'wood');
  // Pond water outside bridge is safely blocked
  assert.equal(gallery.collides(26, -11, 0.23, 0.14), true, 'lotus pond prevents walking into water');

  // 5) Dynamic Railway Level Crossing lowers barriers & moves train across the road
  const openState = crossingStateAt(5);
  assert.equal(openState.gate, 0);
  assert.equal(openState.trainX, null);
  const closedState = crossingStateAt(30);
  assert.equal(closedState.gate, 1);
  assert.ok(closedState.trainX !== null && Math.abs(closedState.trainX) < 40);
  gallery.theme.update(30);
  assert.equal(gallery.collides(0, RAIL_Z + 3.0, 0.23, 0), true, 'lowered crossing gate stops player before tracks');

  // 6) Roundabout fountain island blocks entry cleanly
  assert.equal(gallery.collides(ROUNDABOUT.x, ROUNDABOUT.z, 0.23, 0), true);
  assert.ok(Math.abs(townGroundAt(12.75, -67.5, LEVEL2_Y) - LEVEL2_Y) < 0.05);

  // 7) Leaving room disposes all private GPU resources cleanly
  let disposed = false;
  const origDispose = arrival.scene.userData.disposeTheme;
  arrival.scene.userData.disposeTheme = () => {
    disposed = true;
    origDispose?.();
  };
  await gallery.travel('hall');
  assert.equal(disposed, true, 'leaving room 14 releases private HDR targets and materials');
});
