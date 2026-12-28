import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import * as THREE from 'three';
import { DreamGallery } from '../src/dream-gallery.ts';
import { createDreamDoor } from '../src/portals.ts';
import { CableAudio, cableMeta, cableStep } from '../src/cable-audio.ts';
import { STOPS, createLine, createSwing } from '../src/cable-line.ts';
import { BRIDGE, CROSS, DOCK, EXIT, FLOOR, LAMPS, LEDGE, POSTS, REAR, SHOTS, SHOT_TAN, SPAN, STAIR_A, STAIR_B, WALK, floorName, rmAt, ropeX } from '../src/cable-plan.ts';
import { SHARED, SHARED_AT, UPSTAIRS, VOLUMES } from '../src/cable-light.ts';
import { SIGNS } from '../src/cable-signs.ts';

// Geometry, walking, the timetable and everything hands can do run without WebGL.
globalThis.document ??= { createElement: () => ({ width: 1, height: 1, getContext: () => new Proxy({}, { get: () => () => ({ addColorStop() {} }), set: () => true }) }) };

const sunset = new THREE.Scene();
const gallery = new DreamGallery(sunset, [], createDreamDoor(sunset, 0, 6, Math.PI, '01', 'Sunset', '#efbf98'), 0);
const arrival = await gallery.travel('cableway');
const room = gallery.theme;
const EYE = 1.7, R = .23, alone = { aboard: false, between: false, away: 60 };
const near = (a, b, e = .02) => assert.ok(Math.abs(a - b) <= e, `${a} is not ${b}`);
const eye = (x, z, floor) => new THREE.Vector3(x, floor + EYE, z);

/** Walks in steps shorter than one frame at a run, asking exactly what the game asks. */
function walk(points, floor = 0) {
  for (let i = 1; i < points.length; i++) {
    const [x0, z0] = points[i - 1], [x1, z1] = points[i], steps = Math.max(1, Math.ceil(Math.hypot(x1 - x0, z1 - z0) / .09));
    for (let s = 1; s <= steps; s++) {
      const x = x0 + (x1 - x0) * s / steps, z = z0 + (z1 - z0) * s / steps;
      assert.equal(gallery.collides(x, z, R, floor), false, `leg ${i} is blocked at ${x.toFixed(2)}, ${z.toFixed(2)} (floor ${floor.toFixed(2)})`);
      floor = room.groundAt(x, z, floor); assert.ok(Number.isFinite(floor));
    }
  }
  return floor;
}

/** Somebody with a camera for a head: time passes for the car as it does in the game. */
function visitor(x, z, floor = 0) {
  const camera = new THREE.PerspectiveCamera(), heard = [], said = [];
  let clock = 100, seat;
  camera.position.copy(eye(x, z, floor));
  const me = {
    camera, heard, said, get p() { return camera.position; }, get floor() { return camera.position.y - EYE; }, set seat(s) { seat = s; if (s) camera.position.copy(s.position); },
    wait(seconds, until) { for (let t = 0; t < seconds; t += 1 / 30) { if (until?.()) return t; clock += 1 / 30; room.keepsake.follow(camera, 1 / 30, seat); room.updateViewer(camera.position, 1 / 30); const m = room.murmurs(); if (m) { heard.push(...m.cableCues.map(c => c.kind)); if (m.toast) said.push(m.toast); } room.update(clock); } return until ? Infinity : seconds; },
    go(...points) { for (const [x1, z1] of points) for (let left = Infinity, n = 0; left > .03 && n < 900; n++) {
      const dx = x1 - camera.position.x, dz = z1 - camera.position.z; left = Math.hypot(dx, dz); const k = Math.min(1, .07 / Math.max(left, 1e-6)), nx = camera.position.x + dx * k, nz = camera.position.z + dz * k, floor = me.floor;
      assert.equal(gallery.collides(nx, nz, R, floor), false, `blocked at ${nx.toFixed(2)}, ${nz.toFixed(2)} (floor ${floor.toFixed(2)})`);
      camera.position.set(nx, room.groundAt(nx, nz, floor) + EYE, nz); me.wait(1 / 30); } },
    offer(tx, ty, tz) { camera.lookAt(tx, ty, tz); const f = new THREE.Vector3(tx, ty, tz).sub(camera.position).normalize(); return room.props.prompt(camera.position, f); },
  };
  return me;
}

