import {SEA,RAD,ROAD,SHIFT,TUNNEL,beside,clamp,curve,mix,onRoad,roadAt,smooth} from './roche-plan.ts';

/** 洛希极限 · the ground, from the kerb to mountains sixty kilometres away. Heights in metres over the road at the first picture; the sea lies at SEA.
 *  Every skyline the pictures show was measured (azimuth, elevation) and is held here as a table; the distances are chosen, the angles are not. */
// ---------------------------------------------------------------- noise
const perm=new Uint8Array(512);{let s=20261227;const p=Array.from({length:256},(_,i)=>i);for(let i=255;i>0;i--){s=Math.imul(s^s>>>15,2246822519)+i|0;const j=(s>>>0)%(i+1);[p[i],p[j]]=[p[j],p[i]];}for(let i=0;i<512;i++)perm[i]=p[i&255];}
const GX=new Float64Array(256),GY=new Float64Array(256);for(let i=0;i<256;i++){GX[i]=Math.cos(i*Math.PI/128);GY[i]=Math.sin(i*Math.PI/128);}
export function noise(x:number,y:number):number{const X=Math.floor(x),Y=Math.floor(y),a=x-X,b=y-Y,i=X&255,j=Y&255,u=a*a*a*(a*(a*6-15)+10),v=b*b*b*(b*(b*6-15)+10),A=perm[perm[i]+j],B=perm[perm[i+1]+j],C=perm[perm[i]+j+1],D=perm[perm[i+1]+j+1];
  const p=GX[A]*a+GY[A]*b,q=GX[B]*(a-1)+GY[B]*b,r=GX[C]*a+GY[C]*(b-1),s=GX[D]*(a-1)+GY[D]*(b-1);return 1.5*(p+u*(q-p)+v*(r+u*(s-r)-p-u*(q-p)));}
export function fbm(x:number,y:number,o:number,gain=.5):number{let a=1,s=0,t=0;for(let i=0;i<o;i++){s+=a*noise(x,y);t+=a;a*=gain;const n=x*1.62-y*1.21+13.7;y=x*1.21+y*1.62-7.1;x=n;}return s/t;}
/** sharp crests and rounded gullies, as rain leaves them: 0…1, crest at 1 */
export function ridges(x:number,y:number,o:number,gain=.5):number{let a=1,s=0,t=0,w=1;for(let i=0;i<o;i++){let n=1-Math.abs(noise(x,y))*1.65;n*=n;s+=a*n*w;t+=a;w=clamp(n*1.3);a*=gain;const m=x*1.62-y*1.21+3.7;y=x*1.21+y*1.62-17.1;x=m;}return s/t;}
const smax=(a:number,b:number,k:number)=>{const h=clamp(.5+.5*(a-b)/Math.max(k,.001));return mix(b,a,h)+k*h*(1-h);};

