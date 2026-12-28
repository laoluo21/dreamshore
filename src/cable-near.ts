import {Mesher,blend,paint,random,shade,type Paint,type V3} from './cable-kit.ts';
import {LIGHTS,bars,clutter,garment,iron,lamp,leaves,pvc,rust,steel,wood} from './cable-pieces.ts';
import {POST,POSTS,WALK} from './cable-plan.ts';

/** 微光索道 · everything within reach: the carved balustrade, the wet flags, and the building that leans out over them. */
const STONE=0x9f9a69,stone=paint('stone',0xb0a878,{r:.72,g:.66}),stoneT=paint('stone',STONE,{r:.80,g:.80,turn:true}),stoneTop=paint('stone',0x868060,{r:.58,g:.66,turn:true}),stoneDark=paint('stone',0x756650,{r:.85,g:.8}),EDGE=0xefe8d0;

/**
 * A rib of the openwork: a band following a line in the plane of the balustrade, with every edge
 * broken by hand. `line` maps 0..1 to [metres from the post, height].
 */
function rib(m:Mesher,line:(t:number)=>[number,number],n:number,wide:(t:number)=>number,x0:number,x1:number,b:number,p:Paint){
  const q:Paint={...p,c:shade(p.c,1.34),g:p.g*.35,r:.62};
  const at=(t:number,k:number,x:number):V3=>{const e=.004,[s,y]=line(t),[s0,y0]=line(Math.max(0,t-e)),[s1,y1]=line(Math.min(1,t+e)),l=Math.hypot(s1-s0,y1-y0)||1;return [x,y+(s1-s0)/l*k,-(s-(y1-y0)/l*k)];};
  const ring=(t:number):[number,number][]=>{const h=wide(t)/2;return [[-h+b,x1],[h-b,x1],[h,x1-b],[h,x0+b],[h-b,x0],[-h+b,x0],[-h,x0+b],[-h,x1-b]];};
  for(let i=0;i<8;i++)m.sheet((u,v)=>{const r=ring(u),a=r[i],c=r[(i+1)%8];return at(u,a[0]+(c[0]-a[0])*v,a[1]+(c[1]-a[1])*v);},n,1,i%2?q:p,{metric:[2.6,i%4===0?.07:i%2?.02:.08]});
}
function balustrade(m:Mesher){
  const P=POST.pitch,H0=POST.foot,H1=1.085;
  for(let v=0;v<3;v++)m.define('bay'+v,()=>{
    const d=random(1931+v*17);
    // the post: shaft, a groove full of shadow, and a thick cap people have leant on for sixty years
    m.slab(-POST.deep,0,-POST.long,0,POST.neck-.004,0,stone,.0062,EDGE);m.box(-POST.deep+.016,POST.neck-.01,-POST.long+.016,-.016,POST.neck+.02,-.016,stoneDark,'lrkf');
    m.slab(-POST.deep-.026,POST.neck+.016,-POST.long-.024,.020,POST.cap,.024,stoneTop,.0065,EDGE);
    // the rail; its inner edge has been polished by sleeves, a patch at a time
    const y0=1.078,y1=POST.rail,x0=-.214,x1=-.022,z0=-P-.02,z1=-POST.long+.02,e=.013;
    m.box(x0+.02,y0,z0,x1,y1-e,z1,stoneT,'lrb');m.quad([x0+.02,y1-e,z1],[x1-e*1.3,y1,z1],[x1-e*1.3,y1,z0],[x0+.02,y1-.004,z0],stoneTop);m.quad([x0+.02,y1-e,z0],[x0+.02,y1-e,z1],[x0+.02,y1-.003,z1],[x0+.02,y1-.003,z0],stoneT);
    m.slab(x0-.020,y0+.028,z0,x0+.03,y1+.004,z1,stoneT,.006,blend(STONE,EDGE,.6),'lrbt');
    const rubbed=Array.from({length:17},()=>d.in(0,1)),shine=(t:number)=>{const q=Math.min(15.999,t*16),i=Math.floor(q),h=q-i,s=h*h*(3-2*h);return shade(blend(STONE,0xdccfb8,.78),.70+.72*(rubbed[i]+(rubbed[i+1]-rubbed[i])*s));};
    for(let i=0;i<54;i++){const a=z1+(z0-z1)*i/54,b=z1+(z0-z1)*(i+1)/54,p:Paint={...stoneTop,c:shine((i+.5)/54),r:.40,g:.10},xm=x1-e*.38,ym=y1-e*.30;m.quad([x1,y1-e,a],[x1,y1-e,b],[xm,ym,b],[xm,ym,a],p);m.quad([xm,ym,a],[xm,ym,b],[x1-e*1.3,y1,b],[x1-e*1.3,y1,a],p);}
    // the openwork is one slab with holes sawn in it, no two alike: uprights every forty centimetres, four rows of rounded cells
    const cuts=[[.0,.40,.79,1.20,1.51,1.86,2.17,2.57],[.0,.33,.74,1.06,1.48,1.77,2.18,2.57],[.0,.37,.70,1.13,1.45,1.88,2.23,2.57]][v].map((q,i)=>q+(i&&i<7?d.in(-.02,.02):0)),R=4,step=(H1-H0)/R;
    const amp=Array.from({length:R+1},(_,j)=>j===0||j===R?0:d.in(.045,.072)),off=Array.from({length:R+1},()=>d.in(-.02,.02)),turnAt=Array.from({length:R+1},(_,j)=>j*Math.PI+d.in(-.5,.5)),wob=d.in(0,6);
    const rib=(j:number,q:number)=>H0+step*j+(j&&j<R?off[j]+amp[j]*Math.sin(q*3.95+turnAt[j])+.016*Math.sin(q*9.1+j*2.3+wob):0);
    const X1=-.052,X0=-.138,bev=.0065,N=20,face:Paint={...stoneT,g:.55},edge:Paint={...stoneT,c:blend(STONE,EDGE,.72),g:.22,r:.46},deep:Paint={...stoneT,c:shade(STONE,.84),g:.7};
    for(let k=0;k<7;k++)for(let j=0;j<R;j++){const a=cuts[k],b=cuts[k+1],wa=k?.024:.004,wb=k<6?.024:.004,lo=j?.024:.010,hi=j<R-1?.024:.010,n=d.in(2.7,4.2),skew=d.in(-.03,.03);
      const at=(u:number,t:number,grow:number):[number,number]=>{const s0=a+wa+grow,s1=b-wb-grow,s_=(s0+s1)/2+u*(s1-s0)/2+skew*t*(1-u*u)*.8,y0=rib(j,s_)+lo+grow,y1_=rib(j+1,s_)-hi-grow;return [s_,(y0+y1_)/2+t*(y1_-y0)/2];};
      const rim=(t:number):[number,number]=>{const s_=a+(b-a)*(t<0?0:t>1?1:t);return [s_,0];};void rim;
      // unit square, walked so that its corners and the middles of its sides are always met
      const ring=Array.from({length:N},(_,i)=>{const w=i/N*8,g=Math.floor(w),h=w-g;const c=(q:number):[number,number]=>([[1,-1],[1,0],[1,1],[0,1],[-1,1],[-1,0],[-1,-1],[0,-1]] as [number,number][])[q%8];const p0=c(g),p1=c(g+1);return [p0[0]+(p1[0]-p0[0])*h,p0[1]+(p1[1]-p0[1])*h] as [number,number];});
      const out=ring.map(([u,t]):[number,number]=>{const s_=a+(b-a)*(u+1)/2,l=rib(j,s_),h=rib(j+1,s_);return [s_,l+(h-l)*(t+1)/2];}),soft=ring.map(([u,t])=>{const q=Math.pow(Math.pow(Math.abs(u),n)+Math.pow(Math.abs(t),n),-1/n);return [u*q,t*q] as [number,number];}),hole=soft.map(([u,t])=>at(u,t,bev)),lip=soft.map(([u,t])=>at(u,t,0));
      const P3=([s_,y]:[number,number],x:number):V3=>[x,y,-POST.long-s_];
      for(let i=0;i<N;i++){const q=(i+1)%N;m.quad(P3(lip[i],X1),P3(out[i],X1),P3(out[q],X1),P3(lip[q],X1),face,{n:[1,0,0]});
        m.quad(P3(hole[i],X1-bev),P3(lip[i],X1),P3(lip[q],X1),P3(hole[q],X1-bev),edge);m.quad(P3(hole[i],X0),P3(hole[i],X1-bev),P3(hole[q],X1-bev),P3(hole[q],X0),deep);
        m.quad(P3(out[i],X0),P3(hole[i],X0),P3(hole[q],X0),P3(out[q],X0),face,{n:[-1,0,0]});}}
    // the foot
    m.slab(-.235,-.02,z0,.012,H0-.028,z1,stoneT,.008,EDGE,'lrt');m.slab(-.20,H0-.036,z0,-.014,H0+.008,z1,stoneT,.0062,blend(STONE,EDGE,.7),'lrt');
    leaves(m,d,.10,.02,-d.in(.6,2.3),.10,5,0x6a4c2a);
  });
  m.place('rail',14.15,()=>{POSTS.forEach((z,i)=>{const open=z>38.2&&z<43.4;if(!open&&z>-15.4)m.stamp('bay'+(z===POSTS.find(q=>q<3)?0:(i*2+1)%3),0,0,z,{c:0xffffff,g:.5});if(!open)m.block(-.27,z-.29,.03,z+.035,0,1.32);
      if(!open)m.block(-.24,z-POST.pitch,.012,z-POST.long,0,1.25);});
    // the last post stands alone
    const z=POSTS[POSTS.length-1];m.slab(-POST.deep,0,z-POST.long,0,POST.neck,z,stone,.0062,EDGE);m.box(-POST.deep+.016,POST.neck-.01,z-POST.long+.016,-.016,POST.neck+.02,z-.016,stoneDark,'lrkf');m.slab(-POST.deep-.026,POST.neck+.016,z-POST.long-.024,.020,POST.cap,z+.024,stoneTop,.0065,EDGE);
    // the outer face of the deck, seen from the car
    m.place('deck',20,()=>{for(let q=WALK.start;q>WALK.end;q-=P){m.box(-.34,-.62,Math.max(WALK.end,q-P),-.18,-.02,q,paint('concrete',0x6e665d,{r:.9,g:.9}),'lrbt');m.beam([-.30,-.35,q],[1.3,-2.4,q],.16,.26,paint('concrete',0x5d564f,{g:.8}));}});
  });
}
/** Flags: each one set by hand, none of them level, all of them wet. */
function flags(m:Mesher,x0:number,x1:number,z0:number,z1:number,y:number,seed:number,big=1){
  const d=random(seed);m.floor(x0,z0,x1,z1,y-.034,paint('litter',0x5c4a36,{r:.55,g:.7}));
  for(let z=z1;z>z0+.02;){const D=Math.min(z-z0,d.in(.42,.78)*big);let x=x0;const row=d.in(-.003,.003);while(x<x1-.02){let W=d.in(.48,.98)*big;if(x1-x-W<.34)W=x1-x;const g=.007,h=row+d.in(-.004,.004),a=d.in(-.007,.007),b=d.in(-.005,.005),c=shade(blend(0x7d7468,0x6a6764,d()),d.in(.80,1.14)),p=paint('paving',c,{r:.5,g:d.in(.4,.8)}),e=.013,X=[x+g,x+W-g],Z=[z-g,z-D+g],Y=(i:number,j:number)=>y+h+(i?a:-a)+(j?b:-b);
      const o:[number,number]=[d.in(0,9),d.in(0,9)],t=[[X[0]+e,Z[0]-e,0,0],[X[1]-e,Z[0]-e,1,0],[X[1]-e,Z[1]+e,1,1],[X[0]+e,Z[1]+e,0,1]] as const,r=[[X[0],Z[0]],[X[1],Z[0]],[X[1],Z[1]],[X[0],Z[1]]];
      const T=t.map(([q,s,i,j]):V3=>[q,Y(i,j),s]);m.quad(T[0],T[1],T[2],T[3],p,{off:o});const q={...p,c:shade(c,1.18)};for(let i=0;i<4;i++){const j=(i+1)%4;m.quad([r[i][0],y-.034,r[i][1]],[r[j][0],y-.034,r[j][1]],T[j],T[i],q);}
      x+=W;}z-=D;}
}
/**
 * The walkway itself is laid on the slant: flags sixty centimetres across, in rows that run away from the
 * balustrade at forty-five degrees and are cut off where they meet a wall. Every flag wears one of the
 * twelve dishes of the paving print, turned with it.
 */
