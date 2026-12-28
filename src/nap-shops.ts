import {Mesher,paint,shade,random,type Paint,type V3} from './nap-kit.ts';
import {SIGNS} from './nap-signs.ts';
import {KERB,PASSAGE,SHOPS} from './nap-plan.ts';
import {CEMENT,CONCRETE,DARK,GRANITE,METAL,den,glassPaint,recess,skin,tuft,wall,type Hole} from './nap-facades.ts';
import {BAMBOO,DARKWOOD,ENAMEL,WOOD,basin,bicycle,bottle,broom,bucket,cooler,counter,crate,crt,enamelCup,floorFan,foldingTable,freezer,halfMelon,melon,melonSlice,newspaper,palmFan,plantPot,plastic,plasticStool,radio,recliner,slippers,strawHat,teaJar,thermos,washer,woodStool,bambooChair,abacus,telephone} from './nap-things.ts';

/** 午安镇 · the passage you arrive through and the three shops whose doors were left open. */
export interface Shell{x0:number;x1:number;z0:number;z1:number;y:number;h:number}
type SideName='n'|'s'|'w'|'e';
/** Draw on the inside of a wall: u to the right, v up, w into the room. */
export function onWall(m:Mesher,S:Shell,side:SideName,fn:(width:number)=>void){
  const {x0,x1,z0,z1,y}=S;
  if(side==='n')m.frame([x0,y,z0],[1,0,0],[0,0,1],()=>fn(x1-x0));else if(side==='s')m.frame([x1,y,z1],[-1,0,0],[0,0,-1],()=>fn(x1-x0));
  else if(side==='w')m.frame([x0,y,z1],[0,0,-1],[1,0,0],()=>fn(z1-z0));else m.frame([x1,y,z0],[0,0,1],[-1,0,0],()=>fn(z1-z0));
}
/** The same dark, round the openings of a wall that has some. */
const behind=(m:Mesher,w:number,h:number,holes:readonly Hole[])=>wall(m,-.07,w+.07,-.07,h+.07,holes.map(q=>({u0:q.u0-.03,u1:q.u1+.03,v0:q.v0>.02?q.v0-.03:-.07,v1:q.v1+.03})),HOLLOW,-.07);
/** Two paints and a line between them: the inside of every public room of the century. */
export function clad(m:Mesher,S:Shell,side:SideName,low:Paint,high:Paint,o:{dado?:number;holes?:Hole[];line?:number;skirt?:Paint}={}){
  const d=o.dado??1.3;onWall(m,S,side,w=>{wall(m,0,w,0,d,o.holes??[],low,0,.75,.35);wall(m,0,w,d,S.h,o.holes??[],high,0,.3,.6);if(o.holes)behind(m,w,S.h,o.holes);if(o.line!==undefined&&!o.holes)m.box(0,d-.012,0,w,d+.012,.004,paint('plain',o.line,{r:.4}),'f');if(o.skirt&&!o.holes)m.box(0,0,0,w,.12,.012,o.skirt,'ft');});
}
const HOLLOW=paint('plain',0x2a2622,{r:1,g:.1});
/** The dark behind the plaster: a second, larger box, so that no seam between two walls ever shows the sky and no sun comes down through the floor above. */
export function liner(m:Mesher,S:Shell,sides='wentb'){const e=.07,x0=S.x0-e,x1=S.x1+e,z0=S.z0-(sides.includes('n')?e:0),z1=S.z1+e,y0=S.y-e,y1=S.y+S.h+e,p=HOLLOW;
  if(sides.includes('t')){m.ceiling(x0,z0,x1,z1,y1,p);m.floor(x0,z0,x1,z1,y1+.05,p);}if(sides.includes('b'))m.floor(x0,z0,x1,z1,y0,p);
  if(sides.includes('w'))m.quad([x0,y0,z1],[x0,y0,z0],[x0,y1,z0],[x0,y1,z1],p);if(sides.includes('e'))m.quad([x1,y0,z0],[x1,y0,z1],[x1,y1,z1],[x1,y1,z0],p);
  if(sides.includes('n'))m.quad([x0,y0,z0],[x1,y0,z0],[x1,y1,z0],[x0,y1,z0],p);
}
export const tubeLamp=(m:Mesher,x:number,y:number,z:number,along:'x'|'z'='x',lit=0,len=1.22)=>m.in('trim',()=>m.at(x,y,z,along==='x'?0:Math.PI/2,()=>{m.box(-len/2-.02,-.02,-.03,len/2+.02,.05,.03,paint('plain',0xe9e9e2,{r:.5}));m.tube([[-len/2,-.055,0],[len/2,-.055,0]],.018,paint('plain',0xf6f7f2,{r:.3,e:lit,g:.05}),8);for(const s of [-1,1])m.box(s*len/2-.02,-.08,-.02,s*len/2+.02,0,.02,ENAMEL);m.bar([-len*.3,.05,0],[-len*.3,.34,0],.004,METAL.dark,3);m.bar([len*.3,.05,0],[len*.3,.34,0],.004,METAL.dark,3);}));
const LIME=paint('plaster',0xf3f0e4,{r:.95,g:.20}),CEIL=paint('plaster',0xf0ede1,{r:.95,g:.18});
const conduit=(m:Mesher,pts:V3[],r=.010)=>m.in('trim',()=>m.tube(pts,r,METAL.pvc,5));
const switchBox=(m:Mesher,u:number,v:number)=>m.in('trim',()=>{m.slab(u-.04,v-.04,0,u+.04,v+.04,.018,ENAMEL,.004);m.box(u-.012,v-.02,.018,u+.012,v+.02,.024,ENAMEL);});

