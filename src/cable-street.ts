import {DARK,Mesher,blend,paint,random,shade,type Dice,type Paint,type V3} from './cable-kit.ts';
import {LIGHTS,bars,clutter,garment,iron,lamp,leaves,pvc,rust,steel,tin} from './cable-pieces.ts';
import {boards} from './cable-near.ts';
import {dress} from './cable-city.ts';
import {EXIT,WALK} from './cable-plan.ts';

/**
 * 微光索道 · what the pictures never turn round to show: the inner side of the walkway. Seven small
 * businesses between a stairwell and a terminus, most of them closed, all of them with a light on.
 *
 * Every shop is drawn from in front: x to the right (south, +z), y up, z out over the flags.
 */
const tile=paint('square',0xd8d6c8,{r:.35,g:.55}),mosaic=paint('mosaic',0x9db3a8,{r:.42,g:.6}),conc=paint('concrete',0x857d74,{r:.88,g:.8}),wall=paint('plaster',0x9a8f80,{r:.92,g:.8}),wood=paint('wood',0x6b4f3a,{r:.7,g:.55}),frame=paint('plain',0x3a4a44,{r:.5,s:.2,g:.5}),alu=paint('plain',0xa5a39a,{r:.4,s:.5,g:.5}),dark=paint('plain',0x0d0b0a,{r:1,g:0}),pane=(k=3):Paint=>({...paint('plain',0xffffff,{r:.1}),l:k}),chrome=paint('plain',0x9a9a96,{r:.25,s:.9,g:.3});
const X=WALK.wide;
/** A stretch of the inner wall, from z0 (left) to z1 (right). */
function front(m:Mesher,zone:string,z0:number,fn:()=>void){m.place(zone,0,()=>m.frame([X,0,z0],[0,0,1],[-1,0,0],fn));}
/** The inside of a shop: floor, back, sides and ceiling, all facing you. */
export function room(m:Mesher,x0:number,x1:number,deep:number,h:number,p:{wall:Paint;floor:Paint;top?:Paint;dado?:Paint},z=-.02){
  m.floor(x0,-deep,x1,z,.02,p.floor);m.panel(x0,0,x1,h,-deep,p.wall);m.quad([x0,0,z],[x0,0,-deep],[x0,h,-deep],[x0,h,z],p.wall);m.quad([x1,0,-deep],[x1,0,z],[x1,h,z],[x1,h,-deep],p.wall);m.ceiling(x0,-deep,x1,z,h,p.top??paint('board',0xb5ab98,{g:.6}));
  if(p.dado){const d=p.dado;m.panel(x0,.02,x1,1.15,-deep+.012,d);m.quad([x0+.012,.02,z],[x0+.012,.02,-deep],[x0+.012,1.15,-deep],[x0+.012,1.15,z],d);m.quad([x1-.012,.02,-deep],[x1-.012,.02,z],[x1-.012,1.15,z],[x1-.012,1.15,-deep],d);}
}
/** A bare tube on a ceiling, with its light. */
export function tubeLight(m:Mesher,x:number,y:number,z:number,along:'x'|'z',c=0xdcffe8,e=.44){const a=along==='x';m.box(x-(a?.62:.035),y-.05,z-(a?.035:.62),x+(a?.62:.035),y,z+(a?.035:.62),pvc,'lrbkf');m.tube(a?[[x-.57,y-.075,z],[x+.57,y-.075,z]]:[[x,y-.075,z-.57],[x,y-.075,z+.57]],.017,lamp(c,e),6);}
/** A deep enamel shade, green outside and white within: all of its light goes down, onto the wet stones. */
function pendant(m:Mesher,x:number,y:number,z:number,drop:number,c=0xffc070,e=.86){const b=y-drop-.21;m.bar([x,y,z],[x,y-drop,z],.008,iron,4);m.lathe(x,b,z,[[.235,0],[.228,.014],[.165,.085],[.075,.135],[.045,.17],[.022,.215]],paint('plain',0x3f5e50,{r:.32,s:.12,g:.45}),18);m.lathe(x,b+.001,z,[[.035,.128],[.066,.122],[.153,.076],[.217,.013],[.234,0]],paint('plain',0xe6dfcb,{r:.42,g:.25,e:.27}),18);m.sphere(x,b+.040,z,.050,lamp(c,e),10,1.2);}
/** A telephone with a dial, for whoever still has somebody to ring. Local: it looks towards +z, 20 cm wide. */
function telephone(m:Mesher){const red=paint('plain',0xb02c24,{r:.20,g:.20,s:.12}),deep=paint('plain',0x7c1c18,{r:.28,g:.3}),ivory=paint('plain',0xe6dcc0,{r:.4,g:.2}),silver=paint('plain',0x9a9c9c,{r:.2,s:.8,g:.2}),black=paint('plain',0x15141a,{r:.5});
  // the body in profile, from the front edge over the slope to the back: how far back, how high, half as wide
  const side=[[-.098,.006,.106],[-.099,.026,.108],[-.030,.070,.100],[.040,.090,.088],[.090,.086,.086],[.098,.006,.092]] as const;
  for(let i=0;i<5;i++){const [za,ya,a]=side[i],[zb,yb,b]=side[i+1];m.quad([-a,ya,-za],[a,ya,-za],[b,yb,-zb],[-b,yb,-zb],red);m.quad([a,.002,-za],[b,.002,-zb],[b,yb,-zb],[a,ya,-za],red);m.quad([-b,.002,-zb],[-a,.002,-za],[-a,ya,-za],[-b,yb,-zb],red);}
  // the dial on the slope
  const disc=(x:number,y:number,r:number,h:number,p:Paint,n=20)=>m.sheet((u,v)=>[x+Math.sin(u*6.2832)*r*v,y+Math.cos(u*6.2832)*r*v,h],n,1,p);
  m.frame([0,.0490,.0635],[1,0,0],[0,.843,.538],()=>{m.sheet((u,v)=>[Math.sin(u*6.2832)*(.046-.004*v),Math.cos(u*6.2832)*(.046-.004*v),.005*v],24,1,deep);disc(0,0,.042,.005,ivory,24);disc(0,0,.0385,.008,silver,24);m.sheet((u,v)=>[Math.sin(u*6.2832)*.0385,Math.cos(u*6.2832)*.0385,.005+.003*v],24,1,silver);for(let i=0;i<10;i++){const a=.52+i*.50;disc(Math.sin(a)*.0285,Math.cos(a)*.0285,.0066,.0092,ivory,9);disc(Math.sin(a)*.0285,Math.cos(a)*.0285,.0016,.0098,black,5);}disc(0,0,.0140,.0094,ivory,16);disc(0,0,.0052,.0100,red,8);m.tube([[.0405,-.018,.004],[.033,-.0145,.012],[.026,-.0125,.0115]],.0016,silver,4);});
  // the receiver across its cradle, and the cord that is always in a tangle
  for(const s of [-1,1]){m.slab(s*.056-.010,.082,-.082,s*.056+.010,.106,-.036,red,.004,1.2);m.slab(s*.056-.010,.100,-.090,s*.056+.010,.122,-.080,red,.003,1.2);m.lathe(s*.098,.099,-.060,[[0,0],[.022,0],[.027,.003],[.029,.010],[.027,.020],[.020,.030],[.010,.036],[0,.038]],red,18);}
  m.tube([[-.098,.124,-.060],[-.070,.133,-.060],[-.035,.138,-.060],[.035,.138,-.060],[.070,.133,-.060],[.098,.124,-.060]],.0125,red,10,[.010,.012,.0115,.0115,.012,.010],true);
  const N=132,cord=Mesher.through([[-.112,.104,-.058],[-.152,.040,-.040],[-.170,.012,.022],[-.140,.010,.066],[-.108,.014,.040]],N);
  m.tube(cord.map(([x,y,z],i):V3=>{const w=i*1.05,r=.0052*Math.min(1,i/6,(N-1-i)/6);return [x+Math.cos(w)*r,y+Math.sin(w)*r*.8,z+Math.sin(w)*r];}),.0017,deep,3);
}
export function bulbOn(m:Mesher,x:number,y:number,z:number,drop:number,c=0xffc070,e=.62){m.bar([x,y,z],[x,y-drop,z],.006,iron,3);m.lathe(x,y-drop-.06,z,[[.14,0],[.13,.015],[.04,.08],[.022,.10],[.02,.13]],paint('plain',0x466056,{r:.4,g:.4}),12);m.sphere(x,y-drop-.075,z,.038,lamp(c,e),14,1.25);}
/** A lamp in a cage, screwed to the wall. Local: the wall is z=0. */
export const bulkhead=(m:Mesher,x:number,y:number,c=0xffc88a,e=.62)=>m.at(x,y,0,0,()=>{m.slab(-.105,-.075,0,.105,.075,.035,iron,.012,1.25);m.sphere(0,0,.05,.062,lamp(c,e),12,.82,1.25,.85);for(const s of [-.045,0,.045])m.tube([[s,-.075,.03],[s,-.06,.105],[s,.06,.105],[s,.075,.03]],.0045,iron,4);m.tube([[-.10,0,.03],[-.085,0,.10],[.085,0,.10],[.10,0,.03]],.0045,iron,4);m.tube([[0,.075,.02],[0,.42,.014]],.009,iron,4);});
/** An enamel shade on a goose neck. Local: the wall is z=0. */
export const sconce=(m:Mesher,x:number,y:number,z:number,c=0xffc070,e=.9)=>m.at(x,y,z,0,()=>{m.tube([[0,0,0],[0,.16,.10],[0,.20,.30],[0,.10,.42]],.014,iron,5);m.lathe(0,-.02,.42,[[.17,0],[.165,.012],[.06,.10],[.035,.13],[.03,.16]],paint('plain',0x3d5a50,{r:.4,g:.4}),14);m.lathe(0,-.018,.42,[[.03,.10],[.05,.09],[.155,.012],[.168,0]],paint('plain',0xd8d2c2,{r:.5,e:.22}),14);m.sphere(0,-.045,.42,.044,lamp(c,e),9,1.25);});
/** The beam over a shop front, its board, and the shelf of tin above it. */
function fascia(m:Mesher,w:number,sign:string,o:{y?:number;glow?:number;c?:number;board?:Paint;x?:number}={}){
  const y=o.y??2.74,h=.82;if(y>2.75){m.panel(0,2.72,w,y+.01,.0,o.board??paint('cement',0x7f776d,{g:.8}));m.ceiling(0,-.4,w,.0,2.735,dark);}m.box(0,y,-.02,w,y+h+.10,.10,o.board??paint('cement',0x7f776d,{g:.8}),'lrbtf');m.slab(.10,y+.02,.10,w-.10,y+h,.19,paint('plain',o.c??0x4a3a30,{r:.5,g:.5}),.012,1.25);
  m.sign(sign,(w-(o.x??0))/2-1.75+.0,y+.06,.196,{w:3.5,h:.71,glow:o.glow??.42,g:.45});
}
const plinth=(m:Mesher,x0:number,x1:number,h=.42,z=.05)=>m.slab(x0,0,-.10,x1,h,z,paint('terrazzo',0xb7b1a2,{r:.55,g:.6}),.012,1.2);
const pillar=(m:Mesher,x:number,p=conc)=>m.slab(x-.16,0,-.12,x+.16,2.76,.08,p,.02,1.2);
/** A folding grille pushed `k` of the way shut (0 … 1) across x0…x1. */
export function grille(m:Mesher,x0:number,x1:number,h:number,z:number,n:number,p:Paint){const w=(x1-x0)/n;for(let i=0;i<=n;i++){const x=x0+w*i;m.box(x-.009,.03,z-.012,x+.009,h,z+.012,p,'lrkf');if(i<n)for(let j=0;j<4;j++){const y=.12+j*(h-.2)/4,s=(h-.2)/4;m.bar([x,y,z+.012],[x+w,y+s,z+.012],.006,p,3);m.bar([x+w,y,z-.012],[x,y+s,z-.012],.006,p,3);}}m.box(x0,h-.02,z-.02,x1,h+.03,z+.02,p,'lrbtkf');m.box(x0,0,z-.018,x1,.03,z+.018,p,'tkf');}
const crate=(m:Mesher,x:number,y:number,z:number,ry:number,c:number,d:Dice,full=true)=>m.at(x,y,z,ry,()=>{const p=paint('plain',c,{r:.55,g:.6}),w=.21,D=.155,h=.24;m.box(-w,0,-D,w,.02,D,p,'b');for(const [a,b,f] of [[-w,-w+.012,'lrt'],[w-.012,w,'lrt']] as const)m.box(a,0,-D,b,h,D,p,f);for(const [a,b] of [[-D,-D+.012],[D-.012,D]] as const){m.box(-w,0,a,w,.09,b,p,'tkf');m.box(-w,.16,a,w,h,b,p,'btkf');for(let i=0;i<=4;i++)m.box(-w+i*(2*w-.02)/4,.09,a,-w+i*(2*w-.02)/4+.02,.16,b,p,'lrkf');}if(full)for(let i=0;i<4;i++)for(let j=0;j<3;j++)if(d.chance(.85))m.lathe(-.15+i*.10,.02,-.10+j*.10,[[.036,0],[.036,.17],[.014,.235],[.016,.27],[0,.27]],paint('plain',d.pick([0x3b5a34,0x5a3a22,0x9ab0a4]),{r:.12,g:.2}),7);});
export const stool=(m:Mesher,x:number,z:number,c:number,h=.44)=>{const p=paint('plain',c,{r:.5,g:.5});m.lathe(x,h-.035,z,[[0,-.004],[.155,-.004],[.16,.01],[.155,.034],[0,.038]],p,14);for(let i=0;i<4;i++){const a=.785+i*1.571;m.bar([x+Math.sin(a)*.10,h-.03,z+Math.cos(a)*.10],[x+Math.sin(a)*.17,0,z+Math.cos(a)*.17],.012,chrome,5);}};
export const pot=(m:Mesher,d:Dice,x:number,y:number,z:number,r:number,h:number,n:number,c=0x4c6238,clay=0x8b5a42)=>{m.lathe(x,y,z,[[0,0],[r*.72,0],[r,h],[r*.88,h],[r*.84,h*.85],[0,h*.85]],paint('plain',clay,{r:.85,g:.6}),12);leaves(m,d,x,y+h+r*.9,z,r*2.1,n,c,true);};