function slanted(m:Mesher,X0:number,X1:number,Z0:number,Z1:number,seed:number){
  type P=[number,number];const d=random(seed),C=Math.SQRT1_2,at=(p:number,q:number):P=>[(p-q)*C,(p+q)*C];
  const clip=(l:P[],k:0|1,v:number,s:1|-1)=>{const o:P[]=[];l.forEach((a,i)=>{const b=l[(i+1)%l.length],e=(a[k]-v)*s,f=(b[k]-v)*s;if(e>=0)o.push(a);if(e>=0!==f>=0){const t=e/(e-f);o.push([a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t]);}});return o.filter((a,i)=>{const b=o[(i+1)%o.length];return Math.hypot(a[0]-b[0],a[1]-b[1])>.004;});};
  const inset=(l:P[],e:number):P[]|undefined=>{const n=l.length,side=l.map((a,i):P=>{const b=l[(i+1)%n],h=Math.hypot(b[0]-a[0],b[1]-a[1]);return [(b[1]-a[1])/h,-(b[0]-a[0])/h];}),t=l.map((a,i):P=>{const u=side[(i+n-1)%n],v=side[i],k=e/Math.max(.12,1+u[0]*v[0]+u[1]*v[1]);return [a[0]+(u[0]+v[0])*k,a[1]+(u[1]+v[1])*k];});return t.every((a,i)=>{const j=(i+1)%n;return (t[j][0]-a[0])*(l[j][0]-l[i][0])+(t[j][1]-a[1])*(l[j][1]-l[i][1])>0;})?t:undefined;};
  for(let q=(Z0-X1)*C;q<(Z1-X0)*C;){const w=d.in(.55,.66),row=d.in(-.003,.003);let p=X0/C+q-d.in(0,.8);while(p<X1/C+q+w){const L=d.in(.52,.96),g=.007,h=row+d.in(-.004,.004),ta=d.in(-.020,.020),tb=d.in(-.017,.017),c=shade(blend(0x968a7c,0x7d7975,d()),d.in(.78,1.16)),grime=d.in(.3,.7),cu=d.int(3),cv=d.int(4),p0=p,mid=at(p+L/2,q+w/2);p+=L;
      let r:P[]=[at(p0+g,q+w-g),at(p0+L-g,q+w-g),at(p0+L-g,q+g),at(p0+g,q+g)];r=clip(clip(clip(clip(r,0,X0,1),0,X1,-1),1,Z0,1),1,Z1,-1);if(r.length<3)continue;let area=0;r.forEach((a,i)=>{const b=r[(i+1)%r.length];area-=a[0]*b[1]-b[0]*a[1];});if(area<.003)continue;
      const t=inset(r,.012)??inset(r,.004)??r,n=r.length,up:V3=[-(ta*C-tb*C),1,-(ta*C+tb*C)],Y=(a:P)=>h+(a[0]-mid[0])*(ta*C-tb*C)+(a[1]-mid[1])*(ta*C+tb*C),T=t.map((a):V3=>[a[0],Y(a),a[1]]),uv=(a:P):P=>{const s=((a[0]+a[1])*C-p0)/L,v=((a[1]-a[0])*C-q)/w;return [(cu+.02+.96*s-.5*((cv+1)%2))/3,(cv+.02+.96*v)/4];};
      const face=paint('paving',c,{r:.5,g:grime}),lip:Paint={...face,c:blend(c,0xf2e6d2,d.in(.35,.9)),r:.34,g:.05};for(let i=1;i<n-1;i+=2){const e=Math.min(i+2,n-1),l=[0,i,i+1,e];m.quad(T[0],T[i],T[i+1],T[e],face,{n:up,uv:l.flatMap(k=>uv(t[k]))});}
      if(t!==r)for(let i=0;i<n;i++){const j=(i+1)%n;m.quad([r[i][0],-.034,r[i][1]],[r[j][0],-.034,r[j][1]],T[j],T[i],lip);}}
    q+=w;}
}
/** How far the leaves reach from the foot of the balustrade, at this point of the street. */
const drift=(z:number)=>.20+.085*Math.sin(z*1.63+.4)+.055*Math.sin(z*4.1+1.3)+.03*Math.sin(z*9.7);
function walkway(m:Mesher){
  m.place('walk',14.15,()=>{slanted(m,.02,WALK.wide,WALK.end,WALK.start,2000);m.floor(.0,WALK.end,WALK.wide,WALK.start,-.034,paint('litter',0x5c4a36,{r:.55,g:.7}));const n=16;for(let i=0;i<n;i++){const a=WALK.end+(WALK.start-WALK.end)*i/n,b=WALK.end+(WALK.start-WALK.end)*(i+1)/n;
      // what the street loses collects along the foot of the balustrade, and is never dry
      const d=random(900+i);m.sheet((u,v)=>{const z=a+(b-a)*u,w=drift(z);return [.004+w*v,.040*(1-v)**1.5-.006*v+.010*Math.sin(z*23+v*5)*Math.sin(v*3.1),z];},26,4,paint('litter',0xffe0b2,{r:.36,g:.2}),{metric:[b-a,.3]});
      m.in('leaf',()=>{for(let k=0;k<260;k++){const near=d.chance(.88),z=d.in(a,b),w=drift(z),v=Math.min(1.5,d()*d.in(.6,1.5)),x=near?.012+w*v:d.in(.3,2.9),y=near?Math.max(.006,.040*Math.max(0,1-v)**1.5+.006):.010,r=d.in(.012,.031),t=d()*6.28,c=shade(d.pick([0xb8843a,0x94682c,0xc9a04c,0x7a5a28,0x8f7a34,0xa6742c]),d.in(.5,1.2)),u=[Math.cos(t)*r,Math.sin(t)*r],s=[-Math.sin(t)*r*.55,Math.cos(t)*r*.55],up:V3=[d.in(-.35,.35),1,d.in(-.35,.35)],e=d.in(.002,.016),q=paint('cloth',c,{r:.34,g:.35,s:.12});
        m.quad([x-u[0],y,z-u[1]],[x+s[0]-u[0]*.2,y+e,z+s[1]-u[1]*.2],[x+u[0],y+e*.5,z+u[1]],[x-s[0]-u[0]*.2,y+e*.7,z-s[1]-u[1]*.2],q,{n:up});}});}
  });
}
/** Boards nailed under and in front of things, with the joints showing. */
function boards(m:Mesher,x0:number,y0:number,x1:number,y1:number,z:number,n:number,p:Paint,d=random(3)){for(let i=0;i<n;i++){const a=x0+(x1-x0)*i/n,b=x0+(x1-x0)*(i+1)/n,o=d.in(0,.016),q={...p,c:shade(p.c,d.in(.82,1.14))};m.box(a+.004,y0+d.in(-.02,.02),z-.02,b-.004,y1+d.in(-.02,.02),z+.012+o,q,'lrbtf');}}

