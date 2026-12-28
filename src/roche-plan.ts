/** 洛希极限 · a mountain road over a bay, under a planet that has come too close.
 *  Where everything stands, in metres and degrees. Nothing here needs a browser, so the tests and the bakers read it as well.
 *  Origin: the spot of the first reference picture. −z is the way it looks, +x is right, y = 0 is the road there; the sea lies 238 m below. */
export const SEA=-238.3,EYE=1.7,RAD=Math.PI/180;
/** azimuth grows to the right of −z, elevation upwards; everything about the sky was read off the pictures in these */
export const SUN={az:-50,el:35},PLANET={az:18.27,el:14.40,radius:20.93};
export type Vec=[number,number,number];
export const way=(az:number,el:number):Vec=>{const a=az*RAD,e=el*RAD,c=Math.cos(e);return [Math.sin(a)*c,Math.sin(e),-Math.cos(a)*c];};
export const clamp=(x:number,a=0,b=1)=>x<a?a:x>b?b:x;
export const smooth=(a:number,b:number,x:number)=>{const t=clamp((x-a)/(b-a));return t*t*(3-2*t);};
export const mix=(a:number,b:number,t:number)=>a+(b-a)*t;
/** a table of [x, y] pairs, joined by a monotone cubic so that nothing overshoots */
export type Table=readonly (readonly [number,number])[];
export function curve(t:Table){
  const n=t.length,x=t.map(p=>p[0]),y=t.map(p=>p[1]),d=x.slice(1).map((v,i)=>(y[i+1]-y[i])/(v-x[i])),m=x.map((_,i)=>i===0?d[0]:i===n-1?d[n-2]:d[i-1]*d[i]<=0?0:2*d[i-1]*d[i]/(d[i-1]+d[i]));
  return (v:number)=>{if(v<=x[0])return y[0];if(v>=x[n-1])return y[n-1];let a=0,b=n-1;while(b-a>1){const c=a+b>>1;if(x[c]>v)b=c;else a=c;}const h=x[b]-x[a],u=(v-x[a])/h,u2=u*u,u3=u2*u;return (2*u3-3*u2+1)*y[a]+(u3-2*u2+u)*h*m[a]+(3*u2-2*u3)*y[b]+(u3-u2)*h*m[b];};
}

/** The four pictures: where the lens was, and which way it looked. Solved from 500 matched points on the far land and from the road markings (tools/roche-limit/README.md). */
export interface Shot{s:number;u:number;yaw:number;pitch:number;roll:number}
export const LENS=56.0;/* degrees, upright; 1649 px for a picture 1754 px high */
export const SHOTS:Record<'1'|'2'|'3'|'4',Shot>={'1':{s:0,u:.37,yaw:0,pitch:9.74,roll:0},'4':{s:-8,u:.36,yaw:4.50,pitch:11.47,roll:.93},'3':{s:-26,u:.24,yaw:4.98,pitch:8.16,roll:1.62},'2':{s:-41,u:.24,yaw:9.13,pitch:1.87,roll:2.73}};

// ---------------------------------------------------------------- the road
/** Portal, portal; and the station in the middle of the hill where the two tunnels are one. Heading and height differ by nothing there but a shift, so the road has no end. */
export const TUNNEL={a:-104,b:432,from:-162,to:490};
export const LOOP=TUNNEL.to-TUNNEL.from;
/** heading of the road, degrees to the right of −z; −60…110 recovered from the four pictures */
const heading=curve([[-170,22],[-154,22],[-140,8],[-124,-14],[-110,-27.5],[-100,-27.6],[-80,-26.6],[-60,-24.5],[-50,-23],[-40,-21],[-30,-18.3],[-20,-14.6],[-10,-9.5],[0,-3.7],[10,1.1],[20,3.4],[30,4],[40,3.9],[50,3.9],[60,4.5],[70,5.95],[80,8.45],[90,11.8],[100,15.6],[110,19.3],[122,22.2],[145,23.4],[175,23.2],[200,26],[230,36],[260,50],[290,64],[320,74],[350,78.5],[380,78],[410,74],[424,72.2],[438,71.5],[452,56],[468,37],[482,22],[500,22]]);
const fall=curve([[-170,.004],[-140,.004],[-112,.012],[-100,.05],[-86,.13],[-72,.205],[-60,.227],[-40,.225],[-30,.222],[-20,.213],[-10,.199],[0,.196],[10,.206],[20,.23],[30,.243],[40,.244],[50,.234],[60,.221],[70,.202],[80,.196],[92,.185],[110,.155],[130,.12],[160,.095],[200,.075],[230,.06],[260,.062],[300,.07],[350,.08],[400,.07],[425,.04],[440,.012],[470,.004],[500,.004]]);
export const STEP=.5;const S0=TUNNEL.from-8,COUNT=Math.round((TUNNEL.to+8-S0)/STEP)+1;
const rx=new Float64Array(COUNT),ry=new Float64Array(COUNT),rz=new Float64Array(COUNT),rh=new Float64Array(COUNT);
{let x=0,y=0,z=0;for(let i=0;i<COUNT;i++){const s=S0+i*STEP,h=heading(s)*RAD;rh[i]=h;if(i){const m=heading(s-STEP/2)*RAD;x+=Math.sin(m)*STEP;z-=Math.cos(m)*STEP;y-=fall(s-STEP/2)*STEP;}rx[i]=x;ry[i]=y;rz[i]=z;}
  const o=Math.round(-S0/STEP),a=rx[o],b=ry[o],c=rz[o];for(let i=0;i<COUNT;i++){rx[i]-=a;ry[i]-=b;rz[i]-=c;}}
