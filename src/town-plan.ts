import * as THREE from 'three';

/**
 * Spatial plan & collision / elevation single source of truth for
 * Room 14 · 千禧十字镇 (MILLENNIUM CROSSING · 2002).
 *
 * Coordinate orientation:
 *  - Player enters at (0, 1.7, 4.6) facing -Z (north).
 *  - Return door sits at (0, 6.08) inside the south gateway portico.
 *  - Railway level crossing runs East-West at z = -8.5 (tracks z = -9.5 and -7.5).
 *  - Century Roundabout Plaza is centered at (0, -36), outer curb radius 14.8, fountain island radius 7.6.
 *  - North Avenue leads to Century Department Store & walkable 3-story Clock Tower Terrace (z = -56..-76).
 *  - West Avenue (x = -16..-62, z = -36) is the Arched Commercial Arcade Street (迎宾商业街),
 *    housing the walkable Corner Store (清凉一夏小卖部) and Cybercafe/VCD Shop (极速时空音像网吧).
 *  - East Avenue (x = +16..+62, z = -36) houses Red Star Cinema (红星电影院) on the north
 *    and Breeze Corner Park & Reflecting Lotus Pond (清风街角公园) on the south.
 */

export const TOWN_BOUNDS = { minX: -66, maxX: 66, minZ: -84, maxZ: 6.2 } as const;

export const WATER_Y = 0.24;
export const RAIL_Z = -8.5;
export const ROUNDABOUT = { x: 0, z: -36, islandR: 7.55, roadOuterR: 15.2 } as const;

/** Period of the express train passing the level crossing (seconds). */
export const TRAIN_CYCLE = 44;

export interface CrossingState {
  /** Normalized gate closure: 0 = open, 1 = fully lowered. */
  gate: number;
  /** Flashing warning red lamps active. */
  warning: boolean;
  /** Bell ringing active. */
  bell: boolean;
  /** Train center X in world metres (-260..+260), or null when away. */
  trainX: number | null;
  /** Train direction: +1 moving East. */
  speed: number;
  /** Phase time inside [0, TRAIN_CYCLE). */
  phase: number;
}

/** Deterministic railway crossing timetable with smooth gate & train motion. */
export function crossingStateAt(time: number, offset = 0): CrossingState {
  const phase = (((time + offset) % TRAIN_CYCLE) + TRAIN_CYCLE) % TRAIN_CYCLE;
  // 0..22: open; 22..25: bell + gate lowering; 25..36.5: train crosses; 36.5..39.5: gate rises; 39.5..44: open
  let gate = 0;
  let warning = false;
  let bell = false;
  let trainX: number | null = null;
  const speed = 28; // m/s (~100 km/h express glide, takes ~11.5s to clear)
  if (phase >= 21.5 && phase < 39.2) {
    warning = true;
    if (phase < 24.8) {
      gate = THREE.MathUtils.smoothstep(phase, 22.0, 24.6);
      bell = true;
    } else if (phase < 36.6) {
      gate = 1;
      bell = phase < 26.5;
    } else {
      gate = 1 - THREE.MathUtils.smoothstep(phase, 36.6, 39.0);
    }
  }
  if (phase >= 24.4 && phase <= 37.2) {
    // Center of 95m-long train travels from x=-185 to x=+185
    const t = phase - 24.4;
    trainX = -182 + t * speed;
  }
  return { gate, warning, bell, trainX, speed, phase };
}

/** Walkable interior & exterior box definitions (x0 < x1, z0 < z1). */
export interface RectZone {
  x0: number;
  x1: number;
  z0: number;
  z1: number;
}

export const STORE_ZONE: RectZone = { x0: -20.5, x1: -11.5, z0: -23.0, z1: -14.2 };
export const CYBER_ZONE: RectZone = { x0: -41.5, x1: -24.5, z0: -28.0, z1: -17.5 };
export const CINEMA_LOBBY: RectZone = { x0: 25.0, x1: 41.0, z0: -51.5, z1: -44.2 };
export const PARK_POND: RectZone = { x0: 22.0, x1: 49.0, z0: -23.0, z1: -8.5 };
export const PAVILION_DECK: RectZone = { x0: 36.5, x1: 44.5, z0: -19.5, z1: -11.5 };

