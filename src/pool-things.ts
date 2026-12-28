import * as THREE from 'three';
import {Mesher,add,circle,clamp,cross,finish,inside,mix,norm,random,smooth,sub,type Finish,type P2,type V3} from './pool-kit.ts';
import {CAVE,COLUMN,DEEP,EDGE,FACADE,BLINDS,FALLEN,FRONT,GLASS_ROOF,HANDRAIL,HUB_D,LAMPS,PORCH,RAIL_FROM,RAIL_LOW,RAIL_POSTS,RAIL_TOP,RIGHT,SAILS,SCREEN,SLOPE,STAIR,SUN,UNDER,WALK,WELLS,WELL_EDGE,Y,facade,inWalk,onStair} from './pool-plan.ts';
import {ARCHES,NOOK,onWall} from './pool-hall.ts';
import {fallen,potted} from './pool-palms.ts';
import {balconyPlants,cornerPlant} from './pool-foliage.ts';

/** 天光泳池 · everything that was carried in or screwed on: rails, glazing bars, lamps, sails, chairs, pots. */
export type Piece=ReturnType<Mesher['build']>[number];
export const STEEL=finish('steel',0xdfe7ec,{gloss:1}),BRUSHED=finish('steel',0xcfd9e0,{gloss:.7}),ENAMEL=finish('paint',0xf3f7f8,{gloss:.6}),GREY=finish('paint',0x9fb4c0,{gloss:.5}),DARK=finish('paint',0x4a6270,{gloss:.5}),SEAM=finish('paint',0x0f3a4a,{gloss:.2}),GUTTER=finish('paint',0x17528c,{gloss:.1}),IRON=finish('paint',0x34546b,{gloss:.75}),FRAME=finish('paint',0xa9bcc8,{gloss:.55}),LAMP=finish('glow',0xfff3dc,{glow:1}),POT=finish('plaster',0xf6f8f8,{gloss:.35}),EARTH=finish('stone',0x4a3b30,{gloss:.05}),SAILCLOTH=finish('curtain',0xf4f7f6,{gloss:.1}),SHEER=finish('curtain',0xdff0f8,{gloss:.15}),PANE=finish('glass',0xeaf8fb,{gloss:1}),TOWEL=finish('fabric',0xf1f6f5,{gloss:.05}),AQUA=finish('fabric',0x79cfd2,{gloss:.05}),RATTAN=finish('fabric',0xe9e4d6,{gloss:.15});
const W=(p:P2,y:number):V3=>[p[0],y,-p[1]];
/** On the glass roof: a along the sea wall, d inside it, k above the glass. */
export const onRoof=(a:number,d:number,k=0):V3=>{const p=facade(a,d);return add([p[0],Y.ridge-SLOPE*d,-p[1]],ROOF_UP,k);};
const ROOF_A:V3=[Math.cos(Math.PI/6),0,.5],ROOF_D:V3=norm([-.5,-SLOPE,Math.cos(Math.PI/6)]),ROOF_UP:V3=(()=>{const n=norm(cross(ROOF_D,ROOF_A));return n[1]>0?n:[-n[0],-n[1],-n[2]] as V3;})();

