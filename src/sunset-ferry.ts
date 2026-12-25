import * as THREE from 'three';
import { CityMesh, cityMaterial } from './sunset-city-mesh.ts';
import { cityShore } from './sunset-city-layout.ts';
import { ISLAND_DOCK } from './sunset-dock-layout.ts';

export const PLAYER_FERRY_DOCKS = [
  new THREE.Vector3(6.5, ISLAND_DOCK.floor, ISLAND_DOCK.z),
  new THREE.Vector3(-90, ISLAND_DOCK.floor, cityShore(-73) + 18),
];
export const PLAYER_FERRY_ROUTE = new THREE.CatmullRomCurve3([
  PLAYER_FERRY_DOCKS[0],
  new THREE.Vector3(6.5, -17.1, -58),
  new THREE.Vector3(4, -17.1, -139),
  new THREE.Vector3(4, -17.1, -185),
  new THREE.Vector3(-12, -17.1, -218),
  new THREE.Vector3(-43, -17.1, -230),
  new THREE.Vector3(-77, -17.1, -238),
  new THREE.Vector3(-90, -17.1, -259),
  new THREE.Vector3(-90, -17.1, -275),
  PLAYER_FERRY_DOCKS[1],
], false, 'centripetal');
const DWELL = 28, CROSSING = 94, LEG = DWELL + CROSSING;

export function passengerFerryState(time: number) {
  const phase = ((time % (LEG * 2)) + LEG * 2) % (LEG * 2);
  const returning = phase >= LEG;
  const legTime = phase % LEG;
  const docked = legTime < DWELL;
  const t = THREE.MathUtils.clamp((legTime - DWELL) / CROSSING, 0, 1);
  const eased = t * t * (3 - 2 * t);
  return { docked, dock: returning ? 1 : 0, returning, progress: returning ? 1 - eased : eased, remaining: docked ? DWELL - legTime : LEG - legTime };
}

/** World-space ferry. Riders are carried by its transform, including curved-route rotation. */
export function createPassengerFerry(scene: THREE.Scene) {
  const root = new THREE.Group(); root.name = 'Sunset island · passenger ferry'; scene.add(root);
  const hull = new CityMesh(), lights = new CityMesh();
  hull.box(0, -.5, 0, 6, 1, 12, 0x8e99a9);
  hull.box(0, -.08, 0, 5.8, .16, 11.5, 0xb49a88);
  for (const z of [-5.6, 5.6]) {
    hull.box(0, .6, z, 5.8, 1.2, .15, 0xd1bcab);
    hull.box(0, 1.3, z, 5.8, .08, .08, 0x797487);
    hull.box(0, 2, z * .45, 4.8, .15, .15, 0xcab9b1);
  }
  // Sheltered central cabin with open side doors and unobstructed central aisle.
  for (const x of [-2.6, 2.6]) for (const z of [-3, 3]) hull.box(x, 1.6, z, .12, 3.2, .12, 0xccbcb5);
  hull.box(0, 3.2, 0, 5.6, .18, 6.5, 0xc7bab7);
  for (const x of [-1.85, 1.85]) for (const z of [-2.1, 2.1]) {
    hull.box(x, .5, z, 1.1, .18, 1.3, 0x747d96);
    hull.box(x, .25, z, .12, .5, .9, 0x5b5b6e);
    hull.box(x, 1, z + .55, 1.1, .85, .12, 0x747d96);
  }
  for (const x of [-2.85, 2.85]) for (const z of [-4.5, 4.5]) hull.box(x, .65, z, .08, 1.3, 1.8, 0x9e94a3);
  lights.box(0, 3.08, 0, .3, .05, 4.5, 0xe5bb86);
  lights.box(-2.85, 1.2, -5, .18, .2, .2, 0xdf795b);
  lights.box(2.85, 1.2, -5, .18, .2, .2, 0x8cbaa2);
  root.add(hull.mesh('Passenger ferry · hull, deck and cabin', cityMaterial(), true));
  root.add(lights.mesh('Passenger ferry · cabin lights', cityMaterial(true), true));
  const glass = new THREE.MeshStandardMaterial({ color: 0x98b6c7, transparent: true, opacity: .2, roughness: .18, depthWrite: false });
  glass.userData.preserveShading = true;
  for (const x of [-2.6, 2.6]) for (const z of [-2.15, 2.15]) {
    const pane = new THREE.Mesh(new THREE.BoxGeometry(.04, 2.4, 1.5), glass);
    pane.position.set(x, 1.7, z); pane.userData.dynamic = true; root.add(pane);
  }
  const gangway = new THREE.Mesh(new THREE.BoxGeometry(1.3, .12, 1.8), new THREE.MeshStandardMaterial({ color: 0xb8a49c }));
  gangway.position.set(-3.25, -.04, 0); gangway.userData.dynamic = true; root.add(gangway);
  const local = new THREE.Vector3();
  const heading = new THREE.Vector3();
  let current = passengerFerryState(0);
  function update(time: number) {
    current = passengerFerryState(time);
    PLAYER_FERRY_ROUTE.getPointAt(current.progress, root.position);
    PLAYER_FERRY_ROUTE.getTangentAt(THREE.MathUtils.clamp(current.progress, .0001, .9999), heading);
    // Both berths keep their boarding side to the west, including the return journey.
    root.rotation.y = Math.atan2(-heading.x, -heading.z);
    if (current.docked) root.rotation.y = 0;
    gangway.visible = current.docked;
    root.updateMatrixWorld(true);
  }
  update(0);
  return {
    root, update, state: () => current,
    canWalk(worldX: number, worldZ: number) {
      local.set(worldX, ISLAND_DOCK.floor, worldZ); root.worldToLocal(local);
      if (Math.abs(local.x) > 2.45 || Math.abs(local.z) > 5.1) return false;
      return !(Math.abs(local.x) > 1.05 && Math.abs(Math.abs(local.z) - 2.1) < .9);
    },
    boardingPoint() { return root.localToWorld(new THREE.Vector3(-1.9, 0, 0)); },
    shorePoint() { return PLAYER_FERRY_DOCKS[current.dock].clone().add(new THREE.Vector3(-6.5, 0, 0)); },
  };
}
