import {DARK,Mesher,blend,paint,random,shade,type Paint,type V3} from './cable-kit.ts';
import {LIGHTS,bars,clutter,iron,lamp,leaves,pvc,rust,tin,wood} from './cable-pieces.ts';
import {dress,onFace,roof,rooftop,type Dress,type Face,type Fixed} from './cable-city.ts';
import {WALK,WATER} from './cable-plan.ts';

/** 微光索道 · the towers in the haze, what stands behind you, and what the walkway itself is part of. */
const TOWER=[0x8a8588,0x7d7879,0x97918f,0x746e70],plain=paint('plaster',0xffffff,{r:.93,g:.6});
const box=(m:Mesher,x0:number,z0:number,x1:number,z1:number,y0:number,y1:number,c:number,faces='lrkf')=>m.box(x0,y0,z0,x1,y1,z1,{...plain,c},faces);

function towers(m:Mesher){
  // ---- B: the brown one behind the long parapets; crates all the way up
  m.place('tb',0,()=>{const X=-36,z0=-31,z1=2,f:Face={x:X,z:z1,ux:0,uz:-1,long:z1-z0};
    dress(m,f,{seed:201,y0:10.4,y1:88,storey:3.3,columns:[['crate',2.9],['small',2.4],['crate',2.9],['blind',2.2],['grid',2.9],['small',2.4],['crate',2.9],['small',2.6],['blind',3.4],['blind',2.6],['slot',1.0],['blind',.9],['crate',3.9]],walls:[0x6c696b,0x5f5d60,0x787270],lod:2,lit:.022,lights:['orange','yellow','white'],ledge:.18,pipes:7,homes:[[12,38.9,'dim'],[12,34.4,'orange'],[12,31.2,'white']]});
    dress(m,{x:X-15,z:z0,ux:1,uz:0,long:0.01+15},{seed:202,y0:10.4,y1:88,storey:3.3,columns:[['blind',2.4],['small',2.2],['blind',1.6]],walls:[0x6c696b,0x5f5d60],lod:2,lit:.03,ledge:.2,pipes:8});
    box(m,X-15,z0,X,z1,10,88,0x6d645f,'lk');roof(m,X-15,z0,X,z1,88);rooftop(m,random(203),X-14,z0,X-1,z1,88,6);
    // the silhouette at its right-hand end: brackets, poles, tin
    const d=random(204);for(let i=0;i<110;i++){const y=d.in(12,87),z=z0-d.in(-.1,.2),L=d.in(.35,1.25);if(d.chance(.62))m.beam([X+d.in(.1,1.4),y,z],[X+d.in(.1,1.6),y+d.in(-.35,.35),z-L],.07,.07,iron);else m.tin([X+.1,y,z-L*.8],[1,0,0],[0,.35,.93],d.in(.7,1.6),L*.9,{...tin,c:shade(0x77706c,d.in(.6,1.2))},3,.03);}});
  // ---- C1, C2: pale bays with rounded parapets
  m.place('tc',0,()=>{const pale=[0x8e9296,0x85898b,0x99998f,0x8b8a90],Y=95,x0=-75,x1=-55.5,X=-53,Y2=75.4;
    // full on: a smooth end pier, two stacks of deep balconies with a dark slot between them, a blind shoulder in three strips
    dress(m,{x:x0,z:-69,ux:1,uz:0,long:x1-x0},{seed:211,y0:WATER,y1:Y,storey:2.95,columns:[['blind',2.0],['wide',4.9],['slot',1.5],['wide',4.8],['blind',2.1],['blind',1.8],['slot',2.6]],walls:pale,lod:2,lit:.012,ledge:.03,pipes:40,chaos:.7,homes:[[3,66.6,'white'],[3,57,'orange'],[3,29.2,'orange'],[1,56,'dim']]});
    dress(m,{x:x0,z:-73.6,ux:0,uz:1,long:4.6},{seed:218,y0:WATER,y1:Y,storey:2.95,columns:[['round',4.6]],walls:pale,lod:2,lit:0,ledge:0,pipes:40});
    dress(m,{x:x1,z:-69,ux:0,uz:-1,long:4.6},{seed:212,y0:WATER,y1:Y,storey:2.95,columns:[['small',2.5],['blind',2.1]],walls:pale,lod:2,lit:.03,ledge:.1,pipes:9,chaos:.4});
    m.sphere(-63.5,66.55,-67.7,.27,lamp(0xf2ffdc,1.0),10);
    // the slot at its shoulder: every storey has let down a tilted sheet into it, and some of them have found the sun
    {const q=random(219);for(let j=0;j<37;j++){const y=WATER+j*2.973;for(const [u,k] of [[-57.7,1.2],[-56.75,1.05]] as const){const a=q.in(.55,1.1),h=a*q.in(1.2,1.9),x=u+q.in(-.1,.15),t=y+q.in(1.9,2.8),z=-68.9+q.in(.3,k);m.tin([x,t,-69.0],[0,0,1],[a/Math.hypot(a,h),-h/Math.hypot(a,h),0],z+69.0,Math.hypot(a,h),{...tin,c:shade(0x6d6160,q.in(.55,1.15))},2,.03);if(q.chance(j<20?.62:.34)){const X0=x+q.in(-.05,.5),n=q.chance(.35)?2:1;for(let i=0;i<n;i++){const o=X0+i*q.in(.18,.42),l=q.in(.7,2.5);m.beam([o,t-q.in(0,.5),z],[o+q.in(-.05,.22),t-l,z],q.in(.05,.13),.06,lamp(q.chance(.82)?0xffb27c:0xe8e4e2,q.in(.05,j<20?.17:.12)));}}else m.beam([x,t,z],[x+a,t-h,z],.08,.06,{...plain,c:0xa39c9a});}if(q.chance(.6))m.box(-57.8,y,-69,-55.6,y+q.in(.5,1),-68.6,{...plain,c:shade(0x7f7b7e,q.in(.7,1.1))},'lrtf');}}
    // half a step further back, and turned to what is left of the sun
    dress(m,{x:-57,z:-73.6,ux:1,uz:0,long:X+57},{seed:214,y0:WATER,y1:Y2,storey:2.95,columns:[['slot',1.5],['small',2.5]],walls:pale,lod:2,lit:.05,ledge:.1,pipes:30});
    dress(m,{x:X,z:-73.6,ux:0,uz:-1,long:9},{seed:213,y0:WATER,y1:Y2,storey:2.95,columns:[['crate',2.3],['small',2.2],['grid',2.4],['small',2.1]],walls:pale,lod:2,lit:.045,ledge:.2,pipes:5});
    box(m,x0,-73.6,x1,-69,WATER,Y,0x8a8481,'k');box(m,-57,-82.6,X,-73.6,WATER,Y2,0x8a8481,'k');roof(m,x0,-73.6,x1,-69,Y);roof(m,-57,-82.6,X,-73.6,Y2);rooftop(m,random(215),-74,-73,-59,-70,Y,7);m.box(-56.9,Y2,-82.5,X,Y2+.8,-73.7,paint('cement',0x85817f),'lrf');
    {const q=random(220);for(let j=0;j<31;j++){const y=WATER+j*2.916;for(let i=0;i<3;i++){if(i&&q.chance(.45))continue;const L=i?q.in(.5,1.1):q.in(.75,1.5),w=q.in(1.0,2.0),z=i?-73.9-i*2.6-q.in(0,2):-82.75+q.in(-.1,.4),t=y+q.in(.9,1.5),c=shade(0x625f62,q.in(.62,1.15));m.tin([X+L,t,z],[0,0,1],[-.86,.51,0],w,L/.86,{...tin,c},2,.03);m.box(X,t-q.in(.5,.9),z+.05,X+L*q.in(.35,.7),t+.12,z+w*.8,{...plain,c:shade(c,1.12)},'lrbtkf');}
      if(q.chance(.9)){const z=q.in(-82.2,-74),x=X+q.in(.15,1.0),y1=y+q.in(1.6,2.7),l=q.in(.7,1.6);m.beam([x,y1,z],[x+q.in(.1,.4),y1-l,z-.15],.11,.07,lamp(q.chance(.62)?0xffc898:0xe6e6ea,q.in(.055,.125)));}}}
    const d=random(216);for(let i=0;i<110;i++){const y=d.in(8,Y2-1),z=-73.6-(d.chance(.7)?d.in(7.4,9):d.in(.4,9)),L=d.in(.3,1.2);if(d.chance(.45))m.beam([X+.1,y,z],[X+.1+L,y+d.in(-.3,.2),z+d.in(-.3,.3)],.07,.06,iron);else m.tin([X+.1+L*.2,y+.1,z-.6],[0,0,1],[-.95,.3,0],d.in(.6,1.3),d.in(.5,1.1),{...tin,c:shade(0x6f6b6a,d.in(.6,1.2))},3,.03);}});
  // ---- D: the thin one on the right of the glow, with somebody home on every floor of its left side
  m.place('td',0,()=>{const x=-25.4,z=-73.7,Y=67.5,pale=[0xb2acaa,0xc0bab5,0xa19b9a];
    const L=26,lx=-.5,lz=-.866;dress(m,{x:x+lx*L,z:z+lz*L,ux:-lx,uz:-lz,long:L},{seed:221,y0:WATER,y1:Y,storey:2.6,columns:[['small',2.2],['crate',2.5],['round',2.6],['small',2.2],['crate',2.5]],walls:pale,lod:2,lit:.24,lights:['warm','yellow','warm','orange','white'],ledge:.25,pipes:8});
    dress(m,{x,z,ux:.866,uz:-.5,long:22},{seed:222,y0:WATER,y1:Y+1.5,storey:2.6,columns:[['grid',3.6],['slot',1.2],['grid',3.5],['blind',1.6],['small',2.3]],walls:pale,lod:2,lit:.05,lights:['white','white','warm','dim'],ledge:.1,pipes:9});
    const a=(p:number,q:number,y:number):V3=>[x+lx*p+.866*q,y,z+lz*p-.5*q],felt=paint('felt',0x5d5853,{g:.8});m.quad(a(0,0,Y),a(0,22,Y),a(L,22,Y),a(L,0,Y),felt);
    const d=random(223);for(let i=0;i<70;i++){const p=d.in(0,L),y=d.in(-6,66),o=a(p,0,y),n:V3=[-.866,0,.5];m.beam(o,[o[0]+n[0]*d.in(.5,1.8),y+d.in(-.3,.3),o[2]+n[2]*d.in(.5,1.8)],.08,.07,iron);}
    for(let i=0;i<4;i++){const o=a(d.in(3,20),d.in(3,18),Y);m.stamp('aerial',o[0],Y,o[2],{ry:d()*3,sx:1.5,sy:1.6});}m.beam(a(4,6,Y),a(4,6,Y+9),.25,.25,iron);m.sphere(a(4,6,Y+9.2)[0],Y+9.2,a(4,6,0)[2],.22,lamp(0xff4a3a,.42),6);});
  // ---- the ones that are only a rhythm of small lights
  m.place('te',0,()=>{const d=random(231);for(const [x,z,w,y,seed] of [[-79,-139,17,58,1],[-58,-150,19,74,2],[-41,-143,15,49,3],[-101,-128,18,88,4],[-22,-136,16,62,5],[4,-120,18,71,6],[-122,-96,20,82,7],[-118,-60,22,70,8]] as const){
      const dark=[0x8f8a8c,0x837e81];dress(m,{x,z,ux:1,uz:0,long:w},{seed:231+seed,y0:WATER,y1:y,storey:2.8,columns:[['small',3.1],['blind',1.1]],walls:dark,lod:2,lit:.22,lights:['warm','yellow','white','orange'],ledge:.1,pipes:30,chaos:0});dress(m,{x:x+w,z,ux:0,uz:-1,long:12},{seed:241+seed,y0:WATER,y1:y,storey:2.8,columns:[['small',3.1]],walls:dark,lod:2,lit:.16,ledge:0,pipes:30,chaos:0});if(x>-60)dress(m,{x,z:z-12,ux:0,uz:1,long:12},{seed:251+seed,y0:WATER,y1:y,storey:2.8,columns:[['small',3.1]],walls:dark,lod:2,lit:.16,ledge:0,pipes:30,chaos:0});roof(m,x,z-12,x+w,z,y);void d;}});
  m.place('tf',0,()=>{const d=random(271),z=-101,x0=-59,x1=-35.6,Y=17,W=[0x8d8a90,0x858288];dress(m,{x:x0,z,ux:1,uz:0,long:x1-x0},{seed:272,y0:WATER,y1:Y,storey:2.6,columns:[['blind',2.4],['blind',1.8]],walls:W,lod:2,lit:0,ledge:.3,pipes:20,chaos:.2});box(m,x0,z-9,x1,z,WATER,Y,0x7d7a80,'lr');
    for(let j=0;j<16;j++)for(let i=0;i<9;i++){if(!d.chance(j<2?.35:.66))continue;const x=x0+1.2+i*2.6+(i%3)*.12,y=WATER+1.4+j*1.98,n=1+d.int(3);for(let k=0;k<n;k++)m.box(x+k*.62,y,z,x+k*.62+d.in(.20,.30),y+d.in(.24,.36),z+.05,lamp(d.pick([0xf4f3ee,0xf8efdc,0xeef3f6,0xffe2b4]),d.in(.10,.24)),'f');}});
  // ---- M2: the house in the middle, end on to the water
  m.place('m2',0,()=>{const W=[0x857f82,0x787275,0x928b8a],x1=-45,x0=-57,z0=-84,z1=-65.4;
    const fx=(o:number,l:[number,number,number,number,'orange'|'white'|'red'|'yellow'][]):Fixed[]=>l.map(([u,y,w,h,c])=>({u:[u+o,u+w+o],y:[y,y+h],l:c}));
    dress(m,{x:x1,z:z1,ux:0,uz:-1,long:z1-z0},{seed:261,y0:WATER,y1:23.6,storey:2.95,columns:[['grid',3.3],['small',2.3],['grid',3.2],['blind',1.4],['small',2.4]],walls:W,lod:2,lit:.0,ledge:.5,fixed:fx(0,[[6.0,-8.1,1.5,1.3,'orange'],[6.4,-12.1,1.4,1.4,'white'],[3.5,3.6,.9,1.3,'white'],[12.6,-9.2,.6,.6,'red'],[15.0,9.4,.8,1.0,'yellow']]),top:.7});
    dress(m,{x:x0,z:z1,ux:1,uz:0,long:x1-x0},{seed:262,y0:WATER,y1:23.6,storey:2.95,columns:[['blind',1.2],['small',2.4],['wide',4.8],['small',2.2],['blind',1.4]],walls:W,lod:2,lit:0,ledge:.4,fixed:fx(0,[[9.6,-8.3,.55,1.2,'white'],[10.5,-8.3,.55,1.2,'white'],[3.0,2.0,.9,1.2,'white']]),top:.7});
    dress(m,{x:x1,z:z0,ux:-1,uz:0,long:x1-x0},{seed:263,y0:WATER,y1:23.6,storey:2.95,columns:[['plain',2.4]],walls:W,lod:2,lit:.05});roof(m,x0,z0,x1,z1,23.6);rooftop(m,random(264),x0,z0,x1,z1,23.6,7);
    // the strip of balconies down its corner
    m.at(x1,0,z1,0,()=>{for(let i=0;i<13;i++)m.stamp('roundf',-1.4,WATER+.2+i*2.95,.02,{c:0x9a9392,g:.5,sx:.9});});
    // what fills the gap between M2 and the long parapets: a lower pale block
    dress(m,{x:-46,z:-52,ux:1,uz:0,long:12.4},{seed:265,y0:WATER,y1:6.6,storey:2.95,columns:[['small',2.4],['grid',2.9]],walls:W,lod:2,lit:.05,ledge:.7,top:.6});dress(m,{x:-33.6,z:-52,ux:0,uz:-1,long:11},{seed:266,y0:WATER,y1:6.6,storey:2.95,columns:[['cage',2.2],['small',2.4],['grid',2.8]],walls:W,lod:2,lit:.05,ledge:.7,top:.6});roof(m,-46,-63,-33.6,-52,6.6);rooftop(m,random(267),-46,-63,-34,-52,6.6,4);});
}