// ================================================================ 1 · the stairwell of 天龍大廈: the way back
function stairwell(m:Mesher){const w=4,cx=EXIT.z-2.5;
  front(m,'shopA',2.5,()=>{const d=random(1001),a=cx-1.0,b=cx+1.0,H=2.62,deep=4.2;
    m.panel(0,0,a-.12,3.62,0,mosaic);m.panel(b+.12,0,w,3.62,0,mosaic);m.panel(a-.12,H+.12,b+.12,3.62,0,mosaic);plinth(m,0,a-.13,.5);plinth(m,b+.13,w,.5);
    // the frame: grey stone, a number, a year
    for(const [x0,x1] of [[a-.14,a],[b,b+.14]] as const)m.slab(x0,0,-.10,x1,H,.09,paint('granite',0xb3aa9e,{r:.5,g:.55}),.018,1.25);m.slab(a-.14,H,-.10,b+.14,H+.26,.11,paint('granite',0xb3aa9e,{r:.5,g:.55}),.02,1.25);m.sign('plate20',cx-.17,H+.05,.113,{g:.3});
    // the hall behind the gate
    room(m,a,b,deep,H,{wall:paint('plaster',0xb9b29a,{g:.5}),dado:paint('plain',0x5e8272,{r:.4,g:.6}),floor:paint('terrazzo',0xa9a392,{r:.42,g:.6})});
    for(let i=0;i<11;i++)m.box(a+.02,.0,-1.75-i*.24,b-.55,(i+1)*.17,-1.75-(i-1)*.24-.24+.0,paint('terrazzo',shade(0x9a9484,1-i*.02),{r:.5,g:.7}),'trf');for(let i=0;i<9;i++)m.bar([b-.60,.17*(i+1),-1.66-i*.24],[b-.60,.17*(i+1)+.85,-1.66-i*.24],.010,iron,4);m.bar([b-.60,1.0,-1.6],[b-.60,1.0+.17*10,-1.6-2.4],.022,paint('wood',0x7a4c30,{r:.35,g:.3}),7);
    m.frame([a+.016,0,-.25],[0,0,-1],[1,0,0],()=>m.sign('boxes',.10,1.12,0,{g:.45}));m.frame([b-.016,0,-1.3],[0,0,1],[-1,0,0],()=>{m.sign('notice',.12,1.30,.002,{g:.4});m.sign('tour1',.62,1.18,.0,{scale:.62,g:.4});});
    bulbOn(m,cx-.05,H,-1.05,.36,0xffc27a,.36);m.sphere(cx-.3,H-.10,-3.6,.03,lamp(0xffb060,.5),6);
    m.at(a+.32,.02,-.62,.5,()=>{stool(m,0,0,0xa04a34);});m.box(b-.52,.02,-1.4,b-.08,.62,-.98,paint('paper',0xa88f66,{g:.6}),'lrtf');
    // 福 upside down, two scrolls, a bell board, a lamp under enamel
    m.sign('coupletL',a-.40,.95,.012,{g:.35});m.sign('coupletR',b+.20,.95,.012,{g:.35});m.box(b+.52,1.22,0,b+.74,1.62,.035,alu,'lrbtf');for(let i=0;i<8;i++)m.box(b+.56+(i%2)*.08,1.27+(i>>1)*.08,.035,b+.60+(i%2)*.08,1.31+(i>>1)*.08,.045,paint('plain',i===5?0xd8a03a:0x2c2b29,{r:.4}),'lrbtf');
    m.at(cx,3.12,.02,0,()=>{m.tube([[0,0,0],[0,.18,.11],[0,.22,.33],[0,.11,.46]],.015,iron,5);m.lathe(0,-.02,.46,[[.187,0],[.18,.013],[.066,.11],[.038,.143],[.033,.176]],paint('plain',0x3d5a50,{r:.4,g:.4}),14);m.lathe(0,-.018,.46,[[.033,.11],[.055,.099],[.17,.013],[.185,0]],paint('plain',0xd8d2c2,{r:.5,e:.12}),14);m.sphere(0,-.05,.46,.044,lamp(0xffc070,.30),8,1.25);});
    // the blade sign for the dentist next door, and pots on the plinth
    m.at(w-.42,0,.0,0,()=>{m.box(-.05,2.78,0,.05,2.84,.86,iron,'lrbt');m.box(-.05,4.12,0,.05,4.18,.86,iron,'lrbt');for(const s of [1,-1])m.frame([s*.065,2.86,s>0?.84:.20],[0,0,-s],[s,0,0],()=>m.sign('vdent',.04,0,0,{glow:.39,g:.3}));m.box(-.06,2.84,.18,.06,4.12,.86,frame,'kft');});
    pot(m,d,.36,.5,.02,.10,.18,12);pot(m,d,.12,0,.26,.13,.26,16,0x3f5a34);pot(m,d,3.70,0,.22,.12,.24,14,0x55683a,0x6b6a66);
    m.block(0,0,a-.02,.12,0,2.4);m.block(b+.02,0,w,.12,0,2.4);m.block(a-.2,-4.3,a+.02,.0,0,2.4);m.block(b-.02,-4.3,b+.2,0,0,2.4);m.block(a,-4.3,b,-1.5,0,2.4);m.block(0,.12,.28,.42,0,.7);m.block(3.55,.08,3.86,.36,0,.7);
  });
  // the gate itself is hung by the room: it moves
}
// ================================================================ 2 · 陳氏牙科
function dentist(m:Mesher){const w=4.5;front(m,'shopB',6.5,()=>{const d=random(1002);pillar(m,0,tile);pillar(m,w,tile);
  m.slab(.16,0,-.10,3.0,.78,.04,tile,.01,1.1);room(m,.16,w-.16,3.4,2.74,{wall:paint('plaster',0xc3d2c2,{g:.34}),dado:paint('square',0xb9d4c8,{r:.35,g:.5}),floor:paint('checker',0xa8b0a4,{r:.4,g:.6})});
  // the window: a lit box of teeth on a shelf, a lace curtain, dead flies
  for(const x of [.16,1.55,2.95])m.box(x,.78,-.05,x+.05,2.74,.02,frame,'lrkf');for(const y of [.78,2.18])m.box(.16,y,-.05,3.0,y+.05,.02,frame,'btkf');m.in('pane',()=>{m.panel(.21,.83,1.55,2.18,-.01,pane(3));m.panel(1.60,.83,2.95,2.18,-.01,pane(5));m.panel(.21,2.23,2.95,2.74,-.01,pane(6));});
  m.box(.21,.72,-.42,2.95,.80,-.05,tile,'tk');m.box(.55,.80,-.36,1.95,1.72,-.22,paint('plain',0xd8d4c4,{r:.5}),'lrtk');m.sign('teeth',.61,.84,-.214,{w:1.28,h:.84,glow:.42,g:.12});
  m.in('cloth',()=>m.sheet((u,v)=>[2.05+u*.9,1.05+v*1.2,-.10+.025*Math.sin(u*26)],22,1,paint('net',0xe4ddc8,{r:.95,g:.4}),{two:true,uv:(u,v)=>[u*1.4,v*1.0]}));for(let i=0;i<3;i++)m.lathe(2.2+i*.22,.80,-.3,[[0,0],[.05,0],[.055,.10],[.05,.13],[0,.13]],paint('plain',0xe8e2d2,{r:.3,g:.3}),10);
  // the door: frosted, and it says 內進
  m.box(3.0,0,-.06,3.07,2.74,.03,frame,'lrkf');m.box(4.18,0,-.06,4.34,2.74,.03,frame,'lrkf');m.box(3.07,2.12,-.06,4.18,2.20,.03,frame,'btkf');m.slab(3.10,.03,-.045,4.15,.72,-.005,frame,.01,1.2);m.box(3.10,.72,-.045,3.17,2.12,-.005,frame,'lrkf');m.box(4.08,.72,-.045,4.15,2.12,-.005,frame,'lrkf');m.box(3.17,.72,-.045,4.08,.80,-.005,frame,'tkf');m.box(3.17,2.03,-.045,4.08,2.12,-.005,frame,'bkf');
  m.panel(3.17,.80,4.08,2.03,-.022,paint('plain',0xb9ccbf,{r:.5,g:.3,e:.13}));m.sign('notice',3.32,1.32,-.018,{scale:.95,g:.35});m.in('pane',()=>m.panel(3.07,2.20,4.18,2.74,-.01,pane(4)));m.bar([3.25,.98,.02],[3.25,1.22,.02],.012,chrome,6);
  // inside: the chair under its cold lamp, a cabinet, a wash basin with a mirror
  m.at(1.5,.02,-1.9,.6,()=>{const p=paint('plain',0x6f8f86,{r:.4,g:.4});m.slab(-.24,.46,-.30,.24,.58,.34,p,.03,1.2);m.tilt(0,.56,-.30,.5,0,()=>m.slab(-.23,0,-.10,.23,.78,.02,p,.03,1.2));m.slab(-.14,.30,.40,.14,.36,.78,p,.02);m.cyl(0,0,0,.24,.05,chrome,16);m.cyl(0,.05,0,.06,.42,chrome,10);for(const s of [-.3,.3])m.slab(s-.03,.70,-.2,s+.03,.75,.2,wood,.01);m.tube([[.42,0,-.3],[.42,1.6,-.3],[.30,1.95,-.1],[.05,1.92,.15]],.02,chrome,6);m.lathe(.05,1.72,.15,[[.17,0],[.16,.03],[.06,.13],[0,.15]],paint('plain',0xd8d8d0,{r:.3}),14);m.sphere(.05,1.74,.15,.06,lamp(0xf0fbff,.62),8,.5);});
  m.slab(.3,.02,-3.35,1.5,1.7,-2.95,paint('plain',0xd9ddcf,{r:.45,g:.45}),.012,1.1);for(let i=0;i<4;i++)m.box(.36,.2+i*.38,-2.95,1.44,.22+i*.38,-2.94,alu,'btf');m.sign('mirror',2.2,1.15,-3.38,{w:.9,h:.75,g:.3});m.sign('calendar',3.4,1.3,-3.38,{g:.3});m.slab(2.3,.72,-3.38,3.0,.86,-2.95,tile,.02);
  tubeLight(m,1.4,2.74,-1.2,'x',0xe8fff4,.40);tubeLight(m,3.2,2.74,-2.2,'z',0xe8fff4,.34);clutter(m,d,3.3,4.2,.02,-3.3,-2.9,4,.5);
  fascia(m,w,'shopdent',{glow:.35,c:0x3c5a50});m.block(-.1,0,3.0,.10,0,2.6);m.block(3.0,-.05,4.6,.05,0,2.6);
  crate(m,.42,0,.22,.12,0x8a3a2a,d,false);pot(m,d,.44,.24,.22,.09,.16,12);m.block(.18,.05,.68,.40,0,.6);});}
