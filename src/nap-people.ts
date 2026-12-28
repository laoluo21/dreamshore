import {Mesher,cross,norm,paint,random,shade,sub,type Paint,type V3} from './nap-kit.ts';
import {BRIDGE,COURT,KERB,MARKET,POOL,SHOPS} from './nap-plan.ts';
import {strawHat,newspaper} from './nap-things.ts';

/**
 * 午安镇 · everybody. They are in the town the whole time; only film can see them.
 * One small jointed figure, a handful of ways to fall asleep, and the walkers of the third lap,
 * who leave nothing behind but their shadows.
 */
export type Kind='man'|'woman'|'boy'|'girl'|'grandpa'|'granny';
export interface Look{kind:Kind;size:number;skin:number;hair:number;top:number;bottom:number;shoe:number;sleeve:number;leg:number;cap?:number}
export interface Pose{hip:V3;spine:V3;front:V3;crown:V3;face:V3;hands:readonly [V3,V3];feet:readonly [V3,V3];elbow:readonly [V3,V3];knee:readonly [V3,V3];toes:readonly [V3,V3];hunch?:number}
const go=(a:V3,b:V3,k=1):V3=>[a[0]+b[0]*k,a[1]+b[1]*k,a[2]+b[2]*k],mix=(a:V3,b:V3,t:number):V3=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t,a[2]+(b[2]-a[2])*t],dot=(a:V3,b:V3)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
/** Remove from a whatever it shares with b. */
const square=(a:V3,b:V3):V3=>norm(go(a,b,-dot(a,b)));
function reach(from:V3,to:V3,l1:number,l2:number,pole:V3):[V3,V3]{const d=sub(to,from),n=Math.max(.02,Math.min(Math.hypot(...d),(l1+l2)*.998)),u=norm(d),x=Math.max(-l1,Math.min(l1,(n*n+l1*l1-l2*l2)/(2*n))),p=square(pole,u);return [go(go(from,u,x),p,Math.sqrt(Math.max(0,l1*l1-x*x))),go(from,u,n)];}

const PROFILE:readonly (readonly [number,number,number])[]=[[-.14,.085,.070],[-.04,.158,.112],[.08,.166,.118],[.32,.142,.104],[.58,.164,.114],[.78,.182,.104],[.92,.128,.082],[1.02,.058,.056]];
/** Limbs bend like limbs, not like pipes: a spline through the joints, with a girth at each. */
function limb(m:Mesher,pts:readonly V3[],radii:readonly number[],p:Paint,seg=9,per=3){const P:V3[]=[],R:number[]=[],n=pts.length;for(let i=0;i<n-1;i++){const a=pts[Math.max(0,i-1)],b=pts[i],c=pts[i+1],d=pts[Math.min(n-1,i+2)],l=Math.hypot(...sub(c,b)),k0=Math.min(1,l/(Math.hypot(...sub(b,a))||l)),k1=Math.min(1,l/(Math.hypot(...sub(d,c))||l));
  const u:V3=mix([0,0,0],i?go(sub(c,b),sub(b,a),k0):sub(c,b),i?.5:1),v:V3=mix([0,0,0],i<n-2?go(sub(c,b),sub(d,c),k1):sub(c,b),i<n-2?.5:1);
  for(let q=0;q<per;q++){const t=q/per,t2=t*t,t3=t2*t;P.push(go(go(go(mix([0,0,0],b,2*t3-3*t2+1),u,t3-2*t2+t),c,-2*t3+3*t2),v,t3-t2));R.push(radii[i]+(radii[i+1]-radii[i])*(t2*(3-2*t)));}}P.push(pts[n-1]);R.push(radii[n-1]);m.tube(P,R[0],p,seg,R);}