/** Behind you: the canyon goes on for seventy metres and is closed by a house with a clock on it. */
function behind(m:Mesher){
  m.place('rear',0,()=>{const W=[0x7f7873,0x8c857e,0x6e6864];
    dress(m,{x:16,z:64,ux:-1,uz:0,long:50},{seed:301,y0:WATER,y1:33,storey:2.95,columns:[['strip',3.2],['grid',2.8],['plain',2.3],['strip',3.0],['cage',2.0]],walls:W,lod:1,lit:.10,ledge:.7,wash:.05,top:.8});roof(m,-34,64,16,78,33);rooftop(m,random(302),-33,65,15,76,33,14);
    dress(m,{x:-30.5,z:74,ux:0,uz:-1,long:33},{seed:303,y0:WATER,y1:27,storey:2.95,columns:[['plain',2.4],['grid',2.8],['cage',2.0]],walls:W,lod:1,lit:.08,ledge:.6,wash:.05});box(m,-40,41,-30.5,64,WATER,27,0x776f6a,'lk');roof(m,-40,41,-30.5,74,27);});
  m.place('reart',0,()=>{const pale=[0x8d8686,0x7d7778,0x9a9390];
    dress(m,{x:-20,z:96,ux:-1,uz:0,long:26},{seed:311,y0:WATER,y1:84,storey:2.95,columns:[['round',2.8],['small',2.6],['round',2.8],['crate',2.8],['blind',1.4]],walls:pale,lod:2,lit:.05,ledge:.2,pipes:7});
    dress(m,{x:22,z:104,ux:-1,uz:0,long:27},{seed:312,y0:WATER,y1:71,storey:2.95,columns:[['crate',2.8],['small',2.6],['round',2.8]],walls:pale,lod:2,lit:.06,ledge:.2,pipes:7});
    dress(m,{x:-48,z:50,ux:0,uz:-1,long:26},{seed:313,y0:12,y1:78,storey:3.0,columns:[['crate',2.9],['round',2.9],['cage',2.0]],walls:[0x7b706a,0x867a73],lod:2,lit:.05,ledge:.2,pipes:7});dress(m,{x:-48,z:24,ux:-1,uz:0,long:14},{seed:314,y0:12,y1:78,storey:3.0,columns:[['crate',2.9],['plain',2.2]],walls:[0x7b706a],lod:2,lit:.05,pipes:7});box(m,-62,50,-48,50.2,12,78,0x7b706a,'f');});
}

