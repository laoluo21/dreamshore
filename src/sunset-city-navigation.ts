import { roofGroundAt, horizonFurnitureAt } from './sunset-horizon.ts';
import { PUBLIC_OBSTACLES } from './sunset-public-spaces.ts';
import { bridgeWalkHeight } from './sunset-bridge-walk.ts';
import { CITY_INLETS, CANAL_CROSSINGS } from './sunset-metropolis-layout.ts';
import { CITY_BLOCKS, CITY_FLOOR, cityShore } from './sunset-city-layout.ts';

export const CITY_WALK_FLOOR = CITY_FLOOR - 6.5;
export const ARRIVAL_PIER = { x: -96.5, z: cityShore(-73) + 18, floor: -17.1 };
export const PORT_ROOMS = [
  { name: '港仓唱片馆', x: -72, z: -355, width: 28, depth: 18, door: 3.2 },
  { name: '暮湾候船厅', x: -77, z: -331, width: 22, depth: 10, door: 4 },
] as const;

export const PORT_FURNITURE = PORT_ROOMS.flatMap((room,index)=>[-1,1].map(side=>({
  x:room.x+side*(room.width/2-3.2),z:room.z,width:3.2,depth:1.25,
  kind:index===0?'listening':'bench',room:index,
})));

const cityObstacles=[...PUBLIC_OBSTACLES,...PORT_FURNITURE];

const solids: { x: number; z: number; width: number; depth: number }[] = [];
for (const block of CITY_BLOCKS) {
    const width = block.width * (block.kind === 'office' ? .8 : 1);
    const front = cityShore(block.x) - 42;
    solids.push({ x: block.x, z: front, width: width + 2, depth: 23 });
    solids.push({ x: block.x + 8, z: front - 39, width: width * .7 + 2, depth: 22 });
  }
for (const [index, bx] of [-302, -250, -196, -142, 12, 66, 120, 174, 228, 282, 336].entries()) {
    const width = (24 + index % 3 * 2) * (bx >= -100 && bx < 145 ? .8 : 1);
    solids.push({ x: bx, z: -386 + Math.sin(index * 1.7) * 8, width: width + 2, depth: 26 });
  }

export function cityGroundAt(x: number, z: number, previous: number, radius = .23): number | null {
  if(horizonFurnitureAt(x,z,previous,radius))return null;
  const roof=roofGroundAt(x,z,previous,radius);
  if(roof!==null)return roof;
  const bridge = bridgeWalkHeight(x,z,previous,radius);
  if (bridge !== null) return bridge;
  const coast = cityShore(ARRIVAL_PIER.x);
  if (Math.abs(x - ARRIVAL_PIER.x) < 3.5 - radius && z >= coast - 4 && z <= ARRIVAL_PIER.z + 5) {
    const t = Math.max(0, Math.min(1, (z - coast) / 10));
    const y = CITY_WALK_FLOOR + (-17.1 - CITY_WALK_FLOOR) * t;
    return Math.abs(y - previous) < .5 ? y : null;
  }
  const west = x >= -260+radius && x <= 253-radius && z >= -409+radius;
  const east = x >= 414+radius && x <= 630-radius && z >= -470+radius;
  if (Math.abs(previous-CITY_WALK_FLOOR)>=.5 || (!west&&!east) || z > cityShore(x)-.6-radius) return null;
  // The slab extends onto both banks, not just across the open-water cutout.
  if(x>=527+radius&&x<=565-radius&&CANAL_CROSSINGS.some(c=>Math.abs(z-c)<2.5-radius)) return CITY_WALK_FLOOR+.32;
  if (CITY_INLETS.some(area=>x>area.minX-radius&&x<area.maxX+radius&&z>area.back-radius)) {
    const crossing=CANAL_CROSSINGS.some(c=>Math.abs(z-c)<2.5-radius);
    return crossing ? CITY_WALK_FLOOR+.32 : null;
  }
  if (cityObstacles.some(b=>Math.abs(x-b.x)<b.width/2+radius&&Math.abs(z-b.z)<b.depth/2+radius)) return null;
  if (east) {
    for(let row=0;row<4;row++) {
      const cz=-326-row*36;
      if(Math.abs(x-512)<12+radius&&Math.abs(z-cz)<13+radius)return null;
      if(Math.abs(x-581)<13+radius&&Math.abs(z-(cz-8))<12+radius)return null;
    }
    for(const [cx,cz,w,d] of [[446,-350,23,18],[481,-344,16,20]])if(Math.abs(x-cx)<w/2+radius&&Math.abs(z-cz)<d/2+radius)return null;
    return CITY_WALK_FLOOR;
  }
  for (const room of PORT_ROOMS) {
    const dx = Math.abs(x - room.x), dz = Math.abs(z - room.z);
    const wall = .24 + radius;
    const side = Math.abs(dx - room.width / 2) < wall && dz < room.depth / 2 + radius;
    const back = Math.abs(z - (room.z - room.depth / 2)) < wall && dx < room.width / 2 + radius;
    const front = Math.abs(z - (room.z + room.depth / 2)) < wall && dx < room.width / 2 + radius && dx > room.door / 2 - radius;
    if (side || back || front) return null;
  }
  if (solids.some(b => Math.abs(x - b.x) < b.width / 2 + radius && Math.abs(z - b.z) < b.depth / 2 + radius)) return null;
  return CITY_WALK_FLOOR;
}