export function passage(m:Mesher){
  const S:Shell={x0:PASSAGE.x0,x1:PASSAGE.x1,z0:0,z1:6.24,y:KERB,h:PASSAGE.height-KERB},green=paint('plaster',0x74a68f,{r:.34,g:.75}),r=random(5);
  m.floor(S.x0,0,S.x1,6.54,KERB,paint('terrazzo',0xeae4d6,{r:.16,g:.7}));m.ceiling(S.x0,0,S.x1,6.28,PASSAGE.height,paint('plaster',0xd9d4c5,{r:.95,g:.7}));
  liner(m,S,'wetb');clad(m,S,'w',green,LIME,{line:0x2f5f4a});clad(m,S,'e',green,LIME,{line:0x2f5f4a});
  // the far wall, and the iron door you came in by
  const dw=1.0,dh=2.42;onWall(m,S,'s',W=>{const h:Hole[]=[{u0:W/2-dw,u1:W/2+dw,v0:0,v1:dh}];wall(m,0,W,0,1.3,h,green,0,.75,.4);wall(m,0,W,1.3,S.h,h,LIME,0,.3,.6);behind(m,W,S.h,h);recess(m,W/2-dw,0,W/2+dw,dh,.30,CEMENT,'lrt');m.box(W/2-dw-.07,0,0,W/2-dw,dh+.07,.03,paint('rust',0x4d7f6a,{r:.5}),'flrt');m.box(W/2+dw,0,0,W/2+dw+.07,dh+.07,.03,paint('rust',0x4d7f6a,{r:.5}),'flrt');m.box(W/2-dw,dh,0,W/2+dw,dh+.07,.03,paint('rust',0x4d7f6a,{r:.5}),'ftb');m.sign('n_shh',W/2-.11,dh+.16,.012,{});});
  // left: letter boxes, then the notice board
  onWall(m,S,'w',()=>{const g=paint('rust',0x3f7f62,{r:.38,s:.08,g:.45});m.box(1.0,1.02,0,2.8,1.98,.20,g,'flrtb');m.in('trim',()=>{for(let i=0;i<6;i++)for(let j=0;j<4;j++){const a=1.02+i*.296,b=1.04+j*.232;m.slab(a,b,.20,a+.284,b+.22,.212,g,.004);m.box(a+.05,b+.155,.212,a+.234,b+.175,.2145,DARK,'f');m.sphere(a+.142,b+.07,.216,.010,METAL.steel,6);if(r()<.22)m.box(a+.07,b+.15,.21,a+.21,b+.18,.27+r()*.05,paint('plain',0xf1ecdc,{r:.9}));}});m.sign('lb_box',1.35,2.03,.012,{g:.3});
    m.sign('n_chalk',3.35,1.12,.045,{w:2.3,h:1.15,r:.9,g:.35});m.box(3.29,1.06,0,5.71,2.33,.04,DARKWOOD,'flrtb');m.in('trim',()=>{m.box(3.29,1.04,.04,5.71,1.07,.10,DARKWOOD);for(let i=0;i<4;i++)m.box(3.6+i*.19,1.07,.06,3.67+i*.19,1.082,.072,paint('plain',[0xf4f4ee,0xf0b8b8,0xf4f4ee,0xf0dc88][i],{r:1}));});});
  // right: electricity meters, a slate of phone numbers, bicycles that share one lock
  onWall(m,S,'e',()=>{m.sign('d_flyers',3.05,1.42,.008,{w:1.1,h:.72,g:.1});m.sign('n_cat',2.55,1.35,.01,{});m.sign('n_rent',4.35,1.75,.01,{});m.sign('d_flyers',4.55,1.05,.008,{w:.8,h:.55,g:.1,crop:[0,0,.7,1]});
    m.box(.55,1.55,0,1.65,2.45,.10,paint('wood',0x8a6a48,{r:.7,g:.6}),'flrtb');m.in('trim',()=>{for(let i=0;i<3;i++)for(let j=0;j<2;j++){const a=.62+i*.34,b=1.62+j*.42;m.slab(a,b,.10,a+.24,b+.32,.19,paint('plain',0x2a2c2e,{r:.3}),.02);m.sheet((u,v)=>{const q=-u*6.2832;return [a+.12+Math.cos(q)*.085*v,b+.19+Math.sin(q)*.085*v,.192];},14,1,paint('plain',0xe9e8dc,{r:.2}));m.box(a+.05,b+.05,.19,a+.19,b+.08,.193,ENAMEL,'f');}m.tube([[1.1,2.45,.05],[1.1,2.8,.03],[1.12,2.92,.02]],.02,METAL.pvc,6);});});
  bicycle(m,1.18,KERB,2.05,Math.PI/2+.02,0x1c1f22,{seat:true,lean:.13});bicycle(m,1.24,KERB,3.95,-Math.PI/2+.05,0x2f5fa8,{lady:true,basket:true,lean:-.13});m.block(.85,1.1,1.6,4.7,0,1.2);
  broom(m,-1.42,KERB,5.75,Math.PI/2,.12);bucket(m,-1.33,KERB,5.35,0x3f78b8);
  // someone had been sitting here for the draught
  bambooChair(m,-1.05,KERB,.95,Math.PI/2-.3,.92);palmFan(m,-1.03,KERB+.40,.96,.6);woodStool(m,-1.18,KERB,1.62,.3);halfMelon(m,-1.18,KERB+.26,1.62,.115);slippers(m,-.63,KERB+.004,.90,-Math.PI/2+.25,0x9a5a3a);m.block(-1.6,.55,-.78,1.9,0,.9);
  // one bulb under an enamel shade, its cord, and the damp
  m.in('trim',()=>{m.bar([0,2.72,3.1],[0,3.1,3.1],.004,METAL.rubber,4);m.lathe(0,2.60,3.1,[[.17,0],[.15,.05],[.05,.11],[.03,.13],[0,.135]],paint('plain',0x3f7f62,{r:.3}),18);m.sheet((u,v)=>{const a=-u*6.2832,q=.168*(1-v)+.03*v;return [Math.sin(a)*q,2.60+.10*v,3.1+Math.cos(a)*q];},18,2,ENAMEL);m.sphere(0,2.575,3.1,.038,paint('plain',0xf4ead0,{r:.1,g:.05}),10,1.25);});
  conduit(m,[[-1.585,KERB,5.0],[-1.585,2.9,5.0],[-1.585,2.95,3.1],[-.5,3.08,3.1],[0,3.085,3.1]]);
  onWall(m,S,'w',()=>m.sign('d_drip',4.9,1.25,.007,{w:.8,h:1.6,g:0}));m.in('trim',()=>{m.bar([-1.50,KERB,6.12],[-1.50,PASSAGE.height,6.12],.055,METAL.pvc,9);m.bar([1.51,KERB,6.12],[1.51,PASSAGE.height,6.12],.038,METAL.iron,8);});
}

