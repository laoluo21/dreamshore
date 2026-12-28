import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { DreamGallery } from '../src/dream-gallery.ts';
import { createDreamDoor } from '../src/portals.ts';
import { footstepSurface } from '../src/footsteps.ts';
import { DOOR, HUB, PoolAudio, poolMeta, poolStep } from '../src/pool-audio.ts';
import { DIVE, groundAt, spotAt } from '../src/pool-ground.ts';
import { COLUMN, EYE, FACADE, HANDRAIL, HUB_D, JAMB, LAMPS, LEFT, NEARSIDE, PICTURE, PILLAR, RAIL_POSTS, RAIL_TOP, STAIR, STEPS, WALK, WELLS, Y, facade, inWalk, onStair } from '../src/pool-plan.ts';

// Geometry, walking, swimming and everything that can be done with the hands run without WebGL.
globalThis.document ??= { createElement: () => ({ width: 1, height: 1, getContext: () => new Proxy({}, { get: () => () => ({ addColorStop() {} }), set: () => true }) }) };

const sunset = new THREE.Scene();
const gallery = new DreamGallery(sunset, [], createDreamDoor(sunset, 0, 6, Math.PI, '01', 'Sunset', '#efbf98'), 0);
const arrival = await gallery.travel('skylight-pool');
const room = gallery.theme;

// The plan of this room counts z ahead of the visitor; the world counts it the other way.
const near = (a, b, e = .02) => assert.ok(Math.abs(a - b) <= e, `${a} is not ${b}`);
const eye = (x, z, floor = groundAt(x, z)) => new THREE.Vector3(x, floor + 1.7, -z);
const looking = (p, x, y, z) => new THREE.Vector3(x - p.x, y - p.y, -z - p.z).normalize();
const heading = (x, z, up = 0) => new THREE.Vector3(x, up, -z).normalize();

/** Walks in steps shorter than one frame at a run, exactly as the game asks for each of them. */
function walk(points, floor) {
  floor ??= room.groundAt(points[0][0], -points[0][1]);
  for (let i = 1; i < points.length; i++) {
    const [x0, z0] = points[i - 1], [x1, z1] = points[i], steps = Math.max(1, Math.ceil(Math.hypot(x1 - x0, z1 - z0) / .11));
    for (let s = 1; s <= steps; s++) {
      const x = x0 + (x1 - x0) * s / steps, z = z0 + (z1 - z0) * s / steps;
      assert.equal(gallery.collides(x, -z, .23, floor), false, `leg ${i} is blocked at ${x.toFixed(2)}, ${z.toFixed(2)} (floor ${floor.toFixed(2)}, ${spotAt(x, z, floor)?.place})`);
      floor = room.groundAt(x, -z, floor);
      assert.ok(Number.isFinite(floor));
    }
  }
  return floor;
}
const place = (x, z, floor) => spotAt(x, z, floor)?.place;

/** A visitor as the game moves one: eyes that follow the floor, a head, sixty frames a second. */
function visitor(x, z, floor) {
  const p = eye(x, z, floor), look = new THREE.Vector3(0, 0, -1), camera = new THREE.PerspectiveCamera(), said = [], cues = []; let clock = 0;
  const step = (vx = 0, vz = 0, seat) => {
    const dt = 1 / 60, at = () => room.groundAt(p.x, p.z, p.y - 1.7);
    if (!seat) {
      const free = (a, b) => { const g = at(); return Math.abs(room.groundAt(a, b, g) - g) <= .29 && !gallery.collides(a, b, .23, g); };
      if (vx && free(p.x + vx * dt, p.z)) p.x += vx * dt;
      if (vz && free(p.x, p.z + vz * dt)) p.z += vz * dt;
      p.y += (at() + 1.7 - p.y) * (1 - Math.exp(-12 * dt));
    } else p.lerp(seat.position, 1 - Math.exp(-4 * dt));
    camera.position.copy(p); camera.lookAt(p.clone().add(look));
    room.keepsake.follow(camera, dt, seat); room.updateViewer(p, dt); room.update(clock += dt);
    const heard = room.murmurs(); if (heard?.toast) said.push(heard.toast); for (const c of heard?.poolCues ?? []) cues.push(c.kind);
    assert.ok(Number.isFinite(p.x + p.y + p.z));
  };
  return {
    p, look, said, cues,
    wait(seconds, seat) { for (let i = 0; i < seconds * 60; i++) step(0, 0, seat); },
    go(tx, tz, speed = 3.2, most = 30) {
      for (let i = 0; i < most * 60; i++) {
        const dx = tx - p.x, dz = -tz - p.z, d = Math.hypot(dx, dz); if (d < .12) return;
        look.set(dx / d, look.y, dz / d); step(dx / d * speed, dz / d * speed);
      }
      assert.fail(`stuck at ${p.x.toFixed(2)}, ${(-p.z).toFixed(2)} on the way to ${tx}, ${tz}`);
    },
    offer: () => room.props.prompt(p, look)?.text,
    use(want) { assert.match(room.props.prompt(p, look)?.text ?? 'nothing', want); return room.props.use().message; },
  };
}

