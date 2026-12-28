import {SUN} from './pool-plan.ts';
import {Mesher,add,clamp,cross,finish,len,mix,norm,random,smooth,type Finish,type V3} from './pool-kit.ts';

/**
 * 天光泳池 · palms. Every leaflet is a blade of its own: the shadows they throw on the tiles are half of
 * what the room looks like, and those only come out right when there is air between the blades.
 */
export interface FrondLook{leaf:Finish;stem:Finish;tip:number}
const bend=(a:number,b:number,k:number)=>{const f=(s:number)=>Math.round(mix(a>>s&255,b>>s&255,k));return f(16)<<16|f(8)<<8|f(0);};
export const COCO:FrondLook={leaf:finish('leaf',0x28582a,{gloss:.24}),stem:finish('leaf',0x55703a,{gloss:.2}),tip:0x9da748};
/** The one further off is paler: there is air in between. */
export const HAZY:FrondLook={leaf:finish('leaf',0x5c9c68,{gloss:.1}),stem:finish('leaf',0x86a070,{gloss:.1}),tip:0x9dbd7a};
export const KENTIA:FrondLook={leaf:finish('leaf',0x2b7226,{gloss:.9}),stem:finish('leaf',0x3f6a30,{gloss:.6}),tip:0x6aa840};
export const ARECA:FrondLook={leaf:finish('leaf',0x1d5230,{gloss:.7}),stem:finish('leaf',0x5a7a38,{gloss:.45}),tip:0x4b7a34};
export const DRY:FrondLook={leaf:finish('leaf',0x7d8a45,{gloss:.3}),stem:finish('leaf',0x9a8450,{gloss:.3}),tip:0xb39a58};