/** What hangs over the walkway: the sign, the soffit, and two rooms that were pushed out into the air. */
function overhang(m:Mesher){
  const olive=paint('board',0x6f6858,{r:.9,g:.7}),brown=paint('board',0x74604c,{r:.86,g:.7}),brick=paint('plaster',0x7f7178,{r:.92,g:.7}),band=paint('cement',0x8f8276,{r:.88,g:.7}),dark=paint('plain',0x15120f,{r:1,g:0}),plank=paint('wood',0x8a5c4a,{r:.85,g:.7,turn:true}),timber=paint('wood',0x4a413a,{r:.85,g:.6,turn:true}),T=WALK.top;
  m.place('over',0,()=>{
    // -------- soffit, in bays between beams; daylight never got here
    for(const [a,b] of [[3.0,2.5],[2.5,-.1],[-.1,-3.3],[-3.3,-6.5],[-6.5,-9.8],[-9.8,-13.2],[-13.2,-16.4],[-16.4,-19.4]] as const){
      m.ceiling(.10,b,.50,a,T,olive);m.ceiling(.50,b,3.0,a,T+.03,{...olive,c:0x676051});m.box(.485,T-.012,b,.515,T+.05,a,timber,'lrb');
      if(a<2.9){m.box(.10,T-.10,b-.06,3.0,T+.02,b+.06,{...olive,c:0x544d42},'lrbtkf');m.box(.10,T-.03,(a+b)/2-.03,3.0,T+.01,(a+b)/2+.03,{...olive,c:0x5a5346},'bkf');}}
    m.box(.02,T-.13,-19.4,.13,T+.34,3.0,paint('plain',0x37322e,{r:.9,g:.6}),'lrbtf');m.box(-.05,T+.20,-6.5,.03,T+.36,2.96,timber,'lrbtf');m.box(.1,T-.02,2.9,3.0,T+.34,3.0,{...band,c:0x5f574f},'bf');m.ceiling(.1,2.5,3.0,3.0,T+.34,dark);m.quad([.02,T+.34,3.0],[3.0,T+.34,3.0],[3.0,T+.34,2.4],[.02,T+.34,2.4],paint('felt',0x57524d));
    // -------- 天龍大廈
    m.at(0,0,3.02,0,()=>{const y0=4.46,y1=5.42,w=.085,v=.06,red=paint('wood',0x45322b,{r:.7,g:.6}),redT={...red,turn:true};
      for(const [name,x0,x1] of [['tinlung',-.10,1.70],['tinlung2',1.74,2.96]] as const){m.box(x0,y0,-.08,x1,y1,.02,dark,'lrbt');m.sign(name,x0+v,y0+w,.035,{w:x1-x0-2*v,h:y1-y0-2*w,g:.75});
      m.slab(x0,y0,.0,x1,y0+w,.12,red,.02,1.2);m.slab(x0,y1-w,.0,x1,y1,.12,red,.02,1.2);m.slab(x0,y0+w,.0,x0+v,y1-w,.12,redT,.015,1.2);m.slab(x1-v,y0+w,.0,x1,y1-w,.12,redT,.015,1.2);for(const x of [x0+.25,x1-.25])m.bar([x,y1+.7,-.5],[x,y1-.05,.10],.016,iron,5);}
      // three swan-neck lamps to light the boards; two of them have given up
      for(const [i,x] of [.45,1.25,2.35].entries()){m.tube([[x,y1,.05],[x,y1+.28,.18],[x,y1+.36,.46],[x,y1+.22,.62]],.016,iron,5);m.lathe(x,y1+.10,.62,[[.13,0],[.125,.012],[.05,.085],[.03,.13]],paint('plain',0x3b4a44,{r:.45}),12);m.sphere(x,y1+.085,.62,.036,i<2?paint('plain',0x55504a):lamp(0xffbe72,.20),8);}});
    // -------- pipes under the soffit, all the way in
    m.tube([[.27,T-.13,2.9],[.27,T-.13,2.3],[.27,T-.14,-6],[.28,T-.13,-12],[.27,T-.14,-17.4]],.050,paint('plain',0x66615a,{r:.75,g:.8}),9);for(let z=1.6;z>-17;z-=2.7){m.box(.205,T-.2,z-.014,.211,T,z+.014,iron);m.box(.329,T-.2,z-.014,.335,T,z+.014,iron);m.tube([[.27,T-.13,z-.035],[.27,T-.13,z+.035]],.056,iron,9);}
    m.tube([[.40,T-.05,2.3],[.41,T-.06,-5],[.38,T-.05,-13],[.4,T-.05,-19]],.018,pvc,5);m.tube([[.36,T-.05,2.3],[.35,T-.05,-19]],.012,iron,4);
    // -------- the glass lantern, on two stays
    const X=.29,Y=3.45,Z=-2.4;m.tube([[X,T,Z],[X,Y+.42,Z]],.007,iron,4);m.bar([-.22,4.08,Z-.1],[X,Y+.40,Z],.009,paint('plain',0xa79f97,{r:.45,s:.4}),4);m.bar([-.22,4.08,Z-.1],[.08,T-.1,Z-.35],.007,iron,3);m.bar([1.4,T,Z-.9],[X,Y+.42,Z],.006,iron,3);
    m.lathe(X,Y-.20,Z,[[.094,0],[.10,.02],[.10,.05],[.086,.06]],iron,12);m.in('pane',()=>m.lathe(X,Y-.14,Z,[[.082,0],[.094,.14],[.082,.30]],{...paint('plain',0xffffff,{r:.1}),l:7},14));m.lathe(X,Y+.16,Z,[[.098,0],[.094,.03],[.052,.10],[.046,.16],[.02,.24]],iron,12);for(let i=0;i<6;i++){const a=i*1.047;m.bar([X+Math.sin(a)*.094,Y-.15,Z+Math.cos(a)*.094],[X+Math.sin(a)*.094,Y+.17,Z+Math.cos(a)*.094],.005,iron,3);}m.sphere(X-.01,Y-.085,Z,.017,lamp(0xffc88c,.50),10,1.7);m.cyl(X-.01,Y-.14,Z,.022,.03,iron,8);
  });
  // -------- box 1: a room four metres above the canyon, tiled like a bathroom
  m.place('over',0,()=>{const x=-1.81,z=-6.5,zb=-9.5,y0=4.93,y1=10.9,ledge=paint('wood',0x9b8e8d,{r:.85,g:.6});
    m.box(x,y0+.02,zb,.12,11.3,z,brick,'lkft');m.box(x-.03,y0-.06,zb-.04,.14,y0+.12,z+.07,band,'lrbtkf');
    // one timber across its forehead, let into a plate at the corner
    m.box(x-.07,7.52,zb-.02,-.16,7.71,z+.11,ledge,'lrbtkf');m.box(x-.11,7.26,z-.24,x+.02,7.77,z+.12,{...timber,c:0x5d5250},'lrbtkf');m.box(x-.03,7.44,zb-.01,.13,7.52,z+.03,{...band,c:0x6f6465},'lrbkf');
    // its underside: bare boards on a bearer
    m.ceiling(x-.02,zb,.12,z+.05,y0-.065,brown);m.box(-1.795,y0-.12,zb-.05,-1.62,y0-.05,z+.03,timber,'lrbkf');m.box(-1.70,y0-.14,zb-.10,.12,y0-.02,zb+.06,timber,'lrbkf');
    // the grid that people call a balcony
    const by=4.98,post=(X:number,q:number,h=.56,r=.015)=>m.bar([X,by,q],[X,by+h,q],r,iron,4),plate=paint('checker',0x5a534c,{r:.7,s:.3});
    m.beam([-2.235,by-.02,-6.86],[-2.265,by-.02,-8.10],.10,.15,timber);m.beam([-2.21,by-.03,-8.06],[-2.315,by-.03,-9.20],.10,.14,timber);m.beam([-2.24,by-.05,-6.90],[-1.70,by+.0,-6.86],.12,.12,timber);m.beam([-2.41,by-.05,-9.16],[-1.66,by-.02,-9.20],.17,.13,timber);
    m.box(-2.19,by-.03,-7.12,-1.76,by+.005,-6.92,plate,'lrbtkf');m.box(-2.05,by-.03,-7.90,-1.76,by+.005,-7.10,plate,'lrbtkf');m.box(-2.24,by-.05,-7.56,-2.0,by-.01,-7.49,timber,'lrbtkf');m.box(-2.22,by-.03,-8.21,-1.76,by+.005,-7.86,plate,'lrbtkf');m.box(-2.28,by-.03,-9.16,-1.76,by+.005,-8.90,plate,'lrbtkf');
    post(-2.225,-6.90,.56,.032);m.tube([[-1.96,by+.02,-6.88],[-2.00,by+.18,-6.74],[-1.95,by+.42,-6.66]],.020,iron,5);
    for(const q of [-7.5,-8.1,-8.65,-9.16])post(-2.265-(q<-8.2?.02:0),q);for(let q=-7.05;q>-9.1;q-=.17)m.bar([-2.265,by+.04,q],[-2.265,by+.54,q],.005,iron,3);
    for(const y of [.30,.56]){m.bar([-2.225,by+y,-6.90],[-2.32,by+y,-9.18],.011,iron,4);m.bar([-2.225,by+y,-6.90],[-1.84,by+y+.01,-6.88],.011,iron,4);}for(const X of [-2.12,-2.0])m.bar([X,by+.04,-6.89],[X,by+.55,-6.89],.006,iron,3);
    m.bar([-1.98,by-.02,-8.90],[-1.97,by+.50,-8.60],.026,iron,5);m.bar([-2.12,by-.02,-8.25],[-2.13,by+.44,-8.62],.010,iron,4);m.bar([-1.88,by-.02,-8.35],[-1.90,by+.40,-8.85],.009,iron,4);m.bar([-2.22,by+.01,-8.70],[-1.78,by+.03,-8.66],.012,iron,4);
    m.tube([[-2.2,by+.02,-8.35],[-2.06,by+.10,-8.55],[-2.10,by+.24,-8.8]],.008,iron,3);m.tube([[-2.2,by+.03,-7.75],[-2.13,by+.10,-7.68],[-2.12,by+.16,-7.55]],.008,iron,3);
    // cracks, a drain, a cable that has been painted over
    m.tube([[-.62,y1,z+.05],[-.62,y0+.3,z+.05],[-.60,y0-.2,z+.02]],.035,pvc,6);m.tube([[-1.2,y1,z+.02],[-1.18,8.7,z+.025],[-1.32,8.6,z+.10],[-1.3,7.88,z+.10],[-1.1,6.4,z+.02],[-1.12,y0+.1,z+.03]],.012,iron,4);
    // the lattice mast in the corner
    const a=[x-.16,z-.10],mast=[[0,0],[-.17,0],[0,-.17],[-.17,-.17]];for(const [p,q] of mast)m.beam([a[0]+p+.1,7.6,a[1]+q],[a[0]+p+.1,10.7,a[1]+q],.028,.028,iron);for(let i=0;i<9;i++){const y=7.75+i*.33,s=i%2;m.bar([a[0]+.1,y,a[1]],[a[0]-.07,y+.33,a[1]],.008,iron,3);m.bar([a[0]-.07,y+(s?0:.33),a[1]-.17],[a[0]-.07,y+(s?.33:0),a[1]],.008,iron,3);}
  });
  // -------- above it, on the face of the next house: two shelves somebody lives on, and a ledge that holds nothing but weather
  m.place('over',0,()=>{const d=random(61),z=-9.15,ash=paint('board',0x6a625f,{r:.88,g:.75});
    m.box(-2.40,11.2,-15.5,3.2,25,z-.1,{...brick,c:0x776a6a},'lf');m.box(-2.46,13.2,-15.5,3.2,13.4,z-.04,band,'lbtf');m.box(-2.46,19.2,-15.5,3.2,19.4,z-.04,band,'lbtf');
    // first shelf: boxes, a basin, a chair with three legs
    m.box(-4.15,12.36,z-.95,-2.38,12.50,z,timber,'lrbtkf');m.beam([-3.96,12.08,z-.2],[-2.45,12.30,z-.3],.045,.06,iron);for(const X of [-3.55,-2.95])m.bar([X,12.36,z-.05],[X+.10,12.14,z-.22],.014,iron,4);m.bar([-3.88,12.36,z-.02],[-3.56,11.66,z+.06],.013,iron,4);
    clutter(m,d,-4.05,-2.5,12.5,z-1.1,z-.05,13,.72);for(const [X,h] of [[-3.92,.62],[-3.4,.86],[-2.8,.74]] as const)m.box(X,12.5,z-.6,X+.42,12.5+h,z-.1,{...ash,c:shade(ash.c,d.in(.6,1.0))},'lrtf');for(let i=0;i<3;i++)leaves(m,d,d.in(-3.9,-2.7),12.95,z-.1,.26,10,0x3f4540);
    // second shelf, with a rail, a sheet across it and everything that will not fit inside
    m.box(-4.12,13.45,z-.95,-2.38,13.62,z+.03,timber,'lrbtkf');m.sheet((u,v)=>[-4.08+1.7*u,13.62+(.78+.10*Math.sin(u*7))*v,z+.02+.05*Math.sin(u*13+v*2)],10,3,paint('tarp',0x4b474c,{r:.92,g:.6}),{two:true,metric:[1.7,.8]});m.quad([-4.1,13.62,z-.9],[-4.1,13.62,z],[-4.1,14.45,z],[-4.1,14.45,z-.9],paint('tarp',0x464248,{r:.92}));
    for(const y of [14.55,14.98])m.bar([-4.12,y-.05,z+.04],[-2.4,y+.06,z+.04],.020,iron,4);for(let i=0;i<=5;i++)m.bar([-4.1+i*.34,13.6,z+.04],[-4.1+i*.34+d.in(-.04,.04),15.0+d.in(-.05,.34),z+.04],.013,iron,4);for(let i=0;i<8;i++)m.beam([d.in(-4.0,-2.6),14.3,z-d.in(.1,.5)],[d.in(-4.1,-2.6),d.in(15.0,15.7),z-d.in(.1,.5)],.03,.05,wood);clutter(m,d,-4.0,-2.5,14.35,z-1.0,z-.08,9,.5);for(let i=0;i<5;i++)leaves(m,d,d.in(-4,-2.6),14.75+d.in(-.2,.3),z-.12,.30,12,0x3f4540);
    m.bar([-3.9,13.45,z],[-3.86,12.5,z],.018,iron,4);m.bar([-3.0,13.45,z-.02],[-2.98,12.5,z-.02],.018,iron,4);m.bar([-4.0,13.16,z],[-2.45,13.36,z],.014,iron,4);
    // the ledge: a log for a lip, a wall of boards, weeds that have never been told
    m.box(-5.35,16.45,z-.55,-2.38,16.66,z+.12,timber,'lrbtkf');m.tube([[-5.45,16.42,z+.2],[-4.4,16.45,z+.21],[-2.45,16.56,z+.2]],.13,paint('wood',0x5b5049,{r:.88,g:.7}),9,.11,true);m.beam([-5.0,16.08,z],[-2.45,16.30,z-.1],.04,.05,iron);for(const X of [-4.6,-3.9,-2.9])m.bar([X,16.45,z],[X+.12,16.1,z-.04],.014,iron,4);
    m.at(0,0,z-.02,0,()=>boards(m,-5.2,16.66,-2.4,18.3,0,12,{...paint('wood',0x6b605a,{r:.88,g:.75,turn:true})},d));m.quad([-5.2,16.66,z-.55],[-5.2,16.66,z-.02],[-5.2,18.3,z-.02],[-5.2,18.3,z-.55],paint('wood',0x5d534e,{g:.8}));for(let i=0;i<9;i++)leaves(m,d,d.in(-5.0,-2.6),18.5+d.in(-.15,.5),z-d.in(0,.5),.42,14,0x434a42);
    m.tin([-5.7,20.3,z+.4],[1,0,0],[0,.2,-.98],3.4,1.2,paint('corrug',0x564e4a,{g:.85}),10,.05);for(const X of [-5.3,-3.8])m.beam([X,18.3,z],[X,20.4,z],.07,.07,iron);
  });
  // -------- box 2: lower, further in, and built on top of its own first attempt
  m.place('over',0,()=>{const x=-1.72,z=-11.2,zb=-14.6,y0=4.67;m.box(x,y0,zb,.12,9.4,z,{...paint('plaster',0x9c7a76,{r:.92,g:.6,e:.072})},'lkf');m.box(x-.06,4.55,zb,.14,y0+.03,z+.08,band,'lrbtkf');m.box(x+.06,4.522,zb,.10,4.548,z+.05,paint('plain',0x9d9385,{r:.5,g:.4}),'lrbf');m.box(x-.05,6.9,zb,.14,7.05,z+.07,band,'lrbtkf');
    m.at(0,0,z-.22,0,()=>boards(m,x+.34,4.12,-.38,4.54,0,5,plank,random(8)));m.box(x+.34,4.10,zb,-.38,4.13,z-.18,brown,'lrbtf');m.quad([x-.02,4.55,zb],[x+.34,4.12,zb],[x+.34,4.12,z-.2],[x-.02,4.55,z+.05],brown);m.quad([x-.02,4.55,z+.05],[x+.34,4.12,z-.2],[-.36,4.12,z-.2],[-.36,4.55,z+.05],{...brown,c:0x6f5e50,e:.070});
    m.beam([x+.02,4.40,z+.0],[x+.05,4.06,zb+.6],.10,.12,timber);m.box(x-.1,4.02,zb-.12,-.3,4.12,zb+.1,timber,'lrbtkf');m.ceiling(x+.3,-17.2,-.38,zb+.1,4.3,brown);
    // everything ends in a bracket for a line that nobody took down
    for(const [y,a,b] of [[4.30,-2.95,-11.55]] as const)m.bar([a,y,b],[-1.6,y+.12,b-.25],.022,iron,5);for(const k of [0,.12,.27,.36])m.bar([-2.45+k,4.33,-11.45],[-2.52+k*1.4,4.78,-11.35],.011,iron,3);m.bar([-3.0,4.70,-11.3],[-1.75,4.86,-11.3],.008,iron,3);
    m.tube(Mesher.sag([-1.8,5.0,-9.55],[-1.62,4.72,-11.2],.32,8),.013,iron,4);
    // the long bent pole, tied to nothing in particular
    m.tube([[-2.12,3.80,-8.4],[-1.72,3.985,-8.42],[-1.38,4.02,-8.4],[-1.08,4.13,-8.38],[-.68,4.215,-8.36],[-.36,4.335,-8.3]],.031,paint('wood',0x3f3129,{r:.8}),7,.027,true);
    // the wall under box 2, back to where the passage has its own light
    m.box(-.40,3.0,-17.2,-.30,4.6,-12.6,paint('corrug',0x6d6259,{g:.8}),'lrkf');
  });
  // -------- poles with washing, where the pictures have them
  m.place('hang',0,()=>{const d=random(44),wood=paint('wood',0x5a4636,{r:.8,turn:true}),K=0x33343b;
    const pole=(a:V3,b:V3,r=.022)=>m.tube([a,[(a[0]+b[0])/2,(a[1]+b[1])/2-.02,(a[2]+b[2])/2],b],r,wood,6,r*.8,true);
    pole([-2.92,10.38,-3.0],[-.40,10.10,-3.0],.034);pole([-2.92,10.16,-3.0],[-.40,9.95,-3.05],.018);
    for(const [x,w,h,k] of [[-2.83,.30,1.62,'coat'],[-2.62,.34,2.05,'trousers'],[-2.44,.26,1.72,'coat'],[-2.33,.20,1.45,'trousers']] as const)garment(m,d,x,10.36,-3.0,w,h,k,shade(K,d.in(.8,1.2)),.5);
    pole([-4.46,9.02,-7.0],[-2.05,9.33,-7.0],.026);pole([-3.52,9.36,-7.05],[-2.0,9.62,-7.05],.016);m.bar([-4.12,9.0,-7.0],[-4.02,9.24,-6.98],.014,wood,4);m.bar([-4.0,8.98,-7.0],[-3.5,9.02,-6.9],.012,wood,4);
    for(const [x,w,h,k] of [[-3.36,.34,1.55,'coat'],[-3.10,.42,1.92,'trousers'],[-2.88,.36,1.70,'coat'],[-2.70,.26,1.50,'trousers']] as const)garment(m,d,x,9.20,-7.0,w,h,k,shade(K,d.in(.8,1.25)),.5);garment(m,d,-2.44,8.62,-7.0,.34,.66,'shirt',0x3c3a40,.4);
    pole([-3.40,7.46,-7.0],[-2.0,7.60,-7.0],.018);pole([-3.10,7.00,-7.0],[-2.0,7.16,-7.0],.018);for(const x of [-3.18,-2.52])m.bar([x,7.49,-7.0],[x+.14,7.03,-7.0],.010,iron,3);
    pole([-3.1,8.9,-7.02],[-2.0,8.78,-7.02],.012);pole([-3.0,8.55,-7.02],[-2.0,8.42,-7.02],.010);
  });
}
/** The end of the balustrade: a black drainpipe thick as a tree, a tin booth, and a hut on its head. */
function booth(m:Mesher){
  const grey=paint('plaster',0x908e98,{r:.78,s:.1,g:.55,e:.085}),frame=paint('steel',0x3a3836,{r:.6,s:.4,g:.5}),T=WALK.top;
  m.place('booth',0,()=>{const d=random(7),x0=-2.6,x1=-.62,z0=-20.4,z1=-17.8,y1=3.0;
    m.box(x0,0,z0,x1,y1,z1,grey,'lrtkf');for(const [x,z] of [[x0,z1],[x1,z1],[x0,z0],[x1,z0]] as const)m.slab(x-.06,0,z-.06,x+.06,y1+.05,z+.06,frame,.01,1.3);m.box(x0-.09,y1-.03,z0-.08,x1+.09,y1+.07,z1+.09,frame,'lrbtkf');m.box(x0,.0,z1,x1,.16,z1+.03,frame,'tf');for(const x of [-1.93,-1.27])m.box(x-.012,.16,z1,x+.012,y1-.03,z1+.014,frame,'lrf');
    m.block(x0-.05,z0,x1+.05,z1+.05,0,3);
    // rivets, an old notice, a slot
    m.at(0,0,z1+.016,0,()=>{m.sign('notice',-1.05,1.35,0,{scale:.8});m.sign('ad1',-2.35,1.05,.002,{scale:.8});m.sign('ad3',-1.75,1.78,.0,{scale:.7});});
    // the green sign nobody switches off: 出口
    m.at(-1.45,.7,z1+.02,0,()=>{m.box(-.215,-.19,0,.215,.19,.13,frame,'lrbt');m.sign('exit',-.195,-.17,.134,{w:.39,h:.34,glow:.27,g:.2});m.box(-.235,-.21,.12,.235,-.17,.15,frame);m.box(-.235,.17,.12,.235,.21,.15,frame);m.box(-.235,-.17,.12,-.195,.17,.15,frame,'lrf');m.box(.195,-.17,.12,.235,.17,.15,frame,'lrf');});
    // on the roof: planks, an antenna farm, a rail on one side, then the hut
    for(const [a,b,c,e] of [[-3.55,3.12,-18.0,-1.9],[-3.2,3.17,-18.35,-1.6],[-3.35,3.10,-18.8,-1.5]] as const)m.beam([a,b,c],[e,b+.03,c+.12],.20,.035,paint('wood',0x5b4c40,{r:.85,turn:false}));m.tin([-3.25,3.05,-18.1],[.98,0,.2],[0,.10,-1],1.3,.8,paint('corrug',0xa09a98,{g:.5}),5,.05);
    for(let i=0;i<5;i++)m.bar([x0+.08,y1+.05,z1-i*.6],[x0+.08,y1+.92,z1-i*.6],.018,iron,4);for(const y of [.48,.92])m.bar([x0+.08,y1+y,z1],[x0+.08,y1+y,z0],.016,iron,4);for(const y of [.48,.92])m.bar([x0+.08,y1+y,z1],[-1.0,y1+y,z1],.016,iron,4);for(let i=1;i<4;i++)m.bar([x0+.08+i*.4,y1+.05,z1],[x0+.08+i*.4,y1+.92,z1],.014,iron,4);m.bar([x0+.08,y1+.92,z1],[x0+.5,y1+.05,z1],.010,iron,3);
    clutter(m,d,-2.45,-.8,y1+.07,-19.1,-18.0,9,.42);m.tube([[-1.6,y1+.4,-18.4],[-1.9,y1+.62,-18.3],[-2.2,y1+.35,-18.2],[-2.0,y1+.12,-18.1]],.02,iron,5);
    // the hut: one rust door, two white sheets, all of it leaning on the building
    const hz=-19.3,hy0=y1+.07,hy1=6.5;m.box(-1.95,hy0,-20.9,-.45,hy1,hz,paint('steel',0xb0aeb2,{g:.7,e:.07}),'lrkf');m.box(-1.92,hy0,hz,-1.50,hy1-.05,hz+.03,paint('rust',0xb0714a,{r:.8,g:.7,e:.06}),'lrf');m.box(-1.47,hy0+.1,hz,-1.02,hy1-.3,hz+.025,paint('plaster',0xc7c2be,{g:.7,e:.07}),'lrtf');m.box(-.98,hy0+.05,hz,-.55,hy1-.1,hz+.03,paint('steel',0x9b7a68,{g:.7,e:.07}),'lrf');m.at(-1.24,4.0,hz+.03,0,()=>{m.sheet((u,v)=>{const a=u*Math.PI;return [Math.cos(a)*.17*(v),Math.sin(a)*.17*v+.55,.004];},10,1,paint('plain',0x201c1c));m.box(-.17,-.05,0,.17,.55,.006,paint('plain',0x201c1c),'f');});
    m.tube([[-1.75,hy0,hz+.12],[-1.75,hy0+.5,hz+.14],[-1.45,hy0+.55,hz+.14],[-1.4,hy1,hz+.12]],.024,pvc,5);
    // the column
    m.cyl(-.40,0,-17.62,.165,T+.4,paint('plain',0x23262c,{r:.28,s:.45,g:.35}),18);for(const y of [.3,1.75,3.2,4.3])m.lathe(-.40,y,-17.62,[[.165,0],[.195,.01],[.195,.10],[.165,.11]],paint('plain',0x1c1e22,{r:.4,s:.4,g:.4}),18);m.cyl(-.62,2.9,-17.45,.05,1.9,paint('plain',0x2b2c30,{r:.4,s:.4}),8);m.box(-.70,3.72,-17.40,-.54,3.94,-17.24,paint('plain',0x8b8d90,{r:.4}),'lrbtf');m.block(-.60,-17.82,-.2,-17.42,0,3);
    // a gusset of old planks behind the last post
    m.frame([-.12,0,-17.15],[-1,0,0],[0,0,1],()=>{const p=paint('board',0x8a7450,{r:.85,g:.7});m.shape([[-.1,.0],[1.35,.0],[1.35,1.10],[-.1,1.62]],0,p);m.shape([[1.35,.0],[-.1,.0],[-.1,1.62],[1.35,1.10]],-.05,{...p});m.quad([-.1,1.62,-.05],[-.1,1.62,0],[1.35,1.10,0],[1.35,1.10,-.05],{...p,c:shade(p.c,1.3)});});m.block(-1.5,-17.25,.0,-17.1,0,1.5);
  });
  // -------- the terrace: a lintel with a painted flower, and the way in
  m.place('booth',0,()=>{const wall=paint('plaster',0x9a938b,{r:.9,g:.75}),z=-19.4;
    m.box(-.40,3.2,z-.18,3.0,T+.02,z,wall,'lrbtkf');m.box(-.46,3.10,z-.24,3.0,3.24,z+.07,paint('cement',0x6c645d,{g:.8}),'lrbtkf');m.at(0,0,z+.004,0,()=>{m.sign('flower',-.36,3.80,0,{w:.76,h:.76,g:.6});m.sign('station',.62,3.62,0,{w:2.1,h:.72,g:.6});});
    m.box(-.46,0,z-.2,-.30,3.12,z-.02,paint('concrete',0x7c756d,{g:.8}),'lrtkf');m.box(2.9,0,z-.2,3.02,3.12,z-.02,paint('concrete',0x7c756d,{g:.8}),'lkf');
    flags(m,-3.2,3.0,-21.3,WALK.end,0,2100,1.1);
    // the edge of the terrace, over nothing
    m.box(-3.32,-.55,-21.4,-3.2,-.02,WALK.end,paint('concrete',0x6a625a,{g:.9}),'lrbtkf');m.box(-3.2,-.55,WALK.end,-.2,-.03,WALK.end+.10,paint('concrete',0x6a625a,{g:.9}),'lbtf');for(let i=0;i<=8;i++){const q=-17.22-i*.5;m.bar([-3.24,-.02,q],[-3.24,1.02,q],.014,iron,4);if(i<8)for(let k=1;k<4;k++)m.bar([-3.24,.08,q-k*.125],[-3.24,.98,q-k*.125],.007,iron,3);}for(const y of [.08,.52,1.02])m.bar([-3.24,y,-17.22],[-3.24,y,-21.25],.017,iron,5);for(let i=0;i<=4;i++)m.bar([-3.24+i*.42,-.02,-17.2],[-3.24+i*.42,1.02,-17.2],.012,iron,4);m.bar([-3.24,1.02,-17.2],[-1.5,1.02,-17.2],.016,iron,4);m.bar([-3.24,.5,-17.2],[-1.5,.5,-17.2],.012,iron,4);m.block(-3.3,-21.3,-3.16,WALK.end,0,1.1);m.block(-3.3,-17.25,-1.4,-17.12,0,1.1);
    // below it, a lean-to in red lead paint
    m.box(-3.95,-2.6,-22.6,-2.4,-.34,-20.0,paint('rust',0x8c4a36,{r:.8,g:.7}),'lrtkf');m.box(-4.0,-.36,-22.7,-2.35,-.28,-19.9,paint('steel',0x7a5a4c,{g:.7}),'lrbtkf');
  });
}
export function buildNear(m:Mesher){balustrade(m);walkway(m);overhang(m);booth(m);}
export {boards,flags,rib,steel,rust};