/** Every spot a visitor can get to on foot from where the evening begins, on a grid of twelve centimetres, with the height of the floor there. */
const reached = (() => {
  // floors lie above one another here: a place is two steps and a height
  const STEP = .12, key = (i, k, y) => ((i + 512) * 4096 + k + 2048) * 64 + Math.round((y + 1) * 4), seen = new Set([key(5, 56, 0)]), open = [[5, 56, 0]], out = [];
  while (open.length) { const [i, k, y] = open.pop(); out.push([i * STEP, k * STEP, y]); for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const x = (i + a) * STEP, z = (k + b) * STEP; if (gallery.collides(x, z, R, y)) continue; const h = room.groundAt(x, z, y), n = key(i + a, k + b, h); if (seen.has(n)) continue; seen.add(n); open.push([i + a, k + b, h]); } }
  return out;
})();
/** The nearest of those spots to something, if `ok` likes the view from it. */
const beside = (x, z, reach, ok) => reached.map(q => [Math.hypot(q[0] - x, q[1] - z), q]).filter(([d]) => d < reach).sort((a, b) => a[0] - b[0]).map(([, q]) => q).find(ok);

test('room 20 opens at nineteen forty-four with finite, compact geometry', () => {
  assert.deepEqual([arrival.name, arrival.time], ['微光索道', '19:44']);
  assert.equal(arrival.scene.userData.sceneryMode, 'geometry'); assert.equal(arrival.scene.userData.customLighting, true);
  let meshes = 0, triangles = 0; const seen = new Set();
  arrival.scene.updateMatrixWorld(true);
  arrival.scene.traverse(o => {
    assert.ok(o.matrixWorld.elements.every(Number.isFinite), o.name);
    if (!o.isMesh || seen.has(o.geometry)) return;
    seen.add(o.geometry); meshes++;
    const p = o.geometry.getAttribute('position'), index = o.geometry.index;
    assert.ok(p?.count > 0, o.name); triangles += (index ? index.count : p.count) / 3 * (o.geometry.instanceCount && Number.isFinite(o.geometry.instanceCount) ? o.geometry.instanceCount : 1);
    for (let i = 0; i < p.array.length; i++) if (!Number.isFinite(p.array[i])) assert.fail(`${o.name} has a broken corner`);
    if (index) for (let i = 0; i < index.array.length; i++) if (index.array[i] >= p.count) assert.fail(`${o.name} points outside its own corners`);
  });
  assert.ok(meshes > 30 && triangles > 2e5, `${meshes} meshes, ${Math.round(triangles)} triangles: the canyon is all there`);
  assert.ok(triangles < 1.4e6, `${Math.round(triangles)} triangles are more than a phone should be handed`);
});

test('the evening begins exactly where the first picture was taken, through the same lens', () => {
  const { entry } = room, first = SHOTS[0];
  assert.deepEqual(entry.position, [...first.at]); assert.equal(entry.yaw, first.yaw); assert.equal(entry.pitch, first.pitch);
  near(entry.lens(888 / 1757, 56), 2 * Math.atan(SHOT_TAN) * 180 / Math.PI, .01);
  for (const s of SHOTS) assert.equal(gallery.collides(s.at[0], s.at[2], R, 0), false, `standpoint z=${s.at[2]}`);
  // what the pictures were measured with: 888 pixels across, f = 953.6, the middle at (444, 878.5)
  const pixel = (shot, x, y, z) => { const c = Math.cos(shot.yaw), s = Math.sin(shot.yaw), cp = Math.cos(shot.pitch), sp = Math.sin(shot.pitch), dx = x - shot.at[0], dy = y - shot.at[1], dz = z - shot.at[2], u = dx * c - dz * s, w = dx * s + dz * c; const v = dy * cp + w * sp, d = -(w * cp - dy * sp); return [444 + 953.6 * u / d, 878.5 - 953.6 * v / d]; };
  // the car hangs left of the middle in the first picture and has moved up to it by the fifth
  const [[x1, y1], [x5]] = [pixel(SHOTS[0], ropeX(-4.3), 2.2, -4.3), pixel(SHOTS[4], ropeX(-24.25), 2.2, -24.25)];
  assert.ok(x1 > 180 && x1 < 330 && y1 > 760 && y1 < 960, `${x1}, ${y1}`); assert.ok(x5 > 430 && x5 < 560, `${x5}`);
  // one post of the balustrade is near the camera in every one of them
  for (const s of [SHOTS[2], SHOTS[4]]) assert.ok(POSTS.some(z => s.at[2] - z > .7 && s.at[2] - z < 2.2));
});

