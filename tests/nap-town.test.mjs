import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { DreamGallery } from '../src/dream-gallery.ts';
import { createDreamDoor } from '../src/portals.ts';
import { captionFor } from '../src/nap-captions.ts';
import { COURT, HALF, MARKET, PERIOD, POOL, SHOPS, groundAt, hintAt, napSurfaceAt, openGround, placeAt } from '../src/nap-plan.ts';
import { NapAudio, napMeta, napStep } from '../src/nap-audio.ts';
import { lapOf } from '../src/nap-play.ts';

// Geometry, walking and everything that can be done with the hands run without WebGL.
globalThis.document ??= { createElement: () => ({ width: 1, height: 1, getContext: () => new Proxy({}, { get: () => () => ({ addColorStop() {} }), set: () => true }) }) };

const sunset = new THREE.Scene();
const gallery = new DreamGallery(sunset, [], createDreamDoor(sunset, 0, 6, Math.PI, '01', 'Sunset', '#efbf98'), 0);
const arrival = await gallery.travel('nap-town');
const room = gallery.theme;

/** Walks in steps shorter than one frame at a run, exactly as the game asks for each of them. */
function walk(points, floor) {
  floor ??= room.groundAt(points[0][0], points[0][1]);
  for (let i = 1; i < points.length; i++) {
    const [x0, z0] = points[i - 1], [x1, z1] = points[i], steps = Math.max(1, Math.ceil(Math.hypot(x1 - x0, z1 - z0) / .11));
    for (let s = 1; s <= steps; s++) {
      const x = x0 + (x1 - x0) * s / steps, z = z0 + (z1 - z0) * s / steps;
      assert.equal(gallery.collides(x, z, .23, floor), false, `leg ${i} is blocked at ${x.toFixed(2)}, ${z.toFixed(2)} (floor ${floor.toFixed(2)}, ${placeAt(x, floor, z)})`);
      floor = room.groundAt(x, z, floor);
      assert.ok(Number.isFinite(floor));
    }
  }
  return floor;
}
const near = (a, b, e = .02) => assert.ok(Math.abs(a - b) <= e, `${a} is not ${b}`);
const looking = (x, y, z, tx, ty, tz) => new THREE.Vector3(tx - x, ty - y, tz - z).normalize();

test('room 15 opens at two seventeen with finite, compact geometry', () => {
  assert.deepEqual([arrival.name, arrival.time], ['午安镇', '14:17']);
  let meshes = 0, triangles = 0; const seen = new Set();
  arrival.scene.updateMatrixWorld(true);
  arrival.scene.traverse(o => {
    assert.ok(o.matrixWorld.elements.every(Number.isFinite), o.name);
    if (!o.isMesh || seen.has(o.geometry)) return;
    seen.add(o.geometry); meshes++;
    const p = o.geometry.getAttribute('position'), index = o.geometry.index;
    assert.ok(p?.count > 0, o.name); triangles += (index ? index.count : p.count) / 3;
    for (let i = 0; i < p.array.length; i++) if (!Number.isFinite(p.array[i])) assert.fail(`${o.name} has a broken corner`);
    if (index) for (let i = 0; i < index.array.length; i++) if (index.array[i] >= p.count) assert.fail(`${o.name} points outside its own corners`);
    for (const name of ['nrm', 'tint', 'mat', 'uv']) { const a = o.geometry.getAttribute(name); if (a) assert.equal(a.count, p.count, `${o.name}.${name}`); }
  });
  assert.ok(meshes > 40 && triangles > 5e5, 'the town is all there');
  assert.ok(triangles < 1.1e6, `${Math.round(triangles)} triangles are more than a phone should be handed`);
});