// ---------------------------------------------------------------- skylines: azimuth → elevation, azimuth → distance
const line=(e:[number,number][],d:[number,number][])=>{const E=curve(e),D=curve(d);return {el:E,dist:D,height:(az:number)=>1.7+D(az)*Math.tan(E(az)*RAD)};};
/** the dark mountain on the left */
export const LEFT=line([[-115,5.5],[-95,7.4],[-78,8.2],[-62,6.6],[-50,5.0],[-40,3.6],[-32,2.5],[-26,2.05],[-22,1.95],[-21,1.72],[-20,1.38],[-19,.75],[-17,-.6],[-14.5,-2.1],[-13,-3.25],[-11,-4.4],[-9,-5.15],[-7,-5.75],[-5,-6.35],[-4,-6.75],[-3,-7.5],[-2,-8.5],[0,-9.6],[3,-11]],[[-115,900],[-80,1000],[-50,1150],[-30,1320],[-20,1430],[-14,1540],[-9,1640],[-4,1660],[0,1560]]);
/** the green spur before it, with the tracks across its face */
export const SPUR=line([[-60,2.4],[-44,1.0],[-32,-1.2],[-24,-2.9],[-18,-4.1],[-13.6,-5.0],[-10.4,-6.1],[-7.2,-6.95],[-5,-7.45],[-1.8,-8.35],[.3,-9.65],[2,-10.65],[3.5,-11.8],[5,-13.2],[6.5,-14.6]],[[-60,640],[-30,900],[-14,1010],[-7,1060],[-1,1010],[5,860]]);
/** the peninsula across the first water, down to the point with the village */
export const POINT=line([[-60,1.2],[-40,1.9],[-28,2.0],[-20,1.5],[-16,1.25],[-15,1.12],[-14,.95],[-13,.5],[-12,-.1],[-11,-.32],[-10,-.48],[-9,-.68],[-8,-.62],[-7,-.55],[-6,-.68],[-5,-.86],[-4.5,-.84],[-4,-.7],[-3.2,-.5],[-2.4,-.58],[-1.5,-.64],[-.8,-.7],[0,-.8],[1,-.88],[2,-.93],[3,-.9],[4,-1.0],[5,-1.16],[6,-1.1],[6.4,-1.2],[7,-1.45],[9,-1.7]],[[-60,7600],[-20,8600],[-8,8800],[0,9500],[7,10200],[9,10300]]);
/** the long range behind everything, and the paler one behind that */
export const RANGE=line([[-70,.4],[-45,.8],[-30,1.0],[-20,.9],[-16,.7],[-14,.62],[-13,.8],[-12,1.0],[-11,1.15],[-10,1.32],[-9.4,1.42],[-8,1.28],[-7,1.14],[-6,1.18],[-5,1.08],[-4,1.02],[-3,1.13],[-2,1.18],[-1.2,1.5],[-.6,1.6],[0,1.42],[1,1.48],[2,1.33],[3,1.28],[4,1.24],[5,1.18],[6,1.08],[7,1.18],[8,1.08],[9,1.08],[10,1.12],[11,1.0],[13,.86],[15,.72],[18,.46],[20,.2],[22,-.1],[24,-.36],[26,-.6]],[[-70,24000],[-10,27000],[10,28500],[26,30000]]);
export const PEAKS=line([[-40,1.2],[-20,1.4],[-14,1.62],[-13,2.0],[-12,2.42],[-11.3,2.68],[-10.5,2.42],[-10,2.2],[-9,1.98],[-8,1.8],[-6,1.7],[-4,1.62],[0,1.86],[3,1.72],[6,1.88],[8,1.62],[11,1.45],[15,1.2],[20,.9],[24,.6],[28,.2],[31,-.4]],[[-40,52000],[31,56000]]);
/** where land meets water in front of the town */
export const SHORE=curve([[-180,9e4],[-100,9e4],[-80,3900],[-40,3900],[-16,3650],[-13,3850],[-10,3900],[-6,3650],[-2,3480],[0,3330],[3,3280],[6,3230],[9,3180],[12,2880],[15,2520],[20,2240],[30,2050],[45,1900],[60,1780],[80,1650],[100,1720],[118,2100],[126,9e4],[180,9e4]]);