/** 大众照相馆. Half a county had its hundred-day portrait taken in front of this lake. */
export function photo(m:Mesher){
  const q=SHOPS.photo,S:Shell={x0:q.x0,x1:q.x1,z0:q.z0,z1:-25.24,y:q.floor,h:q.height-.02},[d0,d1]=q.door,cream=paint('plaster',0xece0c0,{r:.95,g:.4}),brown=paint('wood',0x8f6a48,{r:.5,g:.45}),Y=q.floor;
  m.floor(S.x0,S.z0,S.x1,S.z1,Y,paint('floor',0xd9b896,{r:.22,g:.5}));m.ceiling(S.x0,S.z0,S.x1,S.z1,Y+S.h,CEIL);
  liner(m,S);clad(m,S,'w',brown,cream,{dado:1.0,line:0x5a3f2a});clad(m,S,'e',brown,cream,{dado:1.0,line:0x5a3f2a});clad(m,S,'n',brown,cream,{dado:1.0});
  const flip=(x:number)=>S.x1-x,win=[-13.75,-9.9] as const;clad(m,S,'s',brown,cream,{dado:1.0,holes:[{u0:flip(d1),u1:flip(d0),v0:0,v1:2.62},{u0:flip(win[1]),u1:flip(win[0]),v0:.45,v1:2.62}]});
  // ---- street front
  m.frame([-14.5,0,-25],[1,0,0],[0,0,1],()=>{const U=(x:number)=>x+14.5,t=paint('mosaic',0x9a5a42,{r:.35,g:.4});wall(m,.55,7.45,KERB,3.02,[{u0:U(win[0]),u1:U(win[1]),v0:.75,v1:2.92},{u0:U(d0),u1:U(d1),v0:Y,v1:2.92}],t,-.02,.6,.4);recess(m,U(win[0]),.75,U(win[1]),2.92,.22,t);recess(m,U(d0),Y,U(d1),2.92,.24,t,'lrt');m.box(U(d0)-.08,KERB-.02,-.24,U(d1)+.08,Y,.30,GRANITE,'flrt');m.box(U(win[0])-.05,.69,-.2,U(win[1])+.05,.76,.06,GRANITE,'flrtb');
    const a=U(win[0]),b=U(win[1]);for(const u of [a,(a+b)/2-.03,b-.06])m.box(u,.76,-.16,u+.06,2.92,-.09,METAL.alu,'flrk');m.box(a,2.86,-.16,b,2.92,-.09,METAL.alu,'fbk');for(const [p,s] of [[a+.06,(a+b)/2-.03],[(a+b)/2+.03,b-.06]])m.in('pane',()=>m.quad([p,.76,-.12],[s,.76,-.12],[s,2.86,-.12],[p,2.86,-.12],glassPaint(0xd5e4e2,.31,0,0),{uv:[p,0,s,0,s,2,p,2]}));});
  // the window everyone stopped at to look for someone they knew
  {const [a,b]=win,z=-26.05;m.floor(a,z,b,-25.1,.78,paint('cloth',0x7a1f22,{g:.2}));m.ceiling(a,z,b,-25.1,2.9,paint('plain',0xd9d2c0));for(const [x,s] of [[a,1],[b,-1]] as const)m.quad(s>0?[x,.78,-25.215]:[x,.78,z],s>0?[x,.78,z]:[x,.78,-25.215],s>0?[x,2.9,z]:[x,2.9,-25.215],s>0?[x,2.9,-25.215]:[x,2.9,z],paint('plaster',0xe0d5bb));m.box(a,Y,z-.03,b,2.92,z-.02,brown,'k');m.in('cloth',()=>m.sheet((u,v)=>[a+(b-a)*u,.78+2.12*v,z+.05+.035*Math.sin(u*70)],70,1,paint('cloth',0x8f2428,{r:.9,g:.15}),{metric:[3.8,2.1]}));
    ['st1','st2','st3','st4'].forEach((n,i)=>{const s=SIGNS[n],k=i===1?1.18:.94,w=s[4]*k,h=s[5]*k,x=a+.55+i*.92,y=.82+(i%2?.16:.30);m.at(x,y,z+.42+(i%2)*.14,(1.5-i)*.09,()=>m.tilt(0,0,0,-.10,0,()=>{const f=paint('wood',0xc79a4a,{r:.3,s:.25});m.box(-w/2-.055,-.055,-.02,w/2+.055,0,.03,f,'flrtb');m.box(-w/2-.055,h,-.02,w/2+.055,h+.055,.03,f,'flrtb');m.box(-w/2-.055,0,-.02,-w/2,h,.03,f,'flr');m.box(w/2,0,-.02,w/2+.055,h,.03,f,'flr');m.sign(n,-w/2,0,.004,{scale:k,r:.18});}));});tubeLamp(m,(a+b)/2,2.86,-25.4,'x',.55,3.0);m.block(a,z-.05,b,-25,0,3);}
  // two glass leaves pushed inwards
  for(const [x,s] of [[d0+.02,1],[d1-.02,-1]] as const)m.at(x,Y,-25.2,s>0?Math.PI/2+.12:Math.PI/2-.12,()=>{m.box(0,0,-.02,.05,2.55,.02,METAL.alu,'flrkt');m.box(.80,0,-.02,.85,2.55,.02,METAL.alu,'flrkt');m.box(0,0,-.02,.85,.16,.02,METAL.alu,'fkt');m.box(0,2.48,-.02,.85,2.55,.02,METAL.alu,'fkb');m.in('pane',()=>m.quad([.05,.16,0],[.80,.16,0],[.80,2.48,0],[.05,2.48,0],glassPaint(0xd5e4e2,.8,0,0),{uv:[0,0,.8,0,.8,2.4,0,2.4]}));});
  // ---- the lake
  const bs=SIGNS.backdrop,bx=-10.95,by=Y+.02;m.sign('backdrop',bx-bs[4]/2,by+.14,S.z0+.10,{r:.95,g:.15});m.in('trim',()=>{m.tube([[bx-2.45,by+3.32,S.z0+.10],[bx+2.45,by+3.32,S.z0+.10]],.045,WOOD,10);});
  m.sheet((u,v)=>[bx-bs[4]/2+bs[4]*u,by+.14*(1-Math.sin(v*Math.PI/2)),S.z0+.10+1.35*(1-v)-.0*v],1,6,paint('cloth',0x8fa58c,{r:.95,g:.5}),{metric:[4.6,1.4]});
  // stool, plastic roses, a rocking horse for the brave
  m.in('trim',()=>{m.cyl(-10.95,Y,-29.75,.17,.03,METAL.dark,16);m.bar([-10.95,Y,-29.75],[-10.95,Y+.5,-29.75],.025,METAL.steel,8);m.lathe(-10.95,Y+.5,-29.75,[[.16,0],[.175,.02],[.175,.05],[0,.075]],paint('plain',0x8f2428,{r:.4}),18);});
  plantPot(m,-13.0,Y,-30.6,.15,4,.95,3,0xe9e4d4);plantPot(m,-8.75,Y,-30.75,.15,4,.85,8,0x3f78a8);horse(m,-12.55,Y,-29.2,.7);
  // the camera nobody was ever allowed to touch: bellows, brass, black cloth
  m.in('trim',()=>m.at(-10.9,Y,-27.55,Math.PI,()=>{const w=paint('wood',0x8a5230,{r:.28,g:.2}),b=paint('plain',0xc79a4a,{r:.25,s:.8,g:.2}),k=paint('cloth',0x17181a,{r:.95});for(const a of [.5,2.6,4.7])m.bar([0,1.05,0],[Math.sin(a)*.42,0,Math.cos(a)*.42],.02,w,6);m.cyl(0,1.02,0,.10,.07,w,14);m.box(-.17,1.09,-.32,.17,1.12,.26,w);m.slab(-.18,1.12,-.34,.18,1.50,-.26,w,.01);m.slab(-.14,1.14,.16,.14,1.46,.21,w,.01);for(let i=0;i<9;i++){const t=i/9,z0=-.26+t*.42,z1=z0+.0467,a=.165-.045*t,h=.165-.045*t;const q=(z:number,k2:number,p:number):V3[]=>[[-a*k2,1.30-h*k2,z],[a*k2,1.30-h*k2,z],[a*k2,1.30+h*k2,z],[-a*k2,1.30+h*k2,z]].map(v=>v as unknown as V3);const e0=q(z0,.86,0),e1=q((z0+z1)/2,1,0),e2=q(z1,.86,0);for(const [p,s] of [[e0,e1],[e1,e2]] as const)for(let j=0;j<4;j++){const n=(j+1)%4;m.quad(p[j],s[j],s[n],p[n],paint('plain',0x5a1f1c,{r:.7}));m.quad(p[n],s[n],s[j],p[j],paint('plain',0x5a1f1c,{r:.7}));}}
    m.at(0,1.30,.21,0,()=>{m.tube([[0,0,0],[0,0,.13]],.062,b,18);m.tube([[0,0,.10],[0,0,.14]],.072,b,18);m.sheet((u,v)=>{const a=-u*6.2832;return [Math.cos(a)*.055*v,Math.sin(a)*.055*v,.142-.02*(1-v)];},16,2,paint('plain',0x0d1016,{r:.03,s:.2,g:0}));});m.in('cloth',()=>m.sheet((u,v)=>{const a=(u-.5)*2;return [a*.27*(1+.08*v),1.55-.52*Math.pow(Math.abs(a),2.2)-.0*v-.10*v*v,-.18-.42*v];},16,5,k,{two:true}));m.tube([[.17,1.2,-.2],[.30,.9,-.1],[.26,.7,.1],[.34,.66,.15]],.006,paint('plain',0x9a3a2a),5);m.sphere(.345,.64,.16,.034,paint('plain',0x9a3a2a,{r:.4}),10);}));m.block(-11.3,-27.95,-10.5,-27.1);
  // two umbrellas. Somebody forgot to switch one of them off
  for(const [x,a,on] of [[-13.15,.6,0],[-8.55,-.6,1]] as const)m.at(x,Y,-28.4,Math.PI+a*-1,()=>m.in('trim',()=>{for(const b of [0,2.09,4.18])m.bar([0,.5,0],[Math.sin(b)*.42,0,Math.cos(b)*.42],.011,METAL.dark,5);m.bar([0,.3,0],[0,2.15,0],.013,METAL.dark,6);m.slab(-.07,2.05,-.14,.07,2.25,.12,METAL.dark,.02);m.at(0,2.15,.25,0,()=>m.tilt(0,0,0,.35,0,()=>{for(let i=0;i<8;i++){const a0=i/8*6.2832,a1=(i+1)/8*6.2832;m.sheet((u,v)=>{const t=a0+(a1-a0)*u,s=1-.06*Math.sin(Math.PI*u)*v,R=.50*v*s;return [Math.cos(t)*R,Math.sin(t)*R,.02+.20*v*v];},3,4,paint('plain',on?0xffe9c8:0xf4f2ea,{r:.7,g:.02,e:on?.27:0}),{});m.sheet((u,v)=>{const t=a1+(a0-a1)*u,s=1-.06*Math.sin(Math.PI*u)*v,R=.50*v*s;return [Math.cos(t)*R,Math.sin(t)*R,.021+.20*v*v];},3,4,paint('plain',on?0xffe4bc:0xf4f2ea,{r:.7,g:.02,e:on?.68:0}),{});}if(on)m.sphere(0,0,.10,.05,paint('plain',0xfff2dc,{e:.9,g:0}),10);m.bar([0,0,-.3],[0,0,.1],.006,METAL.steel,4);}));}));
  // counter by the door, sample prints under the glass, and one small silver camera left on top
  counter(m,-7.35,Y,-28.0,-Math.PI/2,2.4,.55,.92,0x9a6b43,undefined,'felt');m.block(-7.65,-29.2,-7.05,-26.8);m.at(-7.35,Y+.925,-28.0,-Math.PI/2,()=>{m.frame([0,.003,0],[1,0,0],[0,1,0],()=>{['st1','st3','st2'].forEach((n,i)=>m.sign(n,-1.0+i*.24,-.12,0,{w:.17,h:.225}));});});
  thermos(m,-7.25,Y+.92,-29.0,0xc93a30);teaJar(m,-7.42,Y+.92,-28.85);m.at(-7.55,Y+.925,-27.86,-Math.PI/2,()=>m.tilt(0,0,0,-.35,0,()=>m.sign('lb_cam',-.13,0,0,{})));newspaper(m,-7.35,Y+.925,-27.0,-Math.PI/2+.2);radio(m,-7.22,Y+.92,-28.4,-Math.PI/2);bambooChair(m,-7.35,Y,-29.75,-.2);palmFan(m,-7.35,Y+.40,-29.75,2.2);
  // film boxes, a wall of small faces, a calendar, the clock
  onWall(m,S,'e',()=>{const r=random(9);m.in('trim',()=>{for(let j=0;j<3;j++){m.box(.6,1.55+j*.33,0,2.9,1.57+j*.33,.20,WOOD);let u=.65;while(u<2.8){const w=.07+r()*.05,c=[0xe8bb3a,0x3f9a68,0xf0ece0,0xc93a30,0x3f78b8][Math.floor(r()*5)];if(r()<.86)m.slab(u,1.57+j*.33,.03,u+w,1.57+j*.33+.06+r()*.10,.15,paint('plain',c,{r:.35,g:.2}),.004);u+=w+.008;}}});m.sign('clk1',3.55,2.35,.03,{w:.42,h:.42});m.sign('n_calendar',4.2,1.75,.012,{});m.sign('n_hours',4.95,1.72,.012,{});});
  onWall(m,S,'w',W=>{for(let i=0;i<4;i++)for(let j=0;j<2;j++){const n=['st2','st4','st1','st3'][(i+j*2)%4];const u=.55+i*.72,v=1.32+j*.86;m.box(u-.03,v-.03,0,u+.53,v+.69,.02,DARKWOOD,'flrtb');m.sign(n,u,v,.024,{w:.5,h:.66,r:.15,crop:[.0,.0,1,1]});}void W;});
  // darkroom: a red line under the curtain
  onWall(m,S,'w',W=>{const u=W-1.65;m.box(u-.06,0,0,u,2.2,.05,DARKWOOD,'flr');m.box(u+1.0,0,0,u+1.06,2.2,.05,DARKWOOD,'flr');m.box(u-.06,2.2,0,u+1.06,2.27,.05,DARKWOOD,'flrtb');m.panel(u,0,u+1,.09,.006,paint('plain',0xff3520,{e:.55,g:0}));m.in('cloth',()=>m.sheet((a,b)=>[u+a,.08+2.1*b,.035+.022*Math.sin(a*44)],40,1,paint('cloth',0x28262b,{r:.95,g:.15}),{metric:[1,2.1]}));m.sign('n_shh',u+1.16,1.6,.012,{});});
  tubeLamp(m,-10.6,Y+S.h-.36,-28.3,'x',0);
}
function horse(m:Mesher,x:number,y:number,z:number,ry:number){m.in('trim',()=>m.at(x,y,z,ry,()=>{const w=paint('plain',0xf0ece0,{r:.3,g:.35}),r=paint('plain',0xc93a30,{r:.3}),b=paint('plain',0x3f78b8,{r:.3});for(const s of [-1,1]){m.tube(Array.from({length:11},(_,i)=>{const a=-.75+i*.15;return [Math.sin(a)*.62,.62-Math.cos(a)*.60,s*.15] as V3;}),.018,r,6);for(const [a,q] of [[-.22,-.30],[.20,.30]])m.bar([a,.42,s*.075],[q,.06,s*.15],.026,w,7);}m.tube([[-.26,.46,0],[0,.45,0],[.22,.47,0]],.105,w,12,.10);m.tube([[.20,.50,0],[.30,.66,0],[.33,.76,0]],.075,w,10,.06);m.tube([[.31,.78,0],[.40,.74,0],[.49,.68,0]],.062,w,10,.042);for(const s of [-1,1]){m.sphere(.39,.785,s*.052,.012,METAL.dark,6);m.bar([.31,.83,s*.03],[.31,.89,s*.04],.014,w,5);}m.slab(-.14,.545,-.095,.10,.575,.095,r,.01);m.tube([[.18,.60,0],[.25,.75,0],[.28,.86,0]],.028,b,6,.018);m.tube([[-.34,.48,0],[-.44,.40,0],[-.46,.25,0]],.026,b,6,.01);m.bar([.33,.70,-.13],[.33,.70,.13],.011,WOOD,6);}));}

