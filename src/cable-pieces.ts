import {LAMP,Mesher,OWN,OWN2,facade,paint,random,shade,type Dice,type Lit,type Paint,type V3} from './cable-kit.ts';

/**
 * 微光索道 · the pieces. A walled city is a few dozen things repeated by ten thousand people who
 * never talked to each other. Each piece stands with its back against the wall: x along it, y up,
 * z out into the air; its base (or its sill) is at the origin.
 */
export const lamp=(c:number,e:number):Paint=>({l:LAMP,c,r:0,s:0,e,g:0,k:1,turn:false});
/** What people have for light at 19:44. */
export const LIGHTS={white:{c:0xfff0d2,e:.52},warm:{c:0xffd592,e:.52},yellow:{c:0xffc468,e:.54},orange:{c:0xff9d45,e:.52},cold:{c:0xe6f3ff,e:.46},tube:{c:0xdcffe4,e:.44},red:{c:0xff5a3a,e:.40},tv:{c:0x9cc4ff,e:.30},dim:{c:0xffc890,e:.28}} as const satisfies Record<string,Lit>;
export type LightName=keyof typeof LIGHTS;
/** The order in which the shader knows them; zero is nobody home. */
export const EVENING:readonly LightName[]=['white','warm','yellow','orange','cold','tube','red','tv','dim'];

const conc=paint('cement',0xb8b2aa,{r:.9,g:.6}),steel=paint('steel',0x8f8a86,{r:.62,s:.35,g:.6}),iron=paint('plain',0x2c2a2a,{r:.6,s:.3,g:.3}),rust=paint('rust',0x8a6a55,{r:.8,s:.2,g:.6}),own=paint('plaster',OWN,{r:.9,g:.55}),own2=paint('plaster',OWN2,{r:.9,g:.6}),tin=paint('corrug',OWN,{r:.7,s:.25,g:.65}),dark=paint('plain',0x0c0b0c,{r:1,g:0}),wood=paint('wood',0x7a6350,{r:.85,g:.55}),pvc=paint('plain',0x9a958c,{r:.6,g:.6});

function bars(m:Mesher,x0:number,x1:number,y0:number,y1:number,z:number,step:number,t:number,p:Paint,faces='lrf'){const n=Math.max(1,Math.round((x1-x0)/step));for(let i=0;i<=n;i++){const x=x0+(x1-x0)*i/n;m.box(x-t/2,y0,z-t/2,x+t/2,y1,z+t/2,p,faces);}}
/** What piles up behind bars: boxes, basins, a thermos, plants, the good chair. */
function clutter(m:Mesher,d:Dice,x0:number,x1:number,y:number,z0:number,z1:number,n:number,h=.42){
  for(let i=0;i<n;i++){const w=d.in(.12,.42),x=d.in(x0+w/2,x1-w/2),k=d.in(.10,h),e=d.in(.10,Math.min(.34,z1-z0)),z=d.in(z0,z1-e),c=d.pick([0x7d6a52,0x5f6a70,0x8a4f3d,0x9c9486,0x4d5a4a,0x6b5d6e,0xa89468]);m.box(x-w/2,y,z,x+w/2,y+k,z+e,paint(d.pick(['paper','wood','plain','tarp'] as const),c,{r:.85,g:.5}),'lrtf');}
}
/** Leaves: folded along the middle, with a point. `fine` ones come in sprigs of three and have shoulders, for plants that stand next to somebody. */
function leaves(m:Mesher,d:Dice,x:number,y:number,z:number,r:number,n:number,c=0x55663a,fine=false){m.in('leaf',()=>{for(let i=0;i<n;i++){
  const a=d()*6.28,e=d.in(-.25,1.1),R=r*d.in(.5,1),S=r*d.in(.32,.6),p:V3=[x+Math.sin(a)*Math.cos(e)*R,y+Math.sin(e)*R*.9,z+Math.cos(a)*Math.cos(e)*R],turn=a+d.in(-.8,.8),tilt=d.in(-1,1),tone=d.in(.6,1.35);
  for(let j=0;j<(fine?3:1);j++){const b=turn+j*2.2,s=fine?S*(.66-.07*j):S,w=j*2.2+a,o=fine?S*(j?.62:.15):0,P:V3=[p[0]+Math.sin(w)*o,p[1]+(fine?(1-j)*S*.34:0),p[2]+Math.cos(w)*o],u:V3=[Math.cos(b)*s,s*.2*(j%2?-tilt:tilt),-Math.sin(b)*s],h=fine?b:a,v:V3=[Math.sin(h)*s*.5,-s*.75,Math.cos(h)*s*.5];
    const q=paint('cloth',shade(c,tone*(1+.10*(j-1)*(fine?1:0))),{r:.7,g:.5,s:.45}),nx=u[1]*v[2]-u[2]*v[1],ny=u[2]*v[0]-u[0]*v[2],nz=u[0]*v[1]-u[1]*v[0],l=Math.hypot(nx,ny,nz)||1,k=s*.20/l*(ny<0?-1:1),at=(a:number,b:number,f:number):V3=>[P[0]+u[0]*a+v[0]*b+nx*k*f,P[1]+u[1]*a+v[1]*b+ny*k*f,P[2]+u[2]*a+v[2]*b+nz*k*f],B=at(0,-.72,0),T=at(0,1.30,-.7),W:readonly [number,number,number,number]=[.2,.25,.25,.25];
    for(const o of [-1,1])if(fine){const M=at(0,.18,.0),S=at(o*.50,-.26,1),E=at(o*.44,.42,.8);o<0?m.quad(B,M,E,S,q,{sway:W}):m.quad(B,S,E,M,q,{sway:W});o<0?m.tri(M,T,E,q,[.25,.35,.25]):m.tri(M,E,T,q,[.25,.25,.35]);}else{const S=at(o*.70,.0,1);o<0?m.tri(B,T,S,q,[.2,.35,.25]):m.tri(B,S,T,q,[.2,.25,.35]);}}}});}