test('every place in town can be walked to and back out of', () => {
  walk([[0, 4.4], [0, -1.6], [0, -8]]);
  near(walk([[0, -8], [-8.5, -22], [-8.5, -26.2], [-8.75, -27.1]]), SHOPS.photo.floor);
  near(walk([[-8.5, -22], [-1.1, -22], [-1.1, -26], [-2.4, -26.6]]), SHOPS.cold.floor);
  near(walk([[-1.1, -22], [12.7, -22.4], [12.7, -26.4], [11.7, -28.6]]), SHOPS.repair.floor);
  near(walk([[12.7, -12], [46, -8], [46, 0], [46, 12], [46, 31]]), MARKET.floor);
  const deck = walk([[19.2, -12], [19.2, -30], [19.2, -36.5], [14.6, -40], [14.6, -50]]); near(deck, POOL.deck);
  const under = walk([[14.6, -50], [21, -50], [34, -48]], deck); near(under, POOL.shallow, .05);
  near(walk([[34, -48], [21, -50], [14.6, -50]], under), POOL.deck);
  near(walk([[-81, -12], [-81, -30], [-81, -41.5], [-77.2, -43], [-76.6, -48.3]]), COURT.floor);
  const [n, s] = [walk([[-36.5, -21], [-39, -21], [-47.2, -21], [-49, -21], [-49, -4]]), undefined]; near(n, 5.2); assert.equal(s, undefined);
  near(walk([[-49, -4], [-51, -4], [-61.2, -4]], 5.2), .16);
});

test('nobody walks through walls, shutters or furniture', () => {
  for (const [x, z, y] of [[-30, -28, .16], [30, 2, .16], [0, 2.9 + 5, .16], [-5.55, -27.5, .22], [-75.1, -49.7, .05], [-20, 1, .16], [100, 3, .16], [62, -27, .16]])
    assert.equal(gallery.collides(x, z, .23, y), true, `${x}, ${z}`);
  assert.equal(openGround(-3, -12, .23), true);
});

test('the street has no end, and it counts', () => {
  const p = new THREE.Vector3(-HALF + .05, 1.75, -12);
  for (let i = 0; i < 40; i++) for (const z of [-3, -12, -22.5]) { // the ground is the same on both sides of the seam
    const x = -HALF - 2 + i * .1; near(groundAt(x, z), groundAt(x + PERIOD, z), 1e-9);
    assert.equal(room.blocks(x, z, .23, .16), room.blocks(x + PERIOD, z, .23, .16), `${x}, ${z}`);
  }
  walk([[-100, -12], [-109, -12]]);
  p.x = -HALF - .05; room.updateViewer(p, .016);
  near(p.x, HALF - .05, 1e-6); assert.equal(room.napAmbient.lap, 1);
  assert.equal(hintAt(p.x, 0, p.z, 3), '午安路 · 路面是一片天');
  for (let i = 0; i < 3; i++) { p.x = -HALF - .05; room.updateViewer(p, .016); }
  assert.equal(room.napAmbient.lap, 4, 'four times round');
  for (let i = 0; i < 4; i++) { p.x = HALF + .05; room.updateViewer(p, .016); }
  assert.equal(room.napAmbient.lap, 0, 'walking back undoes it');
  assert.deepEqual([-6, -5, -1, 0, 1, 5, 7].map(lapOf), [1, 0, 1, 0, 1, 0, 2]);
});

test('the iron door leads back to the rotunda, but only once it is open', () => {
  const door = gallery.doors.find(d => d.destination !== 'nap-town') ?? gallery.doors[0];
  assert.equal(gallery.collides(0, 5.95, .23, .16), true, 'closed');
  assert.equal(gallery.passage(new THREE.Vector3(0, 1.86, 6.5)), null);
  door.opened = true; for (let i = 0; i < 200; i++) door.update(.05);
  walk([[0, 4.4], [0, 6.44]]);
  assert.equal(gallery.passage(new THREE.Vector3(0, 1.86, 6.44)), 'hall');
  door.opened = false; for (let i = 0; i < 200; i++) door.update(.05);
});