// ================================================================ 3 · 永興五金, shut
function hardware(m:Mesher){const w=4.5;front(m,'shopC',11,()=>{const d=random(1003);pillar(m,w,wall);const p=paint('shutter',0x8b9a96,{r:.55,s:.3,g:.8});
  m.panel(.16,.10,2.55,2.74,-.03,p);m.panel(2.72,.10,w-.16,2.74,-.03,{...p,c:0x7f8a80});m.box(2.55,0,-.06,2.72,2.74,.04,frame,'lrf');for(const [a,b] of [[.16,2.55],[2.72,w-.16]] as const){m.slab(a,.0,-.05,b,.12,.02,alu,.01);m.box((a+b)/2-.06,.04,.02,(a+b)/2+.06,.10,.045,iron);}for(const x of [.16,2.50,2.72,w-.21])m.box(x,.1,-.03,x+.05,2.74,.02,alu,'lrf');
  m.sign('spray1',.38,1.55,-.020,{g:.4});m.sign('spray2',3.0,.60,-.020,{g:.4});m.sign('spray1',.5,.45,-.018,{scale:.7,g:.4,tint:0xc8b0b0});m.sign('ad2',2.95,1.62,-.018,{g:.5});m.sign('ad4',3.62,1.72,-.018,{g:.5});m.sign('lost',1.85,.95,-.018,{g:.5});
  // what he leaves outside, chained: gas bottles, a ladder, a roll of net
  for(const [x,z,c] of [[.45,.26,0x7a8f8a],[.82,.24,0x9a4a34],[1.18,.27,0x7a8f8a]] as const){m.lathe(x,0,z,[[0,0],[.15,0],[.17,.03],[.17,.50],[.13,.60],[.05,.63],[.05,.68],[0,.68]],paint('plain',c,{r:.5,g:.7}),14);m.lathe(x,.62,z,[[.10,0],[.10,.10],[.085,.10]],paint('plain',shade(c,.8),{r:.5}),10);}m.tube(Mesher.sag([.28,.45,.44],[1.38,.45,.44],.05,8),.012,chrome,5);
  m.frame([3.0,0,.36],[1,0,0],[0,.20,.98],()=>{for(const x of [0,.38])m.box(x,0,0,x+.035,2.35,.02,wood,'lrtkf');for(let i=0;i<7;i++)m.box(.03,.25+i*.31,.0,.39,.29+i*.31,.02,wood,'btkf');});m.tube([[3.8,.10,.22],[3.8,1.05,.16]],.10,paint('net',0x6c7f78,{r:.9}),10);
  fascia(m,w,'shophard',{glow:.00,c:0x5a4636});m.block(0,0,1.45,.45,0,1.2);m.block(1.45,-.1,w,.06,0,2.6);m.block(2.95,0,3.95,.34,0,1.6);m.stamp('bulb',.32,3.2,.1,{});void d;});}
