import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { DreamGallery } from '../src/dream-gallery.ts';
import { Ambience } from '../src/audio.ts';
import { footstepSurface } from '../src/footsteps.ts';
import { CAR, bayZ } from '../src/last-train-kit.ts';
import { TICKET, CAKE, CAT } from '../src/last-train-belongings.ts';
import { Journey, LEG, LEG_LENGTH, LINE_LENGTH, STATIONS, hourAt, lightDirection, phaseAt, skyAt, speedAt, stationHint, travelled } from '../src/last-train-journey.ts';

const context = new Proxy({}, {
  get: (_t, name) => /Gradient$/.test(String(name)) ? () => ({ addColorStop() {} })
    : name === 'measureText' ? text => ({ width: String(text).length * 8 }) : () => {},
  set: () => true,
});
globalThis.document = { createElement: () => ({ width: 1, height: 1, getContext() { return new Proxy(context, { get: (t, k) => k === 'canvas' ? this : t[k] }); } }) };
let shared;
const enter = fresh => fresh ? build() : shared ??= build();
const build = async () => { const gallery = new DreamGallery(new THREE.Scene(), [], undefined); await gallery.travel('last-train'); return gallery; };
const toward = (from, to) => to.clone().sub(from).normalize();

test('13 · the timetable is continuous, never runs backwards and closes its loop', () => {
  for (let k = 0; k < STATIONS.length; k++) {
    assert.ok(Math.abs(travelled(k * LEG) - k * LEG_LENGTH) < 1e-6, 'each platform is reached on the leg');
    assert.equal(stationHint(k * LEG).at, STATIONS[k]);
    assert.equal(hourAt(k * LEG), ['16:20', '18:46', '22:08', '05:24'][k]);
  }
  assert.ok(Math.abs(travelled(LEG * 4) - LINE_LENGTH) < 1e-6);
  const flat = s => Object.values(s).flat();
  let before = flat(skyAt(0));
  for (let t = .25; t <= LEG * 4; t += .25) {
    assert.ok(travelled(t) > travelled(t - .25) && speedAt(t) > 3);
    assert.match(hourAt(t), /^([01]\d|2[0-3]):[0-5]\d$/);
    const now = flat(skyAt(phaseAt(t)));
    now.forEach((v, i) => { assert.ok(Number.isFinite(v)); assert.ok(Math.abs(v - before[i]) < .5, `sky jumps at ${t}s`); });
    before = now;
    assert.ok(Math.abs(Math.hypot(...lightDirection(phaseAt(t), skyAt(phaseAt(t)).elevation)) - 1) < 1e-9);
  }
});

test('13 · the sun has set before the moon takes over, so no shadow ever jumps sides', () => {
  let side = Math.sign(lightDirection(0, 20)[0]), swaps = 0;
  for (let p = 0; p < 4; p += .002) {
    const next = Math.sign(lightDirection(p, 20)[0]);
    if (next !== side) { swaps++; assert.ok(Math.max(...skyAt(p).light) < .02, `light still on at phase ${p.toFixed(3)}`); side = next; }
  }
  assert.equal(swaps, 2);
});

test('13 · winding the wall clock rides smoothly to the next platform, also when wound twice', () => {
  for (const [start, again] of [[10, null], [113, null], [130, 131.5], [470, null]]) {
    const j = new Journey(); let last = j.at(start), aim = j.windForward(start);
    for (let c = start; c < start + 14; c += 1 / 60) {
      if (again && Math.abs(c - again) < 1 / 120) { const next = j.windForward(c); assert.notEqual(next, aim); aim = next; }
      const t = j.at(c); assert.ok(t >= last - 1e-9, 'time only runs forward'); assert.ok(t - last < 5, 'no visible cut'); last = t;
    }
    assert.equal(j.rushing, 0);
    const away = ((STATIONS.indexOf(aim) * LEG - last) % (LEG * 4) + LEG * 6) % (LEG * 4) - LEG * 2;
    assert.ok(Math.abs(away) < 12, `pulls in at ${aim.name}, ${away.toFixed(1)}s off`);
  }
});