/**
 * Multi-story Clock Tower & Century Department Store rooftop elevation coordinates.
 * Ground entrance to staircase sits at East Wing: x in [11.2, 14.6], z = -55.2.
 *
 * Flight 1 (Ground -> 2nd Floor Terrace, y = 0.14 -> 4.20):
 *   x in [11.4, 14.2], z goes from -55.5 (y=0.14) to -67.5 (y=4.20) -> slope 0.338 (gentle walkable ramp/steps)
 * 2nd Floor Landing & Balcony (y = 4.20):
 *   x in [7.2, 18.2], z in [-72.5, -67.5]  AND  front balcony x in [-12.5, 11.4], z in [-59.2, -55.5]
 *   plus connecting gallery x in [7.2, 11.4], z in [-67.5, -59.2]
 * Flight 2 (2nd Floor -> 3rd Floor Clock Tower Rooftop, y = 4.20 -> 8.40):
 *   x in [14.8, 17.6], z goes from -67.5 (y=4.20) to -55.5 (y=8.40)
 * 3rd Floor Clock Tower Roof Terrace (y = 8.40):
 *   Main terrace: x in [-13.2, 17.8], z in [-73.5, -54.8] (with central clock tower core cutout x in [-4.5, 4.5], z in [-73.5, -64.5])
 */
export const LEVEL2_Y = 4.2;
export const LEVEL3_Y = 8.4;

function inRect(x: number, z: number, r: RectZone, pad = 0): boolean {
  return x >= r.x0 - pad && x <= r.x1 + pad && z >= r.z0 - pad && z <= r.z1 + pad;
}

/**
 * Continuous height query supporting multi-story staircases, raised sidewalks,
 * cinema steps, park zigzag bridge, and the 3-level Clock Tower rooftop.
 */