// ---------------------------------------------------------------- our own mountain: a crest line with shoulders
type Top=[x:number,z:number,y:number,steep:number];
const CREST:Top[]=[[-420,1500,300,.85],[-120,1050,250,.9],[120,760,205,1.0],[260,520,152,1.1],[205,330,96,1.25],[112,205,62,1.45],[64,132,40,1.6],[57,74,17,1.4],[68,14,2.6,.95],[76,-50,-4.5,.8],[100,-118,-14.5,.74],[168,-184,-27.5,.74],[252,-222,-35.5,.74],[326,-300,-37,.74],[430,-410,-62,.74],[540,-560,-112,.74],[640,-760,-176,.74],[700,-980,-222,.74]];
const EASTERN:Top[]=[[260,520,152,1.1],[520,560,120,.95],[820,470,60,.85],[1090,330,-40,.8],[1330,190,-150,.8]],SOUTH:Top[]=[[-420,1500,300,.85],[-900,1250,250,.85],[-1250,700,170,.85],[-1500,200,190,.85]];
/** A massif: every length of crest carries its own two flanks, round on top, steep in the middle, long at the foot, with gullies running straight down them; the flanks melt into each other. */
function massif(pts:Top[],x:number,z:number,floor:number,deep:number,melt:number):number{
  let y=floor-40,along=0;for(let i=0;i<pts.length-1;i++){const [ax,az,ah,ak]=pts[i],[bx,bz,bh,bk]=pts[i+1],dx=bx-ax,dz=bz-az,len=Math.hypot(dx,dz),t=clamp(((x-ax)*dx+(z-az)*dz)/(len*len)),d=Math.hypot(ax+dx*t-x,az+dz*t-z),top=mix(ah,bh,t)-floor,w=top/mix(ak,bk,t),q=d/w;
    if(q<1.7&&top>0){let h=top*Math.pow(Math.cos(q/1.7*Math.PI/2),1.3);if(deep>0){const l=along+t*len,side=dx*(z-az)-dz*(x-ax)>0?91.3:0,g=ridges(l*.0062+side,d*.0016+i*.07,4,.5);h-=(1-g)*deep*top*smooth(.10,.75,q)*smooth(1.7,1.0,q);}y=smax(y,floor+h,melt);}along+=len;}
  return y;
}
/** the hills over the two portals */
const MOUNDS:[number,number,number,number][]=[[43,124,46,30],[271,-309,-22,30]];
/** The tunnel is drawn whole in both places, and so runs on for sixty metres behind the point where a visitor is taken from one to the other. The hill has to hide all of it. */
const HALF=TUNNEL.to-TUNNEL.b,TUBES=[0,1].map(upper=>Array.from({length:28},(_,i)=>{const d=(upper?-2:8)+i*4,low=d<=HALF,r=roadAt(low?TUNNEL.b+d:TUNNEL.from+d-HALF),k=upper?(low?1:0):low?0:-1;return [r.x+SHIFT[0]*k,r.y+SHIFT[1]*k,r.z+SHIFT[2]*k] as const;}));
/** never thinner than this over the vault */
function lid(x:number,z:number):number{let y=-1e9;for(const t of TUBES){const [ax,,az]=t[0],[bx,,bz]=t[27];if(Math.hypot(x-(ax+bx)/2,z-(az+bz)/2)>105)continue;let best=1e9,h=0;for(const [px,py,pz] of t){const d=(x-px)**2+(z-pz)**2;if(d<best){best=d;h=py;}}y=Math.max(y,h+10.5-Math.pow(Math.max(0,Math.sqrt(best)-6),1.25)*.55);}return y;}
/** the grass top inside the bend, from where everything can be seen at once */
export const KNOLL={x:74,z:-50,h:11.2,w:20};
/** the land without roads: metres over the first picture's road */
export function wild(x:number,z:number):number{
  const r=Math.hypot(x,z),az=Math.atan2(x,-z)/RAD;
  // ---- the plain: a tilted valley floor running out to the shore, then water
  const shore=SHORE(az)*(1+.035*noise(az*.11+3,r*.0004)+.012*noise(az*.6,7.7)),out=(shore-r)/shore;
  let y=SEA+(out>0?3.2+Math.min(out*9,5)+26*smooth(1500,820,r)+34*smooth(900,420,r)+3*fbm(x*.004,z*.004,3):-30);
  if(r<4600){
    const calm=smooth(150,520,r),w1=noise(x*.0021+4.1,z*.0021)*70*calm,w2=noise(x*.0021-9.3,z*.0021+2.2)*70*calm,fine=fbm(x*.021,z*.021,4,.55);
    let m=massif(CREST,x+w1,z+w2,SEA+20,.34*calm,7);
    if(r<900){/* the valley side of the road falls away from its kerb, all the way down */const {s,u}=onRoad(x,z,undefined,true),p=roadAt(s),dx=x-p.x,dz=z-p.z,d=Math.hypot(dx,dz);m+=KNOLL.h*Math.exp(-((x-KNOLL.x)**2+(z-KNOLL.z)**2)/(2*KNOLL.w*KNOLL.w));
      if(u<0){const off=Math.abs(dx*Math.sin(p.heading)-dz*Math.cos(p.heading))/Math.max(d,1),v=p.y-.30*d-(.30+.14*smooth(90,150,s))*Math.max(0,d-9)*smooth(9,60,d)+(d>14?fbm(x*.034,z*.034,3)*3.2*smooth(14,46,d)-(1-ridges(s*.011+4,d*.004,3,.5))*34*smooth(40,190,d):0);m=mix(Math.min(m,Math.max(v,SEA+16)),m,smooth(.35,.95,off)*smooth(2,30,d));}}
    m=smax(m,massif(EASTERN,x+w1,z+w2,SEA+4,.36*calm,26),14);m=smax(m,massif(SOUTH,x+w1,z+w2,SEA+30,.36,30),20);
    m+=fine*9*smooth(SEA+30,SEA+110,m)*smooth(210,520,r);
    for(const [px,pz,top,w] of MOUNDS){const q=((x-px)**2+(z-pz)**2)/(w*w);if(q<6)m=smax(m,top-w*1.5*(Math.sqrt(1+q*.9)-1),6);}
    // ---- the dark mountain on the left, held to its skyline
    if(r>420&&(az<14||az>150)){const a=az>150?-115:az,D=LEFT.dist(a),H=Math.max(LEFT.height(a)-SEA,.5),t=(r-D)/(r<D?Math.max(H,60)/.50:Math.max(H,60)/.62),k=Math.abs(t),fold=ridges(az*.13+w1*.004,r*.0011+w2*.003,5,.52);let l=k<1.55?H*Math.pow(Math.cos(Math.min(k/1.55,1)*Math.PI/2),1.25):0;l+=((fold-.62)*92*smooth(.05,.55,k)*smooth(1.5,1.,k)+fine*6)*smooth(8,60,l);l=Math.min(l,H+2)*smooth(430,760,r);if(H>1&&l>.3)y=smax(y,SEA+l*smooth(-125,-100,a)-3+7*smooth(0,24,l),18*smooth(0,40,H));}
    if(r>330&&r<2300&&az>-75&&az<6.5){const D=SPUR.dist(az),H=Math.max(SPUR.height(az)-SEA,.5),t=(r-D)/(r<D?Math.max(H,40)/.36:Math.max(H,40)/.52),k=Math.abs(t),f=ridges(az*.21+w1*.005+40,r*.0014,4,.5);let l=k<1.7?H*Math.pow(Math.cos(Math.min(k/1.7,1)*Math.PI/2),1.2):0;l+=((f-.6)*8*smooth(.12,.5,k)*smooth(1.6,1.1,k)+fine*2.0)*smooth(5,40,l);l=Math.min(l,H+1)*smooth(-75,-58,az)*smooth(330,520,r);if(l>.3)y=smax(y,SEA+l-3+7*smooth(0,20,l),12*smooth(0,30,l));}
    y=smax(y,m,14);if(r<560)y=smax(y,lid(x,z),5);
  }
  if(r>4200){
    const land=(L:{height:(a:number)=>number;dist:(a:number)=>number},lo:number,hi:number,front:number,back:number,rough:number,f:number,foot=1.1)=>{if(az<lo||az>hi)return;const D=L.dist(az),H=L.height(az)-SEA;if(H<2)return;const t=r<D?(D-r)/front:(r-D)/back;if(t>1.15)return;const n=ridges(az*f+r*f*.00021,r*f*.00026-az*f*.12,5,.52),lip=1+.022*noise(az*3.1*f,1.5)+.012*noise(az*9.7*f,4.5);let h=H*lip*Math.pow(Math.max(0,1-Math.pow(t,1.15)),1.05);h-=(1-n)*rough*H*smooth(.02,.45,t)*smooth(foot,foot*.46,t);const e=smooth(0,2.5,az-lo)*smooth(0,2.5,hi-az);y=Math.max(y,SEA+h*e);};
    land(POINT,-75,8.6,az<0?mix(620,900,smooth(-3,0,az)):900,1500,.42,.9,.84);land(RANGE,-85,25.6,6500,6000,.62,.42);land(PEAKS,-48,30.6,9000,9000,.5,.3);
    // ---- flats: salt pans before the peninsula, the long spit, a few islands under the planet
    if(az>-17&&az<-2.6&&r>5900){const d=mix(7500,6250,smooth(-5,-11,az)),f=smooth(d-60,d+160,r+230*noise(az*1.3,3.3)+90*noise(az*4.1,r*.0016))*smooth(9000,8500,r)*smooth(-17,-15,az)*smooth(-2.6,-4.2,az);y=Math.max(y,SEA+f*3.4-1);}
    if(az>1.2&&az<19){const d=10550+90*Math.sin(az*.7)+(az-5)*24;y=Math.max(y,SEA+4.2*smooth(170,90,Math.abs(r-d))*smooth(1.2,2.4,az)*smooth(19,16,az)-1);}
    for(const [a,d,h,w] of ISLES){const e=((az-a)*RAD*d/w)**2+((r-d)/(w*.9))**2;if(e<4)y=Math.max(y,SEA+h*Math.exp(-e*1.4)*(1+.35*fbm(x*.0021,z*.0021,4))-h*.10);}
  }
  return y;
}
/** azimuth, distance, height, half width */
export const ISLES:[number,number,number,number][]=[[27.5,17500,330,1500],[31.5,18500,210,1100],[41,14500,190,900],[44.5,15500,330,1300],[58,20500,420,2100],[70,17000,260,1500],[83,21000,480,2400],[35.6,9200,64,300],[52,8200,90,340]];