test('everything within reach answers', () => {
  const kinds = new Set(), eye = (x, z, f) => new THREE.Vector3(x, f + 1.7, z), murmurs = () => room.murmurs?.()?.cues.forEach(c => kinds.add(c.kind));
  const things = [ // where you stand, what you look at, what is offered
    [-8.75, -27.1, -7.53, 1.25, -27.54, /傻瓜相机/], [-8.75, -27.1, -7.53, 1.25, -27.54, /还到柜台/],
    [-2.7, -26.3, -3.95, 1.02, -26.05, /冰棍/], [-1.9, -26.6, -1, 1.37, -27.45, /关掉电风扇/], [-1.9, -26.6, -1, 1.37, -27.45, /打开电风扇/],
    [11.7, -29.4, 11.8, 1.46, -31, /电视/], [-4.6, -26.9, -5.55, 1.22, -26.22, /猫/], [18.4, -4.6, 18.4, .62, -3.32, /走一步棋/], [18.4, -4.6, 18.4, .62, -3.32, /走一步棋/],
    [47.3, -22.6, 47.3, 1.01, -23.95, /硬币/], [-28.2, -5.7, -28.2, 1.11, -4.55, /车铃/], [-14.5, -22.35, -15.6, .51, -22.35, /西瓜/], [-28.7, -20.2, -28.7, 1.16, -21.3, /报纸/],
    [12.6, -19.9, 12.6, 1.61, -20.72, /听筒/], [-76.4, -51.3, -77.28, .61, -50.44, /收音机/],
  ];
  let clock = 1;
  for (const [x, z, tx, ty, tz, want] of things) {
    const f = groundAt(x, z), p = eye(x, z, f), look = looking(x, f + 1.7, z, tx, ty, tz);
    assert.equal(gallery.collides(x, z, .23, f), false, `${want}: nowhere to stand at ${x}, ${z}`);
    const offer = room.props.prompt(p, look); assert.match(offer?.text ?? 'nothing', want); assert.ok(offer.short.length <= 4, offer.short);
    assert.ok(room.props.use().message.length > 3); murmurs();
    for (let i = 0; i < 100; i++) { clock += .1; room.update(clock); room.updateViewer(p, .1); murmurs(); }
  }
  assert.equal(room.props.prompt(eye(0, -12, 0), new THREE.Vector3(0, 0, -1)), undefined, 'the middle of the road offers nothing');
  for (const k of ['take', 'put', 'coin', 'lid', 'switch', 'slap', 'purr', 'click', 'tune', 'bell', 'thump', 'paper', 'lift', 'dial', 'hang', 'radio']) assert.ok(kinds.has(k), k);
});

test('an ice pop lasts about a minute, and the stick is good for another', () => {
  const p = new THREE.Vector3(-2.7, 1.92, -26.3), look = looking(-2.7, 1.92, -26.3, -3.95, 1.02, -26.05), camera = new THREE.PerspectiveCamera();
  room.keepsake.reset(); assert.equal(room.keepsake.carrying, false);
  room.props.prompt(p, look); room.props.use(); assert.equal(room.keepsake.carrying, true);
  let seconds = 0; while (room.keepsake.carrying && seconds < 200) { room.keepsake.follow(camera, .1); seconds += .1; }
  assert.ok(seconds > 45 && seconds < 90, `${seconds}`); assert.match(room.murmurs().toast, /再来一根/);
  assert.match(room.props.prompt(p, look).text, /再来一根/);
});