// ================================================================ 4 · 榮記士多: the only one still open, and nobody in it
function store(m:Mesher){const w=4.5;front(m,'shopD',15.5,()=>{const d=random(1004);pillar(m,w,tile);
  room(m,.16,w-.16,3.2,2.74,{wall:paint('plaster',0xc4ad86,{g:.42}),floor:paint('checker',0xa89a80,{r:.5,g:.7}),top:paint('board',0x9a8866,{g:.7})});
  // shelves against the back, from floor to ceiling, twice over
  m.sign('goods',.35,1.10,-3.18,{w:2.45,h:1.55,g:.25});m.sign('goods',2.35,.98,-3.176,{w:1.85,h:1.30,g:.25,crop:[.1,.1,.9,.95]});for(let i=0;i<5;i++)m.box(.3,.40+i*.48,-3.18,w-.3,.43+i*.48,-2.92,wood,'btf');for(const x of [.3,1.6,2.9,4.15])m.box(x,.02,-3.18,x+.04,2.6,-2.9,wood,'lrf');for(let j=0;j<4;j++)clutter(m,d,.36,w-.36,.43+j*.48,-3.12,-2.94,15,.30);
  // the counter: glass jars of sweets, scales, a telephone
  m.slab(.5,.02,-1.25,3.3,.86,-.62,paint('ply',0x9a7448,{r:.6,g:.6}),.012,1.2);m.slab(.44,.86,-1.30,3.36,.91,-.56,paint('plain',0xb9a688,{r:.3,g:.4}),.012,1.2);for(let i=0;i<9;i++){const x=.66+i*.20;m.lathe(x,.91,-.76,[[0,0],[.075,0],[.08,.02],[.08,.17],[0,.17]],paint('plain',d.pick([0xc0402c,0xd89a2c,0x6a9a4a,0xb8a080,0xc86a8a]),{r:.5,g:.2}),9);m.in('pane',()=>m.lathe(x,.91,-.76,[[.083,0],[.085,.22],[.06,.25]],pane(i),9));m.lathe(x,1.155,-.76,[[.07,0],[.07,.03],[0,.035]],paint('plain',0xa03a2a,{r:.4}),9);}
  m.at(2.865,.91,-.90,-.16,()=>telephone(m));m.lathe(3.10,.91,-.80,[[0,0],[.040,0],[.041,.052],[.038,.052],[.037,.012],[0,.012]],steel,16);for(let i=0;i<4;i++)m.lathe(3.10+[.012,-.014,.004,-.006][i],.921+i*.0022,-.80+[.006,.004,-.015,.012][i],[[.011,0],[.011,.0018],[0,.0018]],paint('plain',0xb59248,{r:.3,s:.8,g:.4}),10);
  // an ice chest, a fridge that hums, crates to the height of a man
  m.slab(3.42,.02,-.95,4.22,.88,-.10,paint('plain',0xb63c30,{r:.35,g:.5}),.03,1.2);m.slab(3.42,.88,-.95,4.22,.96,-.10,paint('plain',0xd9d4c4,{r:.3,g:.4}),.02,1.1);m.sign('goods',3.50,.30,-.095,{w:.64,h:.42,crop:[.0,.5,.4,.95],g:.3});
  m.slab(3.44,.02,-2.6,4.24,1.95,-1.9,paint('plain',0xc9cfc6,{r:.35,g:.5}),.02,1.1);m.box(3.50,.25,-1.90,4.18,1.70,-1.888,paint('plain',0xe6fbff,{r:.3,e:.30}),'f');for(let j=0;j<4;j++)for(let i=0;i<7;i++)m.lathe(3.56+i*.093,.28+j*.36,-1.85,[[.032,0],[.032,.14],[.012,.20],[.012,.235],[0,.235]],paint('plain',d.pick([0x3b6a34,0xc8742c,0x6a3a22,0xd8d8d0]),{r:.15,g:.2}),7);m.in('pane',()=>m.panel(3.48,.22,4.20,1.74,-1.80,pane(6)));m.box(3.44,.02,-1.82,3.49,1.9,-1.78,alu,'lrf');m.box(4.19,.02,-1.82,4.24,1.9,-1.78,alu,'lrf');
  bulbOn(m,1.2,2.74,-.55,.42,0xffbe70,.70);bulbOn(m,2.6,2.74,-.60,.48,0xffbe70,.70);tubeLight(m,2.3,2.74,-2.2,'x',0xfff0d0,.40);
  // hanging things: strings of sachets, bunting, toy balls in a net
  for(let k=0;k<5;k++){const x=.45+k*.78;for(let i=0;i<7;i++)m.in('cloth',()=>m.quad([x-.05,2.52-i*.12,-.20],[x+.05,2.52-i*.12,-.20],[x+.05,2.63-i*.12,-.20],[x-.05,2.63-i*.12,-.20],paint('plain',d.pick([0xd0a030,0xb03a2a,0x3a7a5a,0x3a5a9a,0xd8d0b8]),{r:.35,s:.3,g:.2}),{sway:[.25,.25,.2,.2]}));}for(let i=0;i<8;i++)m.sphere(3.9+d.in(-.12,.12),2.16+d.in(-.26,.2),-.30+d.in(-.1,.1),.085,paint('plain',d.pick([0xc03a30,0xd8b030,0x3a78a8,0xe0dcd0]),{r:.35,g:.2}),8);
  // out in front, under the awning: crates, a stool, a board on trestles with fruit
  for(const [x,y,z,a,c] of [[.36,0,.28,.05,0x3a6a9a],[.36,.25,.28,-.06,0x3a6a9a],[.36,.50,.28,.10,0xb03a2a],[.36,.75,.28,0,0x3a6a9a],[.82,0,.26,-.08,0xb03a2a],[.82,.25,.27,.05,0xc89a30]] as const)crate(m,x,y,z,a,c,d,y>.2);
  m.slab(1.35,.46,.10,2.65,.50,.62,paint('ply',0x8f6e48,{r:.8,g:.6}),.008,1.2);for(const x of [1.45,2.5])for(const z of [.16,.56])m.beam([x,0,z],[x,.46,z],.05,.05,wood);for(let i=0;i<26;i++){const a=i%13,b=i>=13?1:0;m.sphere(1.45+a*.092+d.in(-.01,.01),.545+b*.05,.20+(i%3)*.12+b*.05,.047,paint('plain',i%13<6?0xd8862c:0xb8c04a,{r:.55,g:.25}),7);}m.sign('fares',1.6,.0,.63,{w:.42,h:.44,g:.4,crop:[0,.3,1,.9]});
  stool(m,3.05,.42,0x2f6f9a);m.tin([-.05,2.62,1.10],[1,0,0],[0,.13,-.99],w+.1,1.15,{...tin,c:0x9a5a44,g:.7},22,.02);for(const x of [.05,2.25,w-.05])m.bar([x,2.30,.02],[x,2.60,1.05],.014,iron,4);for(let i=0;i<30;i++)m.in('cloth',()=>m.quad([i*.15,2.44,1.10],[i*.15+.14,2.44,1.10],[i*.15+.15,2.62,1.10],[i*.15,2.62,1.10],paint('tarp',i%2?0xa83a30:0xd8d0bc,{r:.9,g:.5}),{sway:[.3,.3,0,0]}));
  fascia(m,w,'shopstore',{glow:.32,c:0x6a2c22,y:2.86});m.block(0,0,1.08,.46,0,1.4);m.block(1.3,0,2.7,.68,0,.9);m.block(2.85,.22,3.25,.62,0,.5);m.block(0,-3.3,w,-.02,0,2.7);});}
// ================================================================ 5 · a wall nobody owns
function blank(m:Mesher){const w=4;front(m,'shopE',20,()=>{const d=random(1005);m.panel(0,0,w,3.66,0,paint('brick',0xc2b09c,{r:.92,g:.9}));m.panel(.0,0,w,1.25,.014,paint('plaster',0x6f8a80,{r:.8,g:.9}));m.box(0,3.0,0,w,3.12,.10,conc,'lrbtf');
  // electricity for sixty flats, by sixty hands
  for(let j=0;j<3;j++)for(let i=0;i<7;i++){const x=.28+i*.235,y=1.45+j*.36;m.slab(x,y,.015,x+.18,y+.27,.115,paint('plain',d.pick([0x55595a,0x6a6a64,0x7a7060]),{r:.5,g:.6}),.012,1.2);m.box(x+.03,y+.12,.115,x+.15,y+.22,.119,paint('plain',0xcfd2c4,{r:.15,g:.2}),'f');m.sphere(x+.05,y+.06,.118,.008,lamp(i*j%5===1?0xff5a30:0x9aff8a,.34),5);}
  for(let i=0;i<9;i++){const x=.33+i*.19;m.tube([[x,1.44,.06],[x+d.in(-.04,.04),1.0,.06],[x+d.in(-.2,.2),.55,.07],[x+d.in(-.3,.3),.05,.07]],.011,d.chance(.5)?iron:pvc,4);m.tube([[x,2.5,.06],[x+d.in(-.05,.05),2.9,.07],[x+d.in(-.2,.2),3.6,.07]],.011,iron,4);}
  m.sign('danger',1.98,1.72,.02,{g:.4});m.sign('tour1',2.42,1.36,.018,{g:.55});m.sign('ad1',3.12,1.58,.018,{g:.6});m.sign('lost',3.12,.86,.020,{g:.5});m.sign('ad3',2.46,.56,.022,{g:.6});m.sign('ad4',3.64,1.34,.018,{g:.6,crop:[0,0,.75,1]});
  // the earth god at the foot of the wall, with his two red bulbs
  m.at(.98,0,.02,0,()=>{const red=paint('wood',0x8f2f22,{r:.45,g:.4});m.slab(-.30,0,0,.30,.10,.30,red,.01,1.3);m.box(-.28,.10,0,-.24,.66,.26,red,'lrf');m.box(.24,.10,0,.28,.66,.26,red,'lrf');m.sign('shrine',-.23,.12,.02,{w:.46,h:.54,g:.2});m.tin([-.36,.62,.34],[1,0,0],[0,.35,-.94],.72,.36,{...red,c:0xa33a28},6);for(const s of [-.17,.17]){m.lathe(s,.10,.20,[[.018,0],[.012,.10],[.02,.12]],paint('plain',0xb89040,{r:.3,s:.8}),7);m.sphere(s,.25,.20,.026,lamp(0xff3a22,.56),7,1.3);}m.lathe(0,.10,.21,[[0,0],[.05,0],[.06,.06],[.05,.07],[0,.055]],paint('plain',0xb89040,{r:.3,s:.8}),10);for(let i=0;i<3;i++){m.bar([-.02+i*.02,.16,.21],[-.03+i*.03,.33,.215],.0022,wood,3);m.sphere(-.03+i*.03,.333,.215,.004,lamp(0xff6a20,.45),4);}for(let i=0;i<3;i++)m.sphere(-.03+i*.035,.13,.275,.024,paint('plain',0xd8862c,{r:.5}),6);});
  // a bicycle that has not moved for years, a tap that has
  bicycle(m,2.6,.30,d);m.tube([[3.86,0,.06],[3.86,.72,.06],[3.86,.72,.14]],.014,chrome,6);m.lathe(3.78,0,.24,[[0,0],[.12,0],[.16,.26],[.15,.26],[.11,.02],[0,.02]],paint('plain',0x3f7a9a,{r:.4,g:.4}),14);m.lathe(3.78,.17,.24,[[0,0],[.14,0]],paint('plain',0x0a1012,{r:.05,g:0}),14);
  m.block(.60,0,1.36,.36,0,.7);m.block(1.7,.05,3.5,.56,0,1.0);m.block(3.6,0,4.0,.44,0,.5);m.stamp('bulb',2.95,2.72,.02,{});});}
