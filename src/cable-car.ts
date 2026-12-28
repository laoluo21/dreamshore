import * as THREE from 'three';
import {Mesher,blend,paint,random,shade,type Paint,type V3} from './cable-kit.ts';
import {lamp} from './cable-pieces.ts';
import {CAR,ropeX,ropeY} from './cable-plan.ts';
import type {CableStage} from './cable-stage.ts';
import type {PackedMesh} from './cable-kit.ts';

/**
 * 微光索道 · car 12. Built around its floor: y=0 is what you stand on, the rope runs 7.75 m above
 * it, the end with the number looks back at the walkway, and the door is on the right-hand side.
 */
export const HANG=-CAR.floor,HALF_X=CAR.across/2,HALF_Z=CAR.along/2;
const SILL=.79,TOP=1.985,EAVE=2.07,LOW=-.18,T=CAR.taper;
/** Half the width and half the length of the body at a given height. */
export const girth=(y:number):[number,number]=>{const k=y>=SILL?0:(SILL-y)/(SILL-LOW)*T;return [HALF_X-k,HALF_Z-k];};
/** Doorway: the middle third of the +x side. */
export const DOOR={z0:-.52,z1:.52,top:1.98} as const;
const maroon=paint('plain',0x521a0e,{r:.72,s:.2,g:.40}),orange=paint('plain',0xac5614,{r:.72,s:.22,g:.26}),rim=paint('plain',0x5f4440,{r:.5,g:.6}),sill=paint('plain',0x9a8d86,{r:.55,g:.65}),post=paint('plain',0x3b3634,{r:.48,s:.2,g:.4}),liner=paint('plain',0xc6b6a0,{r:.6,g:.24}),cream=paint('plain',0xdacbb0,{r:.62,g:.22}),teal=paint('wood',0x9cc7bd,{r:.52,g:.35,turn:true}),black=paint('plain',0x1b1a1d,{r:.55,s:.35,g:.35}),chrome=paint('plain',0x9a9a96,{r:.38,s:.9,g:.3});