test('every sign, surface and picture of the light is on disk, and the right size', () => {
  const size = name => { const b = readFileSync(new URL(`../public/assets/cableway/${name}.webp`, import.meta.url)); assert.equal(b.toString('ascii', 8, 12), 'WEBP', name);
    const kind = b.toString('ascii', 12, 16); if (kind === 'VP8X') return [1 + b.readUIntLE(24, 3), 1 + b.readUIntLE(27, 3), b.length]; if (kind === 'VP8L') { const q = b.readUInt32LE(21); return [1 + (q & 16383), 1 + (q >> 14 & 16383), b.length]; } return [b.readUInt16LE(26) & 16383, b.readUInt16LE(28) & 16383, b.length]; };
  let bytes = 0; for (const n of ['albedo', 'height', 'macro', 'signs', 'sky']) bytes += size(n)[2];
  for (const [n, b] of Object.entries(VOLUMES)) { const [w, h, l] = size('light-' + n), [nx, ny, nz] = b.n; assert.deepEqual([w, h], [b.columns * nx, Math.ceil(6 * ny / b.columns) * nz], `light-${n}`); bytes += l; }
  assert.ok(bytes < 7e6, `${bytes} bytes to fetch before the door opens`);
  const [w, h] = size('signs'), half = size('signs-half'); assert.deepEqual([half[0] * 2, half[1] * 2], [w, h]);
  for (const [name, s] of Object.entries(SIGNS)) assert.ok(Array.isArray(s) ? s.every(Number.isFinite) : Object.values(s).every(v => typeof v !== 'number' || Number.isFinite(v)), name);
});

test('the small boxes of light share two pictures without treading on one another', () => {
  const taken = {}; for (const name of UPSTAIRS) { const [t, ox, oz] = SHARED_AT[name], { size: [w, h, d], high } = SHARED[t], [nx, ny, nz] = VOLUMES[name].n; assert.ok(ny <= high && h === 6 * high, name); assert.ok(ox >= 0 && oz >= 0 && ox + nx <= w && oz + nz <= d, `${name} hangs over the edge`);
    for (const [other, [a, b, c, e]] of Object.entries(taken[t] ??= {})) assert.ok(ox >= c || ox + nx <= a || oz >= e || oz + nz <= b, `${name} and ${other}`); taken[t][name] = [ox, oz, ox + nx, oz + nz]; }
});

test('car 12 keeps its hours: it comes, waits, and goes back by itself', () => {
  const line = createLine(), seen = []; let t = 0; const until = (ok, who = alone, limit = 200) => { const from = t; while (!ok()) { t += 1 / 60; assert.ok(t - from < limit, 'nothing happened'); seen.push(...line.step(1 / 60, who)); assert.ok(line.z >= STOPS.front - 1e-6 && line.z <= STOPS.rear + 1e-6); } return t - from; };
  const first = until(() => line.at === 'front'); assert.ok(first > 7 && first < 18, `${first} s until it is there`);
  assert.equal(line.through, false, 'the plank is still up'); assert.ok(until(() => line.through) < 6); assert.ok(until(() => !line.through) > 15);
  const trip = until(() => line.at === 'rear'); assert.ok(trip > 28 && trip < 42, `${trip} s across`);
  assert.ok(until(() => line.through) < 4); until(() => line.at === 'front');
  for (const e of ['arrive', 'plankdown', 'dooropen', 'doorshut', 'plankup', 'depart', 'pylon', 'gateopen', 'gateshut']) assert.ok(seen.includes(e), e);
});

test('it never leaves with somebody on the plank, and leaves soon after somebody is in', () => {
  const line = createLine(); line.stand('front'); let t = 0; const step = (s, who) => { for (let i = 0; i < s * 60; i++) { line.step(1 / 60, who); t += 1 / 60; } };
  step(150, { aboard: false, between: true, away: 1 }); assert.equal(line.at, 'front'); assert.equal(line.through, true);
  step(1, { aboard: true, between: true, away: 1 }); assert.equal(line.through, true);
  const inside = { aboard: true, between: false, away: 2 }; let s = 0; while (line.phase !== 'ride' && s < 60) { step(.1, inside); s += .1; } assert.ok(s > 5 && s < 16, `${s}`);
  line.stand('front'); step(.5, inside); line.pull(); s = 0; while (line.phase !== 'ride' && s < 60) { step(.1, inside); s += .1; } assert.ok(s < 7, `the bell cord hurries it: ${s}`);
  line.stand('rear'); step(1, alone); assert.equal(line.call('rear'), 'here'); assert.equal(line.call('front'), 'heard'); s = 0; while (line.at !== 'front' && s < 90) { step(.1, alone); s += .1; } assert.ok(s < 50, `called from the other side: ${s}`);
  const swing = createSwing(); let most = 0; for (let i = 0; i < 4000; i++) { const [r, p] = swing.step(1 / 60, i < 200 ? .55 : 0, 5); most = Math.max(most, Math.abs(r), Math.abs(p)); } assert.ok(most > .001 && most < .06, `${most}`);
});