export function townGroundAt(x: number, z: number, previousFloor = 0): number {
  const candidates: number[] = [];

  // 1) Base ground / sidewalks / park / interiors
  // Inside Flight 1 & Flight 2 footprints, the staircase itself is the surface (no hidden sub-floor).
  const inFlight1 = x >= 11.1 && x <= 14.4 && z >= -67.8 && z <= -57.0;
  const inFlight2 = x >= 14.6 && x <= 17.9 && z >= -67.8 && z <= -57.0;

  let baseY = 0;
  // Roundabout road & main avenues are y = 0; sidewalks & arcades gently step up to 0.14
  const distRoundabout = Math.hypot(x - ROUNDABOUT.x, z - ROUNDABOUT.z);
  const onMainRoad =
    distRoundabout < ROUNDABOUT.roadOuterR ||
    (Math.abs(x) < 6.4 && z > -55.5 && z < 6.5) ||
    (Math.abs(z - ROUNDABOUT.z) < 5.6 && Math.abs(x) < 64);

  if (!onMainRoad) baseY = 0.14;
  // Smooth curb bevel transition along road edges (0.8m wide) so walking on/off sidewalks is effortless
  if (Math.abs(x) >= 5.8 && Math.abs(x) <= 6.8 && z > -55.5 && z < 6.5 && distRoundabout >= ROUNDABOUT.roadOuterR) {
    baseY = 0.14 * THREE.MathUtils.smoothstep(Math.abs(x), 5.8, 6.8);
  }
  if (Math.abs(z - ROUNDABOUT.z) >= 5.0 && Math.abs(z - ROUNDABOUT.z) <= 6.0 && Math.abs(x) < 64 && distRoundabout >= ROUNDABOUT.roadOuterR) {
    baseY = Math.max(baseY, 0.14 * THREE.MathUtils.smoothstep(Math.abs(z - ROUNDABOUT.z), 5.0, 6.0));
  }

  // Interior floor levels
  if (inRect(x, z, STORE_ZONE, 0.4)) baseY = 0.16;
  if (inRect(x, z, CYBER_ZONE, 0.4)) baseY = 0.16;

  // Cinema front steps (z = -43.0..-45.0) & raised lobby
  if (x >= 24.5 && x <= 41.5 && z <= -42.5 && z >= -52.0) {
    baseY = 0.14 + 0.42 * THREE.MathUtils.smoothstep(-z, 42.6, 44.6);
  }

  // Park pond zigzag bridge & pavilion deck (y = 0.56 above water WATER_Y=0.24)
  if (inRect(x, z, PAVILION_DECK, 0.35)) {
    baseY = 0.58;
  } else if (x >= 20.0 && x <= 37.2 && z >= -19.0 && z <= -12.8) {
    const rise = THREE.MathUtils.smoothstep(x, 20.2, 22.8);
    const eastRise = x > 35.5 ? 1 : rise;
    baseY = 0.14 + 0.44 * eastRise;
  } else if (x >= 44.0 && x <= 51.5 && z >= -17.2 && z <= -13.6) {
    const drop = 1 - THREE.MathUtils.smoothstep(x, 48.2, 50.8);
    baseY = 0.14 + 0.44 * drop;
  }

  if (!inFlight1 && !inFlight2) {
    candidates.push(baseY);
  }

  // 2) Clock Tower Flight 1 (Ground -> Level 2): x in [11.1, 14.4], z in [-67.8, -57.0]
  if (inFlight1) {
    const t = THREE.MathUtils.clamp((-z - 57.2) / (67.4 - 57.2), 0, 1);
    candidates.push(0.14 + (LEVEL2_Y - 0.14) * t);
  }

  // 3) Level 2 Landing & Viewing Balcony: y = 4.20
  const onLevel2EastLanding = x >= 11.0 && x <= 18.0 && z >= -72.8 && z <= -67.1;
  const onLevel2Link = x >= 6.8 && x <= 11.4 && z >= -72.8 && z <= -55.2;
  const onLevel2FrontBalcony = x >= -13.0 && x <= 11.4 && z >= -59.5 && z <= -55.2;
  if (onLevel2EastLanding || onLevel2Link || onLevel2FrontBalcony) {
    candidates.push(LEVEL2_Y);
  }

  // 4) Clock Tower Flight 2 (Level 2 -> Level 3): x in [14.6, 17.9], z in [-67.8, -57.0]
  if (inFlight2) {
    const t = THREE.MathUtils.clamp((z - -67.4) / (-57.2 - -67.4), 0, 1);
    candidates.push(LEVEL2_Y + (LEVEL3_Y - LEVEL2_Y) * t);
  }

  // 5) Level 3 Clock Tower Roof Terrace (wide south promenade z=-57.4..-54.8 + main roof): y = 8.40
  const onLevel3SouthPromenade = x >= -13.4 && x <= 18.0 && z >= -57.5 && z <= -54.8;
  const onLevel3MainRoof = x >= -13.4 && x <= 11.2 && z >= -73.6 && z <= -54.8;
  const onLevel3NorthLanding = x >= 10.8 && x <= 18.0 && z >= -73.6 && z <= -67.6;
  if (onLevel3SouthPromenade || onLevel3MainRoof || onLevel3NorthLanding) {
    candidates.push(LEVEL3_Y);
  }

  // Choose the candidate closest to previousFloor within comfortable climbing threshold,
  // preferring slightly higher when stepping onto stairs from ground/landing (same logic as sunset-island).
  let best = candidates[0];
  let bestDelta = Math.abs(best - previousFloor);
  for (let i = 1; i < candidates.length; i++) {
    const c = candidates[i];
    const d = Math.abs(c - previousFloor);
    if (d < 0.65 && (bestDelta >= 0.65 || d < bestDelta - 0.02 || (Math.abs(d - bestDelta) <= 0.02 && c > best))) {
      best = c;
      bestDelta = d;
    }
  }
  return best;
}

