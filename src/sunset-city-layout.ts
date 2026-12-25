import * as THREE from 'three';

export const CITY_FLOOR = -10.95;
export const SEA_LEVEL = -12;
export const cityShore = (x: number) => -281 + 23 * Math.sin(x * .009) + 8 * Math.sin(x * .028);
export const avenuePoint = (x: number, lane = 0) => new THREE.Vector3(x, CITY_FLOOR + .2, cityShore(x) - 11 + lane);

export const CITY_BLOCKS = [
  { x: -217, width: 30, height: 22, kind: 'brick' },
  { x: -172, width: 29, height: 28, kind: 'brick' },
  { x: -123, width: 25, height: 19, kind: 'brick' },
  { x: 25, width: 20, height: 33, kind: 'office' },
  { x: 69, width: 24, height: 48, kind: 'office' },
  { x: 123, width: 23, height: 36, kind: 'office' },
  { x: 173, width: 26, height: 32, kind: 'home' },
  { x: 220, width: 27, height: 25, kind: 'home' },
] as const;

// Approaches curve back onto the mainland. The main span crosses the eastern side bay.
export const BRIDGE_CURVE = new THREE.CatmullRomCurve3([
  new THREE.Vector3(201.5, CITY_FLOOR + .2, -315),
  new THREE.Vector3(201.5, -6, -280),
  new THREE.Vector3(240, -1, -260),
  new THREE.Vector3(275, 4, -252),
  new THREE.Vector3(355, 4, -252),
  new THREE.Vector3(415, 0, -265),
  new THREE.Vector3(470, CITY_FLOOR + .2, -325),
]);

export const FERRY_TERMINALS = [-73, 305];
export const FERRY_DOCKS = [
  new THREE.Vector3(-61, SEA_LEVEL + .3, cityShore(-73) + 20),
  new THREE.Vector3(317, SEA_LEVEL + .3, cityShore(305) + 20),
];

// The route passes behind the island belt and underneath the eastern bridge's high span.
export const FERRY_ROUTE = new THREE.CatmullRomCurve3([
  FERRY_DOCKS[0],
  new THREE.Vector3(-25, -11.7, -269),
  new THREE.Vector3(18, -11.7, -264),
  new THREE.Vector3(24, -11.7, -227),
  new THREE.Vector3(74, -11.7, -236),
  new THREE.Vector3(110, -11.7, -250),
  new THREE.Vector3(165, -11.7, -250),
  new THREE.Vector3(225, -11.7, -250),
  new THREE.Vector3(278, -11.7, -252),
  FERRY_DOCKS[1],
], false, 'centripetal');

/** Smooth departure and arrival, plus a dwell at each terminal. */
export function ferrySchedule(time: number) {
  const local = ((time % 360) + 360) % 360;
  const returning = local >= 180;
  const leg = local % 180;
  const moving = leg >= 24;
  const progress = THREE.MathUtils.clamp((leg - 24) / 156, 0, 1);
  const eased = progress * progress * (3 - 2 * progress);
  return { progress: returning ? 1 - eased : eased, returning, moving, departure: leg >= 24 && leg < 26 };
}

/** Flights recur frequently on separate altitude lanes; craft remain off-screen when looping. */
export function cityEventSchedule(time:number){
  const heli=((time%100)+100)%100,jet=((time+25)%85+85)%85;
  return {helicopter:{visible:heli<82,progress:heli/82},aircraft:{visible:jet<74,progress:jet/74}};
}