test('room 16 opens at ten forty-two with finite, compact geometry', () => {
  assert.deepEqual([arrival.name, arrival.time], ['天光泳池', '10:42']);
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
    for (const name of ['nrm', 'tint', 'mat', 'uv', 'lm']) { const a = o.geometry.getAttribute(name); if (a) assert.equal(a.count, p.count, `${o.name}.${name}`); }
  });
  assert.ok(meshes > 10 && triangles > 2e5, `the hall is all there: ${meshes} meshes, ${Math.round(triangles)} triangles`);
  assert.ok(triangles < 1.1e6, `${Math.round(triangles)} triangles are more than a phone should be handed`);
});

test('the first thing one sees is the picture: its landmarks fall where they are in it', () => {
  assert.deepEqual([arrival.position.x, arrival.position.y, arrival.position.z, room.entry.yaw, room.entry.pitch], [0, EYE, 0, 0, 0]);
  const at = (x, y, z) => [PICTURE.cx + PICTURE.focal * x / z, PICTURE.horizon - PICTURE.focal * (y - EYE) / z], wall = (a, y) => { const [x, z] = facade(a); return at(x, y, z); };
  const [well] = WELLS, { round, narrow } = FACADE, jamb = LEFT.at(JAMB), top = onStair(0, 0);
  const post = i => { const [x, z] = RAIL_POSTS[i]; return at(x, RAIL_TOP(HANDRAIL.near(x, z).s), z); };
  const marks = { // what, where the plan puts it, where it was read off the picture
    'left end of the skylight': [at(well.x - well.r, Y.ceiling, well.z), [429, 212]], 'far end of the skylight': [at(well.x, Y.ceiling, well.z + well.r), [619, 324]], 'near end of the skylight': [at(well.x, Y.ceiling, well.z - well.r), [703, 40]],
    'first lamp': [at(...[LAMPS[0]].flatMap(([x, z]) => [x, Y.ceiling, z])), [7.5, 103.5]], 'second lamp': [at(...[LAMPS[1]].flatMap(([x, z]) => [x, Y.ceiling, z])), [303.5, 194]], 'third lamp': [at(...[LAMPS[2]].flatMap(([x, z]) => [x, Y.ceiling, z])), [94, 353.5]], 'fourth lamp': [at(...[LAMPS[3]].flatMap(([x, z]) => [x, Y.ceiling, z])), [400, 345.5]], 'fifth lamp': [at(...[LAMPS[4]].flatMap(([x, z]) => [x, Y.ceiling, z])), [308, 414]],
    'top of the arch': [at(WALK.x, WALK.spring + WALK.r, WALK.z), [174, 738]], 'left of the round window': [wall(round.a - round.r, round.y), [566, 836]], 'top of the round window': [wall(round.a, round.y + round.r), [665, 732]], 'foot of the round window': [wall(round.a, round.y - round.r), [664, 935]],
    'narrow window, below left': [wall(narrow.a0, narrow.y0), [435, 912]], 'narrow window, above right': [wall(narrow.a1, narrow.y1), [486, 740]], 'where the balcony opens': [at(jamb[0], Y.mezz, jamb[1]), [208.5, 575]], 'top of the stairs': [at(top[0], Y.mezz, top[1]), [592, 620]],
    'the post of the handrail': [post(3), [186.5, 1037.5]], 'the next post': [post(4), [278.5, 1081]],
  };
  for (const [name, [[u, v], [x, y]]] of Object.entries(marks)) assert.ok(Math.hypot(u - x, v - y) < 9, `${name} is at ${u.toFixed(0)}, ${v.toFixed(0)} instead of ${x}, ${y}`);
  const side = PICTURE.cx + PICTURE.focal * Math.tan(Math.atan2(COLUMN.x, COLUMN.z) - Math.asin(COLUMN.r / Math.hypot(COLUMN.x, COLUMN.z))); near(side, 843, 8);
});