test('lying down under the grapes: the town wakes without you, then it is two seventeen again', () => {
  const beside = new THREE.Vector3(-76.4, 1.75, -48.9), bed = room.seat(beside), camera = new THREE.PerspectiveCamera();
  assert.equal(bed?.label, '躺下，睡一会儿'); assert.equal(gallery.collides(beside.x, beside.z, .23, COURT.floor), false);
  const kinds = []; const pass = s => { for (let i = 0; i < s * 20; i++) { room.keepsake.follow(camera, .05, bed); room.murmurs()?.cues.forEach(c => kinds.push(c.kind)); } };
  assert.equal(room.clockLabel(), '14:17'); pass(4); assert.equal(room.napAmbient.asleep, 0, 'time to look at the leaves first');
  pass(8); near(room.napAmbient.asleep, 1); assert.equal(room.clockLabel(), '14:30');
  assert.equal(room.props.prompt(beside, new THREE.Vector3(0, -.5, -.8).normalize()), undefined, 'hands rest');
  pass(45); near(room.napAmbient.asleep, 0); assert.equal(room.clockLabel(), '14:17'); assert.deepEqual(kinds.filter(k => k === 'wake' || k === 'rouse'), ['wake', 'rouse']);
  for (let i = 0; i < 80; i++) room.keepsake.follow(camera, .05); // standing up
  pass(10); near(room.napAmbient.asleep, 1); // and interrupted half way
  for (let i = 0; i < 60; i++) room.keepsake.follow(camera, .05); near(room.napAmbient.asleep, 0); assert.equal(room.clockLabel(), '14:17');
  for (const [x, z] of [[25.3, -4.6], [-10.95, -29.2], [-2.6, -28.2]]) { const s = room.seat(new THREE.Vector3(x, 1.8, z)); assert.ok(s && s !== bed && s.caption, `${x}`); }
});

test('the back of a photograph names who can be made out, nearest first', () => {
  assert.equal(captionFor(['下棋的老周', '看棋的老马'], true), '下棋的老周和看棋的老马。');
  assert.equal(captionFor(['妈妈', '你', '外婆'], true), '外婆、妈妈，还有你。那年你还小。');
  assert.equal(captionFor(['小芳'], true), '小芳，两点十七分。');
  assert.match(captionFor([], true), /大家都在/); assert.match(captionFor([], false), /没有人/);
});

test('every surface underfoot has a sound, and the score sleeps now and then', () => {
  for (const [x, z, s] of [[0, 3, 'passage'], [0, -12, 'stone'], [-8.5, -28, 'tile'], [46, 12, 'tile'], [-76, -45, 'stone']]) assert.equal(napSurfaceAt(x, 0, z), s);
  const bars = Array.from({ length: napMeta.loopSteps / 8 }, (_, b) => Array.from({ length: 8 }, (_, i) => napStep(b * 8 + i).notes.length).reduce((a, n) => a + n));
  assert.equal(bars.filter(n => n <= 1).length, 2, 'two bars in which it forgets to play');
});

test('the soundscape follows the listener and lets go of everything', async () => {
  let alive = 0; const param = () => ({ value: 0, setValueAtTime() {}, linearRampToValueAtTime() {}, exponentialRampToValueAtTime() {}, setTargetAtTime(v) { assert.ok(Number.isFinite(v)); }, cancelScheduledValues() {} });
  const node = () => ({ gain: param(), frequency: param(), Q: param(), pan: param(), playbackRate: param(), detune: param(), connect(n) { return n; }, disconnect() {}, start() { alive++; }, stop() { alive--; } });
  const ctx = { sampleRate: 4000, currentTime: 0, createBuffer: (_c, n) => ({ getChannelData: () => new Float32Array(n) }) };
  for (const k of ['Gain', 'BiquadFilter', 'StereoPanner', 'Oscillator', 'BufferSource']) ctx['create' + k] = node;
  const ears = new NapAudio(ctx, node()), steady = alive, state = { lap: 0, hush: 0, asleep: 0, ringing: true, riding: false, fans: [true, false], wade: 1 };
  for (const [x, z] of [[0, -12], [-3, -28], [18, -4], [30, -46], [103, -12], [-103, -12], [0, 4]]) for (let i = 0; i < 40; i++) { ctx.currentTime += .1; ears.update(x, 1.7, z, .4, state); }
  for (const kind of ['shutter', 'film', 'print', 'take', 'put', 'coin', 'tune', 'bell', 'thump', 'slap', 'knock', 'click', 'switch', 'lift', 'hang', 'asleep', 'dial', 'lid', 'bite', 'purr', 'radio', 'paper', 'wake', 'rouse']) ears.cue({ kind, x: 1, y: 1, z: -20 });
  assert.equal(alive, steady, 'every short sound has an end');
  ears.dispose(); await new Promise(r => setTimeout(r, 750)); assert.equal(alive, 0, 'nothing hums on after the door has closed');
});