/** 小芳冷饮. The compressor hums a B flat; everything else has stopped. */
export function coldShop(m:Mesher){
  const q=SHOPS.cold,S:Shell={x0:q.x0,x1:q.x1,z0:q.z0,z1:-25.24,y:q.floor,h:q.height-.02},[d0,d1]=q.door,tile=paint('square',0xa9d4d8,{r:.16,g:.4}),Y=q.floor;
  m.floor(S.x0,S.z0,S.x1,-25.262,Y,paint('floor',0xf0ead8,{r:.16,g:.5}));m.ceiling(S.x0,S.z0,S.x1,S.z1,Y+S.h,CEIL);const back:Hole={u0:6.0,u1:6.95,v0:0,v1:2.1};
  liner(m,S,'wetb');clad(m,S,'w',tile,LIME,{dado:1.5,line:0x3f8fbf});clad(m,S,'e',tile,LIME,{dado:1.5,line:0x3f8fbf});clad(m,S,'n',tile,LIME,{dado:1.5,holes:[back]});const f=(x:number)=>S.x1-x;clad(m,S,'s',tile,LIME,{dado:1.5,holes:[{u0:f(d1),u1:f(d0),v0:0,v1:2.73},{u0:f(d0-.35),u1:f(q.x0+.25),v0:.66,v1:2.58}]});
  // bead curtain to the back room, half drawn, swinging as though somebody had just gone through
  onWall(m,S,'n',()=>{m.box(back.u0-.07,0,0,back.u0,2.17,.05,DARKWOOD,'flr');m.box(back.u1,0,0,back.u1+.07,2.17,.05,DARKWOOD,'flr');m.box(back.u0-.07,2.1,0,back.u1+.07,2.17,.05,DARKWOOD,'flrtb');den(m,back.u0-.5,back.u1+.5,0,2.4,1.5,paint('plaster',0xb9c4b8,{r:.95,g:.4}));m.in('trim',()=>{const c=[0x4fa8c8,0xf0ece0,0xe88aa0,0xf0ece0];for(let i=0;i<26;i++){const u=back.u0+.02+i*.036;m.sheet((a,b)=>[u+(a-.5)*.016,2.1-2.0*b,.01+.004*Math.sin(b*160)],1,40,paint('plain',c[(i>>2)%4],{r:.12,g:.05}),{two:true,sway:(_a,b)=>.10*b*b});}});});
  // ---- counter along the west side
  counter(m,-5.55,Y,-27.55,Math.PI/2,3.0,.55,.95,0xd8cdb0,'sh_snack','board');m.block(-5.9,-29.1,-5.2,-26.0);
  const top=Y+.955;m.in('trim',()=>{const r=random(31);for(let i=0;i<5;i++){const z=-28.75+i*.24;m.lathe(-5.62,top,z,[[0,0],[.075,.004],[.085,.03],[.085,.17],[.06,.20]],paint('plain',[0xe8504a,0xf3c23c,0x79c36a,0xf39ab6,0xef8a35][i],{r:.12,s:.05,g:0}),12);m.lathe(-5.62,top+.20,z,[[.062,0],[.066,.02],[.05,.045],[0,.05]],paint('plain',0xc93a30,{r:.35}),12);}void r;
    // telephone, abacus, a school exercise book with prices
telephone(m,-5.56,top,-27.14,Math.PI/2);abacus(m,-5.55,top,-26.66,Math.PI/2+.12);});newspaper(m,-5.55,top,-26.2,Math.PI/2+.15);
  onWall(m,S,'w',()=>{for(let i=0;i<2;i++){m.box(1.0+i*1.55,1.62,0,2.5+i*1.55,2.95,.03,WOOD,'flrt');m.sign(i?'sh_cig':'sh_drink',1.03+i*1.55,1.65,.24,{w:1.44,h:1.26});m.box(1.0+i*1.55,1.62,.03,1.02+i*1.55,2.95,.24,WOOD,'lrf');m.box(2.48+i*1.55,1.62,.03,2.5+i*1.55,2.95,.24,WOOD,'lrf');m.box(1.0+i*1.55,2.92,.03,2.5+i*1.55,2.95,.26,WOOD);}m.sign('clk1',4.35,2.35,.03,{w:.46,h:.46});});
  // ---- the freezer, a price board, the cooler
  freezer(m,-3.95,Y,-26.05,0,1.5);m.block(-4.75,-26.4,-3.15,-25.7);freezer(m,1.45,Y,-27.1,-Math.PI/2,1.35,false);m.block(1.05,-27.8,1.9,-26.4);cooler(m,-4.75,Y,-30.22,0);cooler(m,-4.08,Y,-30.22,0);m.block(-5.1,-30.6,-3.7,-29.9);
  onWall(m,S,'n',()=>{m.sign('n_price',2.85,1.45,.03,{scale:1.15,g:.1});m.sign('n_calendar',4.3,1.6,.012,{scale:1.1});m.sign('film3',5.0,1.05,.012,{w:.72,h:1.05});});onWall(m,S,'e',()=>{m.sign('n_self',2.4,1.75,.012,{});m.sign('lb_quit',1.1,1.62,.012,{});});
  // ---- tables: straws still wet
  foldingTable(m,-1.55,Y,-28.75,.12);foldingTable(m,.55,Y,-29.25,-.2,.42,.72,paint('plain',0xe9d9a8,{r:.25,g:.4}));
  const t1=Y+.72;bottle(m,-1.72,t1,-28.9,0xe8892b,1,true);bottle(m,-1.35,t1,-28.62,0xe8892b,0,true);halfMelon(m,-1.52,t1,-28.6,.10);melonSlice(m,-1.78,t1+.0,-28.58,.6,.9);bottle(m,.62,t1,-29.4,0x9ccf7a,1,true);enamelCup(m,.38,t1,-29.1);palmFan(m,.72,t1+.005,-29.12,1.2);newspaper(m,.42,t1+.002,-29.38,.3);
  for(const [x,z,a,c] of [[-2.2,-28.7,.1,0xc93a30],[-1.5,-29.42,.6,0xc93a30],[-.92,-28.72,-.2,0x3f78b8],[.5,-28.6,.3,0xc93a30],[1.15,-29.4,.2,0x3f9a68],[-.12,-29.35,-.4,0xc93a30]] as const)plasticStool(m,x,Y,z,a,c);m.block(-1.98,-29.2,-1.12,-28.3,0,.8);m.block(.1,-29.7,1.0,-28.8,0,.8);
  // ---- the owner's place, still warm
  recliner(m,-3.15,Y,-29.0,-.55);strawHat(m,-2.62,Y+.02,-28.28,.4,.1);slippers(m,-2.98,Y+.004,-27.72,.5,0xe88aa0);m.block(-3.55,-29.7,-2.75,-28.3,0,.9);floorFan(m,-1.0,Y,-27.45,-2.45,0x8fc4d8,1.15,false);m.block(-1.15,-27.6,-.85,-27.3);
  // television on its bracket, tuned to nothing: it is Tuesday
  m.in('trim',()=>{m.box(1.2,2.36,-30.45,1.98,2.40,-29.75,METAL.iron);m.bar([1.9,2.38,-29.85],[1.98,2.0,-29.85],.012,METAL.iron,4);m.bar([1.9,2.38,-30.4],[1.98,2.0,-30.4],.012,METAL.iron,4);});crt(m,1.52,2.40,-30.12,-.62,.82,'tv_card',0x2b2d30);
  for(let i=0;i<3;i++)crate(m,-.35+(i===2?.24:i*.5),Y+(i===2?.245:0),-30.38,0,i===1?0x3f78b8:0xc93a30,.6,i+2);m.block(-.65,-30.6,.45,-30.15);bucket(m,1.72,Y,-25.7,0x3f9a68);broom(m,1.86,Y,-28.35,-Math.PI/2,.10);
  tubeLamp(m,-2.0,Y+S.h-.35,-28.0,'x',0);tubeLamp(m,-4.4,Y+S.h-.35,-28.0,'z',0);onWall(m,S,'e',()=>switchBox(m,4.6,1.4));conduit(m,[[1.985,Y+1.4,-25.95],[1.985,Y+3.2,-25.95],[1.985,Y+3.22,-28.0],[-2.0,Y+3.26,-28.0]],.008);
}

