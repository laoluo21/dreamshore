// Local metres, +x east, -z north. The south entrance is kept at the origin
// of the original street set. See docs/credits.md for the map sources.
// Outline and footprint measurements adapted from © OpenStreetMap contributors
// (ODbL 1.0), way 1298158888, v2. Geometry is embedded; play requires no map API.
import type { CampusWing } from './after-school-wings.ts';
export type XZ = readonly [number,number];
export const boundary:readonly XZ[]=[
  [-65,-1.8],[-25.2,-131.2],[-32.6,-165.1],[154.6,-166.2],
  [150.25,-189.7],[192.7,-189.7],[196.3,-132.8],[148.8,-130.4],
  [104.7,-115.5],[87.6,-109.8],[61.2,-84.2],[28.3,-29.5],[11.45,0]
];
export const mainBlock={x:-2.5,z:-74.5,w:66,d:15,passage:7.3};
export const wings:readonly CampusWing[]=[
  {kind:'classroom',x:21.5,z:-111.5,w:93,d:14,floors:6},
  {kind:'hall',x:127,z:-159.1,w:36,d:12.4,floors:2},
  {kind:'annex',x:128,z:-137.7,w:36,d:13,floors:4},
  {kind:'service',x:175,z:-143.6,w:33,d:12.8,floors:2},
  {kind:'service',x:-43.8,z:-48,w:6.1,d:19,floors:1}
];
// Main court centres and east cross-court come from the older aerial image.
// Straight track markings abut the north elevation of the second range.
export const courts:readonly XZ[]=[[6.8,-143.4],[24.9,-143.4],[43,-143.4],[61.1,-143.4]];
// Leave a paved apron inside the small gate, clear of the western basket.
export const eastCourt:XZ=[173.2,-164.6];
export const track={left:-2,right:70,z:-143.4,inner:16.85,outer:21.15};
export const southGate:XZ=[1.7,0],statue:XZ=[1.55,-49];
export const tableSites:readonly XZ[]=Array.from({length:5},(_,i)=>[17.43,-39.95-i*5.27] as const);
export const alley:readonly XZ[]=[[155,-173],[-41,-172],[-32,-129],[-77,4.3]];
// The POI and the end of the mapped lane agree on the western edge of the
// northeast spur. The precise size and appearance of the opening are estimated.
export const eastGate:XZ=[154.6-4.35*6.8/23.5,-173];
export const gateWidth=5.7;
export const eastEdge=3;
export const edgePoint=(z:number):XZ=>[eastGate[0]+(z-eastGate[1])*4.35/23.5,z];
export const walls:readonly (readonly [XZ,XZ])[]=boundary.slice(0,-1).flatMap((a,i):[XZ,XZ][]=>{
  const b=boundary[i+1];
  return i===eastEdge?[[a,edgePoint(-173+gateWidth/2)],[edgePoint(-173-gateWidth/2),b]]:[[a,b]];
});
export function segmentDistance(x:number,z:number,[ax,az]:XZ,[bx,bz]:XZ){
  const dx=bx-ax,dz=bz-az;
  const u=Math.min(1,Math.max(0,((x-ax)*dx+(z-az)*dz)/(dx*dx+dz*dz)));
  return Math.hypot(x-ax-dx*u,z-az-dz*u);
}
export function insideSchool(x:number,z:number){
  let inside=false;
  for(let i=0,j=boundary.length-1;i<boundary.length;j=i++){
    const [ax,az]=boundary[i],[bx,bz]=boundary[j];
    if((az>z)!==(bz>z) && x<(bx-ax)*(z-az)/(bz-az)+ax)inside=!inside;
  }
  return inside;
}
export function blockedAtCampusEdge(x:number,z:number,r:number){
  // The tea shop is below the elevated pavement. Keep the cut-out accessible.
  if(z>=-.01)return x< -84||x>42;
  if(z> -13 && x>=-12.5 && x<=14)return false;
  if(walls.some(([a,b])=>segmentDistance(x,z,a,b)<r+.16))return true;
  for(let i=1;i<alley.length;i++)
    if(segmentDistance(x,z,alley[i-1],alley[i])<2.78-r)return false;
  if(z> -13)return true;
  return !insideSchool(x,z);
}

// Paths are shared by the printed guide and the headless collision checks.
export const walkToEast:readonly XZ[]=[
  [-8.27,1.32],[-8.27,5.6],[southGate[0],5.6],southGate,[1.7,-40],[5.6,-46],
  [5.6,-83],[6,-102.52],[73,-102.52],[73,-121],[74,-131],[91,-143],[98,-149],
  [150,-149],[150,-160],[156.35,-164],[156.35,-169],[157.55,-170],[157.55,-173],eastGate
];
export const walkHome:readonly XZ[]=[eastGate,[145,-173],...alley.slice(1),[-77,5.89],[-8.27,5.89]];
export const westPath:readonly XZ[]=[
  [5.6,-64.9],[-38,-64.9],[-38,-83.5],[-27.2,-85],[-27.2,-121.63],[-9,-121.63],[-9,-124.6]
];