/** Everywhere one can get to on foot from the first step on, by the game's own rules, in steps as long as its own. */
const ground = (() => {
  const h = .12, key = (i, j, y) => `${i},${j},${y > 3.9 ? 2 : y > .1 ? 1 : 0}`, seen = new Set([key(0, 0, Y.deck)]), open = [[0, 0, Y.deck]], found = [];
  while (open.length) {
    const [i, j, y] = open.pop(); found.push({ x: i * h, z: j * h, y, place: place(i * h, j * h, y) });
    for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const x = (i + a) * h, z = (j + b) * h, to = room.groundAt(x, -z, y), k = key(i + a, j + b, to);
      if (!seen.has(k) && Math.abs(to - y) <= .29 && !gallery.collides(x, -z, .23, y)) { seen.add(k); open.push([i + a, j + b, to]); }
    }
  }
  return found;
})();
const stood = (x, z, y, within = .5) => ground.some(g => Math.abs(g.y - y) < .3 && Math.hypot(g.x - x, g.z - z) < within);

test('every place in and around the hall can be reached on foot, and nothing else', () => {
  const count = {}; for (const g of ground) count[g.place] = (count[g.place] ?? 0) + 1;
  for (const [name, least] of Object.entries({ porch: 60, deck: 6000, steps: 150, pool: 7000, dip: 5, basin: 1500, beach: 400, mouth: 100, den: 4000, bay: 1500, walk: 5000, lantern: 1000, stairs: 200, balcony: 3000, landing: 150 }))
    assert.ok(count[name] >= least, `${name}: ${count[name] ?? 0} places to stand, ${JSON.stringify(count)}`);
  assert.ok(ground.every(g => g.place), 'never on nothing');
  assert.ok(stood(...facade(-3.0, .9), Y.beach), 'behind the wall with the sign'); assert.ok(stood(...inWalk(HUB_D + 2.4, 0), WALK.floor), 'the far side of the lantern');
  assert.ok(stood(...facade((FACADE.door.a0 + FACADE.door.a1) / 2, -4.2), Y.deck - 3 * .17), 'the last step above the sea'); assert.ok(stood(...facade(-6, 1.2), Y.mezz), 'the far end of the balcony'); assert.ok(stood(6.3, 13.4, Y.floor), 'over the window in the floor of the pool');
  // on dry land, up the stairs and down again
  const up = walk([[0, 0], [2.4, -1.2], [8.0, 1.6], [7.9, 5.4], [8.4, 6], ...[25, 16, 8, 1].map(i => onStair(i * STAIR.tread, .6)), onStair(-.7, .6)], Y.deck); near(up, Y.mezz);
  near(walk([onStair(-.7, .6), ...[1, 8, 16, 25].map(i => onStair(i * STAIR.tread, .6)), [8.4, 6]], up), Y.deck);
});