/** The house the walkway belongs to: twelve storeys of it above your head, five below your feet. */
function mass(m:Mesher){
  const W=[0x7d7168,0x8a7d72,0x6f645c],brown=paint('strip',0xffffff,{r:.9,g:.8});
  m.place('mass',0,()=>{
    // over the sign
    dress(m,{x:-.40,z:2.5,ux:1,uz:0,long:3.4},{seed:401,y0:6.95,y1:33.5,storey:2.95,columns:[['cage',2.0],['grid',2.8],['plain',2.3],['open',2.7]],walls:W,lod:0,lit:.09,wash:.12,ledge:.6,wall:brown,top:.8});m.box(-.4,6.80,-.5,3.0,6.97,2.62,paint('cement',0x7c7067,{g:.8}),'lrbtf');
    // over the water
    dress(m,{x:-.40,z:-33.4,ux:0,uz:1,long:18.6},{seed:402,y0:4.75,y1:33.5,storey:2.95,columns:[['plain',2.4],['cage',2.0],['grid',2.8],['plain',2.2],['open',2.7]],walls:W,lod:1,lit:.06,wash:.08,ledge:.6,wall:brown,top:.8});
    dress(m,{x:-.40,z:-14.8,ux:0,uz:1,long:17.3},{seed:405,y0:4.75,y1:16.6,storey:2.95,columns:[['blind',2.4]],walls:W,lod:1,lit:0,ledge:0,wall:brown,chaos:0,pipes:30});
    dress(m,{x:-.40,z:-14.8,ux:0,uz:1,long:17.3},{seed:406,y0:16.6,y1:33.5,storey:2.95,columns:[['plain',2.4],['cage',2.0],['plain',2.3]],walls:W,lod:1,lit:.06,ledge:.5,wall:brown,top:.8,chaos:.6});
    m.floor(-.4,-33.4,14,2.5,33.5,paint('felt',0x5d5853,{g:.8}));rooftop(m,random(403),.5,-32,13,1.5,33.5,12);
    dress(m,{x:14,z:-33.4,ux:-1,uz:0,long:14.4},{seed:404,y0:14.8,y1:33.5,storey:2.95,columns:[['plain',2.4],['cage',2.0]],walls:W,lod:1,lit:.06,wall:brown});});
  // the storeys below the deck
  m.place('below',24,()=>{for(const [a,b,seed,c] of [[46,23,411,[0x7c7066,0x8a7e73,0x6c625a]],[23,0,412,[0x80786e,0x6f675e,0x8f867a]],[0,-23,413,[0x7a6c62,0x86786d,0x6a5e56]]] as const)dress(m,{x:-.2,z:b,ux:0,uz:1,long:a-b},{seed,y0:WATER,y1:-.62,storey:2.88,columns:[['plain',2.3],['cage',2.0],['grid',2.7],['strip',2.9],['blind',1.4]],walls:c,lod:1,lit:.09,wash:.06,ledge:.7});
    dress(m,{x:-4.4,z:-33.4,ux:0,uz:1,long:10.8},{seed:414,y0:WATER,y1:.6,storey:2.9,columns:[['plain',2.3],['grid',2.7],['cage',2]],walls:[0x7a6c62,0x86786d],lod:1,lit:.07,ledge:.7});m.quad([-4.4,WATER,-22.6],[-.2,WATER,-22.6],[-.2,.6,-22.6],[-4.4,.6,-22.6],{...plain,c:0x7a6c62});});
}