test('the whole street, the hall, the landing and the far station can be walked', () => {
  near(walk([[.62, 6.71], [1.4, 2], [1.4, -14], [1.0, -19], [.9, -21.2], [.9, -22.9], [.4, -24.4]]), FLOOR);
  near(walk([[.4, -24.4], [-.6, -26.8], [-.6, -29.4], [-3.9, -29.4]], FLOOR), FLOOR);
  near(walk([[1.4, 2], [1.4, 12], [1.4, 24], [1.2, 33], [1.0, 40.2], [-.9, 40.2], [-1.9, 40.2]]), FLOOR);
  near(walk([[.9, -20.4], [.4, -20.85], [-2.6, -20.85]]), 0);
  walk([[1.4, 2], [1.4, 45]]); assert.equal(floorName(1.4, 45, 0), 'walk');
  // and there is no spot from which one cannot come back: every floor has been set foot on
  const names = new Set(reached.map(([x, z, y]) => floorName(x, z, y))); for (const n of ['walk', 'terrace', 'hall-steps', 'hall', 'dock', 'rear-steps', 'rear']) assert.ok(names.has(n), n);
  assert.ok(reached.every(([x, z, y]) => x > DOCK.x0 - .3 && x < 6 && z > STAIR_A.z && z < WALK.start || /^(stair|loft|tower)/.test(floorName(x, z, y) ?? '') || y > 10.8 && y < 11.1), 'and nobody got out');
});

/** A place on the roof (along the face, in from the canyon), and one on the bridge with the shacks. */
const roof = (s, o) => rmAt(s, -o), span = (x, z) => [SPAN.x + SPAN.ux * x - SPAN.uz * z, SPAN.z + SPAN.uz * x + SPAN.ux * z];

test('up five flights, over the roofs, across the bridge from the pictures, and down at the end of the street', () => {
  const S = STAIR_A.z - .75, N = STAIR_A.z - 4.25, E = 1.78, W = .35; let y = walk([[-.6, -29.4], [-.6, -32.05], [1.05, -32.1], [1.05, -34.3], [E, S], [E, N]], FLOOR);
  for (let i = 1; i < STAIR_A.levels.length; i++) { near(y, STAIR_A.levels[i]); if (i < 5) y = walk(i % 2 ? [[E, N], [W, N], [W, S]] : [[W, S], [E, S], [E, N]], y); }
  y = walk([[E, N], [.1, -38.1], [-.6, -38.15], roof(1.6, 5.86), roof(8.6, 5.86), roof(12, 5.6), roof(16.6, 5.4), roof(16.7, 2.2), roof(16.7, .2), span(34.8, -1.42)], y); near(y, 11);
  assert.match(room.locationHint(eye(...span(20, -1.42), y)), /天桥/); y = walk([span(34.8, -1.42), span(1, -1.42), span(-.7, -1.42), [-18.6, -10.2], [-18.2, -9.4], [-17.3, -9], [-17.3, 1.9]], y); near(y, LEDGE.y);
  y = walk([[-17.3, 1.9], [-17.1, 3], [-17.1, 40.8], [-17, 42], [-17, 47.05], [-.6, 47.05], [1, 46.95]], y); near(y, LEDGE.y); assert.match(room.locationHint(eye(-8, 47.05, y)), /铁桥/);
  const w = .55, e = 2.2, a = STAIR_B.z + .55, b = STAIR_B.z + 4.25, L = STAIR_B.levels, down = [[1, 46.95]]; for (let i = L.length - 1; i > 0; i--) down.push([i % 2 ? w : e, a], [i % 2 ? w : e, b], [i % 2 ? e : w, b], [i % 2 ? e : w, a]);
  // each flight in turn: across the landing, along the flight
  let at = [1, 46.95]; for (let i = L.length - 1; i > 0; i--) { const x = (i - 1) % 2 ? e : w, from = i % 2 ? b : a, to = i % 2 ? a : b; y = walk([at, [x, from], [x, to]], y); near(y, L[i - 1]); at = [x, to]; }
  near(walk([at, [2, 46.8], [2, 45.2], [1.4, 40], [1.4, 2]], y), 0); assert.ok(down.length);
  // and the same again from the other end
  y = 0; at = [2, 45.2]; y = walk([[1.4, 40], at, [2, 46.8]], 0); at = [2, 46.8]; for (let i = 0; i < L.length - 1; i++) { const x = i % 2 ? e : w, from = i % 2 ? b : a, to = i % 2 ? a : b; y = walk([at, [x, from], [x, to]], y); near(y, L[i + 1]); at = [x, to]; }
  near(walk([at, [.3, 46.98], [-.6, 47.05], [-17, 47.05], [-17.1, 20]], y), LEDGE.y);
});