/** A colour between two others. */
const mixed=(a:number,b:number,t:number)=>[16,8,0].reduce((c,s)=>c|Math.round(mix(a>>s&255,b>>s&255,clamp(t,0,1)))<<s,0);
/** A bar between two points with a square section; up is the direction its height w runs in. */
function bar(m:Mesher,a:V3,b:V3,w:number,h:number,p:Finish,up:V3=[0,1,0]){const d=norm(sub(b,a)),s=norm(cross(d,up)),u=cross(s,d),L=Math.hypot(...sub(b,a));m.frame(a,s,u,[-d[0],-d[1],-d[2]],()=>m.box(-w/2,-h/2,-L,w/2,h/2,0,p));}
function rail(m:Mesher,line:{at(s:number):[number,number]},from:number,to:number,y:(s:number)=>number,r:number,p:Finish,seg=12,step=.07){const n=Math.max(2,Math.ceil((to-from)/step)),q:V3[]=[];for(let i=0;i<=n;i++){const s=mix(from,to,i/n);q.push(W(line.at(s),y(s)));}m.tube(q,r,p,seg);return q;}
function post(m:Mesher,x:number,z:number,y0:number,y1:number,k:number){ // sleeve, collar, thin neck, round foot
  const top=y1-.05,neck=Math.max(.05,(y1-y0)*.16);m.lathe(x,y0,-z,[[0,0],[.060*k,0],[.060*k,.006],[.052*k,.013],[.031*k,.018],[.0275*k,.026],[.0275*k,top-y0-neck],[.031*k,top-y0-neck+.004],[.031*k,top-y0-neck+.016],[.0275*k,top-y0-neck+.021],[.0118,top-y0-neck+.026],[.0118,y1-y0-.012]],STEEL,18);
}
/** A deck chair of white slats: feet towards +x, back towards −x. */
export function lounger(m:Mesher,back=.92,p:Finish=ENAMEL){
  const w=.31,seat=(x:number)=>.34+.03*Math.cos(x*3.2),slat=(a:V3,b:V3)=>{const d=norm(sub(b,a)),n:V3=[-d[1],d[0],0],h=.011;const q=(s:number,k:number,z:number):V3=>[a[0]+(b[0]-a[0])*s+n[0]*k,a[1]+(b[1]-a[1])*s+n[1]*k,z];m.quad(q(0,h,w),q(1,h,w),q(1,h,-w),q(0,h,-w),p);m.quad(q(0,-h,-w),q(1,-h,-w),q(1,-h,w),q(0,-h,w),p);m.quad(q(0,-h,w),q(0,h,w),q(0,h,-w),q(0,-h,-w),p);m.quad(q(1,-h,-w),q(1,h,-w),q(1,h,w),q(1,-h,w),p);};
  for(let i=0;i<13;i++){const x=.02+i*.094;slat([x,seat(x),0],[x+.066,seat(x+.066),0]);}
  const c=Math.cos(back),s=Math.sin(back);for(let i=0;i<9;i++){const a=.05+i*.092;slat([-a*c-.05*c,.37+a*s,0],[-(a+.064)*c-.05*c,.37+(a+.064)*s,0]);}
  for(const z of [-w,w]){m.tube([[1.27,.33,z],[.6,.315,z],[.02,.35,z],[-.04,.37,z]],.0145,p,8);m.tube([[-.02,.36,z],[-.93*c,.36+.93*s,z]],.0145,p,8,true);for(const x of [.12,1.1])m.tube([[x,.33,z],[x+.03,0,z*1.03]],.014,p,8,true);m.tube([[-.5*c,.36+.5*s,z*.96],[-.62*c-.02,0,z*.99]],.011,p,7,true);}
  m.tube([[-.93*c,.36+.93*s,-w],[-.93*c,.36+.93*s,w]],.0145,p,8);m.tube([[1.27,.33,-w],[1.27,.33,w]],.0145,p,8);
}
function pot(m:Mesher,x:number,y:number,z:number,h:number,r:number,taper=.74){m.lathe(x,y,z,[[0,0],[r*taper,0],[r*taper+.012,.012],[r,h-.03],[r+.012,h-.012],[r+.006,h],[r-.03,h],[r-.045,h-.05],[0,h-.05]],POT,32);m.cyl(x,y+h-.06,z,r-.04,.012,EARTH,20);}
function towel(m:Mesher,x:number,y:number,z:number,p:Finish,L=.46,r=.062){m.at(x,y,z,0,()=>{const q:V3[]=[];const turns=3.2,n=54;for(let i=0;i<=n;i++){const t=i/n,a=t*turns*Math.PI*2,k=mix(.012,r,t);q.push([Math.cos(a)*k,Math.sin(a)*k,0]);}for(const s of [-1,1])m.lathe(0,0,0,[[0,0]],p,3);m.sheet((u,v)=>{const a=u*Math.PI*2,k=r*(1-.10*Math.pow(Math.abs(v*2-1),6));return [Math.cos(a)*k,Math.sin(a)*k,(v-.5)*L];},18,6,p,{flip:true,uv:(u,v)=>[u*r*6.28,v*L]});for(const s of [-1,1]){const z0=s*L*.497;m.sheet((u,v)=>{const a=u*Math.PI*2,k=r*.93*v,b=.004*Math.sin(v*turns*6.28+a);return [Math.cos(a)*k,Math.sin(a)*k,z0+b*s];},18,8,p,{flip:s<0,uv:(u,v)=>[u,v*.1]});}});}

