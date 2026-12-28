import {KNOLL,LOOKOUT,PATH,bay,footL,footR,ground,pad,pathAt} from './roche-land.ts';
import {ROAD,TUNNEL,beside,onRoad,roadAt} from './roche-plan.ts';

/** 洛希极限 · where feet may go. Needs no browser. */
/** the opening in the low wall, where the steps begin */
export const GAP=[-53.3,-51.1] as const;
/** steel rail: from, to; the look-out lies between the two */
export const RAIL=[118,400] as const;
export const DOOR={s:-9.2,u:2.62};
/** things that stand in the way: s, u, radius */
const POSTS:readonly (readonly [number,number,number])[]=[
  [LOOKOUT.s-9.5,-8.40,.95],[LOOKOUT.s+1.2,-8.55,.24],[LOOKOUT.s-15.2,-3.75,.10],[LOOKOUT.s+12.4,-7.1,.24],[-54.6,6.45,.12]];
const BENCHES:readonly number[]=[LOOKOUT.s-4.6,LOOKOUT.s+6.6];
export const benchAt=(s:number)=>-ROAD.kerb*-1-pad(s)+.10+2.5;
const posts=POSTS.map(([s,u,r])=>{const [x,,z]=beside(s,u);return {x,z,r};});
const seats=BENCHES.map(s=>{const [x,,z]=beside(s,benchAt(s));return {x,z,h:roadAt(s).heading,a:.24,b:.92};});
const top={x:KNOLL.x+.9,z:KNOLL.z+.5,h:0,a:.95,b:.24,turn:-18*Math.PI/180},stone={x:KNOLL.x-1.5,z:KNOLL.z-2.4,r:.36};
const inBox=(x:number,z:number,b:{x:number;z:number;h:number;a:number;b:number},r:number)=>{const c=Math.cos(b.h),s=Math.sin(b.h),dx=x-b.x,dz=z-b.z,u=dx*c+dz*s,v=-dx*s+dz*c;return Math.abs(u)<b.a+r&&Math.abs(v)<b.b+r;};
/** in one of the two tunnels, judged by the height one stands at: the hill passes over them */
export function under(x:number,z:number,floor:number){const q=onRoad(x,z);if(q.s>TUNNEL.a&&q.s<TUNNEL.b||Math.abs(q.u)>4.4)return undefined;return Math.abs(roadAt(q.s).y-floor)<2.2?q:undefined;}
/** height of the ground under one's feet */
export function floorAt(x:number,z:number,floor?:number):number{
  if(floor!==undefined){const q=onRoad(x,z),a=Math.abs(q.u),out=Math.min(q.s-TUNNEL.a,TUNNEL.b-q.s);
    // the two narrow walks of the tunnel, and how they come down to the road outside
    if(a<=4.4&&out<1.75&&Math.abs(roadAt(q.s).y-floor)<2.2){const walk=a<3.5?0:Math.min(1,(a-3.5)/.16);return out<=0?roadAt(q.s).y+walk*.17:ground(x,z)+walk*(.17-.15*Math.max(0,(out-.4)/1.35));}}
  return ground(x,z);
}
export interface Parked{x:number;z:number;heading:number}
/** may one stand here? */
export function open(x:number,z:number,radius:number,floor:number,car?:Parked):boolean{
  if(car&&inBox(x,z,{x:car.x+Math.sin(car.heading)*.13,z:car.z-Math.cos(car.heading)*.13,h:car.heading,a:.83,b:1.76},radius*.7))return false;
  const q=under(x,z,floor);if(q)return Math.abs(q.u)<4.13-radius;
  const {s,u}=onRoad(x,z,undefined,true);
  // the portals: walls on both sides of the opening
  if(s<TUNNEL.a+.35||s>TUNNEL.b-.35)return Math.abs(roadAt(s).y-floor)<2.2&&Math.abs(u)<(u>0?3.9:4.13)-radius;
  for(const p of posts)if(Math.hypot(x-p.x,z-p.z)<p.r+radius*.8)return false;
  for(const b of seats)if(inBox(x,z,b,radius*.6))return false;
  const way=pathAt(x,z),wall=footR(s)-.44,inGap=s>GAP[0]+.1&&s<GAP[1]-.1;
  if(u<wall-radius){const p=pad(s),edge=p>.05?ROAD.kerb*-1+p-.30-radius:s>RAIL[0]-1&&s<RAIL[1]+1?3.28-radius:Math.max(3.52,footL(s)-.30)-radius;return -u<edge;}
  if(inGap&&u<footR(s)+1.7)return true;
  if(way.d<1.0&&way.t>.4)return true;
  // the slope and the hill top: one may leave the steps, but not wander off for ever
  if(u<footR(s)+1.5)return false;const hill=Math.hypot(x-KNOLL.x,z-KNOLL.z);if(!(way.d<10||hill<24))return false;
  if(hill<7){const c=Math.cos(top.turn),n=Math.sin(top.turn),dx=x-top.x,dz=z-top.z;if(Math.abs(dx*c-dz*n)<top.a+radius*.6&&Math.abs(dx*n+dz*c)<top.b+radius*.6)return false;if(Math.hypot(x-stone.x,z-stone.z)<stone.r+radius*.8)return false;}
  return true;
}
/** what the soles meet; y is the height of the eyes */
export function rocheSurfaceAt(x:number,y:number,z:number):'stone'|'rug'|'passage'{
  if(under(x,z,y-1.7))return 'passage';const {s,u}=onRoad(x,z,undefined,true);if(u<footR(s)+.3&&-u<footL(s)+.3)return 'stone';return pathAt(x,z).d<.62?'stone':'rug';
}
export {PATH,bay,footL};
