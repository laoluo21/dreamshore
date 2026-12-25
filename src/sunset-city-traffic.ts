import * as THREE from 'three';
import { CityMesh, cityMaterial } from './sunset-city-mesh.ts';
import { BRIDGE_CURVE, CITY_FLOOR, FERRY_DOCKS, FERRY_ROUTE, SEA_LEVEL, avenuePoint, cityShore, ferrySchedule } from './sunset-city-layout.ts';

type MovingModel = { group: THREE.Group; update: (time: number) => void };
const point = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
const modulo = (value: number, period: number) => ((value % period) + period) % period;

/** Transportation uses a shared time source and preallocated actors, including dock dwell states. */
export function createCityTraffic(parent: THREE.Group) {
  const group = new THREE.Group();
  group.name = 'Sunset city · street and harbour traffic';
  parent.add(group);
  const material = cityMaterial();
  const actors: MovingModel[] = [];
  const transformPoint = new THREE.Vector3();
  const tangent = new THREE.Vector3();
  function follow(model: THREE.Group, curve: THREE.Curve<THREE.Vector3>, progress: number, reverse = false) {
    curve.getPointAt(THREE.MathUtils.clamp(progress, 0, 1), transformPoint);
    curve.getTangentAt(THREE.MathUtils.clamp(progress, .0001, .9999), tangent);
    model.position.copy(transformPoint);
    model.rotation.y = -Math.atan2(tangent.z, tangent.x) + (reverse ? Math.PI : 0);
    model.rotation.z = Math.atan2(tangent.y, Math.hypot(tangent.x, tangent.z)) * (reverse ? -1 : 1);
  }
  function finish(builder: CityMesh, name: string) {
    const model = new THREE.Group();
    model.name = name;
    model.add(builder.mesh(name + ' model', material, true));
    group.add(model);
    return model;
  }
  function vehicle(kind: 'taxi' | 'car' | 'bus' | 'truck') {
    const mesh = new CityMesh();
    const long = kind === 'bus' || kind === 'truck';
    const length = long ? 7 : 3.8;
    const tint = kind === 'taxi' ? 0xe5b350 : kind === 'bus' ? 0xc0d0cc : kind === 'truck' ? 0x937e8d : 0x8098ad;
    mesh.box(0, .55, 0, length, .65, 1.5, tint);
    mesh.box(long ? -.5 : -.2, 1.25, 0, long ? 5.5 : 2, long ? 1.2 : .75, 1.35, 0x4c6276);
    mesh.box(0, long ? 1.95 : 1.68, 0, long ? length : 2.2, .15, 1.5, tint);
    if (kind === 'truck') mesh.box(-1, 1.6, 0, 4.4, 2, 1.7, tint);
    if (kind === 'taxi') mesh.box(-.1, 1.85, 0, .55, .22, .3, 0xf5c36e);
    for (const x of [-length * .32, length * .32]) for (const z of [-.78, .78]) {
      mesh.add(new THREE.CylinderGeometry(.35, .35, .17, 10).rotateX(Math.PI / 2).translate(x, .35, z), 0x353342);
    }
    for (const z of [-.5, .5]) mesh.box(length / 2 + .02, .7, z, .05, .17, .25, 0xf2d5a3);
    return finish(mesh, `City ${kind}`);
  }

  const avenuePoints: THREE.Vector3[] = [];
  for (let x = -345; x <= 405; x += 15) avenuePoints.push(avenuePoint(x, 2.2));
  avenuePoints.push(avenuePoint(409, 0));
  for (let x = 405; x >= -345; x -= 15) avenuePoints.push(avenuePoint(x, -2.2));
  avenuePoints.push(avenuePoint(-349, 0));
  const avenue = new THREE.CatmullRomCurve3(avenuePoints, true, 'centripetal');
  for (let index = 0; index < 14; index++) {
    const kind = index === 7 ? 'truck' : index % 3 === 0 ? 'taxi' : 'car';
    const model = vehicle(kind);
    actors.push({ group: model, update(time) {
      follow(model, avenue, modulo(time / 370 + index / 14, 1));
    } });
  }
  // The local bus pulls onto the shoulder at both ferry terminals.
  const bus = vehicle('bus');
  const stops = [-60, 318].map(x => {
    let best = 0;
    let distance = Infinity;
    const target = avenuePoint(x, 2.2);
    for (let sample = 0; sample <= 1000; sample++) {
      const current = avenue.getPointAt(sample / 1000).distanceToSquared(target);
      if (current < distance) { distance = current; best = sample / 1000; }
    }
    return best;
  });
  actors.push({ group: bus, update(time) {
    let local = modulo(time, 410);
    let previous = 0;
    let progress = 0;
    let pullOver = 0;
    for (const stop of [...stops, 1]) {
      const travel = (stop - previous) * 370;
      if (local < travel) {
        progress = previous + local / 370;
        pullOver = Math.max(0, 1 - (travel - local) / 4) * (stop < 1 ? 1 : 0);
        break;
      }
      local -= travel;
      if (stop < 1 && local < 20) { progress = stop; pullOver = Math.min(1, (20 - local) / 3); break; }
      if (stop < 1) local -= 20;
      previous = stop;
      progress = stop;
    }
    follow(bus, avenue, progress);
    bus.position.z += pullOver * 2.8;
  } });
  for (let index = 0; index < 5; index++) {
    const model = vehicle(index === 0 ? 'bus' : index % 2 ? 'taxi' : 'car');
    actors.push({ group: model, update(time) {
      const leg = modulo(time / 150 + index / 5, 2);
      const reverse = leg >= 1;
      follow(model, BRIDGE_CURVE, reverse ? 2 - leg : leg, reverse);
      model.position.z += reverse ? -1.6 : 1.6;
    } });
  }

  const people: { model: THREE.Group; legs: THREE.Object3D[]; index: number }[] = [];
  const bodyPools: THREE.InstancedMesh[] = [];
  for (const tint of [0xd09f89, 0x778eac, 0xbfa866, 0x8e738f]) {
    const builder = new CityMesh();
    builder.box(0, 1.05, 0, .43, .6, .27, tint);
    builder.ellipsoid(0, 1.52, 0, .18, .21, .18, 0xc69c87);
    const source = builder.mesh('Pedestrian body source', material);
    const pool = new THREE.InstancedMesh(source.geometry, material, 6);
    pool.name = 'Waterfront pedestrian bodies';
    pool.userData.dynamic = true;
    pool.frustumCulled = false;
    pool.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    group.add(pool);
    bodyPools.push(pool);
  }
  const limb = new CityMesh();
  limb.box(0, -.3, 0, .16, .65, .18, 0x4e4a64);
  const legSource = limb.mesh('Pedestrian leg source', material);
  const legPool = new THREE.InstancedMesh(legSource.geometry, material, 48);
  legPool.name = 'Waterfront pedestrian legs';
  legPool.userData.dynamic = true;
  legPool.frustumCulled = false;
  legPool.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  group.add(legPool);
  const legMatrix = new THREE.Matrix4();
  function person(index: number) {
    const model = new THREE.Group();
    model.name = 'Waterfront pedestrian route';
    const legs = [-1, 1].map(side => {
      const leg = new THREE.Object3D();
      leg.position.set(side * .13, .78, 0);
      return leg;
    });
    people.push({ model, legs, index });
    return { model, legs };
  }
  for (let index = 0; index < 24; index++) {
    const { model, legs } = person(index);
    const center = [-174, -73, 166, 305][Math.floor(index / 6)];
    actors.push({ group: model, update(time) {
      const local = modulo(time + index * 11, 100);
      const walking = local < 80;
      const travel = Math.min(local, 80) / 80;
      const x = center - 12 + (travel < .5 ? travel * 48 : (1 - travel) * 48);
      model.position.set(x, CITY_FLOOR + .12, cityShore(x) - 3 + (index % 3 - 1) * .55);
      model.rotation.y = travel < .5 ? Math.PI / 2 : -Math.PI / 2;
      legs[0].rotation.x = walking ? Math.sin(time * 4.5 + index) * .45 : 0;
      legs[1].rotation.x = -legs[0].rotation.x;
    } });
  }

  function boat(kind: 'ferry' | 'yacht' | 'sail' | 'cargo' | 'kayak') {
    const mesh = new CityMesh();
    const length = kind === 'ferry' ? 9 : kind === 'cargo' ? 24 : kind === 'kayak' ? 2.3 : 4;
    const width = kind === 'cargo' ? 4 : kind === 'ferry' ? 2.2 : kind === 'kayak' ? .45 : 1.15;
    mesh.ellipsoid(0, 0, 0, length, kind === 'cargo' ? 1.2 : .4, width, kind === 'kayak' ? 0xe0b16f : 0xb8a7b2);
    if (kind === 'kayak') {
      mesh.ellipsoid(0, .22, 0, .75, .17, .32, 0x44485c);
      mesh.box(-.2, .65, 0, .55, .7, .45, 0xc27f72);
      mesh.ellipsoid(-.2, 1.18, 0, .2, .23, .2, 0xc99e82);
    } else {
      mesh.box(-length * .12, .65, 0, length * 1.55, .25, width * 1.8, 0xd7c8c1);
      mesh.box(-length * .2, 1.5, 0, length, 1.45, width * 1.45, 0x576f85);
      mesh.box(-length * .2, 2.3, 0, length * 1.1, .2, width * 1.6, 0xd8cdc4);
      for (const side of [-1, 1]) for (let x = -length * .65; x < length * .35; x += 1.1) {
        mesh.box(x, 1.55, side * width * .74, .62, .65, .045, 0xd2a66f);
      }
      if (kind === 'ferry') {
        mesh.box(-2, 3, 0, 8, 1.3, 2.7, 0x607c8e);
        mesh.box(-2, 3.75, 0, 9, .22, 3.2, 0xe1cfbd);
        for (const z of [-1.4, 1.4]) for (let x = -5; x <= 1; x += 1.2) mesh.box(x, 3, z, .7, .7, .05, 0xe0b67a);
        mesh.cylinder(-4, 4.3, 0, .35, 1, 0x8b6877);
      }
      if (kind === 'cargo') {
        for (let x = -9; x < 15; x += 5) for (const z of [-1.8, 1.8]) mesh.box(x, 2, z, 4.7, 2.2, 3, x % 3 ? 0x8c7377 : 0x697f87);
        mesh.box(-15, 3.1, 0, 5, 4.7, 5.2, 0xc0a89f);
      }
      if (kind === 'sail') {
        mesh.cylinder(-.6, 4.8, 0, .055, 9, 0xc7b8b7);
        const sail = new THREE.BufferGeometry();
        sail.setAttribute('position', new THREE.Float32BufferAttribute([-.6, 8.9, 0, -.6, 1.5, 0, 3.4, 1.5, .1, -.6, 8.9, 0, 3.4, 1.5, .1, -.6, 1.5, 0], 3));
        sail.computeVertexNormals();
        mesh.add(sail, 0xd6c5c0);
      }
    }
    const model = finish(mesh, 'Harbour ' + kind);
    const wake = new THREE.Mesh(new THREE.PlaneGeometry(length * 3, width * 3), new THREE.ShaderMaterial({
      transparent: true, depthWrite: false,
      vertexShader: 'varying vec2 wakeUv; void main(){wakeUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader: `varying vec2 wakeUv; void main(){
        float edge=exp(-pow((abs(wakeUv.y-.5)-mix(.44,.06,wakeUv.x))*22.,2.));
        float fade=smoothstep(0.,.3,wakeUv.x)*(1.-smoothstep(.8,1.,wakeUv.x));
        gl_FragColor=vec4(.8,.67,.7,edge*fade*.14);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
    }));
    wake.geometry.rotateX(-Math.PI / 2);
    wake.position.set(-length * 2.2, -.22, 0);
    wake.userData.dynamic = true;
    model.add(wake);
    return { model, wake };
  }

  const ferry = boat('ferry');
  actors.push({ group: ferry.model, update(time) {
    const state = ferrySchedule(time);
    // A double-ended ferry reverses propulsion at the berth, without spinning through the pier.
    follow(ferry.model, FERRY_ROUTE, state.progress);
    ferry.wake.position.x = (state.returning ? 1 : -1) * 19.8;
    ferry.wake.rotation.y = state.returning ? Math.PI : 0;
    ferry.model.position.y += Math.sin(time * .8) * .025;
    ferry.wake.visible = state.moving;
  } });

  for (let index = 0; index < 3; index++) {
    const { model, wake } = boat(index === 2 ? 'sail' : 'yacht');
    const route = new THREE.CatmullRomCurve3([
      point(177, -11.7, -237), point(203, -11.7, -237),
      point(207, -11.7, -241), point(179, -11.7, -241),
    ], true);
    actors.push({ group: model, update(time) {
      follow(model, route, modulo(time / 240 + index / 3, 1));
      model.rotation.z += Math.sin(time * .6 + index) * .025;
      wake.scale.x = .6;
    } });
  }
  for (let index = 0; index < 2; index++) {
    const { model, wake } = boat('kayak');
    const paddleModel = new CityMesh();
    paddleModel.box(0, 0, 0, .06, .06, 2.6, 0xb99f89);
    for (const z of [-1.2, 1.2]) paddleModel.ellipsoid(0, 0, z, .22, .045, .4, 0xe0bb82);
    const paddle = paddleModel.mesh('Kayak paddle', material, true);
    paddle.position.set(.25, .7, 0);
    model.add(paddle);
    const route = new THREE.EllipseCurve(-88, -64, 13, 5, 0, Math.PI * 2, false, 0);
    actors.push({ group: model, update(time) {
      const progress = modulo(time / 175 + index * .5, 1);
      const position = route.getPoint(progress);
      const heading = route.getTangent(progress);
      model.position.set(position.x, -11.7 + Math.sin(time * 2) * .025, position.y);
      model.rotation.y = -Math.atan2(heading.y, heading.x);
      paddle.rotation.x = Math.sin(time * 2.1 + index) * .65;
      paddle.rotation.y = Math.cos(time * 2.1 + index) * .4;
      wake.scale.x = .4 + .1 * Math.sin(time * 2.1);
    } });
  }
  const cargo = boat('cargo');
  actors.push({ group: cargo.model, update(time) {
    const angle = modulo(time / 650, 1) * Math.PI * 2;
    cargo.model.position.set(-365 - Math.cos(angle) * 70, SEA_LEVEL + .6, -225 + Math.sin(angle) * 17);
    cargo.model.rotation.y = -Math.atan2(Math.cos(angle) * 17, Math.sin(angle) * 70);
  } });

  return {
    group,
    update(time: number) {
      actors.forEach(actor => actor.update(time));
      for (const person of people) {
        person.model.updateMatrix();
        bodyPools[person.index % 4].setMatrixAt(Math.floor(person.index / 4), person.model.matrix);
        person.legs.forEach((leg, index) => {
          leg.updateMatrix();
          legMatrix.multiplyMatrices(person.model.matrix, leg.matrix);
          legPool.setMatrixAt(person.index * 2 + index, legMatrix);
        });
      }
      bodyPools.forEach(pool => { pool.instanceMatrix.needsUpdate = true; });
      legPool.instanceMatrix.needsUpdate = true;
    },
    ferryPosition: ferry.model.position,
    ferryDeparting: (time: number) => ferrySchedule(time).departure,
  };
}