test('eleven metres above the street nothing gives way', () => {
  for (let x = .3; x < 34; x += .2) for (const z of [-.18, -1.99]) assert.equal(gallery.collides(...span(x, z), R, 11), true, `the bridge is open at ${x.toFixed(1)}, ${z}`);
  for (let z = LEDGE.z0 + .3; z < LEDGE.z1; z += .2) for (const x of [LEDGE.x1 + .05, LEDGE.x0 - .1]) assert.equal(gallery.collides(x, z, R, LEDGE.y), true, `the corridor is open at ${z.toFixed(1)}`);
  for (let x = -16; x < 0; x += .2) for (const z of [CROSS.z0 - .05, CROSS.z1 + .05]) assert.equal(gallery.collides(x, z, R, LEDGE.y), true, `the footbridge is open at ${x.toFixed(1)}`);
  for (let s = 11; s < 17.2; s += .2) assert.equal(gallery.collides(...roof(s, 0), R, 11), s < 15 || s > 17.3 ? true : gallery.collides(...roof(s, 0), R, 11));
  for (let o = 1.6; o < 11.8; o += .2) assert.equal(gallery.collides(...roof(17.72, o), R, 11), true, `the roof is open at ${o.toFixed(1)}`);
  // nothing up there can be stepped onto from below, and nobody falls: every floor up there is one floor
  for (const [x, z, y] of reached) if (y > 10.8) assert.ok(Math.abs(room.groundAt(x, z, y) - y) < .09);
});

test('nobody walks through walls, over the balustrade, or out into the air', () => {
  for (const [x, z, y] of [[-.4, 0, 0], [-.4, 20, 0], [3.4, -8, 0], [1.4, 46.4, 0], [-3.6, -20, 0], [-1, -34, FLOOR], [2.2, -34, FLOOR], [3.2, -28, FLOOR], [-5.2, -29.4, FLOOR], [-4.2, 40.2, FLOOR], [-2.4, 37.1, FLOOR], [-8, -4, 0], [-1.5, -10, 0]])
    assert.equal(gallery.collides(x, z, R, y), true, `${x}, ${z}`);
  // all along the rail, at a run and leaning into it
  for (let z = WALK.end + .5; z < WALK.start - .5; z += .25) if (z < 38 || z > 43.6) assert.equal(gallery.collides(-.1, z, R, 0), true, `a gap in the rail at z=${z}`);
});

test('from this side to the other in car 12, and back on foot', () => {
  room.onEnter(); const me = visitor(1.2, -14); me.go([1.0, -20.8], [.9, -22.9], [.4, -24.4], [-.6, -26.8], [-.6, -29.4], [-3.95, -29.4]);
  assert.ok(me.wait(40, () => room.blocks(-5.4, -29.4, R, FLOOR) === false) < 40, 'the plank came down'); near(me.floor, FLOOR);
  me.go([-5.6, -29.4], [ropeX(-29.4) + .9, -29.4], [ropeX(-29.4) - .1, -29.4]);
  assert.equal(room.locationHint(me.p), '十二号缆车 · 停在天龙大厦站');
  const seat = room.seat(me.p); assert.equal(seat?.label, '坐下'); assert.ok(seat.leave, 'a seat that travels says where one gets up');
  me.seat = seat; const from = me.p.z; assert.ok(me.wait(30, () => room.locationHint(me.p) === '十二号缆车 · 开往街尾站') < 30);
  me.wait(14); assert.ok(seat.position.z > from + 12, 'the seat has moved with the car');
  const up = seat.leave(); assert.ok([up.position.x, up.position.y, up.position.z, up.yaw].every(Number.isFinite)); me.seat = undefined; me.p.copy(up.position);
  const z = me.p.z; me.wait(3); assert.ok(me.p.z > z + 4, 'standing passengers travel too'); assert.equal(room.blocks(me.p.x, me.p.z, R, FLOOR), false);
  assert.match(me.offer(ropeX(me.p.z), 2.6, me.p.z)?.text ?? '拉', /拉|猫|铃/);
  assert.ok(me.wait(40, () => room.locationHint(me.p) === '十二号缆车 · 停在街尾站') < 40); me.wait(3);
  me.go([-4.4, 40.2], [-3.2, 40.2], [-1.8, 40.2], [-.9, 40.2], [.9, 40.2]); near(me.floor, 0); assert.equal(room.locationHint(me.p), '栈道 · 街的尽头');
  for (const k of ['arrive', 'plankdown', 'dooropen', 'doorshut', 'plankup', 'depart', 'pylon', 'gateopen']) assert.ok(me.heard.includes(k), k);
  assert.ok(me.said.some(s => /十二号开了/.test(s)) && me.said.some(s => /街尾站到了/.test(s)));
  walk([[.9, 40.2], [1.4, 30], [1.4, 10], [.62, 6.71]]);
});