/** A garment on a line: hangs from (x,y,z), `w` wide along x, `h` long. */
export function garment(m:Mesher,d:Dice,x:number,y:number,z:number,w:number,h:number,kind:'shirt'|'trousers'|'sheet'|'coat',c:number,k=1){
  const p=paint('cloth',c,{r:.92,g:.5,s:.32}),wave=(u:number,v:number)=>Math.sin(u*7+x*9)*.018*v+Math.sin(v*3.1+x*5)*.02*v,sw=(_u:number,v:number)=>k*(1-v)*(1-v)*.9;
  m.in('cloth',()=>{
    const body=(x0:number,x1:number,y0:number,y1:number,t0=0,t1=0)=>m.sheet((u,v)=>[x0+(x1-x0)*u+(t0*(1-u)+t1*u)*(1-v),y0+(y1-y0)*v,z+wave(u,1-v)*2.2],3,4,p,{uv:(u,v)=>[(x0+(x1-x0)*u)*p.k,(y0+(y1-y0)*v)*p.k],sway:(_u,v)=>k*Math.min(1,(y-(y0+(y1-y0)*v))/Math.max(.4,h))*.85});
    if(kind==='shirt'||kind==='coat'){body(x-w*.31,x+w*.31,y-h,y,-.03,.03);const l=kind==='coat'?h*.62:h*.42;body(x-w*.5,x-w*.29,y-l,y-.02,-.05,.02);body(x+w*.29,x+w*.5,y-l,y-.02,-.02,.05);}
    else if(kind==='trousers'){body(x-w*.42,x-w*.02,y-h,y-h*.18,.02,0);body(x+w*.02,x+w*.42,y-h,y-h*.18,0,-.02);body(x-w*.42,x+w*.42,y-h*.2,y);}
    else m.sheet((u,v)=>[x-w/2+w*u,y-h*(1-v),z+wave(u,1-v)*3+Math.sin(u*9)*.03*(1-v)],6,5,p,{uv:(u,v)=>[w*u*p.k,h*v*p.k],sway:sw});
  });
}
const WASH=[0x5a6068,0x77716c,0x3d4550,0x8a7f74,0x6a4a44,0x4f5a52,0x9a948c,0x40404a];