/** Black paint, rod brakes, one flat tyre. Leans on the wall; wheels along x. */
function bicycle(m:Mesher,x:number,z:number,d:Dice){const b=paint('plain',0x22262a,{r:.4,s:.3,g:.6}),r=.33;m.at(x,0,z,0,()=>m.tilt(0,0,0,-.10,0,()=>{for(const [a,k] of [[-.55,1],[.55,.96]] as const){const c=(R:number,t:number,p:Paint)=>m.tube(Array.from({length:21},(_,i):V3=>{const q=i/20*6.2832;return [a+Math.cos(q)*R,r*k+Math.sin(q)*R,0];}),t,p,5);c(r-.018,.018,paint('plain',0x17161a,{r:.9}));c(r-.045,.008,chrome);for(let i=0;i<14;i++){const q=i*.4488;m.bar([a,r*k,0],[a+Math.cos(q)*(r-.05),r*k+Math.sin(q)*(r-.05),0],.0018,chrome,3);}m.tube(Array.from({length:9},(_,i):V3=>{const q=.5+i/8*2.2;return [a+Math.cos(q)*(r+.03),r*k+Math.sin(q)*(r+.03),0];}),.016,b,4);}
  const P:Record<string,V3>={r:[-.55,r,0],f:[.55,r*.96,0],c:[-.08,.30,0],s:[-.24,.82,0],h:[.36,.86,0],k:[.40,.74,0]};for(const [p,q] of ['rc','rs','cs','sh','ck','kf'].map(s=>[P[s[0]],P[s[1]]]))m.bar(p,q,.014,b,6);m.bar(P.k,[.33,1.0,0],.013,b,6);m.tube([[.33,1.0,-.26],[.30,1.02,-.20],[.35,1.02,0],[.30,1.02,.20],[.20,1.0,.26]],.011,chrome,6);m.slab(-.38,.86,-.09,-.10,.91,.09,paint('plain',0x3a2418,{r:.5}),.02);m.box(-.84,.70,-.09,-.42,.715,.09,iron);m.lathe(-.08,.30,.03,[[0,-.01],[.09,-.01],[.09,.01],[0,.01]],chrome,12);m.box(.42,.78,-.16,.72,.98,.16,paint('net',0x6a5a40,{r:.9}),'lrbkf');}));void d;}
// ================================================================ 6 · 阿芳理髮
function barber(m:Mesher){const w=5;front(m,'shopF',24,()=>{const d=random(1006);pillar(m,0,tile);pillar(m,w,tile);
  room(m,.16,w-.16,3.2,2.74,{wall:paint('plaster',0xc9b5b0,{g:.34}),dado:paint('square',0x9fc6c0,{r:.35,g:.5}),floor:paint('mosaic',0xc8c4b4,{r:.45,g:.6})});
  m.slab(.16,0,-.10,3.55,.62,.04,paint('square',0xe0b8b0,{r:.35,g:.5}),.01,1.1);for(const x of [.16,1.85,3.50])m.box(x,.62,-.05,x+.05,2.74,.02,alu,'lrkf');for(const y of [.62,2.70])m.box(.16,y,-.05,3.55,y+.05,.02,alu,'btkf');m.in('pane',()=>{m.panel(.21,.67,1.85,2.70,-.01,pane(2));m.panel(1.90,.67,3.50,2.70,-.01,pane(7));});
  // open doorway with strips of plastic
  m.box(4.74,0,-.06,4.84,2.74,.03,alu,'lrkf');m.in('cloth',()=>{for(let i=0;i<13;i++){const x=3.60+i*.088;m.quad([x,.12,-.02],[x+.078,.12,-.02],[x+.078,2.68,-.02],[x,2.68,-.02],paint('plain',[0xd86a5a,0xe0d8c0,0x5a9aa0][i%3],{r:.25,s:.45,g:.3}),{sway:[.5,.5,.0,.0]});}});m.box(3.55,2.66,-.05,4.74,2.74,.02,alu,'btkf');
  // two chairs before two mirrors, a hood drier like a helmet on a stalk
  for(const x of [1.15,2.65]){m.sign('mirror',x-.62,1.08,-3.18,{w:1.24,h:1.05,g:.15});m.box(x-.66,1.04,-3.19,x+.66,1.08,-3.10,alu,'lrbtf');m.slab(x-.62,.80,-3.18,x+.62,.86,-2.88,paint('plain',0xd8d0c0,{r:.3}),.01);for(let i=0;i<6;i++)m.lathe(x-.48+i*.18,.86,-3.02,[[0,0],[.028,0],[.03,.11],[.012,.15],[0,.16]],paint('plain',d.pick([0x4a8a7a,0xd8c8a0,0xb84a4a,0x3a4a7a]),{r:.2,g:.2}),7);
    m.at(x,.02,-2.25,Math.PI+d.in(-.3,.3),()=>{const p=paint('plain',0x8a2f2c,{r:.32,g:.35});m.cyl(0,0,0,.26,.05,chrome,18);m.cyl(0,.05,0,.05,.38,chrome,10);m.slab(-.26,.44,-.26,.26,.57,.26,p,.035,1.2);m.tilt(0,.56,-.24,.18,0,()=>m.slab(-.25,0,-.10,.25,.66,.0,p,.035,1.2));for(const s of [-.31,.31]){m.slab(s-.035,.72,-.24,s+.035,.78,.20,p,.02,1.2);m.bar([s,.48,.14],[s,.72,.14],.014,chrome,5);}m.box(-.16,.16,.36,.16,.18,.50,chrome);m.bar([0,.3,.2],[0,.17,.42],.02,chrome,5);});}
  m.tube([[3.55,.02,-2.6],[3.55,1.5,-2.6],[3.40,1.62,-2.45]],.02,chrome,6);m.sphere(3.32,1.52,-2.35,.20,paint('plain',0xb8d0cc,{r:.25,g:.3}),12);
  m.sign('calendar',3.75,1.35,-3.18,{g:.3});m.sign('hallclock',3.72,2.0,-3.17,{scale:.62,g:.2});tubeLight(m,1.9,2.74,-1.0,'x',0xfff2ee,.44);tubeLight(m,1.9,2.74,-2.6,'x',0xfff2ee,.44);
  // the pole: three colours under glass. The room turns it
  m.at(w-.30,0,.12,0,()=>{m.lathe(0,1.28,.12,[[.0,0],[.075,.01],[.09,.05],[.09,.09],[.07,.11]],chrome,14);m.lathe(0,2.02,.12,[[.07,0],[.09,.02],[.09,.06],[.05,.13],[0,.16]],chrome,14);m.box(-.03,1.42,-.12,.03,1.47,.10,chrome);m.box(-.03,1.92,-.12,.03,1.97,.10,chrome);m.in('pane',()=>m.lathe(0,1.38,.12,[[.082,0],[.082,.66]],pane(2),14));});
  // a line of towels, a bench, plants in lard tins
  m.bar([.3,2.30,.55],[3.4,2.34,.55],.012,iron,4);for(const x of [.3,3.4])m.bar([x,2.42,.0],[x,2.30,.6],.012,iron,4);let x=.42;for(let i=0;i<8;i++){const q=d.in(.26,.36);garment(m,d,x+q/2,2.31,.55,q,d.in(.45,.62),'sheet',d.pick([0xc8a0a0,0xb8c8c0,0xd0c8b0,0x9ab0b8]),.8);x+=q+.05;}
  m.slab(.45,.40,.14,2.0,.44,.46,wood,.01,1.2);for(const q of [.55,1.88])m.slab(q,0,.18,q+.05,.40,.42,wood,.006);pot(m,d,2.35,0,.24,.13,.24,20,0x4a6a3c,0x9a9a90);pot(m,d,2.75,0,.26,.12,.22,16,0x5a7038,0xa04a34);
  fascia(m,w,'shopbarber',{glow:.35,c:0x8a4a4a});m.block(-.1,0,3.55,.10,0,2.6);m.block(3.55,-.1,w+.1,.04,0,2.6);m.block(.42,.1,2.05,.50,0,.6);m.block(2.2,.08,2.92,.44,0,.6);m.block(w-.42,0,w-.16,.36,0,2.2);});}