const girth=(t:number,i:1|2)=>{let k=0;while(k<PROFILE.length-2&&PROFILE[k+1][0]<t)k++;const a=PROFILE[k],b=PROFILE[k+1],f=Math.max(0,Math.min(1,(t-a[0])/(b[0]-a[0]))),s=f*f*(3-2*f);return a[i]+(b[i]-a[i])*s;};
export function figure(m:Mesher,L:Look,P:Pose){
  const s=L.size,skin=paint('plain',L.skin,{r:.62,g:.04,e:.065}),top=paint('cloth',L.top,{r:.95,g:.12}),bottom=paint('cloth',L.bottom,{r:.95,g:.15}),bare=L.sleeve<0,spine=norm(P.spine),front=square(P.front,spine),side=cross(spine,front),T=.52*s,hunch=(P.hunch??0)*s;
  const at=(t:number):V3=>go(go(P.hip,spine,t*T),front,-hunch*Math.sin(Math.max(0,Math.min(1,t))*Math.PI)),fat=L.kind==='grandpa'?1.12:L.kind==='woman'||L.kind==='girl'?.92:L.kind==='granny'?1.10:1;
  const loft=(a:number,b:number,p:Paint,k:number,flare=0)=>m.sheet((u,v)=>{const t=a+(b-a)*v,q=u*Math.PI*2,c=at(t),f=k+flare*(1-v)**3,w=girth(t,1)*s*f*fat,d=girth(t,2)*s*f*fat;return go(go(c,side,Math.sin(q)*w),front,Math.cos(q)*d);},16,Math.max(3,Math.round((b-a)*14)),p,{metric:[.9*s,(b-a)*T]});
  const skirt=L.leg<-.5,vest=L.sleeve===0,ring=(t:number,k:number,r:number,p:Paint)=>{const c=at(t),w=girth(t,1)*s*k*fat,d=girth(t,2)*s*k*fat;m.tube(Array.from({length:13},(_,i)=>{const q=i/12*Math.PI*2;return go(go(c,side,Math.sin(q)*w),front,Math.cos(q)*d);}),r*s,p,5);};
  if(bare){loft(-.02,1.02,skin,1);loft(-.14,.06,bottom,1.05);ring(.055,1.05,.010,bottom);}
  else if(vest&&!skirt){loft(.45,1.02,skin,.985);loft(-.14,.05,bottom,1.0);
    // the singlet every grandfather owns: low at the neck, lower under the arms
    m.sheet((u,v)=>{const q=u*Math.PI*2,S=Math.abs(Math.sin(q)),strap=Math.exp(-(((S-.56)/.17)**2)),t=-.12+(.90+.075*strap-.13*Math.max(0,S-.72)/.28-.06*Math.max(0,.4-S)/.4)*v,c=at(t),f=1.065+.05*(1-v)**3;return go(go(c,side,Math.sin(q)*girth(t,1)*s*f*fat),front,Math.cos(q)*girth(t,2)*s*f*fat);},40,9,top,{two:true,metric:[.9*s,T]});
    for(const k of [-1,1])m.sheet((u,v)=>{const a=v*2-1,t=.838+.105*(1-a*a),c=at(t);return go(go(go(c,side,k*(.058+.040*u)*s*fat),front,a*.088*s*fat),spine,.012*s);},2,7,top,{two:true});}
  else if(skirt){loft(.02,1.0,top,1);ring(.985,1.02,.013,paint('cloth',shade(L.top,.93),{r:.95,g:.1}));}
  else{loft(-.11,1.0,top,1.02,.07);loft(-.14,.03,bottom,1.0);ring(.985,1.04,.014,paint('cloth',shade(L.top,.93),{r:.95,g:.1}));}
  // arms: one line from the collar to the wrist, then a real hand
  const sh=[1,-1].map(k=>go(at(.87),side,k*.150*s*fat));for(const i of [0,1] as const){const inner=go(at(.93),side,(i?-1:1)*.075*s*fat),[e,h]=reach(sh[i],P.hands[i],.275*s,.245*s,P.elbow[i]),k=L.sleeve;
    limb(m,[inner,sh[i],mix(sh[i],e,.35),mix(sh[i],e,.72),e,mix(e,h,.28),mix(e,h,.65),h],[.036,.049,.046,.039,.0345,.0365,.029,.0215].map(q=>q*s),skin);
    if(k>.2){const c=paint('cloth',L.top,{r:.95,g:.12});if(k>.9)limb(m,[inner,sh[i],mix(sh[i],e,.4),e,mix(e,h,.4),mix(e,h,.88)],[.050,.063,.060,.052,.048,.042].map(q=>q*s*fat),c,10);else limb(m,[inner,go(sh[i],side,(i?-1:1)*.004*s),mix(sh[i],e,.30),mix(sh[i],e,.60),mix(sh[i],e,.64)],[.052,.0645,.066,.071,.050].map(q=>q*s*fat),c,11);}
    const d=norm(sub(h,e)),up=Math.abs(d[1])>.93?square(front,d):square([0,1,0],d),x=cross(up,d),thumb=dot(x,side)*(i?-1:1)>0?-1:1;
    m.frame(h,x,d,()=>{m.sphere(0,-.001*s,.042*s,.040*s,skin,8,.36,.84,1.22);for(let f=0;f<4;f++){const X=(f-1.5)*.0172*s,l=[.90,1,.97,.82][thumb>0?3-f:f];m.tube([[X*.92,0,.074*s],[X*1.04,-.004*s,(.074+.038*l)*s],[X*1.08,-.017*s,(.074+.070*l)*s]],.0088*s,skin,5,[.0092*s,.0086*s,.0058*s]);}m.tube([[thumb*.022*s,-.003*s,.020*s],[thumb*.043*s,-.007*s,.050*s],[thumb*.045*s,-.014*s,.080*s]],.010*s,skin,5,[.0125*s,.0100*s,.0066*s]);});}
  // legs
  const joints=[0,1].map(i=>{const j=go(P.hip,side,(i?-1:1)*.088*s),[n,f]=reach(j,P.feet[i],.42*s,.405*s,P.knee[i]);return [j,n,f] as const;});
  for(const i of [0,1] as const){const [j,n,f]=joints[i],long=L.leg>.9;
    if(long)limb(m,[go(j,sub(n,j),-.05),mix(j,n,.45),n,mix(n,f,.35),mix(n,f,.70),mix(n,f,.97)],[.094,.088,.066,.066,.060,.057].map(q=>q*s*fat),bottom,11);
    limb(m,long?[mix(n,f,.7),f]:[j,mix(j,n,.5),n,mix(n,f,.30),mix(n,f,.68),f],(long?[.036,.030]:[.080,.071,.050,.0535,.041,.0295]).map(q=>q*s*(q>.05?fat:1)),skin,10);
    if(L.leg>.05&&!long){const e=mix(j,n,Math.min(1,L.leg*1.5));m.tube([go(j,sub(n,j),-.06),mix(j,e,.5),e],.09*s,bottom,12,[.096,.100,.108].map(q=>q*s*fat));}
    const toe=square(P.toes[i],[0,0,0]),up=Math.abs(toe[1])>.8?square([0,0,1],toe):square([0,1,0],toe),x=cross(up,toe);m.frame(go(f,up,-.022*s),x,toe,()=>{m.sphere(0,.004*s,.010*s,.040*s,skin,9,.80,.86,1.35);m.sphere(0,-.012*s,.082*s,.042*s,skin,9,.42,.92,1.55);for(let q=0;q<5;q++)m.sphere((q-2)*.0155*s,-.018*s,(.142-.006*Math.abs(q-(i?.8:3.2)))*s,.0098*s,skin,5);if(L.shoe){m.slab(-.046*s,-.050*s,-.050*s,.046*s,-.028*s,.168*s,paint('plain',L.shoe,{r:.5,g:.3}),.01);m.tube([[-.044*s,-.03*s,.085*s],[-.034*s,.012*s,.075*s],[0,.022*s,.072*s],[.034*s,.012*s,.075*s],[.044*s,-.03*s,.085*s]],.012*s,paint('plain',L.shoe,{r:.5}),6);}});}
  if(skirt){ // from the waist, over the lap, to a hem around both knees; it folds a little
    const mid=mix(joints[0][1],joints[1][1],.5),half=mix([0,0,0],sub(joints[0][1],joints[1][1]),.5),hip=mix(joints[0][0],joints[1][0],.5),d=norm(sub(mid,hip)),face=norm(cross(d,side)),hem=go(mid,d,.045*s),waist=at(.10);
    m.sheet((u,v)=>{const q=u*Math.PI*2,S=Math.sin(q),C=Math.cos(q),fold=1+.075*v*Math.sin(q*7+1.3)*(.5+.5*v),a:V3=go(go(waist,side,S*.150*s*fat),front,C*.108*s*fat),b:V3=go(go(go(hip,side,S*.196*s*fat),face,C*.135*s),front,C<0?C*.05*s:C*.02*s),c:V3=go(go(go(hem,half,S),side,S*.118*s*fold),face,C*.126*s*fold);
      const e=v<.32?mix(a,b,Math.sin(v/.32*Math.PI/2)):mix(b,c,(v-.32)/.68);return e;},28,9,paint('cloth',L.bottom,{r:.95,g:.1}),{two:true,metric:[1.1,.55]});}
  // head
  const crown=norm(P.crown),face=square(P.face,crown),neck=at(1.0),c=go(neck,crown,.135*s);m.tube([at(.93),neck,go(neck,crown,.09*s)],.048*s,skin,9,.044*s);
  m.frame(c,cross(crown,face),face,()=>{const q=s*(L.kind==='boy'||L.kind==='girl'?1.12/L.size*.93:1),hair=paint('plain',L.hair,{r:.7,g:.1}),dark=paint('plain',0x2a1a16,{r:.9}),bald=L.kind==='grandpa'&&(L.skin&1)===0?.85:0;
    m.sphere(0,.004*q,-.004*q,.094*q,skin,16,1.16,.84,1.02);m.sphere(0,-.050*q,.022*q,.066*q,skin,12,.86,.86,.95);for(const k of [-1,1]){m.sphere(k*.078*q,-.012*q,-.004*q,.021*q,skin,7,1.25,.45,.8);m.in('trim',()=>{m.tube([[k*.017*q,.002*q,.089*q],[k*.031*q,-.004*q,.086*q],[k*.047*q,.001*q,.075*q]],.0030*q,dark,4);m.tube([[k*.015*q,.027*q,.090*q],[k*.034*q,.031*q,.085*q],[k*.050*q,.024*q,.074*q]],.0034*q,L.hair>0x808080?hair:dark,4);});}
    m.sphere(0,-.017*q,.090*q,.0135*q,skin,7,1.3,.9,1.05);m.in('trim',()=>m.tube([[-.018*q,-.056*q,.082*q],[0,-.0585*q,.087*q],[.018*q,-.056*q,.082*q]],.0036*q,paint('plain',0xa8604e,{r:.6}),4));
    const long=L.kind==='woman'||L.kind==='girl';if(L.cap)m.sheet((u,v)=>{const a=u*6.2832,e=v*1.62,R=.1015*q;return [Math.sin(a)*Math.sin(e)*R*.86,.004*q+Math.cos(e)*R*1.17,-.004*q+Math.cos(a)*Math.sin(e)*R*1.04];},16,7,paint('plain',L.cap,{r:.35,g:.05}),{two:true});
    else m.sheet((u,v)=>{const a=u*6.2832,f=Math.cos(a),end=f>.35?1.02+.10*(1-f):f>-.2?1.62+(long?.55:0):2.05+(long?.5:0),e=bald+v*(end-bald),R=.1015*q*(1+(long?.06:.02)*Math.sin(e));return [Math.sin(a)*Math.sin(Math.min(e,1.75))*R*.88,.004*q+(e<1.75?Math.cos(e)*R*1.17:Math.cos(1.75)*R*1.17-(e-1.75)*R*1.25),-.006*q+Math.cos(a)*Math.sin(Math.min(e,1.75))*R*1.05];},20,9,hair,{two:true});
    if(L.kind==='granny'){m.sphere(0,.02*q,-.115*q,.036*q,hair,9);}if(L.kind==='girl')for(const k of [-1,1]){m.tube([[k*.078*q,.03*q,-.03*q],[k*.115*q,.02*q,-.045*q],[k*.128*q,-.05*q,-.04*q],[k*.118*q,-.115*q,-.03*q]],.022*q,hair,7,.010*q);m.sphere(k*.092*q,.026*q,-.038*q,.017*q,paint('plain',0xd8332a,{r:.5}),6);}
  });
  return {head:c,neck};
}
// ------------------------------------------------------------ how people sleep
const fwd:V3=[0,0,1],two=(a:V3,b:V3):[V3,V3]=>[a,b];
interface Sit{h:number;back?:number;roll?:number;nod?:number;tilt?:number;hands?:'lap'|'hang'|'belly'|'one';feet?:number;s:number}
export function sit({h,back=.12,roll=0,nod=.62,tilt=0,hands='lap',feet=.40,s}:Sit):Pose{
  const y=h+.095*s,H={lap:two([.085,h+.215*s,.19*s],[-.08,h+.212*s,.20*s]),hang:two([.25*s,h-.02,.0],[-.25*s,h-.04,.03]),belly:two([.05,h+.27*s,.13*s],[-.07,h+.25*s,.14*s]),one:two([.26*s,h-.06,-.02],[-.08,h+.18*s,.17*s])}[hands];
  return {hip:[0,y,-.03],spine:[roll,Math.cos(back),-Math.sin(back)],front:[0,Math.sin(back),Math.cos(back)],crown:[tilt+roll,Math.cos(nod-back),Math.sin(nod-back)],face:[tilt*.2,-Math.sin(nod-back),Math.cos(nod-back)],hands:H,feet:two([.11*s,.075*s,feet*s],[-.12*s,.075*s,(feet-.05)*s]),elbow:two([.7,-.4,-.7],[-.7,-.4,-.7]),knee:two([.15,1,.8],[-.15,1,.8]),toes:two([.18,0,1],[-.2,0,1]),hunch:.03+.04*Math.max(0,nod)};
}
/** Head down on folded arms. table: height of the top, gap: how far its middle is from the seat. */
export const slump=(h:number,table:number,s:number,side=1,gap=.46):Pose=>{const y=h+.095*s,neck=[0,table+.13*s,gap-.13*s] as V3;return {hip:[0,y,-.05],spine:sub(neck,[0,y,-.05]),front:[0,-.6,.8],crown:[side*.30,.10,.95],face:[side,-.25,-.25],hands:two([-.13*side*s,table+.035,gap+.05],[.13*s*side,table+.03,gap+.13]),feet:two([.13*s,.075*s,.22],[-.13*s,.075*s,.12]),elbow:side>0?two([1,-.3,.1],[-1,-.3,.2]):two([1,-.3,.2],[-1,-.3,.1]),knee:two([.2,1,.9],[-.2,1,.9]),toes:two([.1,0,1],[-.1,0,1]),hunch:.075};};
/** Flat on the back, head towards −z. */
export const supine=(h:number,s:number,o:{knee?:boolean;arm?:'belly'|'wide'|'over';turn?:number}={}):Pose=>{const t=o.turn??.35,a=o.arm??'belly';return {hip:[0,h+.105*s,0],spine:[0,.035,-1],front:[0,1,.035],crown:[t*.15,.16,-1],face:[t,1,.16],hands:a==='wide'?two([.62*s,h+.05,-.30*s],[-.60*s,h+.05,-.42*s]):a==='over'?two([.10*s,h+.24*s,-.16*s],[-.16*s,h+.14*s,-.80*s]):two([-.02,h+.25*s,-.17*s],[-.40*s,h+.05,-.10*s]),feet:two([.13*s,h+.05*s,.80*s],o.knee?[-.13*s,h+.06*s,.40*s]:[-.16*s,h+.05*s,.79*s]),elbow:two([1,.1,.1],[-1,.1,.1]),knee:two([.3,1,0],[-.3,1,0]),toes:two([.45,.9,.2],o.knee?[-.2,0,1]:[-.45,.9,.2])};};
/** Curled up on the left side, face towards +x, head towards −z. */
export const curled=(h:number,s:number,curl=1):Pose=>({hip:[0,h+.135*s,0],spine:[.16*curl,.015,-1],front:[1,0,.16*curl],crown:[.24*curl,.02,-1],face:[1,-.16,.2],hands:two([.30*s,h+.05,-.52*s],[.27*s,h+.11*s,-.46*s]),feet:two([(.20+.10*curl)*s,h+.045,(.62-.16*curl)*s],[(.12+.06*curl)*s,h+.12*s,(.68-.14*curl)*s]),elbow:two([.8,-.1,.8],[.8,.3,.9]),knee:two([1,0,-.3],[1,.1,-.3]),toes:two([.6,0,1],[.5,0,1]),hunch:.05*curl});
/** On a step, forehead on the knees. */
export const huddle=(h:number,s:number):Pose=>({hip:[0,h+.09*s,-.04],spine:[0,.80,.60],front:[0,-.60,.80],crown:[.12,.30,.95],face:[.35,-.92,.25],hands:two([-.06,h+.24*s,.44*s],[.07,h+.20*s,.43*s]),feet:two([.11*s,.075*s,.36*s],[-.11*s,.075*s,.34*s]),elbow:two([1,.1,.1],[-1,.1,.1]),knee:two([.05,1,.6],[-.05,1,.6]),toes:two([.1,0,1],[-.1,0,1]),hunch:.09});
export const stand=(s:number,nod=.75,hands:'hang'|'hold'='hang'):Pose=>({hip:[0,.905*s,0],spine:[0,1,.02],front:fwd,crown:[.05,Math.cos(nod),Math.sin(nod)],face:[0,-Math.sin(nod),Math.cos(nod)],hands:hands==='hang'?two([.235*s,.84*s,.03],[-.235*s,.84*s,.05]):two([.05*s,.98*s,.22*s],[-.05*s,.96*s,.22*s]),feet:two([.10*s,.075*s,.02],[-.10*s,.075*s,-.03]),elbow:two([.5,0,-1],[-.5,0,-1]),knee:two([0,0,1],[0,0,1]),toes:two([.18,0,1],[-.18,0,1]),hunch:.02});
/** A person out for a walk, frozen at phase f (0..1). */
export function walking(s:number,f:number,o:{carry?:boolean}={}):Pose{const a=f*Math.PI*2,foot=(p:number,k:number):V3=>{const c=Math.cos(p),up=Math.max(0,-Math.sin(p));return [k*.085*s,(.075+.13*up*up)*s,(.33*c+.02)*s];},hand=(p:number,k:number):V3=>[k*.225*s,(.88+.05*Math.abs(Math.cos(p)))*s,-.25*Math.cos(p)*s+.04];return {hip:[0,(.885+.018*Math.cos(2*a+Math.PI))*s,0],spine:[0,1,.05],front:fwd,crown:[0,1,.12],face:[0,-.12,1],hands:two(hand(a,1),o.carry?[-.27*s,.80*s,.02]:hand(a+Math.PI,-1)),feet:two(foot(a,1),foot(a+Math.PI,-1)),elbow:two([.2,0,-1],[-.2,0,-1]),knee:two([0,.2,1],[0,.2,1]),toes:two([.1,Math.sin(a)*.25,1],[-.1,-Math.sin(a)*.25,1])};}
/** Sitting in a rubber ring with the feet out of the water. */
export const adrift=(y:number,s:number,turn:number):Pose=>({hip:[0,y-.10,.02],spine:[0,.42,-.9],front:[0,.9,.42],crown:[turn*.3,.62,-.8],face:[turn,.8,.45],hands:two([.50*s,y+.03,-.02],[-.52*s,y+.02,-.16]),feet:two([.15*s,y+.03,.66*s],[-.17*s,y+.0,.60*s]),elbow:two([.6,.6,-.4],[-.6,.6,-.4]),knee:two([.2,1,0],[-.2,1,0]),toes:two([.35,.9,.3],[-.35,.9,.3])});