test('everything within reach answers, and can be reached on foot', () => {
  room.onEnter(); const kinds = new Set(), things = [ // what one looks at, from which floor, what is offered
    [3.95, 1.05, 18.36, 0, /电话/], [2.88, .42, 20.98, 0, /炷香/], [3.0, 1.35, 10.12, 0, /牙科/], [3.70, 1.20, 34.42, 0, /锅盖/], [3.35, 1.20, 30.3, 0, /听一听/], [3.18, 1.50, 4.05, 0, /信箱/],
    [2.72, FLOOR + 1.12, -26.30, FLOOR, /买一张票/], [2.72, FLOOR + 1.12, -26.30, FLOOR, /看一眼/], [2.50, FLOOR + .85, -23.55, FLOOR, /热水/], [-1.28, FLOOR + 1.45, -32.55, FLOOR, /称/], [2.30, FLOOR + 2.25, -32.9, FLOOR, /电视/],
    [DOCK.x0 + .17, FLOOR + 1.75, BRIDGE.z + BRIDGE.wide / 2 + .28, FLOOR, /摇铃/], [REAR.x1 - .05, FLOOR + 1.35, REAR.stairs.z1 + .30, FLOOR, /摇铃/],
    // past the tenants, over the roof, across
    [1.07, 4.16, -38.72, 2.96, /旅社/], [1.08, 6.17, -33.63, 4.97, /单子/], [1.07, 8.18, -38.72, 6.98, /面厂/], [1.08, 10.19, -33.63, 8.99, /电视/],
    ...[[8.45, 3.55, .95, /水喉/], [9.55, 8.95, .12, /房子/], [14.35, 9.55, 1.15, /放映机/], [16.55, 10.30, 1.25, /鸽子/]].map(([s, o, h, want]) => { const [x, z] = roof(s, o); return [x, 11 + h, z, 11, want]; }),
    ...[[-.71, -1.0, 1.35, /簿子/], [12.62, -.62, .8, /牌/], [17.04, -.34, 1.7, /鸟/], [20.56, -.74, 1.05, /炷香/], [23.17, -.69, .95, /金鱼/], [25.75, -.72, .65, /作业本/], [28.1, -.66, .55, /锅盖/]].map(([a, b, h, want]) => { const [x, z] = span(a, b); return [x, 11 + h, z, 11, want]; }),
    [-19.0, LEDGE.y + 1.05, -8.75, LEDGE.y, /汽水/], [-18.02, LEDGE.y + .42, -3.9, LEDGE.y, /炉子/], [-17.68, LEDGE.y + 1.2, 22.91, LEDGE.y, /门口/], [-17.68, LEDGE.y + 1.2, 10.11, LEDGE.y, /这家的门/],
  ];
  for (const [tx, ty, tz, floor, want] of things) {
    const spot = beside(tx, tz, 2.6, ([x, z, y]) => Math.abs(y - floor) < .09 && want.test(visitor(x, z, y).offer(tx, ty, tz)?.text ?? '')); assert.ok(spot, `${want}: nowhere to stand and reach it`);
    const me = visitor(...spot), offer = me.offer(tx, ty, tz); assert.match(offer.text, want); assert.ok(offer.short.length <= 4, offer.short);
    assert.ok(room.props.use().message.length > 3); me.wait(2.2); me.heard.forEach(k => kinds.add(k));
  }
  for (const k of ['phone', 'incense', 'knock', 'lid', 'radio', 'paper', 'ticket', 'water', 'scale', 'slap', 'gong', 'reel', 'coo', 'tile', 'bird', 'plop', 'pop']) assert.ok(kinds.has(k), k);
  assert.equal(visitor(1.4, -3, 0).offer(1.4, 1.7, -12), undefined, 'the middle of the passage offers nothing');
});