// ================================================================ 7 · 順風無線電
function radio(m:Mesher){const w=4;front(m,'shopG',29,()=>{const d=random(1007);pillar(m,w,conc);
  room(m,.12,w-.16,2.8,2.74,{wall:paint('plaster',0x7c8a90,{g:.7}),floor:paint('concrete',0x7a7468,{r:.6,g:.8}),top:paint('board',0x6a6458,{g:.8})});m.sign('radios',.45,.95,-2.78,{w:2.4,h:1.52,g:.25});for(let i=0;i<4;i++)m.box(.3,.32+i*.52,-2.78,3.2,.35+i*.52,-2.40,steel,'btf');
  // a wall of sets: most are only curved glass, one is on
  for(let j=0;j<3;j++)for(let i=0;i<4;i++){const x=.42+i*.70,y=.35+j*.52+.0,W=d.in(.50,.62),h=d.in(.38,.46),c=d.pick([0x4a3626,0x2c2c2e,0x6a4a30,0x7a7870]);m.slab(x,y,-2.36,x+W,y+h,-2.02,paint(c===0x4a3626||c===0x6a4a30?'wood':'plain',c,{r:.45,g:.45}),.014,1.2);const on=i===2&&j===1;if(!on)m.sheet((u,v)=>[x+.03+(W-.16)*u,y+.04+(h-.08)*v,-2.018+.028*Math.sin(u*3.14)*Math.sin(v*3.14)],5,4,paint('plain',0x1c2622,{r:.10,g:.15}));m.box(x+W-.10,y+.06,-2.02,x+W-.03,y+h-.06,-2.012,paint('plain',0x8a867a,{r:.4}),'f');}
  // the bench in front, a lamp on a spring arm, a set with its back off
  m.slab(.4,.70,-1.5,2.7,.75,-.9,paint('ply',0x8a6a44,{r:.7,g:.7}),.01,1.2);for(const x of [.46,2.6])for(const z of [-1.45,-.95])m.beam([x,.02,z],[x,.70,z],.05,.05,wood);m.slab(1.25,.75,-1.42,1.8,1.12,-1.05,paint('wood',0x5a3c28,{r:.5,g:.4}),.012);clutter(m,d,.45,1.2,.75,-1.4,-1.0,6,.18);clutter(m,d,1.9,2.6,.75,-1.4,-1.0,5,.2);m.tube([[.8,.75,-1.3],[.72,1.15,-1.36],[1.1,1.45,-1.22]],.010,iron,5);m.lathe(1.12,1.32,-1.2,[[.09,0],[.085,.01],[.03,.10],[.02,.13]],paint('plain',0x7a2a20,{r:.4}),12);m.sphere(1.12,1.335,-1.2,.03,lamp(0xffd08a,.66),7);
  tubeLight(m,2.7,2.74,-1.6,'z',0xd8ecff,.30);
  grille(m,.14,2.35,2.70,-.04,9,paint('steel',0x6a7a78,{r:.5,s:.4,g:.6}));for(let i=0;i<9;i++)m.box(3.42+i*.035,.03,-.055,3.434+i*.035,2.70,-.025,steel,'lrkf');m.box(.14,2.70,-.08,w-.16,2.76,.02,steel,'btkf');
  fascia(m,w,'shopradio',{glow:.31,c:0x2c3a5a});m.block(-.1,-.1,2.4,.04,0,2.6);m.block(2.4,-.62,w,-.5,0,2.6);m.block(3.38,-.5,w,.05,0,2.6);
  // loudspeakers out on the flags, a sack truck
  m.slab(.18,0,.10,.62,.86,.44,paint('wood',0x3c2c22,{r:.6,g:.5}),.014,1.25);for(const [y,r] of [[.26,.15],[.60,.10]] as const){m.sheet((u,v)=>[.40+Math.sin(u*6.2832)*r*v,y+Math.cos(u*6.2832)*r*v,.445-.04*(1-v)],14,2,paint('plain',0x18181a,{r:.8}));}m.block(.14,.06,.66,.48,0,.95);});}
// ================================================================ 8 · 麵檔: the stock never goes off the boil
function noodles(m:Mesher){const w=5;front(m,'shopH',33,()=>{const d=random(1008);pillar(m,w,conc);
  room(m,.16,w-.16,3.4,2.74,{wall:paint('square',0xd8ceb4,{r:.4,g:.8}),floor:paint('pebble',0x8a7a68,{r:.5,g:.8}),top:paint('board',0x6f5f48,{g:.9})});
  // the counter, tin on top, tiles in front, and the pots let into it
  m.slab(.3,.02,-1.05,3.5,.84,-.40,paint('square',0xc6d8c8,{r:.35,g:.65}),.01,1.1);m.slab(.24,.84,-1.12,3.56,.89,-.32,paint('steel',0xb9b4aa,{r:.32,s:.6,g:.5}),.012,1.15);
  for(const [x,r,h] of [[.78,.24,.20],[1.42,.26,.24],[2.05,.20,.16]] as const){m.lathe(x,.89,-.76,[[r*.96,0],[r,.02],[r,h],[r*1.07,h+.015],[r*.97,h+.01],[r*.95,h-.05]],paint('plain',0xb4b0a6,{r:.3,s:.75,g:.45}),36);m.lathe(x,.89+h-.05,-.76,[[0,0],[r*.95,0]],paint('plain',0x6a4a24,{r:.08,g:.1}),36);for(const q of [-1,1])m.tube([[x+q*r*.97,.89+h*.62,-.80],[x+q*(r+.045),.89+h*.66,-.79],[x+q*(r+.045),.89+h*.66,-.73],[x+q*r*.97,.89+h*.62,-.72]],.009,iron,6);}m.lathe(1.42,1.13,-.76,[[.27,0],[.20,.06],[.05,.11],[.02,.14],[0,.15]],paint('wood',0xa08050,{r:.7}),16);
  for(let i=0;i<4;i++)for(let j=0;j<5;j++)m.lathe(2.55+i*.17,.89+j*.045,-.86,[[.035,0],[.075,.05],[.07,.05]],paint('plain',0xd8dcd6,{r:.2,g:.25}),10);for(const x of [2.5,2.95,3.3]){m.lathe(x,.89,-.48,[[0,0],[.035,0],[.035,.09],[.02,.12],[.02,.15],[0,.15]],paint('plain',d.pick([0x8a2a1c,0x3a2a1c,0xb8862c]),{r:.2,g:.2}),8);}m.cyl(3.4,.89,-.55,.045,.10,paint('plain',0xb8b4a8,{r:.4,s:.5}),8);for(let i=0;i<12;i++)m.bar([3.4+d.in(-.03,.03),.95,-.55+d.in(-.03,.03)],[3.4+d.in(-.07,.07),1.14,-.55+d.in(-.07,.07)],.004,wood,3);
  // the stove at the back, a hood black with forty years of it, a cleaver, a duck
  m.slab(.4,.02,-3.3,2.9,.80,-2.7,paint('brick',0xa8988a,{r:.9,g:1}),.01);m.box(.4,1.75,-3.38,2.9,2.05,-2.6,paint('steel',0x6a5a4a,{r:.6,s:.3,g:1}),'lrbtf');m.sphere(1.0,.79,-3.0,.05,lamp(0x5a9aff,.36),7,.5);m.lathe(1.0,.86,-3.0,[[.05,0],[.24,.10],[.30,.16]],paint('plain',0x2a2624,{r:.5,s:.4}),14);m.sign('menu',3.35,1.35,-3.38,{g:.4});m.sign('fu',2.95,1.85,-3.38,{g:.3,scale:.7});
  m.slab(3.6,.02,-2.4,4.6,.74,-1.5,wood,.01);m.slab(3.55,.74,-2.45,4.65,.78,-1.45,paint('plain',0xb84a34,{r:.35,g:.5}),.01);
  // lights: two hot bulbs in paper shades, red lanterns outside
  for(const [x,z] of [[1.1,-.35],[2.6,-.35]] as const){bulbOn(m,x,2.74,z,.62,0xffb45c,.74);m.lathe(x,1.98,z,[[.20,0],[.06,.12],[.03,.13]],paint('paper',0xd89a5a,{r:.9,e:.25}),14);}tubeLight(m,3.6,2.74,-2.4,'x',0xfff0d0,.36);
  for(const x of [.42,4.55]){m.bar([x,2.86,.62],[x,2.68,.62],.004,iron,3);m.sheet((u,v)=>{const a=u*6.2832,e=(v-.5)*2.7,r=.17*Math.cos(e)+.03+.006*Math.sin(u*75);return [x+Math.sin(a)*r,2.46+Math.sin(e)*.17,.62+Math.cos(a)*r];},40,18,paint('cloth',0xc83224,{r:.8,g:.2,e:.42}));m.lathe(x,2.60,.62,[[.055,0],[.055,.045],[0,.045]],paint('plain',0xb89040,{r:.4,s:.6}),10);m.lathe(x,2.27,.62,[[0,0],[.05,0],[.05,.03]],paint('plain',0xb89040,{r:.4,s:.6}),10);m.in('cloth',()=>m.quad([x-.02,2.05,.62],[x+.02,2.05,.62],[x+.02,2.28,.62],[x-.02,2.28,.62],paint('cloth',0xc89030,{r:.8}),{sway:[.4,.4,.0,.0]}));}
  // four stools and a drop-leaf table outside, a rag, a newspaper from a year that got lost
  for(const [x,z,c] of [[.75,.28,0xa03a2a],[1.4,.32,0x2f6f9a],[2.05,.28,0xa03a2a],[2.7,.30,0xa03a2a]] as const)stool(m,x,z-.02,c);m.at(3.85,0,.40,.08,()=>{m.slab(-.38,.70,-.30,.38,.73,.30,paint('plain',0xc8b890,{r:.35,g:.5}),.01,1.2);for(const s of [-.3,.3])for(const q of [-.22,.22])m.bar([s,0,q],[s*.7,.70,q],.014,chrome,5);m.lathe(-.12,.73,.05,[[.04,0],[.09,.06],[.085,.06]],paint('plain',0xd8dcd6,{r:.2}),12);m.bar([-.02,.74,.14],[.20,.74,.02],.004,wood,3);});stool(m,4.5,.46,0x2f6f9a);
  m.tin([-.1,2.98,1.32],[1,0,0],[0,.10,-.995],w+.2,1.35,{...tin,c:0x7a6a5a,g:.8},24,.03);for(const x of [.0,2.5,w])m.bar([x,2.50,.02],[x,2.96,1.26],.014,iron,4);
  fascia(m,w,'shopnoodle',{glow:.34,c:0x7a2a1c,y:3.12});m.block(0,-1.2,3.6,-.36,0,2.6);m.block(3.6,-.45,w,-.35,0,2.6);m.block(.5,.05,2.95,.50,0,.5);m.block(3.4,.05,4.72,.72,0,.8);});}