export function definePieces(m:Mesher){
  // ---------------------------------------------------------- windows (base = sill)
  const window_=(name:string,w:number,h:number,cols:number,rows:number)=>{
    m.define(name,()=>{const a=w/2;m.glass(-a,0,a,h,.022,cols,rows);m.box(-a-.07,-.09,0,a+.07,0,.13,own2,'lrbtf');m.box(-a-.07,h,0,a+.07,h+.08,.17,own2,'lrbtf');m.box(-a-.05,0,0,-a,h,.055,own2,'lrf');m.box(a,0,0,a+.05,h,.055,own2,'lrf');});
    m.define(name+'f',()=>{const a=w/2;m.glass(-a,0,a,h,.03,cols,rows);m.box(-a-.05,-.09,0,a+.05,0,.10,own2,'tf');m.quad([-a-.05,h+.02,.15],[a+.05,h+.02,.15],[a+.05,h+.10,0],[-a-.05,h+.10,0],own2);});
  };
  window_('w1',.62,1.35,1,2);window_('w2',1.22,1.38,2,2);window_('w3',1.80,1.42,3,2);window_('w4',2.40,1.46,4,2);window_('ws',.58,.58,1,1);window_('wb',1.5,1.1,3,1);
  // ---------------------------------------------------------- cages
  for(const [i,name] of ['cageA','cageB','cageC'].entries())m.define(name,()=>{const d=random(71+i*13),w=[1.5,1.72,1.34][i],h=[1.55,1.42,1.75][i],D=[.55,.62,.48][i],a=w/2;
    m.glass(-a+.12,.18,a-.12,h-.12,.02,3,2);m.box(-a,-.05,0,a,0,D,rust,'lrbtf');m.box(-a-.05,h,-.0,a+.05,h+.03,D+.12,tin,'lrbtf');
    bars(m,-a,a,0,h,D-.012,.125,.016,iron);for(const s of [-1,1])for(let k=0;k<4;k++){const z=D*(k+.4)/4.2;m.box(s*a-.008,0,z-.008,s*a+.008,h,z+.008,iron,s<0?'lkf':'rkf');}
    for(const y of [.32,h*.62,h-.02]){m.box(-a,y,D-.02,a,y+.022,D+.004,iron,'btf');for(const s of [-1,1])m.box(s*a-.01,y,0,s*a+.01,y+.022,D,iron,'lrbt');}
    clutter(m,d,-a+.05,a-.05,0,.10,D-.04,4+i);if(i!==1)leaves(m,d,d.in(-.3,.3),.34,D*.6,.26,12);
  });
  m.define('cagef',()=>{const w=1.6,h=1.55,D=.55,a=w/2;m.glass(-a+.1,.1,a-.1,h-.1,.03,3,2);m.box(-a,-.06,0,a,.24,D,rust,'lrbtf');m.box(-a-.05,h,0,a+.05,h+.05,D+.10,tin,'lrbtf');bars(m,-a,a,.24,h,D-.02,.4,.035,iron);m.box(-a,h*.55,D-.03,a,h*.55+.03,D,iron,'btf');for(const s of [-1,1])m.box(s*a-.02,h*.55,0,s*a+.02,h*.55+.03,D,iron,'lrbt');});
  // ---------------------------------------------------------- balconies, 2.6 m wide, one storey high (base = slab)
  const slabs=(a:number,D:number,p=own2)=>{m.box(-a-.05,-.14,0,a+.05,0,D+.06,p,'lrbtf');};
  for(const [i,name] of ['bayA','bayB','bayC'].entries())m.define(name,()=>{const d=random(191+i*7),a=1.3,D=[.95,1.1,.8][i],H=2.62,par=[.92,.98,.40][i],skin=i===1?tin:own;slabs(a,D);
    m.box(-a,0,0,a,par,D,skin,'lrtf');m.box(-a-.04,par,D-.10,a+.04,par+.05,D+.05,own2,'lrbtf');
    const g=2.22;m.glass(-a+.05,par+.05,a-.05,g,D-.03,i===2?4:5,2);for(const s of [-1,1])m.glassQuad(s<0?[-a+.03,par+.05,.02]:[a-.03,par+.05,D-.05],s<0?[-a+.03,par+.05,D-.05]:[a-.03,par+.05,.02],s<0?[-a+.03,g,D-.05]:[a-.03,g,.02],s<0?[-a+.03,g,.02]:[a-.03,g,D-.05],2,2);
    for(const s of [-1,1])m.box(s*(a-.04)-.045,par,D-.10,s*(a-.04)+.045,H,D,own,'lrkf');m.box(-a,g,0,a,H,D-.01,own,'lrf');
    if(i===0)m.tin([-a-.12,H-.32,D+.62],[1,0,0],[0,.42,-.9],a*2+.24,.7,tin,6,.03);if(i===2){bars(m,-a,a,.44,g,D+.05,.30,.018,iron,'lrf');m.box(-a,1.2,D+.035,a,1.225,D+.06,iron,'btf');}
    if(i===1)clutter(m,d,-a,a,par+.05,D-.12,D+.06,3,.2);
  });
  m.define('open',()=>{const d=random(377),a=1.3,D=1.0,H=2.62;slabs(a,D);m.box(-a+.02,0,-.0,a-.02,H,.012,dark,'f');m.glass(-a+.25,.05,a-1.15,2.12,.03,2,3);m.glass(a-1.0,.95,a-.15,2.12,.03,2,2);bars(m,-a,a,0,1.02,D-.02,.14,.018,iron);for(const y of [.06,1.0])m.box(-a,y,D-.035,a,y+.035,D+.005,iron,'btf');for(const s of [-1,1]){m.box(s*a-.012,1.0,0,s*a+.012,1.035,D,iron,'lrbt');for(let k=0;k<5;k++)m.box(s*a-.008,0,D*k/5+.05,s*a+.008,1.0,D*k/5+.066,iron,s<0?'lkf':'rkf');}
    clutter(m,d,-a+.05,a-.05,0,.25,D-.06,6,.62);m.bar([-a,2.25,D-.12],[a,2.25,D-.12],.014,iron,4);garment(m,d,-.75,2.24,D-.12,.55,.72,'shirt',OWN2,.5);garment(m,d,-.1,2.24,D-.12,.40,.98,'trousers',0x4a4c55,.5);garment(m,d,.62,2.24,D-.12,.75,.85,'sheet',0x8b857c,.5);leaves(m,d,.95,1.12,D-.1,.24,12);});
  /* far cousins: the same silhouettes for a tenth of the price */
  m.define('bayf',()=>{const a=1.3,D=.95;m.box(-a-.05,-.14,0,a+.05,0,D+.06,own2,'lrbtf');m.box(-a,0,0,a,.95,D,own,'lrtf');m.glass(-a+.04,.95,a-.04,2.22,D-.04,5,2);m.box(-a,2.22,0,a,2.62,D-.01,own,'lrf');for(const s of [-1,1])m.glassQuad(s<0?[-a+.02,.95,.02]:[a-.02,.95,D-.05],s<0?[-a+.02,.95,D-.05]:[a-.02,.95,.02],s<0?[-a+.02,2.22,D-.05]:[a-.02,2.22,.02],s<0?[-a+.02,2.22,.02]:[a-.02,2.22,D-.05],2,2);});
  m.define('cratef',()=>{/* a whole room of angle iron and tin hung on the outside */const a=1.3,D=1.15;m.box(-a-.06,-.10,0,a+.06,.0,D+.05,rust,'lrbtf');m.box(-a,0,0,a,.62,D,tin,'lrtf');m.glass(-a+.05,.62,a-.05,2.05,.05,4,2);m.tin([-a-.15,2.02,D+.38],[1,0,0],[0,.30,-.95],a*2+.3,1.45,tin,4);bars(m,-a,a,.62,2.12,D-.02,.65,.045,rust);for(const y of [1.15,1.62])m.box(-a,y,D-.045,a,y+.035,D,rust,'btf');for(const s of [-1,1])m.box(s*a-.02,1.15,0,s*a+.02,1.185,D,rust,'lrbt');});
  m.define('roundf',()=>{/* white rounded parapets, stacked like plates */const a=1.5,D=1.15,R=.62,plan=(u:number):[number,number]=>{const l=[D-R,R*1.57,2*(a-R),R*1.57,D-R],t=u*(l[0]+l[1]+l[2]+l[3]+l[4]);let q=t;if(q<l[0])return [-a,q];q-=l[0];if(q<l[1]){const e=q/R;return [-a+R-R*Math.cos(e),D-R+R*Math.sin(e)];}q-=l[1];if(q<l[2])return [-a+R+q,D];q-=l[2];if(q<l[3]){const e=q/R;return [a-R+R*Math.sin(e),D-R+R*Math.cos(e)];}return [a,D-R-(q-l[3])];};
    const wall=(y0:number,y1:number,k:number,p:Paint)=>m.sheet((u,v)=>{const [x,z]=plan(u);return [x*k,y0+(y1-y0)*v,z*k];},10,1,p,{metric:[5,y1-y0]});wall(-.12,1.02,1,own);m.sheet((u,v)=>{const [x,z]=plan(u),k=1-.07*v;return [x*k,1.02,z*k];},10,1,own,{metric:[5,.1]});m.sheet((u,v)=>{const [x,z]=plan(1-u),k=v;return [x*k,-.12,z*k];},10,1,own2,{metric:[5,1]});
    m.glass(-a+.1,1.02,a-.1,2.42,D*.62,5,2);for(const s of [-1,1])m.glassQuad(s<0?[-a+.1,1.02,.02]:[a-.1,1.02,D*.62],s<0?[-a+.1,1.02,D*.62]:[a-.1,1.02,.02],s<0?[-a+.1,2.42,D*.62]:[a-.1,2.42,.02],s<0?[-a+.1,2.42,.02]:[a-.1,2.42,D*.62],1,2);m.box(-a+.05,2.42,0,a-.05,2.72,D*.62+.02,own,'lrf');});
  /* and for towers: only the outline is built, the front of it is drawn */
  const strip=(plan:readonly (readonly [number,number])[],y0:number,y1:number,kind:number)=>{let L=0;const l=plan.map((p,i)=>i?L+=Math.hypot(p[0]-plan[i-1][0],p[1]-plan[i-1][1]):0),q=facade(kind,L,y1-y0,OWN);for(let i=1;i<plan.length;i++){const [a,b]=[plan[i-1],plan[i]],u=l[i-1]/L,v=l[i]/L;m.quad([a[0],y0,a[1]],[b[0],y0,b[1]],[b[0],y1,b[1]],[a[0],y1,a[1]],q,{uv:[u,0,v,0,v,1,u,1]});}},under=(a:number,D:number,y:number)=>m.quad([-a,y,0],[a,y,0],[a,y,D],[-a,y,D],own2);
  m.define('bayh',()=>{const a=1.3,D=1.05;strip([[-a,D],[a,D]],0,2.66,1);strip([[-a,0],[-a,D]],0,2.66,2);strip([[a,D],[a,0]],0,2.66,2);under(a,D,0);m.quad([-a,2.66,D],[a,2.66,D],[a,2.66,0],[-a,2.66,0],own2);});
  m.define('wideh',()=>{const a=2.6,D=1.12;strip([[-a,D],[a,D]],0,2.66,1);strip([[-a,0],[-a,D]],0,2.66,2);strip([[a,D],[a,0]],0,2.66,2);under(a,D,0);m.quad([-a,2.66,D],[a,2.66,D],[a,2.66,0],[-a,2.66,0],own2);});
  m.define('roundh',()=>{const a=1.42,D=1.12;strip([[-a,0],[-a,D-.52],[-a+.24,D-.13],[-a+.62,D],[a-.62,D],[a-.24,D-.13],[a,D-.52],[a,0]],0,2.66,1);m.quad([-a,0,0],[a,0,0],[a,0,D-.52],[-a,0,D-.52],own2);m.quad([-a,0,D-.52],[a,0,D-.52],[a-.62,0,D],[-a+.62,0,D],own2);m.box(-a-.03,.92,0,a+.03,.98,D-.40,own2,'lrt');});
  m.define('crateh',()=>{const a=1.3,D=1.2;strip([[-a,D],[a,D]],0,2.10,3);strip([[-a,0],[-a,D]],0,2.10,3);strip([[a,D],[a,0]],0,2.10,3);m.quad([-a,0,0],[a,0,0],[a,0,D],[-a,0,D],rust);m.tin([-a-.14,2.00,D+.34],[1,0,0],[0,.26,-.965],a*2+.28,1.55,tin,1);});
  // ---------------------------------------------------------- what gets screwed to walls
  m.define('ac',()=>{m.slab(-.40,0,.10,.40,.54,.40,paint('plain',OWN,{r:.55,g:.75}),.02,1.1);m.at(-.09,.27,.405,0,()=>{m.sheet((u,v)=>[Math.sin(u*6.2832)*.205*v,Math.cos(u*6.2832)*.205*v,.002],14,1,dark);for(let i=0;i<4;i++){const r=.05+i*.05;m.sheet((u,v)=>[Math.sin(u*6.2832)*(r+.007*v),Math.cos(u*6.2832)*(r+.007*v),.012],14,1,pvc,{metric:[1,.01]});}});for(let i=0;i<5;i++)m.box(.17,.08+i*.08,.40,.36,.10+i*.08,.408,dark,'f');for(const s of [-.3,.3]){m.box(s-.018,-.035,0,s+.018,0,.42,rust,'lrbf');m.beam([s,-.32,.02],[s,-.03,.38],.025,.025,rust);}m.tube([[.36,.1,.2],[.47,.05,.12],[.47,-.5,.05],[.47,-1.1,.04]],.018,pvc,5);});
  m.define('acf',()=>{m.box(-.40,0,.10,.40,.54,.40,paint('plain',OWN,{r:.55,g:.75}),'lrbtf');m.box(-.27,.09,.40,.09,.45,.406,dark,'f');m.box(-.32,-.04,0,.32,0,.42,rust,'bf');});
  m.define('awn',()=>{m.tin([-.85,-.36,.78],[1,0,0],[0,.42,-.907],1.7,.86,tin,7,.025);for(const s of [-.7,.7])m.bar([s,-.62,.01],[s,-.30,.66],.012,iron,4);});
  m.define('awnf',()=>{m.tin([-.85,-.36,.78],[1,0,0],[0,.42,-.907],1.7,.86,tin,3);});
  m.define('hood',()=>{/* a run of tin over a whole row of windows */m.tin([-1.5,-.30,.95],[1,0,0],[0,.32,-.947],3,1.0,tin,10,.035);for(const s of [-1.3,0,1.3])m.bar([s,-.55,.01],[s,-.25,.82],.014,iron,4);});
  m.define('ledge',()=>{m.box(-1.5,-.10,0,1.5,0,.42,own2,'btf');});
  m.define('pipe',()=>{m.lathe(0,0,.09,[[.055,0],[.055,3]],pvc,8);for(const y of [.12,1.62])m.lathe(0,y,.09,[[.055,0],[.075,.01],[.075,.09],[.055,.10]],pvc,8);m.box(-.09,.5,0,.09,.54,.05,rust,'btf');});
  m.define('pipef',()=>{m.box(-.055,0,.03,.055,3,.14,pvc,'lrf');});
  m.define('dish',()=>{m.at(0,.34,.32,.5,()=>m.tilt(0,0,0,-.55,0,()=>{m.sheet((u,v)=>{const r=v*.42,a=u*6.2832;return [Math.sin(a)*r,Math.cos(a)*r,r*r*.55];},14,3,paint('plain',OWN,{r:.5,g:.7}),{two:true,metric:[2.4,.4]});m.bar([0,-.34,.1],[0,0,.42],.009,iron,4);m.box(-.03,-.03,.40,.03,.03,.47,dark);}));m.bar([0,.0,.02],[0,.32,.3],.022,rust,5);});
  m.define('aerial',()=>{m.bar([0,0,0],[0,2.7,0],.018,iron,4);m.bar([-.62,2.5,0],[.62,2.5,0],.010,iron,4);for(let i=0;i<7;i++){const x=-.6+i*.2,h=.18+.05*i;m.bar([x,2.5,-h],[x,2.5,h],.006,iron,3);}m.bar([-.3,1.95,0],[.35,1.95,0],.008,iron,3);for(let i=0;i<3;i++)m.bar([-.25+i*.28,1.95,-.3],[-.25+i*.28,1.95,.3],.006,iron,3);});
  m.define('tank',()=>{for(const x of [-.5,.5])for(const z of [-.5,.5])m.beam([x,0,z],[x*.95,.92,z*.95],.05,.05,rust);m.box(-.62,.9,-.62,.62,.96,.62,rust);m.lathe(0,.96,0,[[0,0],[.58,0],[.58,1.25],[.5,1.36],[.12,1.42],[.12,1.5],[0,1.5]],paint('plain',OWN,{r:.42,s:.55,g:.55}),18);m.tube([[.56,1.1,.2],[.75,1.05,.25],[.78,-.4,.28]],.025,pvc,5);});
  for(const [i,name] of ['washA','washB','washC'].entries())m.define(name,()=>{/* a bamboo pole pushed out of a window, across the wall */const d=random(501+i*31),L=2.5,p=paint('wood',0x8d7a5a,{r:.7,g:.4,turn:true});m.bar([-L/2,0,.62],[L/2,.05,.66],.018,p,5);for(const s of [-.8,.8])m.bar([s,-.06,0],[s,-.01,.72],.014,iron,4);let x=-L/2+.3;while(x<L/2-.3){const k=d.pick(['shirt','trousers','sheet','shirt','coat'] as const),w=k==='sheet'?d.in(.6,.9):k==='trousers'?.38:.62;garment(m,d,x+w*.4,.0,.64,w,k==='trousers'?.95:k==='sheet'?d.in(.7,1.1):d.in(.6,.8),k,d.chance(.3)?OWN:d.pick(WASH),.9);x+=w+d.in(.02,.18);}});
  m.define('washf',()=>{const d=random(77);m.box(-1.2,0,.6,1.2,.03,.63,wood,'f');let x=-1.05;for(let i=0;i<5;i++){const w=d.in(.25,.5),h=d.in(.55,1.0);m.in('cloth',()=>m.quad([x,-h,.62],[x+w,-h,.60],[x+w,0,.62],[x,0,.62],paint('cloth',i%2?OWN:d.pick(WASH),{r:.92,s:.3}),{sway:[.7,.7,0,0]}));x+=w+.06;}});
  m.define('pots',()=>{const d=random(83);m.box(-.6,-.03,.05,.6,0,.36,rust,'lrbtf');for(let i=0;i<4;i++){const x=-.45+i*.3+d.in(-.04,.04);m.lathe(x,0,.2,[[0,0],[.07,0],[.10,.17],[.085,.17],[.08,.14],[0,.14]],paint('plain',0x8b5a42,{r:.9,g:.6}),8);leaves(m,d,x,.24,.2,d.in(.16,.26),9,0x55663a,true);}});
  m.define('fan',()=>{m.box(-.3,0,0,.3,.6,.10,rust,'lrbtf');m.sheet((u,v)=>[Math.sin(u*6.2832)*.24*v,.3+Math.cos(u*6.2832)*.24*v,.104],12,1,dark);for(let i=0;i<4;i++)m.at(0,.3,.108,0,()=>m.tilt(0,0,0,0,i*Math.PI/2+.4,()=>m.quad([.02,-.02,0],[.22,-.07,0],[.22,.05,0],[.02,.02,0],steel)));});
  m.define('bulb',()=>{/* a bulb under an enamel plate on a swan-neck */m.tube([[0,0,0],[0,.16,.10],[0,.20,.30],[0,.10,.42]],.014,iron,5);m.lathe(0,-.02,.42,[[.17,0],[.165,.012],[.06,.10],[.035,.13],[.03,.16]],paint('plain',0x3d5a50,{r:.4,g:.4}),14);m.lathe(0,-.018,.42,[[.03,.10],[.05,.09],[.155,.012],[.168,0]],paint('plain',0xd8d2c2,{r:.5,e:.18}),14);m.sphere(0,-.045,.42,.042,lamp(0xffc070,.62),8,1.25);});
  m.define('tube',()=>{m.box(-.62,0,0,.62,.055,.07,pvc,'lrbtkf');m.box(-.58,-.034,.018,.58,0,.052,lamp(0xdcffe8,.40),'lrbkf');});
}
export {bars,clutter,leaves,conc,steel,iron,rust,dark,wood,pvc,tin,WASH};