/** Fifteen metres down: black water, sheds on stilts, a boat with a lamp. */
function canal(m:Mesher){
  m.place('canal',0,()=>{const d=random(501);
    // sheds along the left bank, roof over roof, until there is no water left to see between them
    for(let i=0;i<54;i++){const z=-8-i*.72+d.in(-.6,.6),x=i%2?d.in(-32,-25):d.in(-25,-18.2),y=d.in(-12.7,-10.9),w=d.in(3.2,5.8),D=d.in(2.4,4),s=d.in(-.10,.10);m.at(x,0,z,s,()=>{const q={...tin,c:shade(d.pick([0x77747c,0x66626a,0x817d84,0x57545c]),d.in(.55,1.05)),g:.75};m.tin([-w/2,y,D/2],[1,0,0],[0,.18,-.984],w,D,q,Math.round(w*2.2),.06);m.box(-w/2+.2,y-2.2,-D/2+.2,w/2-.2,y+.05,D/2-.3,paint(d.pick(['ply','corrug','board'] as const),shade(0x645d5a,d.in(.6,1.1)),{g:.85}),'lrf');for(const X of [-w/2+.25,w/2-.25])m.beam([X,WATER-.5,D/2-.4],[X,y-1.9,D/2-.4],.14,.14,wood);m.beam([-w/2-.1,y-.03,D/2+.02],[w/2+.1,y-.03,D/2+.02],.05,.06,{...plain,c:shade(0x9d9aa2,d.in(.5,1.1))});if(d.chance(.13))m.at(d.in(-w/3,w/3),y-1.5,D/2-.29,0,()=>m.stamp('w1f',0,0,0,{c:0x6e645c,lit:LIGHTS[d.pick(['orange','orange','warm'] as const)]}));});}
    // pergolas: two long timbers and a hundred thin ones on top of them, row behind row, all the way to the bend
    for(const [z,y,x0,x1,D] of [[-9.6,-9.4,-31,-15.9,1.7],[-13.2,-9.9,-32.6,-17.4,2.0],[-17.4,-9.3,-30.6,-15.9,1.8],[-22.2,-9.5,-32.6,-16.4,2.1],[-27.3,-10,-32.6,-16.0,2.2],[-32.2,-10.1,-32.6,-17.6,2.0],[-37.4,-10.3,-32.6,-15.6,2.2],[-43,-10.3,-32.6,-17,2.0]] as const){const t=d.in(-.03,.03),p=(x:number,o:number,h=0):V3=>[x,y+h+(x-x0)*t*.3,z-o+(x-x0)*t],q=paint('wood',0x4c4a50,{r:.85,g:.6});
      m.beam(p(x0,0),p(x1,0),.13,.20,q);m.beam(p(x0-.4,D),p(x1+.5,D),.12,.18,q);m.beam(p(x0,.3,-.95),p(x1-.8,.2,-.95),.07,.09,q);for(let x=x0+.2;x<x1;x+=d.in(.25,.47)){if(d.chance(.05)){x+=d.in(.3,1.2);continue;}const a=p(x,-d.in(.12,.5),.13),b=p(x+d.in(-.10,.40),D+d.in(.1,.65),.13+d.in(-.03,.12));m.beam(a,b,d.in(.035,.06),.03,{...plain,c:shade(d.pick([0xa7a5b0,0x8b8993,0xc0bec8,0x6c6a74]),d.in(.7,1.15)),r:.6});}
      for(let x=x0+1;x<x1;x+=4.4){m.beam([x,WATER-.4,z],[x,y,z],.14,.14,iron);m.bar([x,y-1.1,z],[x+1.0,y-.05,z],.03,iron,3);}if(d.chance(.7))m.box(x0+d.in(1,6),y+.17,z-D+.2,x0+d.in(7,10),y+.20,z-.2,paint('tarp',shade(0x67646d,d.in(.7,1.1)),{r:.8}),'lrtkf');}
    // what sticks out of all this, and catches what is left of the light
    for(let i=0;i<90;i++){const x=d.in(-32,-15.5),z=d.in(-45,-8),y=d.in(-9.6,-6.4),l=d.in(.9,3.6),a=d.in(-.5,.5)+(d.chance(.4)?1.5:0);m.bar([x,y,z],[x+Math.cos(a)*l,y+d.in(-.25,.35),z-Math.sin(a)*l],d.in(.010,.020),{...plain,c:shade(0x9d9ba6,d.in(.4,1.1)),r:.6},3);}
    // quays, and the wall of the opposite bank
    m.box(-33.9,WATER-1,-46,-33,-13.2,10,paint('concrete',0x5e5851,{g:.9}),'rtk');m.box(-16.35,WATER-1,-11.7,-15.1,-13.6,41,paint('concrete',0x5e5851,{g:.9}),'rtk');m.box(-1.6,WATER-1,-33,-.1,-13.8,46,paint('concrete',0x5e5851,{g:.9}),'ltk');
    for(let i=0;i<14;i++){const z=d.in(-30,44);m.box(-15.3,WATER-.6,z,-14.9,-13.1,z+.16,wood,'lrtkf');}
    // a sampan, tied up under a lamp
    m.at(-9.6,WATER,14.5,.32,()=>{const hull=paint('wood',0x4a3a2e,{r:.7,g:.6,turn:true});m.sheet((u,v)=>{const s=u*2-1,b=(1-s*s*.75)*1.0*Math.sin(v*Math.PI/1),a=(v-.5)*Math.PI;return [Math.sin(a)*(1-Math.pow(Math.abs(s),3)*.8)*.95,.42*Math.pow(Math.abs(s),2.4)+.46-Math.cos(a)*.62+0*b,s*3.6];},18,10,hull,{two:true,metric:[7,2]});m.floor(-.7,-2.9,.7,2.9,.22,{...hull,c:0x5b4838});m.sheet((u,v)=>{const a=(v-.5)*Math.PI*1.02;return [Math.sin(a)*.86,.42+Math.cos(a)*1.02,-1.5+u*2.8];},10,10,paint('ribbed',0x6e5a40,{r:.9,g:.7}),{two:true,metric:[2.8,2.8]});m.bar([.1,.3,-3.1],[.1,2.3,-3.1],.03,wood,5);m.lathe(.1,2.0,-3.1,[[.03,0],[.09,.03],[.10,.16],[.03,.21]],iron,8);m.sphere(.1,2.1,-3.1,.05,lamp(0xffb45c,.62),8);m.bar([.5,.6,2.2],[.9,1.0,5.2],.025,wood,4);clutter(m,random(9),-.5,.5,.24,1.6,2.8,5,.4);});
    for(let i=0;i<5;i++)m.tube(Mesher.sag([-33,d.in(-6,4),-12-i*6.7],[-1.0,d.in(-8,-3),-14-i*5.2],d.in(1.2,2.6),12),.010,iron,3);
  });
}
export function buildFar(m:Mesher){towers(m);behind(m);mass(m);canal(m);}
export {TOWER,DARK,bars,blend,pvc,rust,leaves,onFace,WALK};
export type {Dress,Paint};