/** 宏达家电维修部: forty screens, one picture. */
export function repairShop(m:Mesher){
  const q=SHOPS.repair,S:Shell={x0:q.x0,x1:q.x1,z0:q.z0,z1:-25.24,y:q.floor,h:q.height-.02},[d0,d1]=q.door,low=paint('plaster',0x7fa3b0,{r:.4,g:.6}),Y=q.floor,r=random(77);
  m.floor(S.x0,S.z0,S.x1,S.z1,Y,paint('cement',0xb9b4a6,{r:.5,g:.8}));m.ceiling(S.x0,S.z0,S.x1,S.z1,Y+S.h,CEIL);liner(m,S);for(const s of ['w','e','n'] as const)clad(m,S,s,low,LIME,{dado:1.25,line:0x3a5f70});
  const f=(x:number)=>S.x1-x,A=[7.2,10.85] as const,B=[14.55,16.3] as const;clad(m,S,'s',low,LIME,{dado:1.25,holes:[{u0:f(d1),u1:f(d0),v0:0,v1:2.7},{u0:f(A[1]),u1:f(A[0]),v0:.35,v1:2.7},{u0:f(B[1]),u1:f(B[0]),v0:.35,v1:2.7}]});
  m.frame([6.5,0,-25],[1,0,0],[0,0,1],()=>{const U=(x:number)=>x-6.5,t=skin('strip',0xe8e4d6,.6);wall(m,.60,9.9,KERB,3.02,[{u0:U(A[0]),u1:U(A[1]),v0:.6,v1:2.95},{u0:U(d0),u1:U(d1),v0:Y,v1:2.95},{u0:U(B[0]),u1:U(B[1]),v0:.6,v1:2.95}],t,-.02,.6,.4);for(const [a,b,v] of [[A[0],A[1],.6],[d0,d1,Y],[B[0],B[1],.6]] as const)recess(m,U(a),v,U(b),2.95,.24,t,v===Y?'lrt':'lrtb');m.box(U(d0)-.08,KERB-.02,-.24,U(d1)+.08,Y,.32,GRANITE,'flrt');
    for(const [a,b] of [A,B]){const p=U(a),s=U(b);for(const u of [p,s-.05])m.box(u,.6,-.16,u+.05,2.95,-.09,METAL.alu,'flrk');m.box(p,2.89,-.16,s,2.95,-.09,METAL.alu,'fbk');m.box(p,.6,-.16,s,.66,-.09,METAL.alu,'ftk');m.in('pane',()=>m.quad([p+.05,.66,-.12],[s-.05,.66,-.12],[s-.05,2.89,-.12],[p+.05,2.89,-.12],glassPaint(0xd5e4e2,.77,0,0),{uv:[p,0,s,0,s,2,p,2]}));}
    m.at(U((d0+d1)/2),2.86,-.13,0,()=>m.tube([[-(d1-d0)/2+.02,0,0],[(d1-d0)/2-.02,0,0]],.12,paint('shutter',0xa9b2b4,{r:.5,s:.2}),12));});
  // ---- shop window: two shelves of sets, all facing out
  const cases=[0x2b2d30,0x55585a,0x8a7a62,0x3a3c3e,0xb9b4a6,0x7a3a2c];for(const [y,n,s] of [[.62,4,1],[1.42,4,.98]] as const){m.box(A[0],y-.04,-26.0,A[1],y,-25.3,WOOD,'flrtbk');for(let i=0;i<n;i++)crt(m,A[0]+.50+i*.88,y,-25.62,(r()-.5)*.12,s,'tv_card',cases[Math.floor(r()*6)],.66);}m.box(A[0],2.2,-26.0,A[1],2.23,-25.35,WOOD);for(let i=0;i<5;i++)radio(m,A[0]+.42+i*.7,2.23,-25.6,(r()-.5)*.3,[0x2f3438,0xb8342a,0x8a8f92][i%3]);m.block(A[0]-.1,-26.1,A[1]+.1,-25);
  m.box(B[0],.56,-25.95,B[1],.60,-25.3,WOOD);floorFan(m,B[0]+.45,.60,-25.6,.1,0xe8d8a0,.62);floorFan(m,B[0]+1.25,.60,-25.65,-.2,0x9fc8b8,.70);m.sign('n_tv',B[0]+.62,2.1,-25.115,{});m.sign('n_soon',B[0]+1.1,1.75,-25.115,{});m.block(B[0]-.1,-26,B[1]+.1,-25);
  // ---- the wall. Some are gutted, one shows snow, one shows the moon
  const X0=7.3,cols=8,rows=4,dx=1.0,special=new Map<number,'tv_snow'|'tv_moon'|''>([[5,''],[11,'tv_snow'],[14,''],[19,'tv_moon'],[24,''],[30,'']]);m.in('trim',()=>{for(let j=0;j<=rows;j++)m.box(X0-.05,Y+.22+j*.73-.03,S.z0+.04,X0+cols*dx+.05,Y+.22+j*.73,S.z0+.72,paint('wood',0x9a8462,{r:.7,g:.6}));for(let i=0;i<=cols;i++)m.box(X0+i*dx-.02,Y,S.z0+.04,X0+i*dx+.02,Y+.22+rows*.73,S.z0+.70,METAL.iron);});
  for(let j=0;j<rows;j++)for(let i=0;i<cols;i++){const k=j*cols+i,s=special.has(k)?special.get(k)!:'tv_card';crt(m,X0+.5+i*dx,Y+.22+j*.73,S.z0+.44,(r()-.5)*.10,.98-.06*r(),s,cases[Math.floor(r()*6)],.60);}m.block(X0-.1,S.z0,X0+cols*dx+.1,S.z0+.78);
  // ---- bench under a lamp, a set on its face with its back off
  const bx=15.95,bz=-28.6,bh=Y+.78;m.slab(bx-.42,bh-.05,bz-1.35,bx+.42,bh,bz+1.35,paint('wood',0xa8875a,{r:.7,g:.8}),.01);m.in('trim',()=>{for(const a of [-1,1])for(const b of [-1,1])m.box(bx+a*.36-.03,Y,bz+b*1.25-.03,bx+a*.36+.03,bh-.05,bz+b*1.25+.03,WOOD);m.box(bx-.4,Y+.2,bz-1.3,bx+.4,Y+.23,bz+1.3,WOOD);});m.block(bx-.45,bz-1.4,bx+.45,bz+1.4);
  m.in('trim',()=>m.at(bx+.02,bh,bz+.15,-Math.PI/2,()=>{const p=paint('plain',0x2b2d30,{r:.45});m.box(-.36,0,-.24,.36,.03,.24,p);m.box(-.36,.03,-.24,-.34,.42,.24,p);m.box(.34,.03,-.24,.36,.42,.24,p);m.box(-.34,.0,-.24,.34,.42,-.22,p);m.lathe(0,.03,-.02,[[.0,0],[.22,.02],[.15,.18],[.04,.24],[.035,.36],[0,.37]],paint('plain',0x5a6066,{r:.12,s:.2}),16);m.lathe(0,.21,-.02,[[.06,0],[.085,.03],[.06,.09]],paint('plain',0xb8683a,{r:.3,s:.6}),16);m.box(-.30,.03,.10,.30,.04,.22,paint('plain',0x3a7a4a,{r:.4}));for(let i=0;i<14;i++){const u=-.27+i*.041;if(i%3)m.cyl(u,.04,.16,.010,.03+.012*(i%4),paint('plain',[0x2f5fa8,0x1a1a1c,0xc98a3a][i%3]),7);else m.box(u-.012,.04,.13,u+.012,.075,.19,METAL.steel);}m.tube([[.05,.38,-.02],[.15,.42,.1],[.2,.2,.2],[.22,.05,.18]],.006,paint('plain',0xb8342a),4);}));
  m.in('trim',()=>{m.slab(bx-.28,bh,bz-1.1,bx+.02,bh+.15,bz-.75,paint('plain',0xd8b83a,{r:.4}),.015);m.box(bx-.29,bh+.05,bz-1.05,bx-.28,bh+.13,bz-.82,paint('plain',0x9fb09a,{r:.2}),'l');m.tube([[bx-.25,bh+.02,bz-.7],[bx-.32,bh+.012,bz-.5],[bx-.2,bh+.01,bz-.35]],.004,paint('plain',0xb8342a),3);m.cyl(bx+.25,bh,bz-.95,.045,.03,METAL.dark,10);m.tube([[bx+.25,bh+.03,bz-.95],[bx+.24,bh+.13,bz-.92],[bx+.18,bh+.18,bz-.85]],.009,METAL.dark,5);m.tube([[bx+.34,bh,bz-.4],[bx+.36,bh+.45,bz-.35],[bx+.05,bh+.62,bz-.05],[bx-.12,bh+.50,bz+.10]],.012,paint('plain',0x3f7f62,{r:.4}),6);m.lathe(bx-.14,bh+.38,bz+.12,[[.11,0],[.085,.07],[.03,.13],[0,.14]],paint('plain',0x3f7f62,{r:.35}),14);m.sphere(bx-.14,bh+.40,bz+.12,.038,paint('plain',0xfff0c8,{e:.75,g:0}),10);
    const rr=random(3);for(let i=0;i<20;i++){const c=[0xc93a30,0x3f78b8,0xe8bb3a,0x9a9f9f,0x9a9f9f][i%5];m.at(bx-.3+rr()*.6,bh,bz+.65+rr()*.6,rr()*6,()=>m.slab(-.012,0,-.06*rr()-.02,.012,.014,.07,paint('plain',c,{r:.4,s:i%5>2?.6:0}),.003));}});
  plasticStool(m,15.15,Y,-28.45,.2,0x3f78b8);teaJar(m,bx+.3,bh,bz+.55);enamelCup(m,bx+.28,bh,bz+.95);floorFan(m,15.0,Y,-26.9,2.4,0xd8d8cc,1.12,false);m.block(14.85,-27.05,15.15,-26.75);
  // ---- patients waiting
  washer(m,7.35,Y,-29.7,Math.PI/2);washer(m,7.35,Y,-28.85,Math.PI/2+.06,0xa9c4b4);m.block(6.9,-30.1,7.7,-28.4);crt(m,7.35,Y+.98,-28.85,Math.PI/2+.1,.8,'',0x8a7a62);m.slab(6.95,Y,-28.2,7.62,Y+1.35,-27.55,paint('rust',0xb7cdbd,{r:.35,g:.5}),.04);m.box(7.62,Y+.10,-28.17,7.65,Y+.78,-27.58,paint('rust',0xb7cdbd,{r:.35,g:.4}),'rftb');m.box(7.62,Y+.81,-28.17,7.65,Y+1.32,-27.58,paint('rust',0xb7cdbd,{r:.35,g:.4}),'rftb');m.box(7.65,Y+.5,-27.66,7.69,Y+.75,-27.62,METAL.steel);m.block(6.9,-28.25,7.7,-27.5);melon(m,7.3,Y+1.36,-27.9,.14,1);radio(m,7.25,Y+.99,-29.7,Math.PI/2);
  for(let i=0;i<4;i++)crt(m,8.45+(i%2)*.85,Y+(i>1?.60:0),-27.3+.0*i,Math.PI+(r()-.5)*.3,.92,i===3?'tv_card':'',cases[i]);m.block(8.0,-27.7,9.8,-26.85);
  onWall(m,S,'e',()=>{m.sign('clk1',4.9,2.3,.03,{w:.45,h:.45});m.sign('n_calendar',.75,1.55,.012,{});m.sign('lb_tv',2.2,2.38,.01,{});m.in('trim',()=>{m.box(2.0,1.42,0,4.6,1.45,.22,WOOD);m.box(2.0,1.86,0,4.6,1.89,.22,WOOD);const q2=random(8);for(const v of [1.45,1.89])for(let u=2.05;u<4.45;u+=.24+q2()*.1){const c=[0xd8d3c0,0x9aa0a0,0xc9a46a,0x3a3c3e][Math.floor(q2()*4)];m.slab(u,v,.02,u+.2,v+.12+q2()*.2,.19,paint('plain',c,{r:.6}),.006);}});});
  tubeLamp(m,11.6,Y+S.h-.35,-28.6,'x',.95,1.22);tubeLamp(m,14.6,Y+S.h-.35,-28.6,'x',0,1.22);basin(m,14.6,Y,-31.0,0xc9d8d0);bucket(m,16.4,Y,-31.1);
}
export function shops(m:Mesher){passage(m);photo(m);coldShop(m);repairShop(m);}
export {BAMBOO,CONCRETE,plastic,shade,tuft,strawHat};