test('13 · aisle, lobby and rear balcony connect; benches, tables and railings are solid', async () => {
  const gallery = await enter(), clear = (x, z) => !gallery.collides(x, z);
  for (let z = 4.55; z > -17.2; z -= .06) assert.ok(clear(0, z), `aisle blocked at ${z.toFixed(2)}`);
  for (let i = 0; i < CAR.BAYS; i++) for (const s of [-1, 1]) {
    assert.ok(clear(s * .7, bayZ(i)), 'one can step in between the benches');
    assert.ok(!clear(s * 1.25, bayZ(i)), 'tables'); assert.ok(!clear(s * .8, bayZ(i) + .62), 'benches');
  }
  assert.ok(!clear(1.1, -14.6), 'washbasin'); assert.ok(!clear(0, -17.4), 'rear railing'); assert.ok(!clear(1.5, -16.6), 'side railing');
  assert.equal(footstepSurface('last-train', 0, 1.7, 0), 'wood'); assert.equal(footstepSurface('last-train', 0, 1.7, -16.5), 'passage');
});

test('13 · every free seat looks out of its own window and the taken ones stay taken', async () => {
  const { theme } = await enter(), found = new Set();
  for (let i = 0; i < CAR.BAYS; i++) for (const x of [-.7, .7]) {
    const seat = theme.seat(new THREE.Vector3(x, 1.7, bayZ(i))); assert.ok(seat); found.add(seat);
    assert.equal(Math.sign(seat.position.x), Math.sign(x)); assert.ok(Math.sign(-Math.sin(seat.yaw)) === Math.sign(x), 'faces the glass');
    assert.ok(Math.abs(seat.position.z - bayZ(i)) < .6); assert.ok(seat.caption);
  }
  assert.equal(found.size, CAR.BAYS * 2);
  assert.match(theme.seat(new THREE.Vector3(-.4, 1.7, -16.5)).label, /凳/);
  assert.equal(theme.seat(new THREE.Vector3(0, 1.7, 4.9)), undefined);
  assert.equal(theme.seat(new THREE.Vector3(0, 1.7, -15)), undefined);
});

test('13 · ticket, candles, cat and wall clock respond only when looked at', async () => {
  const gallery = await enter(), { theme } = gallery, { props } = theme;
  const at = (x, z, y = 1.7) => new THREE.Vector3(x, y, z), try_ = (p, to) => props.prompt(p, toward(p, to));
  let p = at(-.55, TICKET.z);
  assert.equal(props.prompt(p, new THREE.Vector3(1, 0, 0)), undefined, 'not while looking away');
  assert.match(try_(p, TICKET).text, /车票/); assert.match(props.use().message, /昨天/);
  assert.match(props.prompt(at(0, 0), new THREE.Vector3(0, 0, -1)).text, /放回/); props.use();
  assert.equal(props.prompt(at(0, 0), new THREE.Vector3(0, 0, -1)), undefined);
  p = at(.55, CAKE.z); assert.match(try_(p, CAKE).text, /蜡烛/); props.use();
  assert.equal(try_(p, CAKE), undefined, 'one wish at a time');
  gallery.update(90, 1 / 60); assert.ok(try_(p, CAKE), 'the candles are lit again on a later lap');
  p = at(-.55, CAT.z + .4); assert.match(try_(p, CAT).text, /猫/); assert.equal(props.use().sound, 'purr');
  p = at(0, CAR.ZE + 1.8); const clock = new THREE.Vector3(0, 2.325, CAR.ZE + .1);
  gallery.update(20, 1 / 60); const from = theme.ride.metres;
  assert.match(try_(p, clock).text, /下一站/); assert.match(props.use().message, /昨天/);
  for (let t = 20; t < 27; t += 1 / 30) gallery.update(t, 1 / 30);
  assert.ok(theme.ride.metres > from + 800); assert.match(theme.clockLabel(), /^18:/); assert.match(theme.locationHint(p), /昨天/);
});