// ---------------------------------------------------------------- beside the road
/** how high the bank stands over the road, eight metres to the right; and the low lip on the valley side */
const bankR=curve([[-104,9],[-92,6.5],[-75,3.9],[-55,2.9],[-41,2.75],[-28,2.9],[-20,3.05],[-12,3.35],[-4,3.2],[4,3.0],[14,3.1],[28,3.3],[45,3.6],[70,4.0],[100,4.6],[140,5.6],[180,6.6],[215,7.4],[260,8.4],[330,9],[400,9],[424,11]]);
const bankL=curve([[-104,8],[-94,4],[-82,1.2],[-60,.4],[-44,-.5],[-20,-.8],[-4,-.5],[6,.35],[14,1.0],[24,1.35],[36,1.25],[48,.8],[60,.2],[90,-1.2],[150,-1.6],[195,-.4],[214,-.2],[232,-.3],[250,-1.2],[330,-1.6],[404,-1.0],[420,3],[430,8]]);
/** the look-out: a widening on the valley side of the bend */
export const LOOKOUT={s:214,u:-8.2,half:15,deep:6.4};
export const pad=(s:number)=>smooth(LOOKOUT.half+4,LOOKOUT.half-3.5,Math.abs(s-LOOKOUT.s))*LOOKOUT.deep;
/** the lay-by where the car waits */
export const LAYBY={s:-49,u:3.75};
export const bay=(s:number)=>smooth(8.2,5.2,Math.abs(s-LAYBY.s-.4))*2.15;
/** the way up to the hill top: stations of the path, in metres along and beside the road; up the cut it goes straight, so that the steps lie level */
export const PATH:[number,number][]=[[-52.0,5.6],[-52.5,7.7],[-53.1,10.0],[-52.7,12.4],[-50.2,15.0],[-45.8,17.4],[-39,20.2],[-30,24.8],[-20,30.5],[-8,38],[5,46],[18,54],[30,61],[40,66.5],[48.5,70.2]];
const track=PATH.map(([s,u])=>beside(s,u));
export function pathAt(x:number,z:number):{d:number;t:number}{let best=1e9,t=0;for(let i=0;i<track.length-1;i++){const [ax,,az]=track[i],[bx,,bz]=track[i+1],dx=bx-ax,dz=bz-az,k=clamp(((x-ax)*dx+(z-az)*dz)/(dx*dx+dz*dz)),d=Math.hypot(ax+dx*k-x,az+dz*k-z);if(d<best){best=d;t=i+k;}}return {d:best,t};}
/** before the two mouths of the tunnel the road grows as wide as the vault, so that the banks end behind its stones */
const mouth=(s:number,from:number)=>smooth(from,3,Math.min(Math.abs(s-TUNNEL.a),Math.abs(TUNNEL.b-s)));
/** how far out the road reaches on either side: the foot of the bank to the right, the kerb to the left */
export const footR=(s:number)=>ROAD.foot+bay(s)+.45*mouth(s,9),footL=(s:number)=>-ROAD.kerb+pad(s)+1.30*mouth(s,12);
/** the hill over the tunnel's mouths: how high it stands above the road there, how far in it still follows the wall */
export const ROOF={top:8.2,deep:26};
const memo={x:NaN,z:NaN,y:0};
/** the ground as it is walked on and drawn, roads and all */
export function ground(x:number,z:number,near?:number):number{
  if(memo.x===x&&memo.z===z)return memo.y;
  const {s,u}=onRoad(x,z,near),y=grade(x,z,s,u);memo.x=x;memo.z=z;memo.y=y;return y;
}
export function grade(x:number,z:number,s:number,u:number):number{
  const a=Math.abs(u);if(a>120)return wild(x,z);
  if(s<=TUNNEL.a-.01||s>=TUNNEL.b+.01){/* over the two mouths the hill closes again */const at=s<TUNNEL.a?TUNNEL.a:TUNNEL.b,d=Math.abs(s-at);if(d>ROOF.deep||a>60)return wild(x,z);
    const w=wild(x,z),y0=roadAt(at).y,[ex,,ez]=beside(at,u),rim=grade(ex,ez,at,u),top=y0+ROOF.top,over=mix(top,rim,smooth(8.6,10.5,a));return mix(over,Math.max(w,over-d*.16),smooth(0,ROOF.deep*.85,d))+(d<1.2?0:(noise(x*.21,z*.21)*.35)*smooth(1.2,5,d));}
  const y0=roadAt(s).y,ends=Math.min(s-TUNNEL.a,TUNNEL.b-s);
  let near:number;
  if(u>=0){const f=footR(s);if(u<=ROAD.half)return y0;if(u<=f)return y0+.02+.06*smooth(ROAD.half,ROAD.gutter,u);const b=bankR(s)-.22,t=(u-f)/(4.1+b*.10);near=y0+.08+.26*smooth(f,f+.12,u)+b*(t<1?Math.pow(Math.sin(Math.min(t,1)*Math.PI/2),1.12):1)+Math.max(0,u-f-4.6)*.10;}
  else{const p=footL(s)+ROAD.kerb;if(a<=-ROAD.kerb+p)return a<=ROAD.half?y0:y0+.03;const e=a+ROAD.kerb-p,b=bankL(s);near=y0+.12+(b>0?b*smooth(0,2.6,e)-Math.max(0,e-3.2)*.42:b*smooth(0,3.4,e)-Math.max(0,e-2.4)*.52);}
  near+=(fbm(x*.31,z*.31,3)*.30+fbm(x*.09+5,z*.09,2)*.55)*smooth(.1,3.2,u>=0?a-footR(s):a-footL(s));
  const w=wild(x,z),d=a-(u>=0?footR(s):footL(s)),far=u>=0?clamp(w,y0-1-d*.55,y0+1.2+d*1.15):clamp(w,y0-1.6-d*.95,y0+2+d*.9);
  const k=u>=0?smooth(8,24,a):smooth(5.5,20,a-pad(s));return mix(near,far,k*smooth(0,10,ends)+(1-smooth(0,10,ends))*k);
}

