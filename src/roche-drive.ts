import {LOOP,RAD,SHOTS,TUNNEL,clamp,curve,roadAt,smooth,type Vec} from './roche-plan.ts';

/** 洛希极限 · how the jeep drives itself, and where its passenger looks. Needs no browser. */
/** the film: forty-one metres of road, four frames of it known exactly */
export const FILM={from:SHOTS['2'].s,to:SHOTS['1'].s};
const at=(f:(k:'1'|'2'|'3'|'4')=>number)=>(['2','3','4','1'] as const).map(k=>[SHOTS[k].s,f(k)] as [number,number]);
/** the eye sits this far to the right of the middle of the car */
export const EYE_X=.36;
/** where the eye passes, metres right of the middle of the road; in the film it keeps to the middle, later it drives on its own side */
const lane=curve([[-162,1.40],[-104,1.40],[-88,1.15],[-64,.30],...at(k=>SHOTS[k].u),[16,.44],[52,1.50],[200,1.46],[232,1.46],[430,1.50],[490,1.40]]);
/** right of the road's own heading, degrees: the passenger looks at what there is to see */
const aside=curve([[-162,0],[-126,0],[-104,5],[-84,11],[-62,13],...at(k=>roadless(k)),[24,3.4],[58,8],[84,6.5],[112,.5],[150,-5],[178,-10],[206,-17],[232,-26],[262,-38],[290,-46],[316,-46],[342,-34],[372,-12],[404,0],[440,0],[490,0]]);
function roadless(k:'1'|'2'|'3'|'4'){const p=SHOTS[k];return -p.yaw-roadAt(p.s).heading/RAD;}
const lift=curve([[-162,0],[-116,1],[-90,2.4],[-60,1.2],...at(k=>SHOTS[k].pitch),[22,8.6],[60,5.4],[100,3.6],[150,4.6],[214,6.4],[262,7.2],[306,6.2],[348,3],[400,1.6],[432,.4],[490,0]]);
const tilt=curve([[-104,0],[-66,1.2],...at(k=>SHOTS[k].roll),[12,0],[60,0],[490,0]]);
/** metres per second */
const pace=curve([[-162,8.2],[-112,7.6],[-90,6.6],[-60,5.6],[-41,5.4],[-2,5.4],[24,6.2],[70,7.0],[160,6.6],[190,4.4],[214,3.4],[238,4.2],[270,6.0],[330,6.8],[400,7.8],[490,8.2]]);
export const wrap=(s:number)=>s>TUNNEL.to?s-LOOP:s<=TUNNEL.from?s+LOOP:s;
/** the passenger's eye and gaze at this station: position, then yaw (to the left), pitch and roll in radians */
export function gazeAt(s:number):{position:Vec;yaw:number;pitch:number;roll:number;heading:number}{const r=roadAt(s),u=lane(s);return {position:[r.x+Math.cos(r.heading)*u,r.y+1.7,r.z+Math.sin(r.heading)*u],yaw:-r.heading-aside(s)*RAD,pitch:lift(s)*RAD,roll:tilt(s)*RAD,heading:r.heading};}
/** the middle of the car, right of the middle of the road */
export const carAt=(s:number)=>lane(s)-EYE_X;
export const bendAt=(s:number)=>{const a=roadAt(s-1.6).heading,b=roadAt(s+1.6).heading;return (b-a)/3.2;};

export type Mode='waiting'|'opening'|'riding'|'leaving';
export interface Drive{s:number;u:number;v:number;mode:Mode;roll:number;steer:number;revs:number;idle:number;braked:boolean;engine:number;turned:number;gas:number;slip:number}
/** a jeep that stands at s, u */
export const createDrive=(s=FILM.from,u=carAt(FILM.from)):Drive=>({s,u,v:0,mode:'waiting',roll:0,steer:0,revs:0,idle:0,braked:false,engine:0,turned:0,gas:0,slip:0});
/** seconds it waits at the place of the first picture before it goes on by itself */
export const PATIENCE=15;
export function advance(d:Drive,dt:number,aboard:boolean):{wrapped:boolean;gone:boolean}{
  if(dt<=0)return {wrapped:false,gone:false};
  let gone=false;if(!aboard&&d.mode!=='waiting'){d.mode='leaving';}
  let want=0;if(aboard){if(d.mode==='waiting'||d.mode==='leaving'){d.mode='riding';}
    if(d.mode==='opening'){const rest=FILM.to-d.s;want=Math.min(pace(d.s),Math.sqrt(Math.max(0,2*1.32*rest)));if(rest<.03){want=0;d.s=FILM.to;d.v=0;d.idle+=dt;if(d.idle>PATIENCE){d.mode='riding';d.idle=0;gone=true;}}}
    else if(d.braked)want=0;else want=pace(d.s)*Math.min(1,1/(1+60*Math.max(0,Math.abs(bendAt(d.s))-.012)));}
  const was=d.v,up=d.mode==='opening'?6:1.15,down=d.mode==='leaving'?7:d.mode==='opening'?6:1.6;d.v+=clamp(want-d.v,-down*dt,up*dt);if(want===0&&d.v<.02)d.v=0;if(d.mode==='leaving'&&d.v===0)d.mode='waiting';
  const step=d.v*dt;d.s+=step;d.roll+=step;d.turned+=step;let wrapped=false;if(d.s>TUNNEL.to){d.s-=LOOP;wrapped=true;}
  // from wherever it was parked it finds its way back to its line
  const goal=carAt(d.s),k=1-Math.exp(-step*.16);const du=(goal-d.u)*k;d.u+=du;d.slip=step>1e-5?du/step:0;
  const steer=clamp(-(bendAt(d.s)*2.0+d.slip*.9),-.5,.5);d.steer+=(steer-d.steer)*(1-Math.exp(-dt*5));
  d.gas+=((d.v>was+.02*dt?1:d.v<was-.02*dt?0:.45)-d.gas)*(1-Math.exp(-dt*3));const on=aboard?1:0;d.engine+=(on-d.engine)*(1-Math.exp(-dt*(on?1.6:.8)));
  // three speeds are enough here
  const gear=d.v<2.4?1.15:d.v<5?.62:.42,revs=d.engine*(.82+Math.max(0,d.v*gear)*(1+.25*d.gas));d.revs+=(revs-d.revs)*(1-Math.exp(-dt*6));
  return {wrapped,gone};
}
export {smooth};