/** Static solid building footprints (ground level only, y < 3.6). */
export const GROUND_BLOCKS: readonly (RectZone & { name: string })[] = [
  // Century Department Store ground interior core (stairwell on x=11.2..17.9 stays open)
  { name: '世纪商厦主体', x0: -13.6, x1: 11.0, z0: -74.0, z1: -56.0 },
  // North Avenue West flank: Post Office & Bookshop
  { name: '新华书店与邮政', x0: -28.0, x1: -15.5, z0: -74.0, z1: -56.0 },
  // North Avenue East flank: Optics & Bank
  { name: '光明眼镜与储蓄所', x0: 20.0, x1: 35.0, z0: -74.0, z1: -56.0 },

  // West Arcade North side shops (arcade colonnade z = -42.5..-45.8 is open shaded walkway!)
  { name: '西街北排骑楼商铺', x0: -60.0, x1: -18.5, z0: -55.0, z1: -45.6 },
  // West Arcade South side (west of Cybercafe, z = -26.5..-29.5 is open shaded walkway)
  { name: '青春理发与台球厅', x0: -60.0, x1: -42.2, z0: -26.4, z1: -15.0 },
  // West end T-junction closing residential/cinema block
  { name: '西街尽头旧楼', x0: -70.0, x1: -61.5, z0: -50.0, z1: -22.0 },

  // Red Star Cinema solid rear auditorium behind open lobby
  { name: '红星电影院影厅', x0: 23.0, x1: 43.0, z0: -66.5, z1: -51.4 },
  { name: '红星影院西侧翼', x0: 21.5, x1: 24.8, z0: -51.4, z1: -44.2 },
  { name: '红星影院东侧翼', x0: 41.2, x1: 44.8, z0: -51.4, z1: -44.2 },
  // East Avenue far east shops
  { name: '东街百货与钟表行', x0: 46.5, x1: 63.0, z0: -58.0, z1: -44.5 },
  { name: '东街尽头住宅', x0: 62.5, x1: 72.0, z0: -48.0, z1: -20.0 },

  // Railway Crossing Guard Booth (west of road at railway)
  { name: '铁道道口值班室', x0: -12.6, x1: -8.8, z0: -7.0, z1: -3.8 },
  // Newsstand south-west of crossing
  { name: '十字街报刊亭', x0: -12.2, x1: -8.6, z0: -0.4, z1: 2.2 },
  // South gateway flank buildings framing the entry street
  { name: '南口西侧临街楼', x0: -24.0, x1: -13.0, z0: -3.5, z1: 8.0 },
  { name: '南口东侧临街楼', x0: 10.5, x1: 24.0, z0: -3.5, z1: 8.0 },
  // South return-gatehouse side piers (central opening x in [-1.05, 1.05] is clear for the return door!)
  { name: '南口牌坊西柱', x0: -13.0, x1: -1.15, z0: 5.5, z1: 8.0 },
  { name: '南口牌坊东柱', x0: 1.15, x1: 11.0, z0: 5.5, z1: 8.0 },
];