export interface Frond{
  /** Length of the rib, start angle above the horizon, how far it bows over, where along the rib the bowing happens. */
  length:number;rise:number;bow:number;late?:number;
  /** Leaflets per side, their length and width, the bare part of the rib. */
  pairs:number;blade:number;width:number;bare:number;
  /** Angle of the leaflets out of the plane (up is positive), how much they hang, how far they sweep forward at the root and at the tip. */
  lift:number;hang:number;sweep?:[number,number];thick:number;segs?:number;twist?:number;look:FrondLook;sway?:number;
  /** A rib of one's own instead of length, rise and bow: points in the frame of the plant. Turned about itself by roll. */
  path?:readonly V3[];roll?:number;
}
/** A feather leaf that starts at the origin and goes out along +x. */
export function frond(m:Mesher,o:Frond,seed:number){
  const r=random(seed),far=o.pairs<14,N=far?8:18,P:V3[]=[],T:V3[]=[];let p:V3=[0,0,0];const late=o.late??1.35,side0:V3=[0,0,1],yaw=(r()-.5)*.25;
  for(let i=0;i<=N;i++){const t=i/N,e=o.rise-o.bow*Math.pow(t,late),h=yaw*t*t,d:V3=[Math.cos(e)*Math.cos(h),Math.sin(e),Math.cos(e)*Math.sin(h)];P.push(p);T.push(d);p=add(p,d,o.length/N);}
  if(o.path){const q=o.path,at=[0];for(let i=1;i<q.length;i++)at.push(at[i-1]+Math.hypot(q[i][0]-q[i-1][0],q[i][1]-q[i-1][1],q[i][2]-q[i-1][2]));const L=at[at.length-1];P.length=T.length=0;let k=0;
    for(let i=0;i<=N;i++){const d=L*i/N;while(k<q.length-2&&at[k+1]<d)k++;const t=clamp((d-at[k])/Math.max(1e-9,at[k+1]-at[k]),0,1);P.push([mix(q[k][0],q[k+1][0],t),mix(q[k][1],q[k+1][1],t),mix(q[k][2],q[k+1][2],t)]);}for(let i=0;i<=N;i++){const a=P[Math.max(0,i-1)],b=P[Math.min(N,i+1)];T.push(norm([b[0]-a[0],b[1]-a[1],b[2]-a[2]]));}}
  /** To the side of the rib, and up from it. */
  const cr=Math.cos(o.roll??0),sr=Math.sin(o.roll??0),sides=(t:V3):[V3,V3]=>{let a:V3;if(o.path){const c=cross(t,[0,1,0]);a=len(c)>.12?norm(c):[1,0,0];}else a=norm(add(side0,t,-t[2]));const b=norm(cross(a,t));return o.roll?[norm([a[0]*cr+b[0]*sr,a[1]*cr+b[1]*sr,a[2]*cr+b[2]*sr]),norm([b[0]*cr-a[0]*sr,b[1]*cr-a[1]*sr,b[2]*cr-a[2]*sr])]:[a,b];};
  const S=(t:number)=>{const q=clamp(t,0,1)*N,i=Math.min(N-1,Math.floor(q)),k=q-i;return {p:[mix(P[i][0],P[i+1][0],k),mix(P[i][1],P[i+1][1],k),mix(P[i][2],P[i+1][2],k)] as V3,t:norm([mix(T[i][0],T[i+1][0],k),mix(T[i][1],T[i+1][1],k),mix(T[i][2],T[i+1][2],k)])};};
  const sway=o.sway??1,old=m.sway;
  {const seg=far?3:5,b=m.open((N+1)*(seg+1),N*seg*6),f=b.n;for(let i=0;i<=N;i++){const t=i/N,R=o.thick*mix(1,.16,Math.pow(t,.8)),s=Math.abs(T[i][1])>.985?norm(cross(T[i],[1,0,0])):norm(cross(T[i],[0,1,0])),u=cross(s,T[i]);for(let k=0;k<=seg;k++){const a=k/seg*Math.PI*2,c=Math.cos(a),d=Math.sin(a),n:V3=[s[0]*c+u[0]*d,s[1]*c+u[1]*d,s[2]*c+u[2]*d];m.put(b,P[i][0]+n[0]*R,P[i][1]+n[1]*R*.7,P[i][2]+n[2]*R,n[0],n[1],n[2],a*R,t,o.look.stem,sway*t*t);}}
    for(let i=0;i<N;i++)for(let k=0;k<seg;k++){const a=f+i*(seg+1)+k,c=a+seg+1,x=b.idx;x[b.ni++]=a;x[b.ni++]=c+1;x[b.ni++]=a+1;x[b.ni++]=a;x[b.ni++]=c;x[b.ni++]=c+1;}}
  const K=o.segs??3,[w0,w1]=o.sweep??[.45,1.05];
  for(let i=0;i<o.pairs;i++)for(const q of [-1,1]){
    const u=(i+.5+(r()-.5)*.55)/o.pairs,t=mix(o.bare,1,u),c=S(t),[side,up]=sides(c.t),sw=mix(w0,w1,Math.pow(u,1.3))+(r()-.5)*.16,lift=o.lift*(1-.5*u)+(r()-.5)*.22,tw=(o.twist??0)*(r()-.5);
    const d0=norm(add(add([side[0]*q*Math.cos(sw),side[1]*q*Math.cos(sw),side[2]*q*Math.cos(sw)],c.t,Math.sin(sw)),up,lift)),L=o.blade*(.30+.70*Math.sin(Math.PI*clamp(.13+u*.80,0,1)))*(.88+r()*.24)*(u>.93?.75:1),W=o.width*(.75+.25*Math.sin(Math.PI*clamp(u+.1,0,1)));
    const b=m.open(K*2+1,K*6-3),f=b.n;let pt=c.p,dir=d0;const tone=bend(o.look.leaf.c,o.look.tip,clamp(.08+.5*u*u*r()+(r()<.05?.5:0),0,1));
    for(let k=0;k<=K;k++){const v=k/K,wide=W*(k===0?.42:v<.5?1:mix(1,.0,Math.pow((v-.5)*2,1.6))),across=norm(cross(dir,add(up,side,tw*q))),n=norm(cross(across,dir)),nn:V3=n[1]<0?[-n[0],-n[1],-n[2]]:n,s=sway*(t*t+.35*v*v);
      if(k===K)m.put(b,pt[0],pt[1],pt[2],nn[0],nn[1],nn[2],.5,1,o.look.leaf,s,tone);else for(const e of [-1,1]){const j=e*wide*.5;m.put(b,pt[0]+across[0]*j,pt[1]+across[1]*j-Math.abs(j)*.3,pt[2]+across[2]*j,nn[0]+across[0]*e*.28,nn[1]+across[1]*e*.28,nn[2]+across[2]*e*.28,(e+1)/2,v,o.look.leaf,s,tone);}
      if(k<K){pt=add(pt,dir,L/K);dir=norm([dir[0],dir[1]-o.hang*(.35+.9*v)*(1.6/K),dir[2]]);}}
    const x=b.idx;for(let k=0;k<K-1;k++){const a=f+k*2;x[b.ni++]=a;x[b.ni++]=a+1;x[b.ni++]=a+3;x[b.ni++]=a;x[b.ni++]=a+3;x[b.ni++]=a+2;}const a=f+(K-1)*2;x[b.ni++]=a;x[b.ni++]=a+1;x[b.ni++]=a+2;
  }
  m.sway=old;
}
export interface CocoOptions{height:number;lean:V3;crown:number;seed:number;fronds?:number;fine?:number;foot?:number;sway?:number;turn?:number;
  /** Leaves given one by one: their ribs in world coordinates, how far they are turned about the rib. */
  ribs?:readonly {path:readonly V3[];roll?:number;blade?:number}[];
  /** How many short young leaves stand in the middle. */
  heart?:number;
  /** The way the trunk takes, in world coordinates, when it does not simply lean. */
  trunk?:readonly V3[];look?:FrondLook}