const SKINS=[0xdca98a,0xd49c78,0xe3b596,0xc98f6c],pick=<T>(r:()=>number,a:readonly T[])=>a[Math.floor(r()*a.length)];
export function look(kind:Kind,r:()=>number,o:Partial<Look>={}):Look{
  const skin=pick(r,SKINS),base:Record<Kind,()=>Look>={
    man:()=>({kind,size:1+r()*.05,skin,hair:0x1c1816,top:pick(r,[0xf2f0e6,0xf2f0e6,0xb9c8d8,0xd8d0b4,0x6f8fa8,0xc96a52]),bottom:pick(r,[0x3a4456,0x5a5a4e,0x2c3038,0x7a6f58]),shoe:pick(r,[0x3a4a6a,0x6a4a34,0x2a2a2c]),sleeve:r()<.45?0:.5,leg:r()<.5?.42:1}),
    woman:()=>({kind,size:.945+r()*.04,skin,hair:0x1c1816,top:pick(r,[0xe8a8a4,0xf2ece0,0xa8c8c0,0xe8c878,0xb4a8d0,0xd86a6a]),bottom:pick(r,[0x5a6a8a,0xd8c8b0,0x3a3a48,0x9a5a62,0x7a9a8a]),shoe:pick(r,[0xe88aa0,0xc93a30,0x5a4a44]),sleeve:.5,leg:r()<.6?-1:1}),
    boy:()=>({kind,size:.70+r()*.10,skin,hair:0x1c1816,top:pick(r,[0xf2f0e6,0x5fa8d8,0xf0c040,0xd8563f]),bottom:pick(r,[0x2f5fa8,0x3a4456,0xc93a30]),shoe:pick(r,[0x3f78b8,0x3f9a68]),sleeve:.5,leg:.42}),
    girl:()=>({kind,size:.69+r()*.10,skin,hair:0x1c1816,top:pick(r,[0xf4c8c8,0xf2f0e6,0xf0d878,0xc8e0d0]),bottom:pick(r,[0xd86a7a,0x5a7ab0,0xf0a0a8]),shoe:0xe88aa0,sleeve:.5,leg:-1}),
    grandpa:()=>({kind,size:.97,skin,hair:0x8c8880,top:pick(r,[0xf4f2ea,0xf4f2ea,0xb8bcae]),bottom:pick(r,[0x4a4a46,0x6a6658,0x38404c]),shoe:0x5a3a2a,sleeve:0,leg:r()<.6?.5:1}),
    granny:()=>({kind,size:.90,skin,hair:0x9c988f,top:pick(r,[0xa8b4b8,0xc8b8a4,0x8a9a8c]),bottom:pick(r,[0x3a3a40,0x54504a]),shoe:0x3a2a24,sleeve:.5,leg:1})};
  return {...base[kind](),...o};
}
// ------------------------------------------------------------ where they all are
/** Where a face would be: something light and flat keeps the sun off it. */
export interface Sleeper{x:number;y?:number;z:number;who:string}
export function sleepers(m:Mesher):Sleeper[]{
  const r=random(1417),list:Sleeper[]=[],K=KERB;m.bucket='solid';
  const put=(x:number,y:number,z:number,ry:number,L:Look,P:Pose,who:string,extra?:(q:{head:V3;neck:V3})=>void)=>{list.push({x,y,z,who});m.at(x,y,z,ry,()=>{const q=figure(m,L,P);extra?.(q);});};
  const hatOn=(q:{head:V3},ry=0)=>strawHat(m,q.head[0],q.head[1]+.075,q.head[2]+.03,ry,.5),paperOn=(q:{head:V3},up=.085)=>newspaper(m,q.head[0],q.head[1]+up,q.head[2]+.02,.2,.30);
  // -- the south pavement
  put(-1.05,K,.95,Math.PI/2-.3,look('grandpa',r),sit({h:.38,back:.30,nod:-.10,tilt:.22,hands:'one',feet:.52,s:.97}),'看门的老吴');
  put(-21.35,K+.86,-3.2,Math.PI/2+.1,look('man',r,{top:0xc96a52,leg:1}),supine(0,1,{arm:'over',knee:true}),'输了三局的小军');put(-19.1,K,-3.75,2.2,look('man',r,{top:0xf2f0e6}),sit({h:.455,nod:.95,hands:'lap',s:1.01}),'在等下一局的人');
  put(18.35,K,-2.62,Math.PI,look('grandpa',r),{...sit({h:.30,back:-.35,nod:.85,hands:'lap',feet:.34,s:.97})},'下棋的老周');put(18.5,K,-4.05,0,look('grandpa',r,{top:0xb8bcae}),sit({h:.30,back:-.30,nod:.95,tilt:.15,hands:'lap',feet:.34,s:.96}),'该他走了的老郑');put(17.25,K,-3.0,1.35,look('grandpa',r,{bottom:0x6a6658}),sit({h:.34,back:.32,nod:-.05,tilt:-.25,hands:'belly',feet:.50,s:.95}),'看棋的老马');
  put(24.75,K,-3.93,Math.PI,look('woman',r),sit({h:.46,nod:.80,tilt:.30,roll:.10,s:.96}),'等车的人');put(25.35,K,-3.93,Math.PI,look('girl',r),sit({h:.46,nod:.55,tilt:-.55,roll:-.28,feet:.26,s:.72}),'靠在妈妈身上的女孩');put(28.7,K,-4.35,Math.PI+.1,look('man',r,{sleeve:.5,leg:1}),stand(1.02,.85,'hold'),'站着睡着的人');put(29.35,K,-4.30,Math.PI-.05,look('woman',r),stand(.95,.72,'hold'),'还在排队的人');put(30.0,K,-4.36,Math.PI,look('boy',r),stand(.74,.80),'排在最后的男孩');
  put(9.4,K,-1.28,Math.PI,look('man',r),slump(.455,.72,1,1),'面没吃完的人');put(8.68,K,-2.0,Math.PI/2,look('man',r,{top:0x6f8fa8}),slump(.455,.72,1.01,-1),'他的同事');put(11.45,K,-2.52,.0,look('woman',r),slump(.455,.72,.95,-1),'对面的姑娘');
  put(-55.6,K,-2.4,2.2,look('grandpa',r),laid(.96),'看报的老刘',q=>paperOn(q));
  put(-37.2,K,-.62,Math.PI,look('granny',r),sit({h:.30,nod:.70,tilt:.1,hands:'lap',feet:.36,s:.90}),'卖凉席的阿婆');put(48.0,K,-.55,Math.PI,look('boy',r),huddle(.18,.76),'门口的孩子');
  // -- the north pavement
  put(-17.15,K,-20.65,2.7,look('man',r,{sleeve:0,leg:.45}),sit({h:.33,back:.34,nod:-.05,tilt:.12,hands:'belly',feet:.56,s:1}),'卖瓜的老赵',q=>hatOn(q));put(-16.25,K,-21.05,-2.6,look('boy',r),sit({h:.28,back:.1,nod:.9,feet:.30,s:.74}),'老赵的儿子');
  put(-28.5,K,-22.42,0,look('woman',r,{top:0xe8c878}),slump(.46,.95+.02,.96,1,.78),'书报亭的阿姨');
  put(-15.55,K,-23.35,Math.PI,look('man',r,{top:0x3f7a52,bottom:0x3f7a52,leg:1,sleeve:.5}),{...stand(1.0,.95,'hold'),hands:two([.16,1.02,.46],[-.16,1.02,.46])},'邮递员小陈');
  put(47.35,K+.62,-24.02,-.25,look('boy',r,{size:.62}),{...sit({h:.10,back:.05,nod:.85,tilt:.1,feet:.30,s:.62}),hands:two([.10,.36,.24],[-.10,.36,.24]),feet:two([.13,.0,.30],[-.13,.0,.30])},'摇摇车上的孩子');
  put(-5.72,K,-23.6,Math.PI/2,look('man',r,{top:0xb9c8d8}),slump(.455,.70,.99,1,.62),'喝汽水的人');put(-4.3,K,-23.5,-Math.PI/2,look('woman',r),slump(.455,.70,.95,-1,.62),'他对面的人');put(9.9,K+.62,-24.35,0,look('man',r,{sleeve:0}),sit({h:0,back:-.1,nod:.95,feet:.42,s:1}),'等电视修好的人');
  for(const [x,z,k,a] of [[-55.2,-24.1,'woman',.1],[-54.5,-24.15,'girl',-.1],[-50.6,-24.0,'man',.15],[-46.4,-24.1,'granny',0]] as const)put(x,K+.0,z,a,look(k,r),k==='man'?huddle(.32,1):sit({h:.34,nod:.85,tilt:(r()-.5)*.5,feet:.42,s:k==='girl'?.72:.93}),'百货大楼台阶上的人');
  // -- traffic
  put(74,.38,-12.5,Math.PI/2,look('man',r,{top:0xb9d0dc,bottom:0x2c3850,sleeve:.5,leg:1,shoe:0x1c1c1e,cap:0xf0f0ea}),stand(1.03,.80),'指挥交通的人');put(33.9,.62,-7.38,Math.PI/2,look('man',r,{sleeve:.5}),slump(.42,.86,1,1,.52),'中巴司机');put(31.2,.62,-7.25,Math.PI/2,look('woman',r),sit({h:.42,nod:.6,tilt:-.5,feet:.32,s:.95}),'坐过站的人');
  // -- shops
  const c=SHOPS.cold.floor,p=SHOPS.photo.floor,q=SHOPS.repair.floor;put(-3.15,c,-29.0,-.55,look('woman',r,{top:0xf4c8c8,bottom:0xf0a0a8,leg:-1}),laid(.96),'小芳');put(-1.5,c,-29.42,.0,look('boy',r),slump(.455,.72,.80,1,.60),'没写完作业的孩子');put(1.15,c,-29.4,-Math.PI/2-.2,look('man',r),slump(.455,.72,1,1,.56),'来歇脚的司机');
  put(-7.35,p,-29.75,-.2,look('man',r,{top:0xd8d0b4,leg:1}),sit({h:.38,back:.28,nod:-.02,tilt:-.24,hands:'belly',feet:.5,s:.99}),'照相馆的老板');put(15.15,q,-28.45,Math.PI/2,look('man',r,{top:0x6f8fa8,leg:1}),slump(.455,.86,1.02,-1,.62),'修电视的师傅');
  // -- the market: whoever sells, sleeps on it
  const y=MARKET.floor;put(43.4,y+.88,7.2,Math.PI/2+.05,look('man',r,{sleeve:0,leg:1}),supine(0,1.03,{arm:'over'}),'卖肉的老孙',s=>newspaper(m,s.head[0],s.head[1]+.10,s.head[2],.2,.3));put(43.45,y+.88,13.0-.6,.1,look('man',r,{sleeve:0}),curled(0,1),'他的徒弟');put(49.7,y+.88,8.6,-.1,look('woman',r),curled(0,.95),'卖布的');
  for(const [x,z,a,k,n] of [[39.0,16.0,Math.PI/2,'granny','卖菜的阿婆'],[53.0,10.0,-Math.PI/2,'granny','卖鸡蛋的阿婆'],[46.0,31.0,Math.PI,'man','管理员'],[44.6,9.8,.8,'boy','卖肉人家的孩子'],[47.4,21.0,-1.2,'woman','买菜的人'],[44.7,26.4,1.4,'woman','还没找零的人']] as const)put(x,y,z,a,look(k,r),sit({h:.455,nod:.85,tilt:(r()-.5)*.5,feet:k==='boy'?.28:.40,s:k==='boy'?.74:k==='granny'?.9:.97}),n);
  // -- the pool: thirty-one pairs of slippers, thirty-one people
  const W=POOL.water,d=POOL.deck,swim=(k:Kind):Look=>k==='girl'||k==='woman'?look(k,r,{sleeve:0,leg:0,bottom:0xd86a7a,top:0xd86a7a,shoe:0,cap:pick(r,[0xf0c040,0xf4f1e6,0x3f78b8,0xe88aa0])}):look(k,r,{sleeve:-1,leg:.3,shoe:0,cap:r()<.5?pick(r,[0xd8332a,0x3f78b8,0xf0c040]):undefined});
  const ring=(x:number,h:number,z:number,col:number,R=.36)=>{for(let k=0;k<8;k++)m.tube(Array.from({length:5},(_,i)=>{const a=(k+i/4)/8*6.2832;return [x+Math.cos(a)*R,h,z+Math.sin(a)*R] as V3;}),.105,paint('plain',k%2?0xf4f1e6:col,{r:.18,g:.05}),12);};
  for(let i=0;i<19;i++){const k=pick(r,['boy','girl','boy','man','woman'] as const),x=W.x0+3.6+(i%7)*3.15+r()*1.4,z=W.z0+1.6+Math.floor(i/7)*4.6+r()*2.2,a=r()*6.28,L=swim(k);if(i%4===3)put(x,POOL.surface-.10,z,a,L,supine(-.04,L.size,{arm:'wide',turn:.05}),'仰面漂着的人');else put(x,0,z,a,L,adrift(POOL.surface,L.size,(r()-.5)*.8),'坐在救生圈里的人',()=>ring(0,POOL.surface+.045,-.03,pick(r,[0xd8433a,0x3f9ac8,0xe8bb3a,0x3f9a68]),.33+.07*L.size));}
  for(let i=0;i<8;i++){const x=W.x0+4+i*2.9+r()*.8,L=swim(pick(r,['boy','girl','woman','man'] as const));put(x,d+.012,W.z1+2.7+r()*.8,Math.PI+(r()-.5)*.5,L,r()<.5?supine(0,L.size,{arm:'wide',knee:r()<.5}):curled(0,L.size),'躺在池边的人',()=>m.floor(-.42,-.95,.42,.95,-.004,paint('cloth',pick(r,[0xf0ece0,0x8fb4d0,0xe8b9b4,0xf0dfa4]),{r:.95,g:.1})));}
  for(let i=0;i<3;i++)put(20+i*4.6,d+.33,W.z0-2.5,.1*(i-1.5)+Math.PI,swim(i===1?'woman':'man'),supine(0,.98,{arm:'belly'}),'躺椅上的人');put(28.5,d+1.84,W.z0-1.2,0,look('man',r,{sleeve:-1,leg:.3,bottom:0xd8332a,shoe:0}),sit({h:.03,back:.12,nod:.9,feet:.40,hands:'lap',s:1.02}),'救生员');
  // -- the yard with the grapes. The child on the bamboo bed is somebody you know
  const Y=COURT.floor;put(-77.4,Y,-51.15,.1,look('granny',r),sit({h:.38,back:.22,nod:.55,tilt:.12,hands:'one',feet:.42,s:.90}),'外婆');put(-82.6,Y,-49.4,-.7,look('grandpa',r),laid(.97),'外公',s=>paperOn(s));put(-75.1,Y+.45,-49.7,Math.PI/2+.10,look('boy',r,{size:.74,top:0xf2f0e6,bottom:0x3a5a8a,shoe:0}),curled(0,.74),'你');
  put(-78.25,Y,-49.95,1.5,look('woman',r,{top:0xa8c8c0}),sit({h:.29,back:.24,nod:.10,tilt:.4,hands:'lap',feet:.46,s:.94}),'妈妈');
  // -- lanes and bridge
  put(-82.55,K-.1,-33.0,Math.PI/2+.2,look('granny',r),sit({h:.26,nod:.72,feet:.34,s:.90}),'巷口的阿婆');put(-81.0,.07,-30.0,.4,look('girl',r),huddle(.02,.74),'跳到第六格的女孩');put(-81.9,.07,-32.1,-.6,look('boy',r),curled(0,.78),'等她跳完的男孩');put(-37.35,.06,13.9,.7,look('woman',r),sit({h:.27,nod:.8,feet:.34,s:.95}),'洗席子的人');
  put(BRIDGE.x1-.32,BRIDGE.y,-11.2,-Math.PI/2,look('man',r,{leg:1}),huddle(.02,1),'天桥上的人');put(BRIDGE.x0+.35,BRIDGE.y,-14.8,Math.PI/2,look('woman',r),huddle(.02,.94),'也在天桥上的人');put(20.4,.07,-28.4,-1.8,look('girl',r),curled(0,.72),'去游泳路上的女孩');
  return list;
}
/** Stretched out on a bamboo recliner (see nap-things.recliner). */
function laid(s:number):Pose{return {hip:[0,.36+.085*s,.06],spine:[0,.72,-.70],front:[0,.70,.72],crown:[.10,.62,-.70],face:[.25,.78,.62],hands:two([.08,.72,-.02],[-.31,.68,-.06]),feet:two([.10*s,.40,.86*s],[-.13*s,.39,.82*s]),elbow:two([1,-.2,-.3],[-1,-.2,-.3]),knee:two([.2,1,0],[-.2,1,0]),toes:two([.35,.9,.35],[-.35,.9,.35])};}

/** Eight frames of somebody walking past, for the shadows of the third lap. */
export function strollers(m:Mesher,zone:(k:number,f:number)=>string){
  const r=random(23),who:[Kind,boolean][]=[['man',false],['woman',true],['boy',false],['granny',true]];who.forEach(([k,carry],i)=>{const L=look(k,r);for(let f=0;f<8;f++){m.zone=zone(i,f);m.bucket='solid';figure(m,L,walking(L.size,f/8,{carry}));if(i===1)m.sheet((u,v)=>{const a=u*6.2832;return [Math.sin(a)*.62*v,1.95-.24*v*v,Math.cos(a)*.62*v+.05];},14,3,paint('cloth',0xffffff),{two:true});if(carry)m.slab(-.38*L.size,.46*L.size,-.08,-.20*L.size,.74*L.size,.14,paint('plain',0xffffff));}});
}
export {shade};