/** Detailed wall collisions for walkable interiors (Store & Cybercafe), leaving wide open doorways! */
const INTERIOR_WALLS: readonly RectZone[] = [
  // Corner Store (x = -20.5..-11.5, z = -23.0..-14.2) — Front doorway opens NORTH toward roundabout/arcade at x in [-16.6, -13.6], z = -23.0!
  // Plus a side window/east view toward the main avenue.
  { x0: -20.8, x1: -20.2, z0: -23.2, z1: -14.0 }, // West wall
  { x0: -11.8, x1: -11.2, z0: -23.2, z1: -14.0 }, // East wall
  { x0: -20.8, x1: -11.2, z0: -14.4, z1: -13.9 }, // South back wall
  { x0: -20.8, x1: -16.8, z0: -23.2, z1: -22.7 }, // North wall left of door
  { x0: -13.4, x1: -11.2, z0: -23.2, z1: -22.7 }, // North wall right of door
  // Inside Corner Store: back counter & glass freezer
  { x0: -19.8, x1: -16.2, z0: -16.6, z1: -14.6 }, // Snack counter
  { x0: -15.2, x1: -12.3, z0: -16.8, z1: -15.3 }, // Blue chest soda/ice-cream freezer
  { x0: -20.1, x1: -19.1, z0: -21.8, z1: -17.2 }, // West drinks shelf

  // Cybercafe & VCD Shop (x = -41.5..-24.5, z = -28.0..-17.5) — Front double-doors open NORTH onto West Arcade at x in [-34.6, -31.0], z = -28.0!
  { x0: -41.8, x1: -41.2, z0: -28.2, z1: -17.2 }, // West wall
  { x0: -24.8, x1: -24.2, z0: -28.2, z1: -17.2 }, // East wall
  { x0: -41.8, x1: -24.2, z0: -17.7, z1: -17.1 }, // South back wall
  { x0: -41.8, x1: -34.8, z0: -28.2, z1: -27.7 }, // North wall left of door
  { x0: -30.8, x1: -24.2, z0: -28.2, z1: -27.7 }, // North wall right of door
  // Inside Cybercafe & VCD Shop:
  { x0: -40.8, x1: -39.5, z0: -26.8, z1: -18.5 }, // West wall VCD racks
  { x0: -37.2, x1: -35.8, z0: -24.6, z1: -19.8 }, // Mid island VCD rack (walk around both sides!)
  { x0: -34.4, x1: -31.2, z0: -19.5, z1: -17.8 }, // Reception counter with CRT TV
  { x0: -26.4, x1: -25.0, z0: -26.8, z1: -18.5 }, // East wall CRT computer desks (Seats #05-#08)
  { x0: -30.1, x1: -28.7, z0: -24.8, z1: -20.2 }, // Center CRT computer island (Seats #01-#04)
];

/** Park pond walkable bridge deck (returns true if (x,z) is safely on the bridge or pavilion). */
function onParkBridgeOrPavilion(x: number, z: number, radius: number): boolean {
  // Pavilion platform
  if (x >= PAVILION_DECK.x0 + radius && x <= PAVILION_DECK.x1 - radius && z >= PAVILION_DECK.z0 + radius && z <= PAVILION_DECK.z1 - radius) {
    return true;
  }
  // West zigzag bridge segments (connecting bank x=21.5 to pavilion x=36.8)
  // Segment A: x in [20.5, 29.5], z in [-16.9, -14.1]
  if (x >= 20.5 && x <= 29.5 && z >= -16.9 + radius && z <= -14.1 - radius) return true;
  // Bend elbow: x in [27.0, 30.2], z in [-18.2, -14.1]
  if (x >= 27.0 + radius && x <= 30.2 - radius && z >= -18.2 + radius && z <= -14.1 - radius) return true;
  // Segment B: x in [27.5, 37.2], z in [-18.2, -15.3]
  if (x >= 27.5 && x <= 37.2 && z >= -18.2 + radius && z <= -15.3 - radius) return true;
  // East straight bridge from pavilion x=44.2 to east bank x=50.5
  if (x >= 44.0 && x <= 50.5 && z >= -16.8 + radius && z <= -14.0 - radius) return true;
  return false;
}

/**
 * Full 3D-aware collision check for room 14.
 * Supports multi-level Clock Tower rooftop railings, open shop interiors,
 * roundabout fountain rim, park lotus pond (except bridge/pavilion), and dynamic railway gates!
 */