/** A coconut palm; lean is where the crown ends up, seen from the foot. */
export function coco(m:Mesher,x:number,y:number,z:number,o:CocoOptions){
  const r=random(o.seed),H=o.height,bark=finish('bark',0x968f84,{gloss:.15}),n=16,pts:V3[]=[],R:number[]=[],[lx,,lz]=o.lean,foot=o.foot??.19,sway=o.sway??1;
  for(let i=0;i<=n;i++){const t=i/n,k=1-Math.pow(1-t,2.1);pts.push([x+lx*(k*.72+t*.28),y-.3+(H+.3)*t,z+lz*(k*.72+t*.28)]);R.push(foot*mix(1,.56,Math.pow(t,.6))*(1+.55*Math.pow(1-t,14))*(t>.93?1.12:1));}
  if(o.trunk){const q=o.trunk,at=[0];for(let i=1;i<q.length;i++)at.push(at[i-1]+Math.hypot(q[i][0]-q[i-1][0],q[i][1]-q[i-1][1],q[i][2]-q[i-1][2]));for(let i=0,k=0;i<=n;i++){const d=at[at.length-1]*i/n;while(k<q.length-2&&at[k+1]<d)k++;const t=clamp((d-at[k])/Math.max(1e-9,at[k+1]-at[k]),0,1);pts[i]=[mix(q[k][0],q[k+1][0],t),mix(q[k][1],q[k+1][1],t),mix(q[k][2],q[k+1][2],t)];}}
  m.bucket='leaf';m.sway=0;m.tube(pts,R,bark,9);
  const top=pts[n],c=o.crown,F=o.fronds??19,fine=o.fine??1,look=o.look??COCO,before=m.piles.get(m.zone+'|leaf')?.n??0;
  if(o.ribs)o.ribs.forEach((q,i)=>frond(m,{length:c,rise:0,bow:0,path:q.path,roll:q.roll??0,pairs:Math.round(66*fine),blade:c*(q.blade??.35),width:c*.027/Math.sqrt(fine),bare:.07,lift:.05,hang:.80,sweep:[.30,1.0],thick:.045,segs:4,twist:1.9,look,sway},o.seed*131+i));
  else for(let i=0;i<F;i++){const g=i/F,a=(o.turn??0)+i*2.39996+(r()-.5)*.35,young=1-g,rise=mix(-.35,1.32,Math.pow(young,.8))+(r()-.5)*.16;
    m.at(top[0],top[1]-.05,top[2],-a,()=>frond(m,{length:c*mix(1.18,1.0,young)*(.92+r()*.16),rise,bow:mix(1.0,1.55,1-Math.abs(young-.45))+(r()-.5)*.25,late:1.25,pairs:Math.round(50*fine),blade:c*.37,width:c*.032/Math.sqrt(fine),bare:.16,lift:mix(-.25,.35,young),hang:mix(.95,.6,young),sweep:[.25,.95],thick:.045,segs:fine<.6?2:3,twist:.7,look,sway},o.seed*131+i));}
  // the heart of the crown: short young leaves that hide where the long ones begin
  if(o.ribs)for(let i=0,k=o.heart??9;i<k;i++){const a=i*2.39996+o.seed,e=mix(.15,1.35,(i%5)/4);m.at(top[0],top[1]-.12,top[2],-a,()=>frond(m,{length:c*mix(.42,.62,(i%4)/3),rise:e,bow:.9,late:1.3,pairs:Math.round(26*fine),blade:c*.20,width:c*.026/Math.sqrt(fine),bare:.05,lift:.1,hang:.6,sweep:[.4,1.05],thick:.035,segs:3,twist:1.6,look,sway},o.seed*177+i));}
  shade(m,before,top,c);
  // boots of old leaves, and the nuts
  m.sway=0;for(let i=0;i<(fine<.3?0:7);i++){const a=r()*6.28,q=.13+r()*.12;m.sphere(top[0]+Math.cos(a)*q,top[1]-.22-r()*.16,top[2]+Math.sin(a)*q,.085+r()*.03,finish('leaf',i%3?0x6f8a3a:0x9a8a3e,{gloss:.4}),8,1.2);}
  m.bucket='prop';
}
/** What hangs in the shade of other leaves of the same crown gets darker: a small shadow map along the sun, kept in the colours. */
function shade(m:Mesher,from:number,top:V3,crown:number){
  const b=m.piles.get(m.zone+'|leaf');if(!b)return;const u=norm(cross(SUN,[0,0,1])),v=cross(u,SUN),n=40,R=crown*1.25,cell=2*R/n,seen:number[][]=Array.from({length:n*n},()=>[]),spot=(i:number)=>{const p:V3=[b.pos[i*3]-top[0],b.pos[i*3+1]-top[1],b.pos[i*3+2]-top[2]];return {a:Math.floor((p[0]*u[0]+p[1]*u[1]+p[2]*u[2]+R)/cell),c:Math.floor((p[0]*v[0]+p[1]*v[1]+p[2]*v[2]+R)/cell),h:p[0]*SUN[0]+p[1]*SUN[1]+p[2]*SUN[2]};};
  for(let i=from;i<b.n;i++){const q=spot(i);if(q.a>=0&&q.c>=0&&q.a<n&&q.c<n)seen[q.a*n+q.c].push(q.h);}
  for(let i=from;i<b.n;i++){const q=spot(i);if(q.a<0||q.c<0||q.a>=n||q.c>=n)continue;let k=0;for(const h of seen[q.a*n+q.c])if(h>q.h+.16)k++;const s=mix(.62,1,Math.exp(-k*.14));for(let j=0;j<3;j++)b.tint[i*4+j]=Math.round(b.tint[i*4+j]*s);}
}
/** Palms that live in pots: a sheaf of stems, each with its leaf. */
export function potted(m:Mesher,x:number,y:number,z:number,o:{kind:'kentia'|'areca';height:number;count:number;seed:number;spread?:number;from?:number;to?:number;fine?:number;aim?:readonly (readonly [number,number,number])[];ribs?:readonly {path:readonly V3[];roll?:number;blade?:number;pairs?:number;wide?:number;lift?:number;hang?:number}[]}){
  const r=random(o.seed),K=o.kind==='kentia',look=K?KENTIA:ARECA,fine=o.fine??1;m.bucket='leaf';
  const one=(a:number,H:number,rise:number,bow:number,i:number)=>{const q=(K?.06:.10)*Math.sqrt(r());m.at(x+Math.cos(a+1)*q,y,z+Math.sin(a+1)*q,-a,()=>frond(m,{length:H,rise,bow,late:K?2.1:1.8,pairs:Math.round((K?25:30)*fine),blade:H*(K?.21:.20),width:H*(K?.0175:.0155)/Math.sqrt(fine),bare:K?.44:.40,lift:K?.12:.38,hang:K?.62:.42,sweep:K?[.30,.95]:[.45,1.0],thick:K?.017:.013,look,twist:K?.5:.6,sway:.5},o.seed*97+i));};
  if(o.aim)o.aim.forEach(([a,k,b],i)=>one(a,o.height*k,1.36,b,i+500));
  if(o.ribs)o.ribs.forEach((q,i)=>frond(m,{length:1,rise:0,bow:0,path:q.path,roll:q.roll??0,pairs:Math.round((q.pairs??(K?22:26))*fine),blade:o.height*(q.blade??(K?.20:.19)),width:o.height*(q.wide??(K?.0165:.0160))/Math.sqrt(fine),bare:K?.40:.42,lift:q.lift??(K?.10:.30),hang:q.hang??(K?.55:.50),sweep:K?[.30,.95]:[.40,1.0],thick:K?.015:.012,segs:4,look,twist:.55,sway:.5},o.seed*61+i));
  for(let i=0;i<o.count;i++){const g=i/Math.max(1,o.count-1),a=mix(o.from??0,o.to??6.283,(i*.618034)%1)+(r()-.5)*.3;one(a,o.height*mix(1.12,.62,g)*(.93+r()*.14),mix(1.5,1.12,g)+(r()-.5)*.06,mix(.85,1.55,g)*(o.spread??1),i);}
  if(!K)for(let i=0;i<9;i++){const a=r()*6.28,q=.04+r()*.09,h=o.height*(.28+r()*.2);m.sway=0;m.tube([[x+Math.cos(a)*q,y,z+Math.sin(a)*q],[x+Math.cos(a)*q*1.5,y+h*.5,z+Math.sin(a)*q*1.5],[x+Math.cos(a)*q*2.4,y+h,z+Math.sin(a)*q*2.4]],[.017,.014,.010],finish('leaf',0xa8a548,{gloss:.5}),6);}
  m.sway=0;m.bucket='prop';
}
/** One blade by itself, from a to b, w wide at its middle; n is roughly the way it faces, sag how far its middle bends towards d. */
export function blade(m:Mesher,a:V3,b:V3,w:number,o:{n:V3;sag?:number;d?:V3;look:FrondLook;tone?:number;sway?:number;tip?:number}){
  const K=7,q=m.open((K+1)*2,K*6),f=q.n,d=o.d??[0,1,0],g=o.sag??0,P=(t:number):V3=>{const k=4*t*(1-t)*g;return [mix(a[0],b[0],t)+d[0]*k,mix(a[1],b[1],t)+d[1]*k,mix(a[2],b[2],t)+d[2]*k];};
  for(let i=0;i<=K;i++){const t=i/K,p=P(t),e=norm([P(Math.min(1,t+.04))[0]-P(Math.max(0,t-.04))[0],P(Math.min(1,t+.04))[1]-P(Math.max(0,t-.04))[1],P(Math.min(1,t+.04))[2]-P(Math.max(0,t-.04))[2]]),x=norm(cross(e,o.n)),n=norm(cross(x,e)),h=w*.5*Math.pow(Math.sin(Math.PI*clamp(.06+.94*Math.pow(t,.82),0,1)),.85)*(t>.98?.05:1);
    for(const s of [-1,1])m.put(q,p[0]+x[0]*s*h-n[0]*h*.22,p[1]+x[1]*s*h-n[1]*h*.22,p[2]+x[2]*s*h-n[2]*h*.22,n[0]+x[0]*s*.34,n[1]+x[1]*s*.34,n[2]+x[2]*s*.34,(s+1)/2,t,o.look.leaf,(o.sway??.3)*(.4+.6*t),bend(o.look.leaf.c,o.look.tip,(o.tone??0)*(o.tip===undefined?1:mix(1,o.tip,t))));}
  for(let i=0;i<K;i++){const c=f+i*2,x=q.idx;x[q.ni++]=c;x[q.ni++]=c+1;x[q.ni++]=c+3;x[q.ni++]=c;x[q.ni++]=c+3;x[q.ni++]=c+2;}
}
/** A bare rib. */
export function rib(m:Mesher,path:readonly V3[],r0:number,r1:number,look:FrondLook,sway=.3){const old=m.sway;m.sway=sway*.5;m.tube(path,path.map((_,i)=>mix(r0,r1,i/(path.length-1))),look.stem,7);m.sway=old;}
/** A leaf that came down in the wind and lies on something flat: o origin, u along the rib, n away from the surface. */
export function fallen(m:Mesher,o:V3,u:V3,n:V3,length:number,seed:number,blade=.34,pairs=17,width=.030){
  const w=norm(cross(u,n)),v=norm(cross(w,u));void len;m.bucket='leaf';m.frame(o,norm(u),v,w,()=>frond(m,{length,rise:.05,bow:.10,pairs,blade:length*blade,width:length*width,bare:.10,lift:.04,hang:.02,sweep:[.35,.95],thick:.022,look:DRY,twist:.3,sway:0},seed));m.bucket='prop';
}
export {smooth};