// ================================================================ 9 · opposite the rear platform, and the end
function end(m:Mesher){front(m,'shopI',38,()=>{const d=random(1009),w=8;m.panel(0,0,w,3.7,0,paint('plaster',0x8f8a7c,{r:.92,g:.9}));m.panel(0,0,w,1.2,.014,paint('plain',0x54786c,{r:.5,g:.8}));m.box(0,1.2,0,w,1.235,.03,paint('plain',0x3a5a50,{r:.5,g:.6}),'btf');m.box(0,2.95,0,w,3.06,.14,conc,'lrbtf');
  m.at(1.55,0,.02,0,()=>{m.box(-.72,2.18,0,.72,2.60,.09,frame,'lrbtf');m.sign('boardrear',-.65,2.22,.094,{glow:.42,g:.2});});
  // a bench for two people waiting for different things
  m.slab(.55,.42,.10,2.6,.46,.48,paint('wood',0x7a5a40,{r:.5,g:.5}),.012,1.3);for(const x of [.7,1.55,2.4])m.slab(x-.03,0,.12,x+.03,.42,.46,iron,.005);for(let i=0;i<3;i++)m.slab(.55,.58+i*.13,.05,2.6,.67+i*.13,.08,paint('wood',0x7a5a40,{r:.5,g:.5}),.008,1.3);
  m.sign('timetable',3.05,1.32,.03,{scale:.8,g:.4});m.box(3.0,1.27,0,4.40,1.32,.05,wood,'lrbtf');m.box(3.0,2.22,0,4.40,2.27,.05,wood,'lrbtf');m.sign('ad2',4.62,1.36,.018,{g:.6});m.sign('ad3',5.2,1.42,.018,{g:.6});m.sign('no12',2.62,1.55,.018,{scale:.6,g:.4});
  // a shuttered kiosk with one crack of light
  m.panel(5.95,.10,7.55,2.42,.03,paint('shutter',0x7d8a86,{r:.55,s:.3,g:.9}));m.box(5.88,0,0,5.95,2.5,.07,frame,'lrf');m.box(7.55,0,0,7.62,2.5,.07,frame,'lrf');m.box(5.88,2.42,0,7.62,2.62,.12,frame,'lrbtf');m.box(5.98,.045,.0,7.52,.10,.02,lamp(0xffcf80,.20),'f');m.sign('spray2',6.15,.9,.036,{g:.5});
  m.at(3.72,2.68,.03,0,()=>m.stamp('tube',0,0,0,{}));m.stamp('bulb',.32,2.72,.02,{});m.stamp('bulb',6.75,2.80,.05,{});clutter(m,d,4.7,5.7,.0,.06,.46,7,.55);pot(m,d,2.84,0,.26,.13,.25,18);m.block(.5,.02,2.65,.56,0,.95);m.block(2.68,.1,3.0,.44,0,.6);m.block(4.65,0,5.75,.5,0,.8);m.block(0,-.2,w,.04,0,3);});
  // the end wall: the walkway used to go on
  m.place('shopI',0,()=>{m.at(-.35,0,WALK.start,Math.PI,()=>{const w=3.4;const q=paint('brick',0xb8a490,{r:.92,g:.95});/* a door in it, one leaf of which has been open since the bridge was built */m.box(-w,0,-.35,-2.93,3.7,0,q,'lrtf');m.box(-.77,0,-.35,0,3.7,0,q,'lrtf');m.box(-2.93,2.55,-.35,-.77,3.7,0,q,'btf');});m.at(WALK.wide,0,WALK.start,Math.PI,()=>{const g=paint('steel',0x5f7268,{r:.6,s:.3,g:.8});/* x runs west here: the closed leaf is the one towards the water */const leaf=()=>{m.box(0,0,.0,1.07,2.53,.05,g,'lrtkf');for(let i=0;i<3;i++)m.box(.03+i*.485,.06,.05,.07+i*.485,2.50,.08,shadeP(g,.8),'lrtf');for(const y of [.4,1.4,2.3])m.box(.02,y,.05,1.05,y+.05,.075,shadeP(g,.8),'btf');};m.at(1.51,0,0,0,leaf);m.at(.44,0,-.36,1.60,leaf);for(const x of [.36,2.58])m.slab(x,0,-.36,x+.06,2.55,.03,shadeP(g,.7),.006);m.slab(.36,2.53,-.36,2.64,2.60,.03,shadeP(g,.7),.006);m.box(1.54,1.1,.08,1.74,1.30,.13,iron);m.sign('upstair',.83,2.76,.016,{g:.4,glow:.20});m.sign('danger',2.16,1.62,.09,{g:.4});m.sign('lost',1.66,1.42,.09,{g:.5,scale:.8});m.block(-.2,-.4,.42,.10,0,3);m.block(1.50,-.4,3.6,.10,0,3);m.block(.40,-1.42,.50,-.36,0,2.5);});m.floor(-.1,WALK.start-.02,3,WALK.start+.4,3.7,conc);});}
const shadeP=(p:Paint,k:number):Paint=>({...p,c:shade(p.c,k)});

