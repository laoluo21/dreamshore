import * as THREE from 'three';
import { CITY_FLOOR, cityShore } from './sunset-city-layout.ts';

export const MAINLAND = { minX: -8000, maxX: 8000, back: -3600 };
export const CITY_INLETS = [
  { name: 'Old harbour', minX: -570, maxX: -490, back: -452 },
  { name: 'East canal', minX: 534, maxX: 558, back: -467 },
] as const;
export const CANAL_CROSSINGS = [-346, -391, -439];
export const EAST_HILL = { minX: 418, maxX: 634, front: -480, back: -636, height: 27 };

/** Shore vertices include both sides of each inlet mouth, so the sea stays connected. */
export function mainlandOutline() {
  const xs = new Set<number>([MAINLAND.minX, MAINLAND.maxX]);
  for (let x = MAINLAND.minX; x <= MAINLAND.maxX; x += 20) xs.add(x);
  CITY_INLETS.forEach(inlet => { xs.add(inlet.minX); xs.add(inlet.maxX); });
  const points: THREE.Vector2[] = [];
  for (const x of [...xs].sort((a, b) => a - b)) {
    const inlet = CITY_INLETS.find(area => x >= area.minX && x <= area.maxX);
    if (inlet?.minX === x) points.push(new THREE.Vector2(x, cityShore(x)));
    points.push(new THREE.Vector2(x, inlet ? inlet.back : cityShore(x)));
    if (inlet?.maxX === x) points.push(new THREE.Vector2(x, cityShore(x)));
  }
  return [new THREE.Vector2(MAINLAND.minX, MAINLAND.back), new THREE.Vector2(MAINLAND.maxX, MAINLAND.back), ...points.reverse()];
}

export function hillHeight(x: number, z: number) {
  const side = Math.min((x - EAST_HILL.minX) / 38, (EAST_HILL.maxX - x) / 38, 1);
  const rise = THREE.MathUtils.clamp((EAST_HILL.front - z) / 120, 0, 1);
  return CITY_FLOOR + Math.max(0, side) * rise * EAST_HILL.height;
}

/** Reject whole footprints at water edges and reserve the hill for elevated buildings. */
export function cityFootprintAvailable(x: number, z: number, width: number, depth: number) {
  if (CITY_INLETS.some(area => x + width / 2 > area.minX - 4 && x - width / 2 < area.maxX + 4 && z + depth / 2 > area.back - 4)) return false;
  return !(x + width / 2 > EAST_HILL.minX && x - width / 2 < EAST_HILL.maxX && z + depth / 2 > EAST_HILL.back && z - depth / 2 < EAST_HILL.front);
}