// ---------------------------------------------------------------- the round map: the whole land as one picture, fine where the pictures look, coarse behind the back
const U:[number,number][]=[[-180,0],[-80,570],[-30,1070],[50,3070],[100,3570],[180,4096]],V:[number,number][]=[[30,0],[150,96],[400,206],[3000,746],[12000,926],[64000,1024]];
export const azAt=(u:number)=>{const p=((u%1)+1)%1*4096;let i=0;while(i<U.length-2&&U[i+1][1]<=p)i++;return mix(U[i][0],U[i+1][0],(p-U[i][1])/(U[i+1][1]-U[i][1]));};
export const uAt=(az:number)=>{let i=0;while(i<U.length-2&&U[i+1][0]<=az)i++;return mix(U[i][1],U[i+1][1],(az-U[i][0])/(U[i+1][0]-U[i][0]))/4096;};
export const rAt=(v:number)=>{const p=clamp(v)*1024;let i=0;while(i<V.length-2&&V[i+1][1]<=p)i++;return V[i][0]*Math.pow(V[i+1][0]/V[i][0],(p-V[i][1])/(V[i+1][1]-V[i][1]));};
export const vAt=(r:number)=>{const q=clamp(r,30,64000);let i=0;while(i<V.length-2&&V[i+1][0]<=q)i++;return mix(V[i][1],V[i+1][1],Math.log(q/V[i][0])/Math.log(V[i+1][0]/V[i][0]))/1024;};
export const MAP_GLSL=/* glsl */`
vec2 mapAt(vec2 p){float r=clamp(length(p),30.,64000.),a=atan(p.x,-p.y)*57.29577951;
  float u=a<-80.?(a+180.)*5.7:a<-30.?570.+(a+80.)*10.:a<50.?1070.+(a+30.)*25.:a<100.?3070.+(a-50.)*10.:3570.+(a-100.)*6.575;
  float l=log(r),v=r<150.?(l-3.401197)*59.6497:r<400.?96.+(l-5.010635)*112.1502:r<3000.?206.+(l-5.991465)*268.0037:r<12000.?746.+(l-8.006368)*129.8426:926.+(l-9.392662)*58.5437;return vec2(u/4096.,v/1024.);}`;
/** the rows of the mesh: where the ground is near enough to show its steps they lie closer */
const ROWS:number[]=[];for(let j=0;j<176;j++){const at=(k:number)=>rAt(Math.pow(k/175,.94)*.985+.004),a=at(j),n=j<175&&a>5600&&a<9100?3:1;/* the flat shore across the water is seen almost edge on */for(let k=0;k<n;k++)ROWS.push(a*Math.pow(at(j+1)/a,k/n));}
export const rowAt=(j:number)=>ROWS[j];
export const MAP={w:4096,h:1024,cols:512,rows:ROWS.length};
/** where a line of sight from the first picture meets the ground */
export function meet(az:number,el:number,from=260):[number,number]{const s=Math.sin(az*RAD),c=-Math.cos(az*RAD),t=Math.tan(el*RAD);let r=from;while(r<60000&&wild(s*r,c*r)<1.7+t*r)r*=1.004;return [s*r,c*r];}