// ================================================================ under the overhang: a back wall
function passage(m:Mesher){front(m,'pass',-19.4,()=>{const d=random(1010),w=21.9,T=WALK.top+.03;
  m.panel(0,0,w,T,0,paint('cement',0xa0978a,{r:.92,g:.95}));m.panel(0,0,w,1.3,.012,paint('plain',0x5c7a70,{r:.55,g:.95}));m.box(0,1.3,0,w,1.33,.022,paint('plain',0x40584f,{r:.5,g:.8}),'btf');for(let x=0;x<=w;x+=3.13)m.slab(x-.17,0,-.05,x+.17,T,.09,paint('concrete',0x80786e,{g:.9}),.02,1.2);
  // three iron doors: a transformer, a flat, a broom cupboard
  for(const [x,c,s] of [[4.6,0x5f6e66,'danger'],[11.2,0x7a4a3a,'plate14'],[17.4,0x566470,'notice']] as const){m.slab(x-.52,0,-.02,x-.44,2.12,.07,frame,.008);m.slab(x+.44,0,-.02,x+.52,2.12,.07,frame,.008);m.slab(x-.52,2.12,-.02,x+.52,2.20,.07,frame,.008);const p=paint('steel',c,{r:.55,s:.25,g:.75});m.panel(x-.44,.02,x+.44,2.12,.025,p);for(const [a,b] of [[.14,.92],[1.06,1.98]] as const){m.box(x-.34,a,.025,x+.34,b,.034,shadeP(p,1.12),'lrbtf');}m.bar([x+.34,.98,.06],[x+.34,1.14,.06],.012,chrome,6);m.box(x+.31,.99,.025,x+.37,1.13,.045,chrome,'lrbtf');if(s==='danger'){m.sign('danger',x-.15,1.34,.038,{g:.4});for(let i=0;i<6;i++)m.box(x-.26,.30+i*.08,.034,x+.26,.335+i*.08,.044,dark,'btf');}else m.sign(s,x-(s==='plate14'?.17:.31),s==='plate14'?1.66:1.28,.038,{g:.4});m.box(x-.6,0,.0,x+.6,.05,.34,conc,'lrtf');m.block(x-.6,0,x+.6,.10,0,2.2);}
  // somebody's window, with a curtain and a lamp behind it; and bars, of course
  m.at(12.85,1.18,0,0,()=>{m.glass(-.55,0,.55,1.05,.022,3,2,{c:0xffc070,e:.74});m.box(-.62,-.09,0,.62,0,.14,conc,'lrbtf');m.box(-.62,1.05,0,.62,1.13,.16,conc,'lrbtf');bars(m,-.55,.55,-.04,1.09,.10,.12,.014,iron);for(const y of [.3,.75])m.box(-.6,y,.09,.6,y+.016,.115,iron,'btf');m.stamp('pots',0,.0,.10,{g:.6,sx:.8});});
  m.at(17.4,2.30,0,0,()=>{m.glass(-.44,0,.44,.44,.022,2,1,{c:0xffb868,e:.72});m.box(-.5,-.05,0,.5,0,.08,frame,'lrbtf');m.box(-.5,.44,0,.5,.50,.08,frame,'lrbtf');for(const x of [-.5,.44])m.box(x,0,0,x+.06,.44,.07,frame,'lrf');bars(m,-.44,.44,.0,.44,.06,.12,.008,iron);});
  // two shades on long flexes: where the rail wants looking at, somebody has hung a light
  for(const u of [21.55,16.45,11.35])m.at(u,WALK.top+.02,1.0,0,()=>pendant(m,0,0,0,1.12,0xffcc8e,.73));
  // a notice case, posters, meters
  m.sign('timetable',7.0,1.42,.02,{scale:.86,g:.5});m.box(6.95,1.36,0,8.44,1.42,.06,wood,'lrbtf');m.box(6.95,2.40,0,8.44,2.46,.06,wood,'lrbtf');m.box(6.93,1.36,0,6.99,2.46,.06,wood,'lrf');m.box(8.40,1.36,0,8.46,2.46,.06,wood,'lrf');m.sign('tour1',9.2,1.36,.018,{g:.6});m.sign('ad3',14.4,1.5,.018,{g:.7});m.sign('ad1',15.05,1.38,.018,{g:.7});m.sign('spray1',1.0,1.6,.016,{g:.6});m.sign('lost',18.4,1.42,.018,{g:.6});m.sign('fares',19.3,1.40,.018,{g:.5});
  for(let i=0;i<6;i++){const x=1.75+i*.30;m.slab(x,1.72,.0,x+.22,2.05,.12,paint('plain',d.pick([0x55595a,0x6a6a64]),{r:.5,g:.7}),.012,1.2);m.box(x+.04,1.86,.12,x+.18,1.98,.124,paint('plain',0xcfd2c4,{r:.15,g:.2}),'f');m.tube([[x+.11,2.05,.06],[x+.11,2.9,.06],[x+.3,3.5,.08]],.012,iron,4);}
  // pipes at the ceiling, a tray of cable, drips under them
  for(const [y,z,r,p] of [[4.25,.18,.07,paint('rust',0x8f7663,{g:.6})],[4.02,.14,.045,pvc],[3.86,.12,.035,steel]] as const){m.tube([[0,y,z],[7,y-.02,z],[14,y+.01,z],[w,y,z]],r,p,8);for(let x=1.2;x<w;x+=2.4)m.box(x-.02,y-r-.02,0,x+.02,y+r+.02,z+r+.015,iron,'lrbtf');}m.box(0,3.55,.02,w,3.58,.30,steel,'btf');for(let i=0;i<9;i++)m.tube([[0,3.60,.06+i*.024],[w*.4,3.605,.05+i*.026],[w,3.60,.06+i*.024]],.010,i%3?iron:pvc,3);
  m.tube([[9.95,0,.10],[9.95,4.6,.10]],.055,pvc,8);m.tube([[14.0,0,.08],[14.0,3.86,.08]],.03,rust,6);
  // bulbs in cages, one of them out
  for(const [i,x] of [2.9,8.55,13.95,19.9].entries()){m.box(x-.07,2.72,0,x+.07,2.90,.06,iron,'lrbtf');m.sphere(x,2.81,.13,.045,i===2?paint('plain',0x5a5650,{r:.2}):lamp(0xffb866,i===3?.40:.60),8,1.2);for(let k=0;k<5;k++){const a=k*.785-1.57;m.tube([[x+Math.cos(a)*.075,2.81+Math.sin(a)*.09,.06],[x+Math.cos(a)*.08,2.81+Math.sin(a)*.095,.16],[x,2.81,.225]],.005,iron,3);}}
  // things put down for a moment, twenty years ago
  bicycle(m,14.9,.32,d);m.slab(9.05,0,.08,9.7,.95,.44,paint('ply',0x8a6c46,{g:.8}),.012,1.2);m.slab(9.12,.95,.10,9.62,1.28,.40,paint('paper',0xa58c62,{g:.7}),.01);crate(m,5.9,0,.26,.1,0x3a6a9a,d);crate(m,5.9,.25,.26,-.05,0xb03a2a,d);crate(m,6.36,0,.24,-.12,0xb03a2a,d,false);m.at(1.1,0,.24,.1,()=>{for(let i=0;i<5;i++)m.slab(-.3,i*.17,-.16,.3,i*.17+.155,.16,paint('paper',shade(0x9c8a6a,d.in(.8,1.15)),{g:.7}),.01,1.2);});
  m.lathe(12.0,0,.24,[[0,0],[.15,0],[.20,.32],[.19,.32],[.14,.03],[0,.03]],paint('plain',0x9a4a34,{r:.5,g:.5}),14);m.bar([12.3,0,.1],[12.1,1.35,.05],.013,wood,5);m.lathe(12.3,0,.12,[[.0,.0],[.07,.0],[.05,.13],[0,.14]],paint('rope',0x8a8478,{r:.95}),9);pot(m,d,16.1,0,.24,.14,.26,20,0x44603a);pot(m,d,16.5,0,.20,.10,.18,12,0x5a7038,0x6b6a66);m.slab(20.3,.42,.08,21.6,.46,.44,wood,.01,1.3);for(const x of [20.4,21.48])m.slab(x,0,.12,x+.05,.42,.40,wood,.006);
  m.block(0,-.2,w,.04,0,4);m.block(14.0,.02,15.8,.56,0,1.05);m.block(9.0,0,9.75,.48,0,1.3);m.block(5.65,0,6.65,.44,0,.6);m.block(.75,0,1.45,.42,0,.9);m.block(11.8,.0,12.4,.44,0,.6);m.block(15.9,.02,16.7,.42,0,.7);m.block(20.25,.02,21.65,.46,0,.5);void boards;});}

/** Above the shops: other people's floors, all the way up. */
function sill(m:Mesher){m.place('pass',0,()=>{const p=paint('granite',0x9a9288,{r:.5,g:.7});for(let z=-19.4;z<45.9;z+=2.18)m.slab(X-.035,-.30,z,X+.17,.022,Math.min(46,z+2.17),p,.010,1.25,'ltkf');m.box(X-.03,-.35,-19.4,X+.4,-.02,46,dark,'lt');});}
function above(m:Mesher){
  m.place('upper',0,()=>{const W=[0x86796c,0x94877a,0x776b60,0x8d8578];
    dress(m,{x:X,z:2.5,ux:0,uz:1,long:21.5},{seed:1021,y0:3.72,y1:12.6,storey:2.96,columns:[['grid',2.8],['cage',2.0],['grid',2.7],['plain',2.2],['open',2.6]],walls:W,lod:0,lit:.20,wash:.16,ledge:.7,wall:paint('strip',0xffffff,{r:.9,g:.8})});
    dress(m,{x:X,z:24,ux:0,uz:1,long:22},{seed:1022,y0:3.72,y1:12.6,storey:2.96,columns:[['cage',2.0],['grid',2.8],['plain',2.3],['grid',2.8]],walls:[0x7f8a80,0x8f958a,0x6d766f],lod:0,lit:.20,wash:.16,ledge:.7,wall:paint('mosaic',0xffffff,{r:.8,g:.75})});
    dress(m,{x:X,z:2.5,ux:0,uz:1,long:43.5},{seed:1023,y0:12.6,y1:30.4,storey:2.96,columns:[['grid',2.8],['cage',2.0],['plain',2.3],['grid',2.8]],walls:W,lod:1,lit:.10,wash:.08,ledge:.6,top:.9,wall:paint('strip',0xffffff,{r:.9,g:.8})});
    dress(m,{x:12,z:46,ux:-1,uz:0,long:9},{seed:1024,y0:-15,y1:30.4,storey:2.96,columns:[['plain',2.3],['cage',2.0]],walls:W,lod:1,lit:.08,ledge:.4,wall:paint('strip',0xffffff,{r:.9,g:.8})});m.floor(3,2.5,12,46,30.4,paint('felt',0x5d5853,{g:.8}));});
  // light on the wall, wire from house to house, vertical signs
  m.place('lamps',0,()=>{const d=random(1030);m.frame([X,0,0],[0,0,1],[-1,0,0],()=>{
    for(let i=0;i<15;i++){const a=2.6+d.in(0,34);m.tube(Mesher.sag([a,3.58+d.in(0,.3),d.in(.12,.5)],[Math.min(45.8,a+d.in(5,12)),3.58+d.in(0,.3),d.in(.12,.5)],d.in(.05,.35),9),d.in(.008,.015),iron,3);}
    for(const [u,name,y] of [[20.6,'vtea',3.4],[23.6,'vmahjong',3.1],[29.0,'vbone',3.3],[37.9,'vhotel',3.0]] as const){const h=name==='vmahjong'||name==='vhotel'?2:1.25;m.box(u-.05,y-.05,0,u+.05,y+.01,.92,iron,'lrbt');m.box(u-.05,y+h,0,u+.05,y+h+.06,.92,iron,'lrbt');m.box(u-.065,y,.28,u+.065,y+h,.90,frame,'kftb');for(const s of [1,-1])m.frame([u+s*.07,y,s>0?.87:.31],[0,0,-s],[s,0,0],()=>m.sign(name,0,0,0,{glow:.42,g:.3}));}
  });
  // cables over the walkway and over the ropes to the houses opposite
  for(const [z,y,x,yy] of [[9.5,6.4,-16.2,15.4],[16.4,6.1,-16.2,14.9],[23.8,6.3,-16.2,16.1],[30.6,6.0,-16.2,15.2]] as const)m.tube(Mesher.sag([X,y,z],[x,yy,z+d.in(-2,2)],d.in(.6,1.3),14),.013,iron,3);
  });
}
export {bicycle,crate};
export function buildStreet(m:Mesher){stairwell(m);dentist(m);hardware(m);store(m);blank(m);barber(m);radio(m);noodles(m);end(m);passage(m);sill(m);above(m);void LIGHTS;void DARK;void blend;}