type Side='f'|'k'|'r'|'l';
/** A point on one side of the body: `u` −1…1 from left to right as seen from outside, height, and how far out. */
function on(s:Side,u:number,y:number,out=0):V3{const [hx,hz]=girth(y);return s==='f'?[u*hx,y,hz+out]:s==='k'?[-u*hx,y,-hz-out]:s==='r'?[hx+out,y,-u*hz]:[-hx-out,y,u*hz];}
/** The regular passenger: rolled up asleep, nose towards the aisle. Built round the middle of the place it always takes. */
function cat(m:Mesher){
  const T=Math.PI*2,A0=-3.15,A1=1.30,fur=0xc98549,dark=0x7d4826,pale=0xe6d8c0,smooth=(a:number,b:number,x:number)=>{const t=Math.min(1,Math.max(0,(x-a)/(b-a)));return t*t*(3-2*t);};
  const key=(k:readonly (readonly [number,number])[],t:number)=>{let i=0;while(i<k.length-2&&t>k[i+1][0])i++;const [a,x]=k[i],[b,y]=k[i+1];return x+(y-x)*smooth(a,b,t);};
  const thick=(t:number)=>key([[0,.014],[.05,.052],[.17,.083],[.36,.087],[.56,.079],[.75,.071],[.89,.054],[1,.034]],t),ring=(t:number)=>key([[0,.066],[.2,.078],[.6,.086],[.85,.096],[1,.104]],t),p=paint('cloth',fur,{r:.95,g:.12});
  /** The coat goes by where on the animal one is: bands over the back, a dark line along it, pale underneath. */
  const coat=([x,y,z]:V3)=>{let a=Math.atan2(x,z);while(a<A0-.02)a+=T;while(a>A0+T-.02)a-=T;const t=(a-A0)/(A1-A0),f=Math.atan2(y-thick(Math.min(1,t))*.86,Math.hypot(x,z)-ring(Math.min(1,t))),up=Math.sin(f),w=Math.sin(t*T*7.4+Math.cos(f)*1.2+.6*Math.sin(t*21)),band=smooth(.10,.60,w)*smooth(-.55,.30,up),line=Math.exp(-((f-1.75)**2)/.045)*.8;return blend(blend(fur,dark,Math.min(.92,band*.72+line*.6)),pale,smooth(-.15,-.75,up)*.8);};
  const body=(u:number,v:number):V3=>{const a=A0+(A1-A0)*v,r=thick(v),f=-u*T,q=ring(v)+Math.cos(f)*r*1.02;return [Math.sin(a)*q,Math.max(.002,r*.86+Math.sin(f)*r*.95),Math.cos(a)*q];};
  m.sheet(body,30,104,p,{metric:[.5,.4],c:(u,v)=>coat(body(u,v))});
  const ball=(x:number,y:number,z:number,r:number,sx:number,sy:number,sz:number,turn:number,c:(q:V3)=>number,seg=16)=>{const at=(u:number,v:number):V3=>{const a=u*T,e=(v-.5)*Math.PI,i=Math.sin(a)*Math.cos(e)*r*sx,k=Math.cos(a)*Math.cos(e)*r*sz;return [x+i*Math.cos(turn)+k*Math.sin(turn),Math.max(.002,y+Math.sin(e)*r*sy),z-i*Math.sin(turn)+k*Math.cos(turn)];};m.sheet(at,seg,Math.max(6,seg>>1),p,{metric:[r*6.28,r*3.14],c:(u,v)=>c(at(u,v))});};
  const on_=(a:number,R:number):[number,number]=>[Math.sin(a)*R,Math.cos(a)*R];
  // the hollow in the middle, the thigh, and the paws that stick out
  ball(.030,.026,-.010,.066,1.05,.72,1,0,([,y])=>blend(blend(fur,dark,.12),pale,smooth(.062,.030,y)*.35),24);{const [x,z]=on_(A0+.66,.094);ball(x,.054,z,.070,.86,.96,1.18,A0+.66+1.25,coat,30);}for(const [a,R,t] of [[2.62,.140,1.2],[.92,.150,-.5],[.70,.146,-.4]] as const){const [x,z]=on_(a,R);ball(x,.013,z,.016,.95,.85,1.75,a+t,()=>pale,10);}
  // the tail goes round the front and ends under the chin
  {const r=(t:number)=>key([[0,.024],[.2,.019],[.7,.0155],[.93,.012],[1,.003]],t),mid=(t:number):V3=>{const [x,z]=on_(A0+T+.34-t*2.72,key([[0,.074],[.16,.104],[.36,.144],[.66,.160],[1,.146]],t));return [x,.046-.029*smooth(0,.34,t)+.004*Math.sin(t*9),z];};
    const at=(u:number,v:number):V3=>{const a=mid(Math.max(0,v-.01)),b=mid(Math.min(1,v+.01)),q=mid(v),l=Math.hypot(b[0]-a[0],b[2]-a[2]),tx=(b[0]-a[0])/l,tz=(b[2]-a[2])/l,f=u*T,R=r(v);return [q[0]+tz*Math.cos(f)*R,Math.max(.002,q[1]+Math.sin(f)*R),q[2]-tx*Math.cos(f)*R];};m.sheet((u,v)=>at(-u,v),10,44,p,{metric:[.1,.36],c:(_u,v)=>v>.9?dark:blend(fur,dark,smooth(.0,.5,Math.sin(v*T*6.5))*.8)});}
  // the head, chin down on the tail
  {const a=A1+.34,[x,z]=on_(a,.099),R=.048,tip=-.20,c=Math.cos(tip),s=Math.sin(tip);m.at(x,.057,z,a+.56,()=>{const h=(i:number,j:number,k:number):V3=>[i,j*c+k*s,k*c-j*s];
    const lobe=(i:number,j:number,k:number,r:number,sx:number,sy:number,sz:number,c:(i:number,j:number,k:number)=>number,seg:number)=>{const at=(u:number,v:number):V3=>{const a=u*T,e=(v-.5)*Math.PI;return [i+Math.sin(a)*Math.cos(e)*r*sx,j+Math.sin(e)*r*sy,k+Math.cos(a)*Math.cos(e)*r*sz];};m.sheet((u,v)=>h(...at(u,v)),seg,Math.max(6,seg>>1),p,{metric:[r*6.28,r*3.14],c:(u,v)=>c(...at(u,v))});};
    lobe(0,0,0,R,1.05,.90,1,(i,j,k)=>{const top=smooth(.006,.022,j)*smooth(-.7,.2,k/R),brow=smooth(.2,.75,Math.cos(i/R*9.2))*top,cheek=smooth(.30,.80,Math.sin(j/R*8.5+.9+Math.abs(i)/R*2.2))*smooth(.55,.85,Math.abs(i)/R)*.8;return blend(blend(fur,dark,Math.max(brow,cheek)*.85),pale,smooth(-.008,-.024,j)*smooth(-.1,.5,k/R));},22);
    for(const q of [-1,1])lobe(q*.0105,-.0135,.0375,.0165,1,.82,.95,()=>pale,12);lobe(0,-.0245,.0315,.0125,1.1,.8,1,()=>pale,10);lobe(0,-.0030,.0520,.0052,1.25,.8,.7,()=>0xb47466,8);
    // eyes shut: two curved lines
    for(const q of [-1,1])m.tube(Array.from({length:7},(_,k)=>{const e=k/6,i=q*(.0125+.0190*e),j=.0075-.0050*Math.sin(Math.PI*e)+.0028*e;return h(i,j,Math.sqrt(Math.max(0,1-(i/(R*1.05))**2-(j/(R*.9))**2))*R+.0004);}),.0014,paint('plain',0x2e1c12,{r:.7}),4);
    for(const q of [-1,1]){const ear=(k:number,in_:number)=>(u:number,v:number):V3=>{const b=(u*2-1)*k,w=1-v;return h(q*(.0270+.0090*v)+b*.0165*w,.0300+.0385*v*k,-.004-.007*(1-b*b)*w*in_-.006*v+(in_>0?0:.0024));};m.sheet(ear(1,1),6,5,p,{two:true,metric:[.03,.04],c:(_u,v)=>blend(fur,dark,smooth(.35,1,v)*.7)});m.sheet(ear(.74,-.4),4,4,p,{two:true,metric:[.03,.04],c:()=>0xb98474});}
  });}
}
export function buildCar(m:Mesher){
  const patch=(s:Side,u0:number,u1:number,y0:number,y1:number,p:Paint,out=0,inside=false)=>{const a=on(s,u0,y0,out),b=on(s,u1,y0,out),c=on(s,u1,y1,out),d=on(s,u0,y1,out);if(inside)m.quad(b,a,d,c,p);else m.quad(a,b,c,d,p);};
  /** A bar lying on the skin: proud of it on the outside. */
  const strip=(s:Side,u0:number,u1:number,y0:number,y1:number,p:Paint,out:number)=>{patch(s,u0,u1,y0,y1,p,out);for(const [a,b] of [[u0,u0],[u1,u1]] as const){const q=on(s,a,y0,0),r=on(s,b,y0,out),t=on(s,b,y1,out),w=on(s,a,y1,0);if(a===u0)m.quad(q,r,t,w,p);else m.quad(r,q,w,t,p);}/* seen from the walkway the top of the skirt rail is thinner than a pixel: in full light it would break up into dots */m.quad(on(s,u0,y1,out),on(s,u1,y1,out),on(s,u1,y1,0),on(s,u0,y1,0),p===sill?{...p,c:shade(p.c,.30)}:p);m.quad(on(s,u0,y0,0),on(s,u1,y0,0),on(s,u1,y0,out),on(s,u0,y0,out),p);};
  /** The door side was painted again, from the far end, by somebody who ran out of paint. */
  const worn=(s:Side,u:number)=>s==='r'?1+.09*(u+1):1;
  // window bands, as fractions of each side
  const ends:[number,number][]=[[-.90,-.46],[-.36,.27],[.37,.90]],sides:[number,number][]=[[-.945,-.375],[-.285,.285],[.375,.945]];
  const wins=(s:Side)=>s==='f'?ends:s==='k'?ends.map(([a,b]):[number,number]=>[-b,-a]).reverse():sides;
  m.place('carOut',0,()=>{
    for(const s of ['f','k','r','l'] as const){const body=s==='f'||s==='k'?maroon:orange,w=wins(s),door=s==='r';
      // skin below the windows; the doorway stays open
      const cuts:[number,number][]=door?[[-1,-DOOR.z1/HALF_Z],[-DOOR.z0/HALF_Z,1]]:[[-1,1]];for(const [a,b] of cuts){const n=Math.max(1,Math.round((b-a)*3));for(let i=0;i<n;i++){const u0=a+(b-a)*i/n,u1=a+(b-a)*(i+1)/n;patch(s,u0,u1,-.02,SILL,{...body,c:shade(body.c,(.93+.12*((i*7+s.charCodeAt(0))%5)/5)*worn(s,(u0+u1)/2))});}patch(s,a,b,LOW,-.02,{...sill,c:shade(sill.c,s==='r'?1.35:s==='f'?.78:1)},.0);strip(s,a,b,-.045,-.005,sill,.012);strip(s,a,b,SILL-.018,SILL+.02,post,.014);}
      if(door)patch(s,-DOOR.z1/HALF_Z,-DOOR.z0/HALF_Z,LOW,-.02,{...sill,c:shade(sill.c,1.35)});if(s!=='k')strip(s,-1,1,-.112,-.100,{...sill,c:shade(sill.c,.45)},.004);
      // seams of the panels, and rivets
      for(const u of s==='r'?[-.62,.62]:s==='l'?[-.33,.33]:[-.41,.32])strip(s,u-.006,u+.006,-.0,SILL-.02,{...body,c:shade(body.c,.78)},.004);
      // frame: header, corner posts, posts between the windows
      for(const [a,b] of cuts){patch(s,a,b,TOP,EAVE+.02,post);}let last=-1;for(const [a,b] of [...w,[1,1] as [number,number]]){const x1=a;if(x1>last+.001){if(door&&last>-.4&&last<.4){patch(s,last,x1,SILL,TOP,post);}else patch(s,last,x1,SILL,TOP,post);}last=b;}
      // glass, transoms, rubber
      w.forEach(([a,b],i)=>{if(door&&i===1)return;const t=1.66;m.in('pane',()=>{patch(s,a,b,SILL,TOP,{...paint('plain',0xffffff),l:23+i},-.020);});for(const [x,y0,x1,y1] of [[a,t-.016,b,t+.016],[a,SILL,b,SILL+.028],[a,TOP-.028,b,TOP],[a,SILL,a+.012,TOP],[b-.012,SILL,b,TOP]] as const)strip(s,x,x1,y0,y1,post,.006);});
    }
    // corner posts are round, and polished by weather
    for(const [sx,sz] of [[1,1],[-1,1],[1,-1],[-1,-1]] as const)m.tube([LOW+.02,0,SILL,EAVE].map((y):V3=>{const [hx,hz]=girth(y);return [sx*(hx-.012),y,sz*(hz-.012)];}),.036,{...post,c:0x4b4441},8);
    // roof: a rolled rim and a shallow crown
    const plan=(u:number,inset:number):[number,number]=>{const hx=HALF_X-inset,hz=HALF_Z-inset,r=Math.max(.02,.15-inset*.4),a=2*(hx-r),b=2*(hz-r),q=r*Math.PI/2,P=2*(a+b)+4*q;let t=((u%1)+1)%1*P;const seg=[a,q,b,q,a,q,b,q];let k=0;while(k<7&&t>seg[k])t-=seg[k++];const e=t/r;
      return k===0?[-hx+r+t,hz]:k===1?[hx-r+Math.sin(e)*r,hz-r+Math.cos(e)*r]:k===2?[hx,hz-r-t]:k===3?[hx-r+Math.cos(e)*r,-hz+r-Math.sin(e)*r]:k===4?[hx-r-t,-hz]:k===5?[-hx+r-Math.sin(e)*r,-hz+r-Math.cos(e)*r]:k===6?[-hx,-hz+r+t]:[-hx+r-Math.cos(e)*r,hz-r+Math.sin(e)*r];};
    const prof:[number,number][]=[[-.02,EAVE-.045],[-.062,EAVE-.03],[-.070,EAVE+.03],[-.050,EAVE+.13],[.03,EAVE+.205],[.16,EAVE+.245]];for(let i=0;i<prof.length-1;i++){const [a,y0]=prof[i],[b,y1]=prof[i+1];m.sheet((u,v)=>{const [x,z]=plan(u,a+(b-a)*v);return [x,y0+(y1-y0)*v,z];},48,1,i<1?post:rim,{metric:[11.5,.12]});}
    m.sheet((u,v)=>{const [x,z]=plan(u,.16+v*.9);return [x*(1-v)+0*v,EAVE+.245+v*.05,z*(1-v)];},36,2,{...rim,c:0x4a3c3a},{metric:[10,1]});m.quad([-HALF_X+.02,EAVE-.03,-HALF_Z+.02],[HALF_X-.02,EAVE-.03,-HALF_Z+.02],[HALF_X-.02,EAVE-.03,HALF_Z-.02],[-HALF_X+.02,EAVE-.03,HALF_Z-.02],post);
    // floor pan and what is bolted under it
    m.quad([-HALF_X+T,LOW,-HALF_Z+T],[HALF_X-T,LOW,-HALF_Z+T],[HALF_X-T,LOW,HALF_Z-T],[-HALF_X+T,LOW,HALF_Z-T],{...black,c:0x2a2726});for(const x of [-.55,.55])m.beam([x,LOW-.022,-1.35],[x,LOW-.022,1.35],.09,.04,black);
    // lettering
    {const q=on('f',-.06,.30,.004),r=on('f',-.06,.60,.004);m.frame([q[0],q[1],q[2]],[1,0,0],[0,-(r[2]-q[2])/.30,1],()=>m.sign('no12',-.075,-.055,0,{w:.36,h:.36,g:.3,tint:0xcf9f90}));}
    // buffers and lamps on both ends
    for(const s of [1,-1]){for(const x of [-.62,.62]){const y=.02,[,hz]=girth(y);m.cyl(x,y-.05,s*(hz+.03),.055,.10,{...black,c:0x2c2927},10);}}
  });
  // ------------------------------------------------------------ the sliding door is its own piece
  m.place('carDoor',0,()=>{const u0=-DOOR.z1/HALF_Z-.012,u1=-DOOR.z0/HALF_Z+.012,o=.030;patch('r',u0,u1,-.02,SILL,{...orange,c:shade(orange.c,1.05*worn('r',0))},o);for(const [a,b] of [[u0,-.225],[.225,u1]] as const)patch('r',a,b,SILL,DOOR.top,post,o);
    for(const [y0,y1] of [[SILL,SILL+.05],[1.64,1.68],[DOOR.top-.06,DOOR.top]] as const)patch('r',-.225,.225,y0,y1,post,o);m.in('pane',()=>patch('r',-.225,.225,SILL,DOOR.top,{...paint('plain',0xffffff),l:29},o-.011));/* the back of the plate inside */m.quad([HALF_X-.006,.835,.19],[HALF_X-.006,.835,-.17],[HALF_X-.006,1.135,-.17],[HALF_X-.006,1.135,.19],{...black,c:0x2e2a28});
    for(const u of [u0,u1]){const i=u===u0?.001:o,k=u===u0?o:.001;for(const [y0,y1] of [[-.02,SILL],[SILL,DOOR.top]] as const)m.quad(on('r',u,y0,i),on('r',u,y0,k),on('r',u,y1,k),on('r',u,y1,i),y0<0?{...orange,c:shade(orange.c,.75)}:post);}const q=on('r',0,.12,o+.004),r=on('r',0,.70,o+.004);m.frame([q[0],q[1],0],[0,0,-1],[1,-(r[0]-q[0])/.58,0],()=>m.sign('cs2',-.43,.02,0,{w:.86,h:.60,g:.5}));m.bar([HALF_X+o+.03,.95,.40],[HALF_X+o+.03,1.25,.40],.012,chrome,6);for(const y of [.95,1.25])m.bar([HALF_X+o,y,.40],[HALF_X+o+.03,y,.40],.010,chrome,5);});
  /* its room side is lit by the cabin, not by the light that falls out of it */
  m.place('carLeaf',0,()=>{const u0=-DOOR.z1/HALF_Z-.012,u1=-DOOR.z0/HALF_Z+.012,o=.008;patch('r',u0,u1,-.02,SILL,liner,o,true);for(const [a,b] of [[u0,-.225],[.225,u1]] as const)patch('r',a,b,SILL,DOOR.top,post,o,true);for(const [y0,y1] of [[SILL,SILL+.05],[1.64,1.68],[DOOR.top-.06,DOOR.top]] as const)patch('r',-.225,.225,y0,y1,post,o,true);m.frame([HALF_X-.012,.835,-.17],[0,0,1],[-1,0,0],()=>m.sign('lean',0,0,.004,{w:.36,h:.30,g:.3}));});
  m.place('carCat',0,()=>cat(m));
  m.place('carOut',0,()=>{m.box(HALF_X+.012,DOOR.top+.01,-1.75,HALF_X+.075,DOOR.top+.055,.62,post,'lrbtkf');m.box(HALF_X-T*.8+.02,-.075,-1.70,HALF_X-T*.8+.085,-.045,.60,post,'lrbtkf');
    // two rows of letters on either side of the door as well, half gone
    {const q=on('r',0,.12,.004);m.frame([q[0],q[1],0],[0,0,-1],[1,-.155,0],()=>{m.sign('cs1',-.95,.02,0,{w:.32,h:.60,g:.5});m.sign('cs3',.63,.02,0,{w:.32,h:.60,g:.5});});}
    m.at(0,0,0,Math.PI,()=>{const q=on('r',0,.12,.004);m.frame([q[0],q[1],0],[0,0,-1],[1,-.155,0],()=>{m.sign('cs1',-.95,.02,0,{w:.32,h:.60,g:.5});m.sign('cs2',-.43,.02,0,{w:.86,h:.60,g:.5});m.sign('cs3',.63,.02,0,{w:.32,h:.60,g:.5});});});});

  // ------------------------------------------------------------ inside
  m.place('carIn',0,()=>{
    /** The lining ends just past its own corner: run it on to the skin and its edge glitters through. */
    const lim=(s:Side,u:number)=>{const e=1-.045/(s==='f'||s==='k'?HALF_X:HALF_Z);return Math.max(-e,Math.min(e,u));};
    m.floor(-HALF_X+.165,-HALF_Z+.165,HALF_X-.165,HALF_Z-.165,0,paint('ribbed',0x6b6a5e,{r:.5,g:.6}));m.quad([HALF_X-.30,.003,DOOR.z1],[HALF_X-.115,.003,DOOR.z1],[HALF_X-.115,.003,DOOR.z0],[HALF_X-.30,.003,DOOR.z0],paint('checker',0x9a9688,{r:.4,s:.5,g:.5}));
    for(const s of ['f','k','r','l'] as const){const w=wins(s),cuts:[number,number][]=s==='r'?[[-1,-DOOR.z1/HALF_Z],[-DOOR.z0/HALF_Z,1]]:[[-1,1]];for(const [a0,b0] of cuts){const a=lim(s,a0),b=lim(s,b0);patch(s,a,b,0,SILL,liner,-.05,true);patch(s,a,b,TOP,EAVE-.03,cream,-.05,true);{const p=on(s,a,SILL,-.05),q=on(s,b,SILL,-.05),r=on(s,b,SILL,-.012),t=on(s,a,SILL,-.012);m.quad(q,p,t,r,{...liner,c:shade(liner.c,.8)});}}
      let last=-1;for(const [a,b] of [...w,[1,1] as [number,number]]){if(a>last+.001)patch(s,lim(s,last),lim(s,a),SILL,TOP,liner,-.05,true);if(b<1){for(const [q,f] of [[a,1],[b,-1]] as const){const p0=on(s,q,SILL,-.05),p1=on(s,q,SILL,-.015),p2=on(s,q,TOP,-.015),p3=on(s,q,TOP,-.05);if(f>0)m.quad(p0,p1,p2,p3,post);else m.quad(p1,p0,p3,p2,post);}if(!(s==='r'&&a>-.4&&a<0)){patch(s,a,b,1.645,1.675,{...cream,c:0xb9b198},-.03,true);patch(s,a,b,SILL,SILL+.03,post,-.03,true);}}last=b;}}
    // the ceiling: pressed boards and ribs. Where the lamps hang was measured in three of the pictures: two opal boxes, one behind the other; a third at the back that is tired; a tube over the first side window; a warm bulb where one gets on
    m.ceiling(-HALF_X+.05,-HALF_Z+.05,HALF_X-.05,HALF_Z-.05,EAVE-.035,{...cream,g:.16});for(const z of [-1.0,0,1.0])m.box(-HALF_X+.05,EAVE-.065,z-.02,HALF_X-.05,EAVE-.034,z+.02,cream,'bkf');
    for(const [z,l,e] of [[1.27,.21,.38],[.70,.21,.38],[-.86,.34,.17]] as const){m.box(-.19,EAVE-.062,z-l-.02,.19,EAVE-.033,z+l+.02,{...cream,c:0xb0b2a2},'lrbkf');const edge=(u:number):[number,number]=>{const s=Math.min(1,Math.max(0,u))*4;return s<1?[-.170,EAVE-.062-.075*s]:s<2?[-.170+.050*(1-Math.cos((s-1)*1.5708)),EAVE-.137-.045*Math.sin((s-1)*1.5708)]:s<3?[.120*(2*(s-2)-1),EAVE-.182]:[.120+.050*Math.sin((s-3)*1.5708),EAVE-.182+.045*(1-Math.cos((s-3)*1.5708))];},glow=(u:number)=>blend(0x9fcfae,0xe9ffee,Math.sin(Math.PI*Math.min(1,Math.max(0,u)))**.8);
      m.sheet((u,v)=>{const [x,y]=edge(u);return [x,y,z-l+2*l*v];},16,1,lamp(0xdcffe6,e),{c:u=>glow(u)});m.quad([.170,EAVE-.137,z-l],[.170,EAVE-.062,z-l],[.170,EAVE-.062,z+l],[.170,EAVE-.137,z+l],lamp(0xb4dcc0,e));for(const s of [-1,1])m.sheet((u,v)=>{const [x,y]=edge(u);return [x,EAVE-.062+(y-EAVE+.062)*(s>0?1-v:v),z+s*l];},16,1,lamp(0xc4ecd0,e*.94));}
    m.box(.915,EAVE-.066,1.12,.975,EAVE-.034,1.88,{...cream,c:0xb0b2a2},'lrbkf');m.in('solid',()=>m.tube([[.945,EAVE-.092,1.17],[.945,EAVE-.092,1.83]],.019,lamp(0xe4ffea,.46),8));for(const z of [1.15,1.85])m.box(.922,EAVE-.112,z-.018,.968,EAVE-.066,z+.018,cream,'lrbkf');
    m.lathe(.62,EAVE-.110,.40,[[.0,.0],[.026,.006],[.036,.022],[.038,.042],[.030,.060],[.024,.075]],lamp(0xffb45c,.34),12);m.lathe(.62,EAVE-.052,.40,[[.050,0],[.052,.012],[.040,.020]],{...black,c:0x5a5348},14);
    // benches: a long one with its back to the water, a short one across the far end
    const slats=(x0:number,x1:number,z0:number,z1:number,along:'x'|'z',back:number)=>{const n=5,D=along==='z'?x1-x0:z1-z0;for(let i=0;i<n;i++){const a=D*i/n+.006,b=D*(i+1)/n-.006;if(along==='z')m.slab(x0+a,.415,z0,x0+b,.445,z1,teal,.005,1.15);else m.slab(x0,.415,z0+a,x1,.445,z0+b,{...teal,turn:false},.005,1.15);}for(let i=0;i<3;i++){const y=.56+i*.11;if(along==='z')m.slab(back,y,z0,back+.022,y+.085,z1,teal,.005,1.15);else m.slab(x0,y,back,x1,y+.085,back+.022,{...teal,turn:false},.005,1.15);}};
    slats(-HALF_X+.10,-HALF_X+.54,-1.50,1.62,'z',-HALF_X+.075);for(const z of [-1.4,-.4,.6,1.5]){m.bar([-HALF_X+.14,0,z],[-HALF_X+.14,.42,z],.013,chrome,6);m.bar([-HALF_X+.50,0,z],[-HALF_X+.50,.42,z],.013,chrome,6);m.bar([-HALF_X+.12,.40,z],[-HALF_X+.52,.40,z],.013,chrome,6);}
    slats(.27,.93,-HALF_Z+.12,-HALF_Z+.52,'x',-HALF_Z+.095);for(const x of [.33,.87]){m.bar([x,0,-HALF_Z+.48],[x,.42,-HALF_Z+.48],.013,chrome,6);m.bar([x,0,-HALF_Z+.17],[x,.42,-HALF_Z+.17],.013,chrome,6);}
    // the machinery, behind pale doors across the far end: seams, screws, louvres, a dial; on top a flask, a lunch tin and tomorrow's paper
    m.at(-.93,0,-HALF_Z+.43,0,()=>{const W=1.13,D=.345,H=1.435,pale=paint('plain',0xc4dcd4,{r:.42,g:.25}),skin=paint('plain',0xbcd6cd,{r:.42,g:.28}),seam=paint('plain',0x59655f,{r:.6,g:.5});m.slab(0,0,-D,W,H,0,{...pale,c:0x8fa8a0},.012,1.12);m.slab(-.012,H,-D,W+.012,H+.040,.014,paint('plain',0xd8e8e0,{r:.4,g:.2}),.010,1.1);m.box(.0,.0,.0,W,.075,.004,seam,'f');
      for(const [a,b] of [[.028,.560],[.578,1.102]] as const){m.box(a-.007,.088,-.002,b+.007,1.392,.002,seam,'f');m.box(a,.095,0,b,1.385,.007,{...skin,c:0x8fa8a0},'lrbt');m.sheet((u,v)=>[a+(b-a)*u,.095+1.29*v,.007],2,8,skin,{metric:[b-a,1.29],c:(_u,v)=>blend(0x5c746d,0xb6d4ca,v*v)});for(const [x,y] of [[a+.03,.125],[b-.03,.125],[a+.03,1.355],[b-.03,1.355]] as const)m.sphere(x,y,.008,.007,chrome,6,.5);for(let i=0;i<7;i++)m.box(a+.07,.20+i*.042,.005,b-.07,.215+i*.042,.014,seam,'lrbtf');}
      for(const x of [.520,.618]){m.box(x-.012,.70,.006,x+.012,.86,.014,chrome,'lrbtf');m.tube([[x,.73,.012],[x,.735,.036],[x,.825,.036],[x,.83,.012]],.006,chrome,6);}
      m.at(.30,1.10,.008,0,()=>{m.sheet((u,v)=>[Math.sin(u*6.2832)*(.088-.006*v),Math.cos(u*6.2832)*(.088-.006*v),.014*v],24,1,chrome);m.sheet((u,v)=>[Math.sin(u*6.2832)*.082*v,Math.cos(u*6.2832)*.082*v,.012],24,1,paint('plain',0xefe6cf,{r:.4}));for(let i=0;i<9;i++){const a=-2.1+i*.525;m.bar([Math.sin(a)*.066,Math.cos(a)*.066,.013],[Math.sin(a)*.076,Math.cos(a)*.076,.013],.0015,black,3);}m.bar([0,0,.015],[.034,.048,.015],.0030,black,4);m.sphere(0,0,.015,.007,black,8);});
      m.box(.68,1.02,.007,.76,1.20,.050,paint('plain',0x8a2a1c,{r:.4}),'lrbtf');m.bar([.72,1.12,.05],[.72,1.165,.092],.009,black,6);m.sphere(.72,1.168,.095,.016,black,8);for(const [x,q,e] of [[.84,0xffb04a,.52],[.90,0x7dffa0,.36],[.96,0xff5a3a,.10]] as const){m.sheet((u,v)=>[x+Math.sin(u*6.2832)*(.019-.004*v),1.11+Math.cos(u*6.2832)*(.019-.004*v),.007+.006*v],14,1,chrome);m.sphere(x,1.11,.010,.013,lamp(q,e),8);}m.sign('carplate',.80,1.22,.0085,{w:.22,h:.09,g:.35});
      const y=H+.041;m.lathe(.115,y,-.18,[[0,0],[.046,0],[.050,.01],[.050,.035],[.046,.04],[.046,.21],[.040,.225],[.036,.23],[.038,.24],[.038,.30],[.030,.312],[0,.314]],paint('plain',0x7a2c22,{r:.28,g:.3}),18);m.lathe(.115,y,-.18,[[.0505,.05],[.0505,.062]],chrome,18);m.tube([[.161,y+.028,-.17],[.193,y+.048,-.162],[.193,y+.158,-.162],[.161,y+.178,-.17]],.006,paint('plain',0x2c2622,{r:.4}),6);
      m.slab(.24,y,-.24,.44,y+.050,-.09,paint('plain',0x9ea49c,{r:.25,s:.8,g:.4}),.014,1.08);m.box(.325,y+.050,-.185,.355,y+.058,-.145,chrome,'lrtkf');m.at(.62,y,-.165,.16,()=>{m.slab(-.10,0,-.07,.10,.012,.07,paint('paper',0xd8d0ba,{r:.95,g:.35}),.004);m.box(-.09,.012,-.05,.02,.0135,-.01,paint('paper',0x6a655a,{r:.95}),'t');m.box(-.09,.012,.005,.085,.0132,.05,paint('paper',0x9a9486,{r:.95}),'t');});});
    // somebody's luggage on the long bench: two yellow crates, as in every picture. The low one has the regular passenger on it, on a blanket
    {const wood_=paint('ply',0xa39b70,{r:.8,g:.45}),batten=paint('ply',0x94895e,{r:.8,g:.5}),crate_=(x0:number,x1:number,y0:number,y1:number,z0:number,z1:number)=>{const t=.012,b=.042;m.slab(x0+t,y0,z0+t,x1-t,y1-.002,z1-t,wood_,.004,1.15);for(const x of [x0,x1-b])for(const z of [z0,z1-t])m.box(x,y0,z,x+b,y1,z+t,batten);for(const z of [z0,z1-b])for(const x of [x0,x1-t])m.box(x,y0,z,x+t,y1,z+b,batten);for(const y of [y0,y1-b]){for(const z of [z0+.001,z1-t-.001])m.box(x0+b,y,z,x1-b,y+b,z+t,batten);for(const x of [x0+.001,x1-t-.001])m.box(x,y,z0+b,x+t,y+b,z1-b,batten);}const h=(y0+y1)/2;m.tube([[x1-.002,h+.03,(z0+z1)/2-.075],[x1+.022,h+.012,(z0+z1)/2-.055],[x1+.026,h-.004,(z0+z1)/2],[x1+.022,h+.012,(z0+z1)/2+.055],[x1-.002,h+.03,(z0+z1)/2+.075]],.007,paint('cloth',0x8a7650,{r:.95}),6);};
      crate_(-1.015,-.520,.446,1.020,.430,1.205);crate_(-1.005,-.565,1.021,1.215,.800,1.200);
      const X0=-1.015,X1=-.520,Z0=.430,Z1=.800,Y=1.020,e=random(612);
      m.sheet((u,v)=>{const a=u*.60,w=v*.50,front=Math.max(0,a-.40),side=Math.max(0,.13-w),drop=Math.hypot(front,side),wave=Math.sin(w*41+Math.sin(w*13)*1.4);return [X0+.004+Math.min(1,a/.40)*(X1-X0+.008)+front*(.10+.09*wave),Y+.007+.003*Math.sin(a*33+w*19)*(1-Math.min(1,drop*30))-drop*(1-.06*wave),Z0-.006+Math.min(1,Math.max(0,(w-.13)/.37))*(Z1-Z0+.002)-side*.10];},30,44,paint('cloth',0x9c6f58,{r:.95,g:.4}),{two:true,metric:[.60,.50]});
      m.at(-.915,1.217,1.105,.35,()=>{m.slab(-.055,0,-.040,.055,.018,.040,paint('paper',0x8f3d34,{r:.7,g:.3}),.003);m.slab(-.050,.018,-.037,.052,.034,.036,paint('paper',0x4c6a78,{r:.7,g:.3}),.003);});
      // a long black umbrella lies across the upper one, and a mug keeps it from rolling
      {const A:V3=[-1.035,1.238,.795],B:V3=[-.545,1.243,1.150],L=(t:number):V3=>[A[0]+(B[0]-A[0])*t,A[1]+(B[1]-A[1])*t,A[2]+(B[2]-A[2])*t],n:V3=[-.587,0,.810],cloth_=paint('cloth',0x1b1d22,{r:.72,g:.3}),r=(t:number)=>.004+.0185*Math.sin(Math.min(1,t/.80)*1.9)*(t>.80?1-(t-.80)*3.2:1);m.bar(L(-.05),L(.04),.0032,chrome,5);
        m.sheet((u,v)=>{const p=L(.03+.75*v),a=-u*6.2832,k=r(v)*(1+.13*Math.sin(a*4+v*7));return [p[0]+n[0]*Math.cos(a)*k,p[1]+Math.sin(a)*k,p[2]+n[2]*Math.cos(a)*k];},22,9,cloth_,{metric:[.11,.45]});m.bar(L(.78),L(.98),.0050,chrome,6);m.tube([L(.96),L(1.04),[B[0]+.050,1.241,B[2]+.030],[B[0]+.072,1.225,B[2]+.026],[B[0]+.074,1.200,B[2]+.012],[B[0]+.062,1.184,B[2]-.002]],.0105,paint('wood',0x6e4526,{r:.35}),8);}
      m.lathe(-.645,1.217,.905,[[0,.004],[.036,.004],[.038,.0],[.040,.006],[.040,.076],[.0425,.080],[.0375,.080],[.0370,.012],[0,.010]],paint('plain',0xe8e6da,{r:.28,g:.4}),18);m.lathe(-.645,1.217,.905,[[.0428,.078],[.0425,.0825],[.0372,.0815]],paint('plain',0x1f3f7a,{r:.3}),18);m.tube([[-.606,1.283,.915],[-.580,1.279,.922],[-.577,1.250,.923],[-.604,1.236,.915]],.0045,paint('plain',0xe8e6da,{r:.28}),6);}
    // where somebody used to drive: a desk under the left half of the front window, a controller out of an old tram, and a cap
    {const desk=paint('plain',0x2b3831,{r:.48,g:.5}),iron=paint('plain',0x20262a,{r:.46,g:.5}),brass=paint('plain',0xb48c46,{r:.28,s:.9,g:.4}),Z0=1.64,wall=(y:number)=>HALF_Z-.052-Math.max(0,SILL-y)*.15/.97,X1=-.17,round=(x:number)=>x>X1-.12?.12*(1-Math.sqrt(Math.max(0,1-((x-X1+.12)/.12)**2))):0,top=(x:number,v:number)=>.80+.17*v-round(x);
      m.sheet((u,v)=>{const s=u*1.3,x=X1-(s<.3?.12*(1-Math.cos(s/.3*1.5708)):.12+(s-.3)*(HALF_X-.052+X1-.12));return [x,top(x,v),Z0+(HALF_Z-.052-Z0)*v];},16,3,desk,{metric:[.9,.38]});
      {const f=(x:number,y:number):V3=>[Math.max(x,-(HALF_X-.052-Math.max(0,SILL-y)*.15/.97)),y,Z0];m.sheet((u,v)=>{const s=u*1.3,x=X1-(s<.3?.12*(1-Math.cos(s/.3*1.5708)):.12+(s-.3)*(HALF_X-.052+X1-.12));return f(x,top(x,0)*v);},16,6,desk,{metric:[.9,.8]});m.quad([X1,0,wall(0)],[X1,0,Z0],[X1,.68,Z0],[X1,.85,HALF_Z-.052],desk);m.sheet((u,v)=>{const s=(1-u)*1.3,x=X1-(s<.3?.12*(1-Math.cos(s/.3*1.5708)):.12+(s-.3)*(HALF_X-.052+X1-.12));return [x,.74+(top(x,1)-.74)*v,HALF_Z-.0525];},16,1,{...desk,c:0x1a2221},{metric:[.9,.2]});
        for(const [a,b] of [[-.90,-.56],[-.54,-.20]] as const){for(const [x0,y0,x1,y1] of [[a,.12,b,.126],[a,.66,b,.666],[a,.12,a+.006,.666],[b-.006,.12,b,.666]] as const)m.box(x0,y0,Z0-.0035,x1,y1,Z0+.001,iron,'lrbtk');for(let i=0;i<6;i++)m.box(a+.06,.20+i*.03,Z0-.006,b-.06,.212+i*.03,Z0+.001,iron,'lrbtk');m.sphere(b-.035,.40,Z0-.004,.011,brass,8);}}
      m.frame([-.60,.803,Z0],[-1,0,0],[0,.8944,-.4472],()=>{for(const [x,q] of [[.335,-.9],[.185,.7]] as const){m.at(x,.215,0,0,()=>{m.sheet((u,v)=>[Math.sin(u*6.2832)*(.064-.006*v),Math.cos(u*6.2832)*(.064-.006*v),.016*v],24,1,brass);m.sheet((u,v)=>[Math.sin(u*6.2832)*.058*v,Math.cos(u*6.2832)*.058*v,.013],24,1,paint('plain',0xf0e8d2,{r:.4}));for(let i=0;i<9;i++){const a=-2.1+i*.525;m.bar([Math.sin(a)*.046,Math.cos(a)*.046,.014],[Math.sin(a)*.054,Math.cos(a)*.054,.014],.0012,black,3);}m.bar([0,0,.016],[Math.sin(q)*.044,Math.cos(q)*.044,.016],.0020,black,4);m.sphere(0,0,.016,.005,black,6);});}
        for(let i=0;i<6;i++){const x=.375-i*.052;m.box(x-.011,.070,.0,x+.011,.112,.006,iron,'lrbtf');m.bar([x,.091,.005],[x,.091+(i%3===1?-.012:.012),.026],.0045,brass,5);}
        for(const [x,q,e] of [[.055,0x7dffa0,.30],[.015,0xffa640,.46]] as const){m.sheet((u,v)=>[x+Math.sin(u*6.2832)*(.017-.004*v),.235+Math.cos(u*6.2832)*(.017-.004*v),.006*v],14,1,brass);m.sphere(x,.235,.008,.012,lamp(q,e),8);}
        m.sheet((u,v)=>[.035+Math.sin(u*6.2832)*(.028-.006*v),.155+Math.cos(u*6.2832)*(.028-.006*v),.010*v],16,1,brass);m.sphere(.035,.155,.008,.013,paint('plain',0x7a1e16,{r:.35}),10,.7);});
      // the cap: navy cloth, a black peak, a badge nobody has polished today
      m.frame([-.355,.893,1.812],[-1,0,0],[0,-.4472,-.8944],()=>m.at(0,.002,0,-.38,()=>{const navy=paint('cloth',0x1c2436,{r:.9,g:.35});m.lathe(0,0,0,[[.104,0],[.107,.042],[.111,.046],[.137,.072],[.137,.083],[.118,.093],[.06,.097],[0,.098]],navy,28);m.lathe(0,0,0,[[.1085,.001],[.1100,.006],[.1100,.036],[.1088,.041]],paint('cloth',0x2f2a26,{r:.8}),28);
        m.sheet((u,v)=>{const a=(u-.5)*2.15,k=Math.cos((u-.5)*3.0)**.5;return [Math.sin(a)*(.107+.052*v*k),.012-.012*v*k,Math.cos(a)*(.107+.056*v*k)];},14,3,paint('plain',0x0d0d10,{r:.16}),{two:true,metric:[.24,.06]});m.sphere(0,.060,.122,.016,brass,10,1.15,1,.35);for(const s of [-1,1])m.sphere(s*.098,.020,.052,.006,brass,8);m.tube(Array.from({length:9},(_,k)=>{const a=-1.05+k*.2625;return [Math.sin(a)*.1125,.017-.004*Math.cos(a*1.5),Math.cos(a)*.1125] as const;}),.0026,brass,5);}));
      m.at(.47,0,1.42,0,()=>{m.lathe(0,0,0,[[0,.004],[.152,.004],[.152,.030],[.130,.046],[.122,.10],[.122,.885],[.130,.915],[.142,.930],[.142,.975],[.136,.982],[0,.982]],iron,28);m.box(-.070,.12,-.131,.070,.84,-.10,{...iron,c:0x2a3236},'lrbtk');for(const y of [.17,.79])for(const x of [-.052,.052])m.sphere(x,y,-.131,.0065,brass,6);m.lathe(0,.982,0,[[.131,0],[.131,.008],[.0,.009]],brass,28);m.frame([0,.9925,0],[-1,0,0],[0,1,0],()=>m.sign('notch',-.118,-.118,0,{w:.236,h:.236,g:.3}));
        const a=-.35,X=-Math.sin(a),Z=Math.cos(a);m.lathe(0,.991,0,[[.030,0],[.030,.020],[.021,.028],[.021,.052],[.0,.056]],brass,16);m.beam([-X*.045,1.026,-Z*.045],[X*.112,1.038,Z*.112],.024,.012,brass);m.lathe(X*.110,1.040,Z*.110,[[.010,0],[.010,.010],[.019,.022],[.022,.048],[.019,.074],[.010,.088],[0,.090]],paint('wood',0x3a2116,{r:.25}),14);});}
    // rails and straps
    for(const x of [-.34,.34]){m.bar([x,1.86,-1.62],[x,1.86,1.62],.014,chrome,8);for(const z of [-1.55,0,1.55])m.bar([x,1.86,z],[x,EAVE-.03,z],.010,chrome,6);for(let i=0;i<4;i++){const z=-1.2+i*.8;m.in('cloth',()=>m.swaying(.0,()=>m.sheet((u,v)=>[x+(u-.5)*.002,1.86-v*.12,z+(u-.5)*.028],1,2,paint('cloth',0x6b5236,{r:.7}),{two:true,sway:(_u,v)=>v*.10})));m.tube(Array.from({length:23},(_,k)=>{const a=k/22*6.2832;return [x,1.69+Math.cos(a)*.052,z+Math.sin(a)*.052] as const;}),.008,paint('wood',0x7a5c38,{r:.4}),8);}}
    m.bar([HALF_X-.19,.0,.60],[HALF_X-.12,EAVE-.04,.60],.016,chrome,8);m.bar([HALF_X-.19,.0,-.60],[HALF_X-.12,EAVE-.04,-.60],.016,chrome,8);
    // paper: a line map over the end window, rules, the load plate, a calendar
    m.at(0,0,-HALF_Z+.056,0,()=>{m.sign('carmap',-.52,1.99,-.001,{w:1.04,h:.055,g:.2});});m.at(-HALF_X+.056,0,-.68,Math.PI/2,()=>m.sign('carrule',-.09,1.0,-.004,{w:.18,h:.25,g:.3}));m.at(0,0,HALF_Z-.056,Math.PI,()=>{m.sign('carplate',-.05-.34,.52,.0,{w:.30,h:.12,g:.3});});
    // the bell cord, along the ceiling, with a wooden toggle by the door
    m.tube(Mesher.sag([.26,1.97,-1.9],[.26,1.97,1.9],.02,8),.005,paint('cloth',0x8a3a2a),5);m.bar([.26,1.955,.15],[.26,1.70,.15],.004,paint('cloth',0x8a3a2a),4);m.lathe(.26,1.60,.15,[[0,0],[.007,.001],[.0125,.006],[.0165,.017],[.0185,.034],[.0180,.052],[.0150,.071],[.0105,.086],[.0062,.095],[.0046,.103],[0,.104]],paint('wood',0xa67f50,{r:.80}),18);
  });

  // ------------------------------------------------------------ everything above the roof, black against the sky
  // its outline was measured in four of the pictures: x and y are good to a hand's breadth
  m.place('carOut',0,()=>{const Y=EAVE+.27,d=random(77),pipe=(r:number,...p:V3[])=>m.tube(p,r,black,6);
    // the tray, a low rail along the front and the far side, a frame that was bent once beside the foot
    for(const x of [-.72,.72])m.beam([x,Y+.06,-1.72],[x,Y+.06,1.72],.09,.13,black);for(const z of [-1.72,-1.0,-.35,.35,1.0,1.72])m.beam([-.86,Y+.04,z],[.86,Y+.04,z],.08,.10,black);
    pipe(.017,[-.84,Y+.05,-1.75],[-.84,Y+.34,-1.72],[-.84,Y+.36,-1.60],[-.84,Y+.36,1.70],[-.80,Y+.36,1.75],[.78,Y+.38,1.75],[.84,Y+.34,1.70],[.85,Y+.05,1.62]);for(const [x,z] of [[-.84,-.8],[-.84,.1],[-.84,.95],[-.82,1.74],[-.36,1.75],[.24,1.75]] as const)m.bar([x,Y+.05,z],[x,Y+(x===-.36?.52:.36),z],.013,black,4);
    pipe(.020,[.46,3.03,.44],[.80,3.02,.32],[.84,3.00,-.20],[.84,2.99,-.70],[.85,2.93,-.78],[.86,2.60,-1.04],[.86,Y+.06,-1.30]);pipe(.014,[.84,3.00,-.18],[.85,2.68,-.50],[.86,2.60,-1.03]);pipe(.014,[.86,2.60,-1.04],[.87,2.50,-1.30],[.86,Y+.06,-1.66]);
    for(let i=0;i<9;i++){const z=-1.5+i*.37+d.in(-.05,.05),x=d.in(-.5,.5);m.box(x-d.in(.12,.34),Y+.05,z-.13,x+d.in(.12,.34),Y+.12+d.in(.05,.22),z+.13,{...black,c:shade(0x262427,d.in(.7,1.3))});}for(const x of [-.40,.44])m.tube([[x,Y+.24,-1.6],[x,Y+.25,1.55]],.05,{...black,c:0x2b282b},8);m.box(-.62,Y+.02,.62,-.18,Y+.36,1.46,{...black,c:0x201e21});
    // a rod with a hook at the far corner, a stub at the near one
    pipe(.018,[.80,2.60,-.96],[1.06,2.50,-.92],[1.34,2.54,-.86],[1.41,2.60,-.90],[1.46,2.93,-1.14]);pipe(.014,[-.80,Y+.10,1.66],[-1.02,Y+.09,1.80],[-1.16,Y+.11,1.92]);
    // a length of cable that was never cut off. It has set into this loop, and goes along for the ride
    m.tube(Mesher.through([[-.06,Y+.10,1.50],[-.52,2.56,1.94],[-1.43,2.81,1.35],[-1.40,2.40,1.95],[-1.43,1.93,2.76],[-1.82,2.13,3.43],[-1.49,2.39,4.81],[-1.54,1.92,4.29],[-1.42,1.69,3.22],[-1.47,2.14,1.93],[-.93,2.74,1.45],[-.66,Y+.12,1.10]],97),.026,{...black,r:.7,s:.1},7);
    // the foot: a barrel of cast iron one can see through, a brace on its far side, and what the legs stand on
    const cx=.11,cy=2.80,a=.21,cast={...black,c:0x242226},outline=(r:number,flare:number)=>(u:number):[number,number]=>{const k=u*20;if(k<3)return [cx-r-flare*(1-k/3),Y+(cy-Y)*k/3];if(k>17)return [cx+r+flare*(k-17)/3,cy-(cy-Y)*(k-17)/3];const e=Math.PI*(k-3)/14;return [cx-Math.cos(e)*r,cy+Math.sin(e)*r];},hole=outline(.245,0),skin=outline(.46,.11);
    for(const z of [-a,a])m.sheet((u,v)=>{const [x0,y0]=hole(u),[x1,y1]=skin(u);return [x0+(x1-x0)*v,y0+(y1-y0)*v,z];},20,1,cast,{two:true,metric:[2.2,.2]});for(const f of [hole,skin])m.sheet((u,v)=>{const [x,y]=f(u);return [x,y,a-2*a*v];},20,1,f===skin?{...black,c:0x2c2a2e}:cast,{two:true,metric:[2.4,.52]});for(const s of [-1,1])m.slab(cx+s*.52-.17,Y-.01,-.34,cx+s*.52+.17,Y+.09,.34,black,.02,1.3);
    m.slab(-.40,3.215,-.17,.32,3.40,.17,black,.03,1.3);m.box(cx-.26,Y-.02,-a+.03,cx+.26,cy+.005,a-.03,{...black,c:0x1c1a1d},'tkf');m.beam([-.37,3.36,0],[-.70,Y+.04,0],.09,.13,black,{up:[0,0,1]});m.slab(-.86,Y-.01,-.26,-.56,Y+.08,.26,black,.02,1.3);
    // two legs, straight up into the block
    m.beam([-.29,3.34,0],[-.245,4.42,0],.11,.17,black,{up:[0,0,1]});m.beam([.205,3.30,0],[.12,4.42,0],.11,.17,black,{up:[0,0,1]});m.slab(-.29,4.16,-.075,.17,4.42,.075,black,.03,1.3);
    // the block, its shelf, and plates bolted to it
    m.slab(-.23,4.34,-.19,.15,5.02,.19,{...black,c:0x19181b},.02,1.3);m.slab(-.38,4.98,-.16,.08,5.72,.16,black,.02,1.3);m.slab(-.70,4.60,-.16,-.12,4.79,.16,black,.02,1.3);m.slab(.10,4.27,-.10,.31,4.43,.10,black,.03,1.3);m.box(-.51,5.30,-.05,-.38,5.68,.10,black);m.box(.08,4.62,-.10,.17,5.48,.08,black);for(let i=0;i<5;i++){m.box(-.18+i*.055,4.46,.19,-.16+i*.055,4.96,.203,{...black,c:0x2c2a2d});m.box(-.30+i*.066,5.06,.16,-.28+i*.066,5.64,.173,{...black,c:0x2c2a2d});}
    // the tall frame, and the pipe that comes down beside it
    for(const [x0,x1] of [[-.385,-.40],[-.045,-.085]] as const)m.beam([x0,5.66,0],[x1,7.62,0],.075,.12,black,{up:[0,0,1]});for(const y of [5.92,6.94,7.09])m.beam([-.40,y,0],[-.07,y,0],.05,.05,black);
    pipe(.024,[-.06,7.46,0],[.10,7.36,0],[.24,7.22,0],[.29,7.08,0],[.30,6.90,0],[.30,4.80,0],[.31,4.36,0]);for(const y of [5.40,6.30])m.bar([.30,y,0],[y<6?.10:-.06,y,0],.016,black,4);pipe(.018,[-.40,6.30,.04],[-.50,6.20,.04],[-.51,5.60,.04]);
    // the grip: a long jaw round the rope, and a beak that keeps it there
    m.slab(-.45,7.50,-.11,.02,7.66,.11,black,.03,1.3);m.slab(-.12,7.58,-.15,.06,7.72,.18,black,.03,1.3);m.tube([[0,HANG,-.26],[0,HANG,-.21],[0,HANG,.05],[0,HANG,.30],[0,HANG,.35]],.03,black,8,[.028,.050,.060,.050,.028]);
    m.tube(Mesher.through([[-.14,7.70,.05],[-.05,7.86,.05],[.06,7.86,.05],[.15,7.75,.05],[.165,7.62,.05],[.09,7.49,.05]],16),.03,black,7,Array.from({length:16},(_,i)=>.034-.018*Math.max(0,(i-9)/6)));
  });
}