export function townBlocks(
  x: number,
  z: number,
  radius: number,
  previousFloor = 0,
  crossing?: CrossingState,
): boolean {
  // 1) Level 3 Clock Tower Roof Terrace (y > 6.4)
  if (previousFloor > 6.4) {
    // Allow descending Flight 2 back to Level 2 (x in [14.8, 17.6], z in [-67.6, -57.0])
    if (x >= 14.8 + radius && x <= 17.6 - radius && z >= -67.6 && z <= -57.0) {
      return false;
    }
    // Roof parapet perimeter
    if (x < -12.9 + radius || x > 17.5 - radius || z < -73.0 + radius || z > -55.1 - radius) {
      return true;
    }
    // Central Clock Tower pedestal core (x in [-4.5, 4.5], z in [-73.5, -64.5])
    if (x > -4.55 - radius && x < 4.55 + radius && z > -73.5 - radius && z < -64.4 + radius) {
      return true;
    }
    // Stairwell opening guard rail separating roof from Flight 1 & Flight 2 wells (z < -57.5, south promenade stays wide open!)
    if (x > 10.95 - radius && x < 14.65 + radius && z > -67.6 - radius && z < -57.5 + radius) {
      return true;
    }
    if (x > 14.35 - radius && x < 14.85 + radius && z < -57.5 && z > -67.6) {
      return true;
    }
    return false;
  }

  // 2) Level 2 Terrace & Staircases (y between 2.2 and 6.4)
  if (previousFloor > 2.2) {
    // On Flight 1 (x in [11.2, 14.3], z in [-67.6, -57.0])
    if (x >= 11.2 + radius && x <= 14.3 - radius && z >= -67.6 && z <= -57.0) return false;
    // On Flight 2 (x in [14.7, 17.8], z in [-67.6, -57.0])
    if (x >= 14.7 + radius && x <= 17.8 - radius && z >= -67.6 && z <= -57.0) return false;
    // East landing connecting Flight 1 & Flight 2 (x in [11.2, 17.8], z in [-72.4, -67.2])
    if (x >= 11.2 + radius && x <= 17.8 - radius && z >= -72.4 + radius && z <= -67.2) return false;
    // West link & front viewing balcony (y = 4.20)
    if (x >= 7.2 + radius && x <= 11.4 && z >= -72.4 + radius && z <= -55.5 - radius) return false;
    if (x >= -12.6 + radius && x <= 11.4 && z >= -59.2 + radius && z <= -55.5 - radius) return false;
    return true;
  }

  // 3) Ground Level (y <= 2.2)
  // Allow entering Flight 1 smoothly from z = -55.2 northward
  if (x >= 11.2 + radius && x <= 14.3 - radius && z >= -67.6 && z <= -54.8) {
    return false;
  }
  // Keep ground-level player out of the under-stair enclosed space of Flight 2
  if (x > 14.4 - radius && x < 18.2 + radius && z > -73.6 - radius && z < -55.2 + radius) {
    return true;
  }
  // Keep ground-level player out of back under-landing behind Flight 1
  if (x > 11.0 - radius && x < 14.5 + radius && z > -73.6 - radius && z < -67.6 + radius) {
    return true;
  }

  // Roundabout central fountain basin & sculpture island
  if (Math.hypot(x - ROUNDABOUT.x, z - ROUNDABOUT.z) < ROUNDABOUT.islandR + radius) {
    return true;
  }

  // Keep player off the far east/west active railway track corridors (crossing roadway x in [-6.8, 6.8] is walkable!)
  if (Math.abs(z - RAIL_Z) < 2.6 + radius && Math.abs(x) > 7.2 - radius) {
    return true;
  }

  // Dynamic railway crossing safety barriers when lowered!
  if (crossing && crossing.gate > 0.45 && Math.abs(x) < 7.2) {
    // Two striped barrier lines at z = RAIL_Z + 3.0 (-5.5) and z = RAIL_Z - 3.0 (-11.5)
    if (Math.abs(z - (RAIL_Z + 3.0)) < 0.35 + radius || Math.abs(z - (RAIL_Z - 3.0)) < 0.35 + radius) {
      return true;
    }
    // While the actual train body is crossing the avenue, block the tracks directly
    if (crossing.trainX !== null && Math.abs(crossing.trainX) < 55 && Math.abs(z - RAIL_Z) < 2.3 + radius) {
      return true;
    }
  }

  // Park lotus pond (blocked unless walking on the zigzag bridge or pavilion!)
  if (inRect(x, z, PARK_POND, radius) && !onParkBridgeOrPavilion(x, z, radius)) {
    return true;
  }

  // Static buildings
  for (const b of GROUND_BLOCKS) {
    if (inRect(x, z, b, radius)) return true;
  }

  // Walkable shop walls & counters
  for (const w of INTERIOR_WALLS) {
    if (inRect(x, z, w, radius)) return true;
  }

  // Arcade columns along West Avenue (north side z=-42.6, south side z=-29.4)
  for (let cx = -21; cx >= -57; cx -= 6) {
    if (Math.hypot(x - cx, z + 42.6) < 0.38 + radius) return true;
    if (cx !== -33 && Math.hypot(x - cx, z + 29.4) < 0.38 + radius) return true;
  }

  return false;
}