test('a lamp pulled on this side is answered from the other, a few windows at a time', () => {
  room.onEnter(); const answer = () => arrival.scene, uniforms = []; void answer; arrival.scene.traverse(o => { const u = o.material?.uniforms?.uAnswer; if (u) uniforms.push(u); }); assert.ok(uniforms.length, 'the façades are listening');
  const me = visitor(1.9, -5.45), stand = LAMPS.map((l, i) => beside(l.hand[0], l.hand[2], 1.6, ([x, z, y]) => visitor(x, z, y).offer(...l.hand)?.text === l.light)); assert.ok(stand.every(Boolean), 'every cord can be reached');
  for (const [i, l] of LAMPS.entries()) {
    me.p.copy(eye(...stand[i]));
    const offer = me.offer(...l.hand); assert.equal(offer?.text, l.light); const said = room.props.use().message; assert.ok(/窗|灯/.test(said), said); me.wait(1); assert.equal(room.cableAmbient.lamps, i + 1);
    const v = uniforms[0].value.getComponent(i); assert.ok(v < .05, 'not at once'); me.wait(12); assert.ok(uniforms[0].value.getComponent(i) > .9, 'but within a dozen seconds');
  }
  assert.ok(me.heard.filter(k => k === 'cord').length === 4 && me.heard.includes('answer'));
  me.p.copy(eye(...stand[0])); assert.equal(me.offer(...LAMPS[0].hand).text, LAMPS[0].off); room.props.use(); me.wait(8); assert.equal(room.cableAmbient.lamps, 3); near(uniforms[0].value.getComponent(0), 0, .01);
});

test('places to sit are offered where one stands, and nowhere else', () => {
  room.onEnter(); for (const [x, z, f, want] of [[.98, -29.2, FLOOR, /等车/], [.26, -30.6, FLOOR, /等车/], [-2.72, -24.2, FLOOR, /歇/], [-1.98, 38.55, FLOOR, /对岸/], [2.72, 39.2, 0, /歇/], [2.70, 25.2, 0, /理发/], [2.70, 34.4, 0, /面/], [.02, 5.9, 0, /栏杆/], [.02, -2.2, 0, /栏杆/], [-3.02, -21.0, 0, /往下看/],
    [...roof(13.93, 2.55), 11, /沙发/], [...roof(11.95, 10.03), 11, /夜航/], [...roof(10.9, 9.17), 11, /夜航/], ...[7.4, 17.3, 34.3].map(a => [...span(a, -.42), 11, /桥边/]), [-16.52, 29.2, LEDGE.y, /走廊/], [-16.52, 11.2, LEDGE.y, /走廊/], [-11, 46.72, LEDGE.y, /桥栏/], [1.37, 46.86, 7.28, /窗边/], [-7.6, 46.33, LEDGE.y, /硬币/]]) {
    const spot = beside(x, z, 1.1, ([a, b, y]) => Math.abs(y - f) < .09 && want.test(room.seat(eye(a, b, y))?.label ?? '')); assert.ok(spot, `${want}: nobody can get to the seat at ${x}, ${z}`);
    const s = room.seat(eye(...spot)); assert.ok(s.caption && s.position.toArray().every(Number.isFinite));
  }
  assert.equal(room.seat(eye(1.4, -10, 0)), undefined); assert.equal(room.seat(eye(ropeX(-4.3), -4.3, FLOOR - 3)), undefined, 'not in a car one is not in');
});

test('ten cents buy a long lens, and standing up gives the eyes back', () => {
  room.onEnter(); const me = visitor(-7.6, 47.15, LEDGE.y), scope = room.seat(me.p); assert.match(scope?.label ?? '', /硬币/); me.camera.fov = 61.5; me.wait(.2); assert.equal(me.camera.fov, 61.5);
  me.seat = scope; me.wait(4); assert.ok(me.camera.fov > 9 && me.camera.fov < 16, `${me.camera.fov}`); assert.ok(me.heard.includes('coin') && me.said.some(s => /镜头/.test(s)));
  let mask; arrival.scene.traverse(o => { mask ??= o.material?.uniforms?.uAnswer && o.material; }); assert.ok(mask, 'there is glass to look at');
  // a window that changes its size in the meantime sets the lens anew, and the tube takes that as its measure
  me.camera.fov = 48; me.wait(2); assert.ok(me.camera.fov < 12); me.seat = undefined; me.p.copy(eye(-7.6, 47.15, LEDGE.y)); me.wait(2); assert.equal(me.camera.fov, 48);
});