/** Car 12 as a thing in the world: hangs from its point on the rope and swings a little. */
export interface CarBody{group:THREE.Group;door:THREE.Object3D;/** `t`: the clock, for whoever is breathing in there. */place(z:number,roll:number,pitch:number,open:number,t?:number):void;origin:THREE.Vector3}
export function mountCar(stage:CableStage,packs:readonly PackedMesh[],scene:THREE.Scene):CarBody{
  const group=new THREE.Group(),door=new THREE.Group(),cat=new THREE.Group();group.name='car-12';group.add(door,cat);cat.position.set(-.765,1.031,.612);cat.rotation.y=-.55;group.matrixAutoUpdate=false;const M=stage.materials;
  for(const p of packs){if(!p.zone.startsWith('car'))continue;const set=p.zone==='carIn'||p.zone==='carLeaf'||p.zone==='carCat'?M.inside:M.car,b=p.bucket==='trim'?'solid':p.bucket==='leaf'?'cloth':p.bucket,mesh=new THREE.Mesh(p.geometry,(p.stamps?M.stamped:set)[b]);mesh.matrixAutoUpdate=false;mesh.renderOrder=b==='sign'?2:b==='pane'?4.5:b==='cloth'?1:0;mesh.name=p.zone+'-'+p.bucket;(p.zone==='carDoor'||p.zone==='carLeaf'?door:p.zone==='carCat'?cat:group).add(mesh);}
  scene.add(group);const origin=new THREE.Vector3(),q=new THREE.Quaternion(),e=new THREE.Euler(),t=new THREE.Vector3(),one=new THREE.Vector3(1,1,1),yaw=Math.atan(.0439);
  return {group,door,origin,place(z,roll,pitch,open,clock=0){
    const breath=Math.pow(.5+.5*Math.sin(clock*1.9),1.6);cat.scale.set(1+.010*breath,1+.034*breath,1+.010*breath);
    // the pivot is the rope: everything else follows
    e.set(pitch,yaw,roll,'YXZ');q.setFromEuler(e);t.set(CAR.aside,-HANG,0).applyQuaternion(q);origin.set(ropeX(z)+t.x,ropeY+t.y,z+t.z);group.matrix.compose(origin,q,one);group.matrixWorldNeedsUpdate=true;door.position.set(open>.002?.02:0,0,-1.10*open);
  }};
}