test('nobody walks through walls, glass, the column, a rail, or off an edge', () => {
  const blocked = (x, z, floor, what) => assert.equal(gallery.collides(x, -z, .23, floor), true, what);
  blocked(COLUMN.x, COLUMN.z, Y.deck, 'the column'); blocked(-9.6, 2, Y.deck, 'the left wall'); blocked(11.6, 9, Y.deck, 'the right wall'); blocked(...facade(3, .1), Y.floor, 'the sea wall');
  blocked(...inWalk(23, 2.4), WALK.floor, 'the open side of the bay'); blocked(...inWalk(HUB_D, 0), WALK.floor, 'the round table in the lantern'); blocked(...facade(-4, .3), Y.mezz, 'the glass upstairs'); blocked(-3.32, 4.62, Y.deck, 'the palm');
  blocked(-3.2, -3.0, .05 - 3, 'nowhere at all');
  for (let s = .3; s < STEPS.from - .3; s += .2) { const q = NEARSIDE.at(s), r = NEARSIDE.right(s); assert.equal(gallery.collides(q[0] - r[0] * .1, -(q[1] - r[1] * .1), .23, Y.deck), true, `one does not fall in at ${s.toFixed(1)}`); }
});

test('jumping in, holding still, breathing under water, coming up, floating, climbing out', () => {
  const v = visitor(0, 1.45, Y.deck); v.look.copy(heading(.1, 1)); v.wait(.2);
  assert.equal(v.use(/跳进水里/), '扑通。'); v.wait(1.4); assert.ok(v.p.y < -.2, `under water at ${v.p.y}`); assert.ok(v.cues.includes('jump')); assert.equal(room.poolAmbient.under, 1);
  assert.equal(room.locationHint(v.p), '水底很安静'); v.wait(2.4); near(v.p.y, Y.floor + 1.7, .03); assert.ok(v.cues.includes('rise')); assert.equal(place(v.p.x, -v.p.z, Y.floor), 'pool');
  assert.ok(room.pace() < .7, 'water is slow'); v.go(1.2, 8.2); v.look.copy(heading(0, 1, -.05));
  assert.match(v.use(/潜下去/), /抬头看看/); v.wait(1.5); near(v.p.y, Y.floor + 1.7 - DIVE, .09); v.go(2.2, 12, 2.4); assert.ok(v.p.y < -.3);
  v.wait(11); assert.ok(v.said.includes('原来在这里，也可以呼吸。')); v.look.copy(heading(0, 1)); assert.equal(v.use(/浮上水面/), '哗啦。'); v.wait(1.6); near(v.p.y, Y.floor + 1.7, .03);
  // on one's back
  v.look.copy(heading(0, 1, .7)); assert.equal(v.offer(), undefined, 'looking up, one is offered to lie down instead'); const raft = room.seat(v.p); assert.match(raft.label, /漂在水面上/); assert.equal(room.seat(v.p), raft);
  v.wait(3, raft); near(v.p.y, .17, .05); assert.ok(room.poolAmbient.under > .3 && room.poolAmbient.under < .5, 'ears in the water'); v.wait(16, raft); assert.ok(v.said.includes('云没有动。你也没有。'));
  v.look.copy(heading(0, 1)); v.wait(2); near(v.p.y, Y.floor + 1.7, .05);
  // and out again over the edge
  v.go(7.0, 14.6, 2.2); v.look.copy(heading(1, 0)); assert.match(v.use(/上岸/), /水从身上滴下来/); v.wait(1.6); assert.equal(place(v.p.x, -v.p.z, Y.deck), 'deck'); near(v.p.y, Y.deck + 1.7, .03); assert.ok(v.cues.includes('climb')); room.keepsake.reset();
});

test('from upstairs it is a long way down, and one lands in the water', () => {
  let from; for (let x = 0; x < 4 && !from; x += .2) for (let z = 14; z < 20 && !from; z += .2) if (place(x, z, Y.mezz) === 'balcony' && !gallery.collides(x, -z, .23, Y.mezz)) { const p = eye(x, z, Y.mezz), f = heading(1, .1); if (/翻过栏杆/.test(room.props.prompt(p, f)?.text ?? '')) from = [x, z]; }
  assert.ok(from, 'there is a place to jump from'); const v = visitor(...from, Y.mezz); v.look.copy(heading(1, .1)); v.wait(.1);
  assert.match(v.use(/翻过栏杆/), /天窗/); v.wait(2.3); assert.ok(v.p.y < -.2); assert.equal(place(v.p.x, -v.p.z, Y.floor), 'pool'); v.wait(3); near(v.p.y, Y.floor + 1.7, .03); room.keepsake.reset();
});