export interface ThingOptions{fine?:number}
export function buildThings(o:ThingOptions={}):Piece[]{
  const m=new Mesher(),fine=o.fine??1;
  // ------------------------------------------------------------ the rail that sinks into the pool
  m.named('hall',()=>{
    const L=HANDRAIL.length,top:V3[]=[],e=HANDRAIL.at(L),y=RAIL_TOP(L),d=HANDRAIL.dir(L),k=.085;
    {const n=Math.ceil((L-.10-RAIL_FROM)/.07);for(let i=0;i<=n;i++){const s=mix(RAIL_FROM,L-.10,i/n);top.push(W(HANDRAIL.at(s),RAIL_TOP(s)));}const q:V3[]=[];for(let i=1;i<=8;i++){const t=i/8*Math.PI/2;q.push([e[0]-d[0]*k*(1-Math.sin(t)),y-k*(1-Math.cos(t)),-(e[1]-d[1]*k*(1-Math.sin(t)))]);}q.push([e[0],y-.3,-e[1]],[e[0],0,-e[1]],[e[0],Y.floor,-e[1]]);m.tube([...top,...q],[...top.map(()=>.0275),...q.map((_,i)=>Math.min(.0325,.0278+i*.0008))],STEEL,18);m.lathe(e[0],Y.floor,-e[1],[[0,0],[.07,0],[.07,.012],[.036,.02]],STEEL,18);}
    const low=HANDRAIL.offset(-.030);rail(m,low,RAIL_FROM,low.length-.02,s=>RAIL_LOW(s*L/low.length),.0118,STEEL,10);
    for(const [x,z,w] of RAIL_POSTS){const s=HANDRAIL.near(x,z).s,p=HANDRAIL.at(s);post(m,p[0],p[1],Y.deck,RAIL_TOP(s),w);}
    {/* its beginning: a bend from the upper pipe to the lower one */const p=HANDRAIL.at(RAIL_FROM),q=HANDRAIL.dir(RAIL_FROM),a=RAIL_TOP(RAIL_FROM),z=RAIL_LOW(RAIL_FROM),r=(a-z)/2,l:V3[]=[];for(let i=0;i<=14;i++){const t=i/14*Math.PI;l.push([p[0]-q[0]*Math.sin(t)*r*.8,(a+z)/2+Math.cos(t)*r,-(p[1]-q[1]*Math.sin(t)*r*.8)]);}m.tube(l,l.map((_,i)=>mix(.0275,.0135,i/14)),STEEL,14);}
  });
  // ------------------------------------------------------------ rails upstairs and on the stairs
  m.named('hall',()=>{
    const slope=STAIR.rise/STAIR.tread,nose=(l:number)=>Y.mezz-slope*l,end=(STAIR.steps-1)*STAIR.tread,top=Y.mezz+.94,mid=Y.mezz+.49;
    const from=26.62,to=FRONT.length-.02,front:P2[]=[...FRONT.points(from,to,.12),onStair(-.02,.06)],line=(y:number)=>front.map(p=>W(p,y));
    m.tube(line(top),.0205,IRON,12);m.tube(line(mid),.0115,IRON,8);
    for(const s of [26.76,28.38,29.68,30.65]){const p=FRONT.at(s);m.lathe(p[0],Y.mezz,-p[1],[[0,0],[.045,0],[.045,.008],[.0165,.014],[.0165,.93]],IRON,12);}
    for(const [w,h,posts] of [[.06,1.0,[0,.80,2.92,4.75,6.4]],[STAIR.width-.06,.92,[0,1.08,2.9,4.7,6.4]]] as const){
      const q=(l:number,y:number)=>W(onStair(l,w),y);m.tube([q(-.02,top),q(.05,top-.005),q(.14,nose(.14)+h),q(end+.1,nose(end+.1)+h),q(end+.22,nose(end+.1)+h-.05),q(end+.27,nose(end+.1)+h-.16),q(end+.27,Y.deck)],.0205,IRON,12);
      m.tube([q(0,mid),q(.14,nose(.14)+h*.595),q(end+.27,nose(end+.27)+h*.595)],.0115,IRON,8);
      for(const l of posts){const p=onStair(l,w),i=Math.floor(l/STAIR.tread),y=l===0?Y.mezz:Y.mezz-STAIR.rise*(i+1);m.lathe(p[0],y,-p[1],[[0,0],[.04,0],[.04,.008],[.0165,.014],[.0165,(l===0?top:nose(l)+h)-y]],IRON,12);}
    }
    // round the light well: bare glass, held at the foot
    const edge=WELL_EDGE.offset(-.09),n=Math.round((edge.length-.35)/1.15);
    for(let i=0;i<n;i++){const a=mix(.22,edge.length-.12,(i+.012)/n),b=mix(.22,edge.length-.12,(i+.988)/n),p=edge.at(a),q=edge.at(b);m.in('glass',()=>{m.quad(W(p,Y.mezz+.05),W(q,Y.mezz+.05),W(q,Y.mezz+.98),W(p,Y.mezz+.98),PANE);});bar(m,W(p,Y.mezz+.03),W(q,Y.mezz+.03),.045,.09,BRUSHED);}
  });
  // ------------------------------------------------------------ the glass: mullions, transoms, rafters
  m.named('glass',()=>{
    const {mullions,transoms,from,to}=FACADE,post=FRAME;
    for(const a of mullions){const u=(da:number,y:number,d:number)=>onWall(a+da,y,d),w=.040;const y0=Y.parapet-.02,y1=Y.ridge-.06;
      const n=-.09,k=-.20;m.quad(u(-w,y0,n),u(w,y0,n),u(w,y1,n),u(-w,y1,n),post);m.quad(u(w,y0,k),u(-w,y0,k),u(-w,y1,k),u(w,y1,k),post);m.quad(u(-w,y0,k),u(-w,y0,n),u(-w,y1,n),u(-w,y1,k),post);m.quad(u(w,y0,n),u(w,y0,k),u(w,y1,k),u(w,y1,n),post);}
    for(const y of transoms)bar(m,onWall(from-.1,y,-.13),onWall(to,y,-.13),.06,.042,post);
    bar(m,onWall(from-.1,Y.parapet+.035,-.15),onWall(to,Y.parapet+.035,-.15),.2,.075,post);bar(m,onWall(from-.3,Y.ridge-.05,-.12),onWall(to+.1,Y.ridge-.05,-.12),.26,.22,post);
    const run=(a:number,f:(d0:number,d1:number)=>void)=>{let d0=-1;for(let d=0;d<=12.62;d+=.1){const p=facade(a,d),ok=inside(GLASS_ROOF,p[0],p[1])&&d<12.6;if(ok&&d0<0)d0=d;if(!ok&&d0>=0){f(d0,d-.05);d0=-1;}}if(d0>=0)f(d0,12.6);};
    const raft=[...mullions,12.2,14.05,15.9,17.7];for(const a of raft)run(a,(d0,d1)=>{if(d1-d0<.3)return;const A=onRoof(a,d0,-.11),B=onRoof(a,d1,-.11);bar(m,A,B,.075,.18,post,ROOF_UP);});
    for(const d of [3.15,6.3,9.45]){let a0=NaN;for(let a=-9;a<18.6;a+=.1){const p=facade(a,d),ok=inside(GLASS_ROOF,p[0],p[1]);if(ok&&Number.isNaN(a0))a0=a;if(!ok&&!Number.isNaN(a0)){bar(m,onRoof(a0,d,-.05),onRoof(a-.05,d,-.05),.05,.07,post,ROOF_UP);a0=NaN;}}}
    // the gutter where the glass meets the slab
    {const e=GLASS_ROOF.filter(p=>Math.abs(p[0]*.5+(p[1]-24.43)*Math.cos(Math.PI/6)+12.6)<.02);const n:P2=[.5*.34,-Math.cos(Math.PI/6)*.34];for(let i=0;i<e.length-1;i++)bar(m,W([e[i][0]-n[0],e[i][1]+n[1]],Y.eave+.02),W([e[i+1][0]-n[0],e[i+1][1]+n[1]],Y.eave+.02),.12,.08,GUTTER);}
    m.in('glass',()=>{m.quad(onWall(from-.2,Y.parapet,-.15),onWall(to,Y.parapet,-.15),onWall(to,Y.ridge,-.15),onWall(from-.2,Y.ridge,-.15),PANE);
      const tri=(poly:readonly P2[])=>{for(const f of triangles(poly)){const [a,b,c]=f.map(p=>W(p,Y.ridge-SLOPE*-(p[0]*.5+(p[1]-24.43)*Math.cos(Math.PI/6))));m.quad(a,b,c,c,PANE,{n:[-ROOF_UP[0],-ROOF_UP[1],-ROOF_UP[2]]});}};tri(GLASS_ROOF);});
  });
  // ------------------------------------------------------------ sun sails, and the leaves on the glass
  m.named('sails',()=>{
    const drop=(p:V3,t:number):V3=>add(p,SUN,-t);
    for(const [i,s] of SAILS.entries()){const c=s.map(([a,d])=>drop(onRoof(a,d),i===1?.62:i>1?.95:.75)),n=c.length,mid:V3=[0,1,2].map(k=>c.reduce((q,p)=>q+p[k],0)/n) as unknown as V3;
      m.in('leaf',()=>{const f=(u:number,v:number):V3=>{if(n===4){const b=[(1-u)*(1-v),u*(1-v),u*v,(1-u)*v],q:V3=[0,1,2].map(k=>c.reduce((s_,p,j)=>s_+p[k]*b[j],0)) as unknown as V3,k=16*u*(1-u)*v*(1-v),e=.03*(4*u*(1-u)+4*v*(1-v))*(1-k);return [mix(q[0],mid[0],e),mix(q[1],mid[1],e)-.16*k+.12*k*(u-.5)*(v-.5)*4,mix(q[2],mid[2],e)];}const w0=(1-u)*1,w1=u*(1-v),w2=u*v,q:V3=[0,1,2].map(k=>c[0][k]*w0+c[1][k]*w1+c[2][k]*w2) as unknown as V3,k=27*w0*w1*w2,e=.016*(4*w0*w1+4*w1*w2+4*w2*w0)*(1-k);return [mix(q[0],mid[0],e),mix(q[1],mid[1],e)-.10*k+.05*(w1-w2)*k,mix(q[2],mid[2],e)];};m.sheet(f,14,14,SAILCLOTH,{two:true,uv:(u,v)=>[u*2.4,v*2.4]});});
      for(let k=0;k<n;k++){const o=norm(sub(c[k],mid)),e=add(c[k],o,.42);m.tube([c[k],[e[0],e[1]+.20,e[2]]],.007,STEEL,6);m.sphere(c[k][0],c[k][1],c[k][2],.022,STEEL,8);}}
    for(const [i,[a,d,ua,ud,l]] of FALLEN.entries()){const u=add([ROOF_A[0]*ua,ROOF_A[1]*ua,ROOF_A[2]*ua],ROOF_D,ud);fallen(m,onRoof(a,d,.03),u,ROOF_UP,l,811+i*7,.27,25,.0175);}
  });
  m.named('blind',()=>{for(const q of BLINDS){const [a,b,c,d]=q.map(([u,v])=>onRoof(u,v,.06));m.quad(a,b,c,d,SAILCLOTH);}
    // the bars of the skylight throw two lines on its wall
    const w=WELLS[0],l=Math.hypot(SUN[0],SUN[2]);for(const t of [147.6,120.2]){const a=t*Math.PI/180,x=w.x+Math.cos(a)*w.r,z=w.z+Math.sin(a)*w.r;bar(m,[x-SUN[0]/l*.05,Y.slab+.125,-z-SUN[2]/l*.05],[x+SUN[0]/l*.36,Y.slab+.125,-z+SUN[2]/l*.36],.034,.02,FRAME);}});
  // ------------------------------------------------------------ sheer curtains in the first bays upstairs
  m.named('curtain',()=>m.in('leaf',()=>{
    const r=random(77);for(const [a0,a1] of [[-8.3,-5.35],[-5.2,-2.05]] as const){const p1=r()*6,p2=r()*6,n=Math.round((a1-a0)*26*Math.max(.5,fine));m.sheet((u,v)=>{const a=mix(a0,a1,u),k=mix(1.25,.7,v),w=(a-a0)*9.5,f=.034*Math.sin(w*2.05+p1+.5*Math.sin(w*.41))*k+.012*Math.sin(w*4.6+p2+v*.8)*k;return onWall(a+.02*Math.cos(w*2.05+p1)*k,mix(Y.mezz+.03,12.45,v),.34+f);},n,10,SHEER,{two:true,uv:(u,v)=>[mix(a0,a1,u),v*7.4]});}
  }));
  m.named('up',()=>{bar(m,onWall(-8.35,12.47,.34),onWall(-1.9,12.47,.34),.03,.03,STEEL);
    // the chair and the two pots by the rail
    m.at(-2.46,Y.mezz,-13.12,1.05,()=>lounger(m,.92,finish('paint',0x9dbdd2,{gloss:.3})),.84);
    pot(m,-.93,Y.mezz,-14.02,.80,.285);balconyPlants(m,fine);
    pot(m,-1.55,Y.mezz,-14.2,.46,.2);
    m.at(.2,Y.mezz,-20.6,1.35,()=>lounger(m,.8));m.at(-4.6,Y.mezz,-20.3,1.9,()=>lounger(m,.72));m.lathe(-3.55,Y.mezz,-20.1,[[0,0],[.16,0],[.16,.015],[.02,.03],[.02,.40],[.24,.41],[.24,.43],[0,.43]],ENAMEL,24);m.lathe(-3.6,Y.mezz+.43,-20.05,[[0,0],[.028,0],[.034,.13],[.030,.13],[.026,.01],[0,.01]],finish('glass',0xeaf8fb,{gloss:1}),14);
    pot(m,-6.2,Y.mezz,-22.6,.62,.3);potted(m,-6.2,Y.mezz+.56,-22.6,{kind:'kentia',height:2.6,count:11,seed:52,fine});});
  // ------------------------------------------------------------ lamps
  m.named('hall',()=>{
    const lamp=(x:number,z:number,y:number,r:number)=>{m.lathe(x,y-.012,-z,[[r+.022,.012],[r+.020,.002],[r+.004,0],[r,.004],[r*.93,.03]].map(p=>[p[0],p[1]] as P2).reverse(),ENAMEL,28);m.lathe(x,y-.004,-z,[[0,0],[r*.98,0]],LAMP,24);};
    for(const [x,z] of LAMPS)lamp(x,z,Y.ceiling,.082);for(const [x,z] of UNDER)lamp(x,z,Y.soffit,.075);
    // the bars and frames of the round skylights
    for(const w of WELLS){for(const [x0,z0,x1,z1] of w.bars)bar(m,[w.x+x0,Y.slab+.137,-(w.z+z0)],[w.x+x1,Y.slab+.137,-(w.z+z1)],.027,.030,FRAME);
      m.lathe(w.x,Y.slab+.12,-w.z,[[w.r-.004,0],[w.r-.004,.032],[w.r+.10,.032],[w.r+.10,0]].map(p=>[p[0],p[1]] as P2).reverse(),ENAMEL,72);m.in('glass',()=>{const q=circle(w.x,w.z,w.r,40);for(let i=0;i<40;i++){const a=q[i],b=q[(i+1)%40];m.quad(W([w.x,w.z],Y.slab+.155),W(a,Y.slab+.155),W(b,Y.slab+.155),W(b,Y.slab+.155),PANE,{n:[0,-1,0]});}});
      {/* a thin seam in the ceiling, on one side only, that runs out at both ends */const n=60,a0=2.62,a1=4.92,y=Y.ceiling-.0015;m.sheet((u,v)=>{const t=mix(a0,a1,u),k=.0052*Math.pow(Math.sin(Math.PI*u),.45),r=w.r+.225+(v*2-1)*k;return [w.x+Math.cos(t)*r,y,-(w.z+Math.sin(t)*r)];},n,1,SEAM,{flip:false});}}
  });
  // ------------------------------------------------------------ the openings in the sea wall
  m.named('hall',()=>{
    const {round:R,narrow:N,door:D}=FACADE,ring=(r:number,d:number,t:number,p:Finish,n=96,off=0)=>{const q:V3[]=[];for(let i=0;i<=n;i++){const a=i/n*Math.PI*2;q.push(onWall(R.a+off+Math.cos(a)*r,R.y+Math.sin(a)*r,-d));}m.tube(q,t,p,8,false,true);};
    ring(1.885,1.02,.026,ENAMEL);ring(1.535,1.04,.030,finish('paint',0x8db4cc,{gloss:.6}),120,.20);
    const y1=Math.min(N.y1,Y.soffit-.03),d=-.24,w=.05;for(const a of [N.a0+w/2,N.a1-w/2])bar(m,onWall(a,N.y0,d),onWall(a,y1,d),.07,w,ENAMEL,ROOF_A);for(const y of [N.y0+w/2,N.transom,y1-w/2])bar(m,onWall(N.a0,y,d),onWall(N.a1,y,d),.06,w*.8,ENAMEL);
    const [q0,,q2]=NOOK;for(const a of [q0[0]+.03,(q0[0]+q2[0])/2,q2[0]-.03])bar(m,onWall(a,q0[1],-.22),onWall(a,q2[1],-.22),.05,.045,ENAMEL,ROOF_A);for(const y of [q0[1]+.03,q2[1]-.03])bar(m,onWall(q0[0],y,-.22),onWall(q2[0],y,-.22),.05,.045,ENAMEL);
    // the way out stands open
    for(const a of [D.a0+.03,D.a1-.03])bar(m,onWall(a,Y.deck,-.18),onWall(a,D.y1,-.18),.08,.06,ENAMEL,ROOF_A);bar(m,onWall(D.a0,D.y1-.03,-.18),onWall(D.a1,D.y1-.03,-.18),.08,.06,ENAMEL);
    {const hinge=onWall(D.a1-.06,0,-.2),u=norm(add([ROOF_A[0]*.25,0,ROOF_A[2]*.25],sub(onWall(0,0,-1),onWall(0,0,0)),.97)),L=1.26,h=D.y1-.1;const q=(s:number,y:number):V3=>[hinge[0]+u[0]*s,y,hinge[2]+u[2]*s];for(const s of [.03,L-.03])bar(m,q(s,.08),q(s,h),.045,.06,ENAMEL,u);for(const y of [.11,h-.03])bar(m,q(0,y),q(L,y),.045,.06,ENAMEL);m.in('glass',()=>m.quad(q(.05,.12),q(L-.05,.12),q(L-.05,h-.05),q(.05,h-.05),PANE));m.tube([q(L-.13,.86),q(L-.13,1.36)],.012,STEEL,8,true);}
  });
  m.named('hall',()=>{ // thin frames in the tall windows on the right
    for(const a of ARCHES){const s=RIGHT.near(a.x,a.z).s,at=(u:number,y:number):V3=>{const p=RIGHT.at(s+u),r=RIGHT.right(s+u);return [p[0]-r[0]*.34,y,-(p[1]-r[1]*.34)];};const q:V3[]=[at(-a.r+.02,a.foot)];for(let i=0;i<=24;i++){const t=Math.PI*(1-i/24);q.push(at(Math.cos(t)*(a.r-.02),a.spring+Math.sin(t)*(a.r-.02)));}q.push(at(a.r-.02,a.foot));m.tube(q,.026,ENAMEL,8);m.tube([at(0,a.foot),at(0,a.spring+a.r-.02)],.016,ENAMEL,8);m.tube([at(-a.r,a.spring),at(a.r,a.spring)],.016,ENAMEL,8);m.tube([at(-a.r,a.foot+1.05),at(a.r,a.foot+1.05)],.013,ENAMEL,8);}
  });
  // ------------------------------------------------------------ the sign
  m.named('sign',()=>{const s0=4.79,s1=5.76,p=W(SCREEN.at(s0),0),q=W(SCREEN.at(s1),0),r=SCREEN.right((s0+s1)/2),n:V3=[r[0],0,-r[1]],f=.03,Q=(b:V3,y:number,k:number):V3=>[b[0]+n[0]*k,y,b[2]+n[2]*k],blue=finish('paint',0x0b3a86,{gloss:.6});
    m.quad(Q(p,1.70,f+.02),Q(q,1.70,f+.02),Q(q,2.69,f+.02),Q(p,2.69,f+.02),finish('sign',0xffffff,{gloss:.6}),{uv:[0,0,1,0,1,1,0,1]});m.quad(Q(p,1.70,-.02),Q(p,1.70,f+.02),Q(p,2.69,f+.02),Q(p,2.69,-.02),blue);m.quad(Q(q,1.70,f+.02),Q(q,1.70,-.02),Q(q,2.69,-.02),Q(q,2.69,f+.02),blue);m.quad(Q(p,2.69,f+.02),Q(q,2.69,f+.02),Q(q,2.69,-.02),Q(p,2.69,-.02),blue);m.quad(Q(p,1.70,-.02),Q(q,1.70,-.02),Q(q,1.70,f+.02),Q(p,1.70,f+.02),blue);});
  // ------------------------------------------------------------ the big plant whose leaves hang into the picture
  m.named('plant',()=>{const x=-3.32,z=-4.62;pot(m,x,Y.deck,z,.66,.36);
    cornerPlant(m,x,Y.deck+.60,z,fine);});
  // ------------------------------------------------------------ the right side, which the picture does not show
  m.named('right',()=>{
    m.at(9.55,Y.deck,-9.1,.35,()=>lounger(m,.78));m.at(9.6,Y.deck,-5.3,-.04,()=>{lounger(m,.78);m.pad(.35,.385,-.24,.95,.40,.24,.03,AQUA,.004);});m.lathe(9.2,Y.deck,-8.2,[[0,0],[.17,0],[.17,.015],[.02,.03],[.02,.42],[.23,.43],[.23,.45],[0,.45]],ENAMEL,28);
    pot(m,10.45,Y.deck,-11.75,.66,.36);potted(m,10.45,Y.deck+.6,-11.75,{kind:'kentia',height:2.9,count:12,seed:23,fine});pot(m,9.75,Y.deck,-12.35,.40,.24);potted(m,9.75,Y.deck+.36,-12.35,{kind:'areca',height:1.05,count:10,seed:29,fine:fine*.8});
    pot(m,10.4,Y.deck,-2.95,.60,.33);potted(m,10.4,Y.deck+.54,-2.95,{kind:'areca',height:2.0,count:15,seed:31,fine});
  });
  m.named('entry',()=>{ // the frame of the door, a lamp over it, and what shines behind it
    const {half:h,top,door:d,deep}=PORCH;for(const k of [-1,1])m.box(k*h-(k>0?.09:0),Y.deck,-d-.05,k*h+(k>0?0:.09),top,-d+.05,ENAMEL);m.box(-h,top-.09,-d-.05,h,top,-d+.05,ENAMEL);
    m.lathe(0,top-.004,5.38,[[0,0],[.074,0]],LAMP,24);m.lathe(0,top-.012,5.38,[[.076,.03],[.080,.004],[.084,0],[.100,.002],[.102,.012]].map(p=>[p[0],p[1]] as P2),ENAMEL,28);
    const glow=finish('block',0xeafcff,{glow:1}),n=Math.round((top-Y.deck)/.24);m.quad([h,Y.deck,-deep],[-h,Y.deck,-deep],[-h,top,-deep],[h,top,-deep],glow,{uv:[0,0,h*2/.24,0,h*2/.24,n,0,n],n:[0,0,-1]});});
  m.named('entry',()=>{ // towels by the door, a bench, hooks
    m.at(4.95,Y.deck,2.62,-.38,()=>{for(const x of [-.6,.6])for(const z of [-.18,.18])m.tube([[x,0,z],[x,1.12,z]],.013,STEEL,8,true);for(const y of [.18,.58,.98])m.pad(-.62,y,-.2,.62,y+.022,.2,.02,ENAMEL,.004);for(let i=0;i<7;i++){towel(m,-.5+i*.155,.665,0,i%3===1?AQUA:TOWEL,.34,.062);if(i<5)towel(m,-.42+i*.16,.265,0,i%2?TOWEL:AQUA,.34,.062);}for(let i=0;i<3;i++)m.pad(-.52+i*.02,1.003+i*.052,-.15,-.10-i*.01,1.05+i*.052,.16,.03,i===1?AQUA:TOWEL,.018);});
    m.at(-4.35,Y.deck,3.18,.48,()=>{m.pad(-.75,.40,-.19,.75,.45,.19,.03,ENAMEL,.008);for(const x of [-.58,.58])m.box(x-.03,0,-.16,x+.03,.40,.16,ENAMEL);});
  });
  // ------------------------------------------------------------ the walk of arches: the painted sky over the dim pool, glass bricks in the way in, rims of the portholes, the round bench at the end
  m.named('walk',()=>{
    const at=(d:number,w:number,y:number):V3=>W(inWalk(d,w),y),{lamp:q,den:n}=WALK,sky=finish('print',0xffffff,{glow:1}),brick=(k:number)=>finish('block',0xffffff,{glow:.4,gloss:.5*k});
    const w=q.w1-q.w0,l=q.d1-q.d0;m.quad(at(q.d0-.01,q.w1+.01,q.y-.01),at(q.d0-.01,q.w0-.01,q.y-.01),at(q.d1+.01,q.w0-.01,q.y-.01),at(q.d1+.01,q.w1+.01,q.y-.01),sky,{uv:[w,0,0,0,0,l,w,l],n:[0,-1,0]});
    for(let i=1;i<3;i++)bar(m,at(q.d0+l*i/3,q.w0,q.y-.03),at(q.d0+l*i/3,q.w1,q.y-.03),.03,.03,ENAMEL);for(let i=1;i<4;i++)bar(m,at(q.d0,q.w0+w*i/4,q.y-.03),at(q.d1,q.w0+w*i/4,q.y-.03),.03,.03,ENAMEL);
    // glass bricks under water, and the tall ones in the lantern at the end
    const lamp=finish('block',0x86ecff,{glow:1,gloss:1}),tall=finish('block',0x86b8cc,{glow:1}),a0=n.left+.22,a1=n.right-.22,fy=WALK.floor+.004;for(const [d0,d1] of WALK.glow)m.quad(at(d0,a0,fy),at(d0,a1,fy),at(d1,a1,fy),at(d1,a0,fy),lamp,{uv:[0,0,(a1-a0)/.24,0,(a1-a0)/.24,(d1-d0)/.24,0,(d1-d0)/.24],n:[0,1,0]});
    {const {half,y0,y1}=WALK.pillar,R=WALK.rotunda-.012,on=(t:number,y:number):V3=>at(HUB_D+Math.cos(t)*R,Math.sin(t)*R,y);for(const t of WALK.pillars)for(let i=0;i<3;i++){const p=t+half*(i/1.5-1),q=t+half*((i+1)/1.5-1),h=(y1-y0)/.165;m.quad(on(p,y0),on(q,y0),on(q,y1),on(p,y1),tall,{uv:[i,0,i+1,0,i+1,h,i,h]});}}
    // the right cheek of the slanting way in, from the hall side to the pool side
    const c=SCREEN.near(WALK.x,WALK.z).s,a=W(SCREEN.at(c+WALK.r),0),b=at(n.from,WALK.r+n.skew,0),L=Math.hypot(b[0]-a[0],b[2]-a[2]),u:V3=[(b[0]-a[0])/L,0,(b[2]-a[2])/L],o:V3=[u[2],0,-u[0]],k=.02,P=(s:number,y:number):V3=>[a[0]+u[0]*s+o[0]*k,y,a[2]+u[2]*s+o[2]*k],s0=L*.16,s1=L*.86,rows=8,size=.195,y0=.80,h=rows*size;void L;
    // brighter towards the pool, in a frame of white bars
    {const n=Math.round((s1-s0)/size),q=(s1-s0)/n;for(let i=0;i<n;i++){const s=s1-q*i;m.quad(P(s,y0),P(s-q,y0),P(s-q,y0+h),P(s,y0+h),brick(i<1?1:i<2?.62:.36),{uv:[i,0,i+1,0,i+1,rows,i,rows],n:o});}
      for(const y of [y0,y0+h*.5,y0+h])bar(m,P(s0,y),P(s1,y),.035,.035,ENAMEL);for(const s of [s0,s1-q*2,s1])bar(m,P(s,y0),P(s,y0+h),.035,.035,ENAMEL);}
    // the round window in the left cheek: turquoise, and white where the day stands behind it
    {const {eye:E,bay:B,spring:sp}=WALK,low=WALK.floor-.03,on=(u:number,d:number,deep:number):V3=>{const r=mix(B.wide,B.neck,(d-B.flare)/(B.to-B.flare)),a=Math.PI-(u-(sp-low))/B.wide;return u<=sp-low?at(d,-r-deep,low+u):at(d,Math.cos(a)*r-deep,sp+Math.sin(a)*r);},p=(k:number,t:number,deep:number)=>on(E.y-low+Math.cos(t)*E.r*k,E.d+Math.sin(t)*E.r*k,deep);
      const pane=(k:number,t:number)=>{const v=Math.cos(t)*k,u=Math.sin(t)*k,q=smooth(-.14,.14,v-(-.34+.40*u)),top=smooth(.62,.95,v);return finish('block',mixed(0xe6fbff,mixed(0x0f7674,0x4fb6b8,top),q),{glow:1,gloss:mix(.62,.5,q)});},K=12,N=72,b=m.open((K+1)*(N+1),K*N*6),n:V3=[WALK.side[0],0,-WALK.side[1]];
      const first=b.n;for(let i=0;i<=K;i++)for(let j=0;j<=N;j++){const k=i/K,t=j/N*Math.PI*2,q=p(k*.999,t,E.deep);m.put(b,q[0],q[1],q[2],n[0],n[1],n[2],Math.sin(t)*k*E.r/.2,Math.cos(t)*k*E.r/.2,pane(k,t));}
      for(let i=0;i<K;i++)for(let j=0;j<N;j++){const a=first+i*(N+1)+j,c=a+N+1;for(const q of [a,a+1,c,a+1,c+1,c])b.idx[b.ni++]=q;}
      m.tube(Array.from({length:73},(_,i)=>p(.985,i/72*Math.PI*2,E.deep-.03)),.03,ENAMEL,8,false,true);}
    for(const d of WALK.ports){const p:V3[]=[];for(let i=0;i<=48;i++){const t=i/48*Math.PI*2;p.push(at(d+Math.cos(t)*(WALK.port-.02),-(WALK.wide+(d<WALK.bay.flare?WALK.bay.wide-WALK.wide:0)+.34),WALK.portY+Math.sin(t)*(WALK.port-.02)));}m.tube(p,.022,ENAMEL,8,false,true);}
    const e=inWalk(HUB_D,0);m.lathe(e[0],WALK.floor-.01,-e[1],[[0,0],[1.0,0],[1.0,.95],[.985,.98],[.95,.995],[0,.995]],finish('stone',0xf4f6f6,{gloss:.5}),64);
  });
  m.named('hall',()=>{ // the window at the bottom of the pool: a rim of steel, three bars, and the same sky below
    const {x,z,r,deep}=DEEP,y=Y.floor,ring:V3[]=Array.from({length:49},(_,i)=>{const a=i/48*Math.PI*2;return [x+Math.cos(a)*(r+.012),y+.004,-z+Math.sin(a)*(r+.012)];});m.tube(ring,.022,STEEL,8,false,true);
    m.quad([x-r,y-deep,-z+r],[x+r,y-deep,-z+r],[x+r,y-deep,-z-r],[x-r,y-deep,-z-r],finish('print',0xffffff,{glow:1}),{uv:[0,0,r*2,0,r*2,r*2,0,r*2],n:[0,1,0]});
    for(const [a,b,c,d] of [[-1.32,-.62,-.27,1.46],[-.28,-1.43,1.0,1.07],[-1.39,.43,1.22,-.80]]){const k=r/1.49;bar(m,[x+a*k,y-.05,-(z+b*k)],[x+c*k,y-.05,-(z+d*k)],.030,.05,ENAMEL);}
  });
  m.named('nook',()=>{ // a towel somebody forgot, and a card
    const p=onWall(-3.1,.43,.24);m.at(p[0],p[1],p[2],-.52,()=>{m.pad(-.19,0,-.13,.19,.035,.13,.03,AQUA,.012);m.pad(-.18,.036,-.125,.185,.07,.12,.03,TOWEL,.012);m.quad([-.074,.0735,.052],[.074,.0735,.052],[.074,.0735,-.052],[-.074,.0735,-.052],finish('paint',0x2aa3bd,{gloss:.6}),{n:[0,1,0]});m.quad([-.08,.0725,.058],[.08,.0725,.058],[.08,.0725,-.058],[-.08,.0725,-.058],ENAMEL,{n:[0,1,0]});});
  });
  void CAVE;void COLUMN;void EDGE;void clamp;void RATTAN;
  return m.build();
}
function triangles(poly:readonly P2[]):P2[][]{const v=poly.map(p=>new THREE.Vector2(p[0],p[1]));return THREE.ShapeUtils.triangulateShape(v,[]).map(f=>f.map(i=>poly[i]));}
/** What the light baker has to know about. */
export const forBaking=()=>buildThings({fine:.55});