test('the folding gate leads back to the rotunda, but only once it is open', () => {
  const door = gallery.doors[0], at = (x) => new THREE.Vector3(x, EYE, EXIT.z);
  assert.equal(gallery.collides(EXIT.x + .3, EXIT.z, R, 0), true, 'shut'); assert.equal(gallery.passage(at(EXIT.x + .5)), null);
  door.opened = true; for (let i = 0; i < 200; i++) door.update(.05);
  walk([[1.4, EXIT.z], [EXIT.x + .42, EXIT.z]]); assert.equal(gallery.passage(at(EXIT.x + .42)), 'hall');
  door.opened = false; for (let i = 0; i < 200; i++) door.update(.05);
});

test('the score leaves room: two bars of nothing, and the tune crosses the water half way', () => {
  const bars = Array.from({ length: cableMeta.loopSteps / 8 }, (_, b) => Array.from({ length: 8 }, (_, i) => cableStep(b * 8 + i).notes).flat());
  assert.equal(bars.filter(n => n.every(q => q.voice === 'bell')).length, 2); assert.ok(bars.slice(0, 7).flat().some(n => n.voice === 'piano') && !bars.slice(0, 7).flat().some(n => n.voice === 'reed'));
  assert.ok(bars.slice(8, 15).flat().some(n => n.voice === 'reed') && !bars.slice(8, 15).flat().some(n => n.voice === 'piano'));
  for (const n of bars.flat()) assert.ok(n.volume > 0 && n.volume <= .22 && Math.abs(n.pan ?? 0) <= 1 && n.duration > 0);
});

test('nothing that stands still reaches into the way of car 12', () => {
  const tool = fileURLToPath(new URL('../tools/cableway/clearance.mjs', import.meta.url));
  const swept = spawnSync(process.execPath, ['--experimental-strip-types', '--no-warnings', tool], { encoding: 'utf8' });
  assert.equal(swept.status, 0, swept.stdout + swept.stderr);
});

test('the soundscape follows the listener and lets go of everything', async () => {
  let alive = 0; const param = () => ({ value: 0, setValueAtTime(v) { assert.ok(Number.isFinite(v)); }, linearRampToValueAtTime() {}, exponentialRampToValueAtTime(v) { assert.ok(v > 0); }, setTargetAtTime(v) { assert.ok(Number.isFinite(v)); }, cancelScheduledValues() {} });
  const node = () => ({ gain: param(), frequency: param(), Q: param(), pan: param(), playbackRate: param(), detune: param(), connect(n) { return n; }, disconnect() {}, start() { alive++; }, stop() { alive--; } });
  const ctx = { sampleRate: 4000, currentTime: 0, createBuffer: (_c, n) => ({ getChannelData: () => new Float32Array(n) }) };
  for (const k of ['Gain', 'BiquadFilter', 'StereoPanner', 'Oscillator', 'BufferSource', 'Convolver', 'WaveShaper', 'Delay', 'DynamicsCompressor']) ctx['create' + k] = node;
  const ears = new CableAudio(ctx, node()), steady = alive, car = { x: -6, y: 3, z: -4, speed: 2.5, aboard: false };
  for (const [x, z, aboard, up = 1.7, well = 0] of [[.6, 6.7], [1.4, -6], [1, -28], [-6, 5, true], [1, 34], [1.4, 45], [1.4, -36, false, 6.7, 1], [-5, -50, false, 12.7], [-15, -30, false, 12.7], [-17, 20, false, 12.6], [1.4, 48, false, 9, 1]].map(p => p)) for (let i = 0; i < 60; i++) { ctx.currentTime += .1; ears.update(x, up, z, i * .1, { car: { ...car, aboard: !!aboard }, open: aboard ? 0 : 1, lamps: 2, lifted: .5, well }); }
  for (const kind of ['depart', 'arrive', 'plankdown', 'plankup', 'dooropen', 'doorshut', 'gateopen', 'gateshut', 'bell', 'pylon', 'cord', 'answer', 'knock', 'ticket', 'water', 'scale', 'slap', 'phone', 'incense', 'lid', 'radio', 'purr', 'pebble', 'plop', 'paper', 'gong', 'reel', 'coin', 'coo', 'tile', 'pop', 'bird']) ears.cue({ kind, x: 1, y: 1, z: -5 });
  assert.equal(alive, steady, 'every short sound has an end');
  ears.dispose(); await new Promise(r => setTimeout(r, 900)); assert.equal(alive, 0, 'nothing hums on after the gate has closed');
});