test('everything within reach answers', () => {
  const [bx, bz] = facade(-3.1, .24), nook = facade(-2.95, 1.0), card = visitor(...nook, Y.beach); card.look.copy(looking(card.p, bx, .5, bz));
  assert.match(card.use(/拿起毛巾上的明信片/), /就是你站着的地方/); assert.equal(room.keepsake.carrying, true); assert.equal(room.seat(card.p), undefined, 'not with a card in the hand');
  assert.equal(card.use(/翻到背面/), '背面有字。'); assert.equal(card.use(/放回去/), '放回了毛巾上。'); assert.equal(room.keepsake.carrying, false); assert.match(card.offer(), /再看看那张明信片/);
  const towel = visitor(4.9, -1.7, Y.deck); towel.look.copy(looking(towel.p, 4.95, .9, -2.62)); assert.match(towel.use(/拿一条毛巾/), /热的|那么多/);
  const clap = visitor(...inWalk(50, 0), WALK.floor); clap.look.copy(heading(...WALK.dir)); const said = new Set(); for (let i = 0; i < 4; i++) { said.add(clap.use(/拍一下手/)); clap.wait(.1); } assert.equal(said.size, 4, 'four echoes, one of them late'); assert.ok(clap.cues.includes('clap'));
  const middle = visitor(3.4, -2.6, Y.deck); middle.look.copy(heading(-1, 0)); assert.equal(middle.offer(), undefined, 'the middle of the deck offers nothing');
});

test('the ball floats, is pushed, and finds its own way into the big pool', () => {
  const v = visitor(...inWalk(HUB_D - 1.9, .4), WALK.floor); const parts = []; arrival.scene.traverse(o => { if (o.name === 'ball') parts.push(o.geometry); }); assert.ok(parts.length, 'there is a ball');
  const middle = () => { const box = new THREE.Box3(); for (const g of parts) { g.computeBoundingBox(); box.union(g.boundingBox); } return box.getCenter(new THREE.Vector3()); }, a = middle(); v.look.copy(a.clone().sub(v.p).normalize());
  assert.match(v.use(/推一下皮球/), /漂远了/); v.wait(2); const b = middle(); assert.ok(a.distanceTo(b) > .3, `it went ${a.distanceTo(b)}`); near(b.y, .07, .06); assert.ok(v.cues.includes('ball'));
  const back = visitor(...inWalk(20, 0), WALK.floor); back.wait(.2); assert.ok(middle().distanceTo(b) < .2, 'it stays in the lantern room for a while');
  const home = visitor(...inWalk(11, 0), WALK.floor); home.wait(.2); const c = middle(); assert.equal(place(c.x, -c.z, Y.floor), 'pool', 'on the way back it is there already');
});

test('seats: five deck chairs, the round window, the round table, the steps to the sea', () => {
  const seats = new Map(); for (const g of ground) { const p = new THREE.Vector3(g.x, g.y + 1.7, -g.z), s = room.seat(p); if (s) { const d = Math.hypot(s.position.x - p.x, s.position.z - p.z), was = seats.get(s.caption); if (!was || d < was.d) seats.set(s.caption, { ...s, d }); } }
  assert.equal(seats.size, 10, [...seats.keys()].join(' | ')); const labels = [...seats.values()].map(s => s.label);
  assert.equal(labels.filter(l => l === '躺下，歇一会儿').length, 5); for (const want of [/圆窗/, /圆台/, /指示牌后面/, /台阶/, /看一会儿水/]) assert.ok(labels.some(l => want.test(l)), `${want}`);
  for (const s of seats.values()) { assert.ok(s.caption.length > 5 && s.position.toArray().every(Number.isFinite) && s.position.y > .5 && s.position.y < 7); assert.ok(s.d < 2, `${s.caption} is ${s.d} m away`); }
  assert.equal(room.seat(eye(0, 0, Y.deck)), undefined, 'nothing in the way of the first look');
});