export interface Spot{x:number;y:number;z:number;heading:number;fall:number}
/** the road's middle at station s, metres downhill of the first picture */
export function roadAt(s:number,out:Spot={x:0,y:0,z:0,heading:0,fall:0}):Spot{const f=clamp((s-S0)/STEP,0,COUNT-1.001),i=Math.floor(f),t=f-i;out.x=mix(rx[i],rx[i+1],t);out.y=mix(ry[i],ry[i+1],t);out.z=mix(rz[i],rz[i+1],t);out.heading=mix(rh[i],rh[i+1],t);out.fall=(ry[i]-ry[i+1])/STEP;return out;}
/** a point beside the road: u metres to the right of its middle (looking downhill), v above it */
export function beside(s:number,u:number,v=0):Vec{const p=roadAt(s);return [p.x+Math.cos(p.heading)*u,p.y+v,p.z+Math.sin(p.heading)*u];}
/** nearest station (s) and offset (u, right positive) */
export function onRoad(x:number,z:number,near?:number,open=false):{s:number;u:number}{
  let best=1e18,k=0;const lo=open?Math.round((TUNNEL.a-S0)/STEP):0,hi=open?Math.round((TUNNEL.b-S0)/STEP):COUNT-1,from=near===undefined?lo:Math.max(lo,Math.round((near-14-S0)/STEP)),to=near===undefined?hi:Math.min(hi,Math.round((near+14-S0)/STEP)),jump=near===undefined?10:4;
  for(let i=from;i<=to;i+=jump){const a=rx[i]-x,b=rz[i]-z,d=a*a+b*b;if(d<best){best=d;k=i;}}
  for(let i=Math.max(lo,k-jump),e=Math.min(hi,k+jump);i<=e;i++){const a=rx[i]-x,b=rz[i]-z,d=a*a+b*b;if(d<best){best=d;k=i;}}
  const h=rh[k],dx=x-rx[k],dz=z-rz[k];return {s:S0+k*STEP+clamp(dx*Math.sin(h)-dz*Math.cos(h),-STEP,STEP),u:dx*Math.cos(h)+dz*Math.sin(h)};
}
/** the shift between the two ends of the one tunnel */
export const SHIFT:Vec=(()=>{const a=roadAt(TUNNEL.from),b=roadAt(TUNNEL.to);return [a.x-b.x,a.y-b.y,a.z-b.z];})();
/** cross-section, metres from the middle: right edge line, left edge line, end of the asphalt, foot of the bank behind the concrete apron */
export const ROAD={line:2.55,left:-2.6,half:2.78,gutter:3.55,foot:3.95,kerb:-3.1};
export function lensAt(k:keyof typeof SHOTS):{position:Vec;yaw:number;pitch:number;roll:number}{const p=SHOTS[k];return {position:beside(p.s,p.u,EYE),yaw:p.yaw*RAD,pitch:p.pitch*RAD,roll:p.roll*RAD};}

// ---------------------------------------------------------------- colour
/** The print: what the film does to light, channel by channel, so that it can be undone exactly. Blacks are warm and never quite black, whites are cream. */
export const PRINT={lo:[.098,.078,.075] as Vec,hi:[.968,.950,.922] as Vec};
export const film=(x:number)=>{const v=Math.max(0,x);return clamp(v*(2.5*v+.03)/(v*(2.38*v+.6)+.145));};
const encode=(y:number)=>y<=.0031308?12.92*y:1.055*Math.pow(y,1/2.4)-.055,decode=(c:number)=>c<=.04045?c/12.92:Math.pow((c+.055)/1.055,2.4);
export const develop=(x:number,k:number)=>PRINT.lo[k]+(PRINT.hi[k]-PRINT.lo[k])*encode(film(x));
/** the light that would print as this 8-bit colour */
export function expose(c:number,k:number){const y=clamp(decode(clamp((c/255-PRINT.lo[k])/(PRINT.hi[k]-PRINT.lo[k]),0,.995)),0,.9995),a=2.5-2.38*y,b=.03-.6*y,q=-.145*y;return (-b+Math.sqrt(b*b-4*a*q))/(2*a);}

// ---------------------------------------------------------------- the sky is not at rest
/** Between the second picture and the first the planet climbs a degree and a half over the hills and comes as far to the left, and the clouds stand up beneath it.
 *  Measured by finding the same marks on the planet, and the same billows, in all four pictures. It goes by the place, not by the clock: walk back up the road, and it sinks again. */
export interface Loom{az:number;el:number;cloud:number;low:number}
const loomAz=curve([[-104,2.05],[-41,1.60],[-26,1.00],[-8,.56],[0,0],[14,-.42],[44,-.75]]),loomEl=curve([[-104,-2.45],[-41,-1.62],[-26,-.66],[-8,-.31],[0,0],[14,.30],[44,.62]]);
const loomCloud=curve([[-104,.95],[-41,.68],[-26,.14],[-8,.03],[0,0],[44,-.05]]),loomLow=curve([[-104,.105],[-41,.080],[-26,.042],[-8,.025],[0,0],[14,-.016],[44,-.030]]);
/** `rise`: how far above the road one stands. Whoever climbs the hill sees it come up in front of them. */
export function loomAt(s:number,rise=0,out:Loom={az:0,el:0,cloud:0,low:0}):Loom{const k=1-smooth(1.5,15,rise);out.az=loomAz(s)*k;out.el=mix(.62,loomEl(s),k);out.cloud=loomCloud(s)*k;out.low=mix(-.030,loomLow(s),k);return out;}
