import * as THREE from 'three';
import { cityEventSchedule } from './sunset-city-layout.ts';
import { CityMesh, cityMaterial } from './sunset-city-mesh.ts';

/** Frequent scheduled flights complement the persistent balloons and sightseeing airship. */
export function createCityAir(parent: THREE.Group) {
  const group = new THREE.Group();
  group.name = 'Sunset city · gulls and air traffic';
  parent.add(group);
  const material = cityMaterial();
  const helicopterShape = new CityMesh();
  helicopterShape.ellipsoid(0, 0, 0, 2.1, .95, .85, 0xadb4c3);
  helicopterShape.ellipsoid(1.1, .15, 0, 1.1, .65, .78, 0x4c667e);
  helicopterShape.beam(new THREE.Vector3(-1.4, .15, 0), new THREE.Vector3(-6, .75, 0), .35, 0xaaa7ba);
  helicopterShape.box(-5.6, 1.2, 0, .6, 1.7, .1, 0xb6a2b1);
  for (const z of [-.8, .8]) {
    helicopterShape.box(0, -1.05, z, 3.4, .1, .1, 0x665f76);
    helicopterShape.box(0, -.7, z, .13, .7, .13, 0x665f76);
  }
  const helicopter = new THREE.Group();
  helicopter.name = 'Harbour helicopter';
  helicopter.add(helicopterShape.mesh('Helicopter body', material, true));
  const rotorShape = new CityMesh();
  rotorShape.box(0, 0, 0, 8, .045, .18, 0x6b657a);
  rotorShape.box(0, 0, 0, .18, .045, 8, 0x6b657a);
  const rotor = rotorShape.mesh('Helicopter rotor', material, true);
  rotor.position.y = 1.2;
  helicopter.add(rotor);
  group.add(helicopter);

  const aircraftShape = new CityMesh();
  aircraftShape.ellipsoid(0, 0, 0, 7, .65, .65, 0xb8b1c4);
  aircraftShape.box(-1, -.1, 0, 2.3, .15, 14, 0xb3a9be);
  aircraftShape.box(-5, .25, 0, 1.5, .1, 4.4, 0x9c90aa);
  aircraftShape.box(-5.4, 1, 0, 1.8, 2, .12, 0x89768e);
  for (const z of [-3, 3]) aircraftShape.ellipsoid(.4, -.7, z, 1.3, .4, .4, 0x9d94a9);
  const aircraft = aircraftShape.mesh('Distant airliner', material, true);
  aircraft.scale.setScalar(1.7);
  group.add(aircraft);

  const birds: { body: THREE.Group; wings: THREE.Mesh[] }[] = [];
  const wingGeometry = new THREE.BufferGeometry();
  wingGeometry.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, 0, -.15, 0, 1.2, .3, 0, .55, 0, 0, 0, .3, 0, .55, -.15, 0, 1.2], 3));
  wingGeometry.computeVertexNormals();
  for (let index = 0; index < 9; index++) {
    const builder = new CityMesh();
    builder.ellipsoid(0, 0, 0, .4, .12, .15, 0xd0c4c7);
    const body = new THREE.Group();
    body.add(builder.mesh('Gull body', material, true));
    const wings: THREE.Mesh[] = [];
    for (const side of [-1, 1]) {
      const wing = new CityMesh();
      wing.add(wingGeometry.clone().scale(1, 1, side), 0xb4aab9);
      const mesh = wing.mesh('Gull wing', material, true);
      body.add(mesh);
      wings.push(mesh);
    }
    group.add(body);
    birds.push({ body, wings });
  }
  wingGeometry.dispose();

  return {
    helicopterPosition: helicopter.position,
    helicopterVisible: () => helicopter.visible,
    update(time: number) {
      const events = cityEventSchedule(time);
      const flight = events.helicopter.progress;
      helicopter.visible = events.helicopter.visible;
      helicopter.position.set(520 - flight * 1040, 34 + Math.sin(flight * Math.PI) * 8, -370);
      helicopter.rotation.y = Math.PI;
      rotor.rotation.y = time * 38;
      const jet = events.aircraft.progress;
      aircraft.visible = events.aircraft.visible;
      aircraft.position.set(-1150 + jet * 2300, 150, -850);
      aircraft.rotation.z = -.03;
      birds.forEach(({ body, wings }, index) => {
        const angle = time * .027 + index * .13;
        body.position.set(-55 + Math.cos(angle) * 29 + index * 1.8, 1 + Math.sin(angle * 2) * 2 + index * .3, -115 + Math.sin(angle) * 19);
        body.rotation.y = -Math.atan2(Math.cos(angle) * 19, -Math.sin(angle) * 29);
        body.rotation.x = Math.sin(angle) * .12;
        const flap = Math.sin(time * 4.4 + index) * .38 * Math.max(0, Math.sin(time * .35 + index));
        wings[0].rotation.x = flap;
        wings[1].rotation.x = -flap;
      });
    },
  };
}