test('the door behind leads back to the rotunda, but only once it has slid open', () => {
  const door = gallery.doors.find(d => d.destination !== 'skylight-pool') ?? gallery.doors[0];
  assert.equal(gallery.collides(0, 5.98, .23, Y.deck), true, 'closed');
  assert.equal(gallery.passage(new THREE.Vector3(0, 1.75, 6.6)), null);
  door.opened = true; for (let i = 0; i < 200; i++) door.update(.05);
  walk([[0, -4.4], [0, -6.44]], Y.deck);
  assert.equal(gallery.passage(new THREE.Vector3(0, 1.75, 6.44)), 'hall');
  door.opened = false; for (let i = 0; i < 200; i++) door.update(.05);
});

test('tiles ring, stairs answer, water swallows the step, and the music has room to breathe', () => {
  for (const [y, sound] of [[Y.deck, 'tile'], [Y.mezz, 'tile'], [2.6, 'stone'], [Y.shelf, 'rug'], [Y.floor, 'rug']]) assert.equal(footstepSurface('skylight-pool', 0, y + 1.7, 0), sound, `${y}`);
  assert.ok(poolMeta.title === '水的天花板' && poolMeta.loopSteps === 128);
  const bars = Array.from({ length: 16 }, (_, b) => Array.from({ length: 8 }, (_, i) => poolStep(b * 8 + i).notes.length).reduce((a, n) => a + n));
  assert.ok(bars.every(n => n >= 2 && n <= 9), `${bars}`);
});

test('the soundscape follows the listener, knows where the door and the lantern are, and lets go of everything', async () => {
  const door = facade((FACADE.door.a0 + FACADE.door.a1) / 2), hub = inWalk(HUB_D, 0); [DOOR, HUB].forEach((p, i) => [door, hub][i].forEach((v, k) => near(p[k], v, .001)));
  let alive = 0; const param = () => ({ value: 0, setValueAtTime() {}, linearRampToValueAtTime() {}, exponentialRampToValueAtTime(v) { assert.ok(v > 0); }, setTargetAtTime(v, t, k) { assert.ok(Number.isFinite(v) && Number.isFinite(t) && k > 0); }, cancelScheduledValues() {} });
  const node = () => ({ gain: param(), frequency: param(), Q: param(), pan: param(), playbackRate: param(), detune: param(), delayTime: param(), connect(n) { return n; }, disconnect() {}, start() { alive++; }, stop() { alive--; } });
  const ctx = { sampleRate: 4000, currentTime: 0, createBuffer: (_c, n) => ({ getChannelData: () => new Float32Array(n) }) };
  for (const k of ['Gain', 'BiquadFilter', 'StereoPanner', 'Oscillator', 'BufferSource', 'Convolver', 'Delay']) ctx['create' + k] = node;
  const ears = new PoolAudio(ctx, node()), steady = alive;
  for (const [x, z, where, under] of [[0, 0, 'deck', 0], [1, 8, 'pool', 0], [1, 8, 'pool', 1], [-5, 15, 'basin', 0], [-14, 56, 'walk', 0], [-23, 90, 'lantern', 0], [0, 17, 'balcony', 0], [8, 21, 'landing', 0]]) for (let i = 0; i < 40; i++) { ctx.currentTime += .1; ears.update(x, 1.7, -z, .4, { place: where, under, wade: .6 }); }
  for (const kind of ['jump', 'under', 'rise', 'climb', 'wade', 'drip', 'ball', 'card', 'towel']) ears.cue({ kind, x: 1, z: -8 }); for (let k = 0; k < 4; k++) ears.cue({ kind: 'clap', k });
  assert.equal(alive, steady, 'every short sound has an end');
  ears.dispose(); await new Promise(r => setTimeout(r, 750)); assert.equal(alive, 0, 'nothing hums on after the door has closed');
});