/** Expressive location hint for the top-right / HUD bar as the player explores. */
export function townLocationHint(p: THREE.Vector3, timePhaseName: string): string {
  if (p.y > 7.6) return `世纪钟楼天台 · ${timePhaseName} · 钟楼前可拨动时辰转盘`;
  if (p.y > 3.2) return '世纪商厦二层观景连廊 · 继续沿阶可登顶钟楼天台';
  if (inRect(p.x, p.z, STORE_ZONE, 0.3)) return '清凉一夏小卖部 · 蓝色冰柜里有冰镇橘子汽水';
  if (inRect(p.x, p.z, CYBER_ZONE, 0.3)) return '极速时空音像网吧 · 07 号机还空着，柜台老电视可换台';
  if (inRect(p.x, p.z, CINEMA_LOBBY, 0.6)) return '红星电影院前厅 · 今日上映《盛夏往事》';
  if (inRect(p.x, p.z, PAVILION_DECK, 0.8)) return '清风公园湖心亭 · 坐下吹吹风，看荷塘倒影';
  if (p.x > 16 && p.z > -26 && p.z < -4) return '清风街角公园 · 过九曲桥可到湖心亭';
  if (Math.abs(p.z - RAIL_Z) < 6.2 && Math.abs(p.x) < 10) return '铁道平交道口 · 绿皮特快正定时经过十字镇';
  if (Math.hypot(p.x - ROUNDABOUT.x, p.z - ROUNDABOUT.z) < 17) {
    return '世纪广场大转盘 · 北面商厦东侧可登钟楼天台，西面是迎宾商业街';
  }
  if (p.x < -14 && p.z < -26 && p.z > -48) return '迎宾商业骑楼街 · 左侧是清凉小卖部与极速音像网吧';
  if (p.x > 15 && p.z <= -26) return '东街广场 · 前方是红星老电影院与街角公园';
  if (p.z < -50) return '世纪商厦前广场 · 右侧玻璃楼梯可登上钟楼天台';
  return '十字镇南街 · 穿过前方铁道道口就是世纪大转盘';
}

/** Footstep surface lookup shared by audio footsteps. */
export function townSurfaceAt(x: number, y: number, z: number): 'stone' | 'tile' | 'wood' {
  if (y > 3.2) return 'tile';
  if (inRect(x, z, STORE_ZONE, 0.5) || inRect(x, z, CYBER_ZONE, 0.5) || inRect(x, z, CINEMA_LOBBY, 0.5)) {
    return 'tile';
  }
  if (inRect(x, z, PAVILION_DECK, 0.5) || (x > 21 && x < 50 && z > -18.5 && z < -13.5)) {
    return 'wood';
  }
  // Shaded arcade terrazzo walkways
  if (x < -17 && x > -60 && ((z < -42 && z > -46) || (z > -30 && z < -27.5))) {
    return 'tile';
  }
  return 'stone';
}
