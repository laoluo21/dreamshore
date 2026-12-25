import { ISLAND_DOCK } from './sunset-dock-layout.ts';
import { CITY_WALK_FLOOR, ARRIVAL_PIER } from './sunset-city-navigation.ts';
import { cityShore } from './sunset-city-layout.ts';
import { TRAM_STOPS } from './sunset-tram.ts';

export type TransitKind = 'ferry' | 'tram';
export const TRANSIT_STOPS = [
  { kind: 'ferry' as const, dock: 0, ...ISLAND_DOCK, name: '近岛码头' },
  { kind: 'ferry' as const, dock: 1, ...ARRIVAL_PIER, name: '暮湾码头' },
  ...TRAM_STOPS.map((s, dock) => ({ kind: 'tram' as const, dock, ...s, z: cityShore(s.x) - 14.6, floor: CITY_WALK_FLOOR + .24 })),
];

/** The same timetable drives optional waiting and visible arrival information. */
export function nextTransitArrival(kind: TransitKind, dock: number, time: number) {
  const cycle = kind === 'ferry' ? 244 : 336;
  const dwell = kind === 'ferry' ? 28 : 16;
  const offsets = kind === 'ferry' ? [dock * 122] : [0, 1, 2, 3, 2, 1].flatMap((value, i) => value === dock ? [i * 56] : []);
  let arrival = Infinity;
  for (const offset of offsets) {
    const start = Math.floor((time - offset) / cycle) * cycle + offset;
    if (time - start < dwell) return time;
    arrival = Math.min(arrival, start + cycle);
  }
  return arrival;
}