test('13 · scenery wraps around the line and the exit slides open with the return door', async () => {
  const gallery = await enter(true), scene = gallery.scene, board = scene.getObjectByName('站台 · 今天');
  gallery.update(0, 1 / 60); assert.ok(Math.abs(board.position.z) < 1e-6);
  gallery.update(LEG * 2, 1 / 60); assert.equal(board.visible, false); assert.ok(scene.getObjectByName('站台 · 小时候').visible);
  gallery.update(LEG * 4, 1 / 60); assert.ok(Math.abs(board.position.z) < 1e-4 && board.visible);
  for (let t = 0; t < LEG * 4; t += 7) { gallery.update(t, 1 / 60); scene.traverse(o => assert.ok(o.matrixWorld.elements.every(Number.isFinite) && Number.isFinite(o.position.length()))); }
  const door = gallery.doors[0]; assert.equal(door.group.visible, false, 'the train has its own door');
  door.toggle(); for (let i = 0; i < 240; i++) gallery.update(1, 1 / 60);
  const leaf = scene.getObjectByName('通往梦境圆厅的拉门') ?? assert.fail('the sliding door has a name');
  assert.ok(Math.abs(leaf.position.x) > .9 && leaf.getWorldPosition(new THREE.Vector3()).z > 5.5, 'the leaf slides aside where it hangs');
  assert.ok(!gallery.collides(0, 6.3)); assert.equal(gallery.passage(new THREE.Vector3(0, 1.7, 6.5)), 'hall');
});

// --- sound ---------------------------------------------------------------------------------
class Param { value = 0; cancelScheduledValues() {} setValueAtTime(v) { this.value = v; } linearRampToValueAtTime(v) { this.value = v; } exponentialRampToValueAtTime(v) { assert.ok(v > 0); this.value = v; } setTargetAtTime(v) { this.value = v; } }
class Node { constructor() { for (const k of ['gain', 'frequency', 'detune', 'pan', 'playbackRate', 'Q', 'delayTime', 'threshold', 'knee', 'ratio', 'attack', 'release']) this[k] = new Param(); } connect(n) { assert.ok(n); return n; } disconnect() { this.disconnected = true; } start() { this.started = true; } stop() { this.stopped = true; } }
class Context {
  sampleRate = 8000; currentTime = 0; state = 'suspended'; destination = new Node(); oscillators = []; sources = [];
  async resume() { this.state = 'running'; } async close() { this.state = 'closed'; }
  createBuffer(channels, length) { const d = Array.from({ length: channels }, () => new Float32Array(length)); return { getChannelData: i => d[i] }; }
  createOscillator() { const n = new Node(); this.oscillators.push(n); return n; } createBufferSource() { const n = new Node(); this.sources.push(n); return n; }
}
for (const k of ['Gain', 'DynamicsCompressor', 'Convolver', 'Delay', 'BiquadFilter', 'StereoPanner']) Context.prototype['create' + k] = () => new Node();

test('13 · rail joints follow the distance covered, stay sparse, and stop with the room', async t => {
  const ctx = new Context(), audio = new Ambience(() => ctx); t.after(() => audio.dispose());
  audio.updateTrain(10, 5, 0); audio.setLocation('last-train'); await audio.start();
  const rolling = audio.trainAudio, run = (from, metres, seconds, z = 0) => { const base = ctx.sources.length; for (let i = 0; i <= seconds * 60; i++) { ctx.currentTime += 1 / 60; audio.updateTrain(from + metres * i / (seconds * 60), metres / seconds, z); } return ctx.sources.length - base; };
  assert.ok(rolling); assert.equal(run(100, 0, 4), 0, 'a standing train is quiet');
  const cruise = run(100, 125, 12.5); assert.ok(cruise >= 18 && cruise <= 22, `two clacks per joint, got ${cruise}`);
  assert.ok(run(300, 900, 5) <= 2 * 5 / .3 + 2, 'winding the clock does not machine-gun');
  run(1300, 60, 6, 0); const inside = rolling.wind.gain.value; run(1360, 60, 6, -17); assert.ok(rolling.wind.gain.value > inside * 2, 'the balcony is windy');
  for (const cue of ['wind', 'breath', 'purr', 'paper']) audio.trainCue(cue);
  audio.setLocation('hall'); assert.equal(audio.trainAudio, undefined); assert.ok(rolling.source.stopped);
  const n = ctx.sources.length; audio.updateTrain(5000, 10, 0); audio.trainCue('purr'); assert.equal(ctx.sources.length, n);
});
