import {Mesher,paint,shade,random,type Paint,type V3} from './nap-kit.ts';
import {SIGNS} from './nap-signs.ts';
import {FLOOR1,KERB,PASSAGE,SHOPS,STREET,lotHeight,type Lot} from './nap-plan.ts';
import {CEMENT,CONCRETE,DARK,GRANITE,METAL,airCon,awning,blade,board,glassPaint,lotFrame,recess,roofBox,roofLife,room,shopFront,shutter,sill,skin,stairDoor,tenement,tuft,wall,windowUnit,type Hole} from './nap-facades.ts';

/** 午安镇 · the buildings everybody gives directions by. Same local frame as the flats: u right, v up, w to the road. */
const ALU=METAL.alu,STONE=paint('granite',0x9c8f88,{r:.18,g:.25}),RED_STONE=paint('granite',0xa8604f,{r:.16,g:.25}),TERRAZZO=paint('terrazzo',0xffffff,{r:.22,g:.3});
const glass=(m:Mesher,a:V3,b:V3,c:V3,d:V3,p:Paint,uv:readonly number[]=[0,0,1,0,1,1,0,1])=>m.in('glass',()=>m.quad(a,b,c,d,p,{uv}));
const clear=(m:Mesher,u0:number,v0:number,u1:number,v1:number,w:number,h=.5)=>m.in('pane',()=>m.quad([u0,v0,w],[u1,v0,w],[u1,v1,w],[u0,v1,w],glassPaint(0xd5e4e2,h,0,0),{uv:[u0,v0,u1,v0,u1,v1,u0,v1]}));
/** Curtain wall between two heights along any plan curve; every pane is its own mirror. */
function curtainWall(m:Mesher,plan:(t:number)=>readonly [number,number],n:number,v0:number,v1:number,rows:number,tint:number,r:()=>number,o:{lit?:number;frame?:Paint;spandrel?:boolean}={}){
  const f=o.frame??ALU;
  for(let i=0;i<n;i++){const [a,p]=plan(i/n),[b,q]=plan((i+1)/n),dx=b-a,dz=q-p,L=Math.hypot(dx,dz);
    m.frame([a,0,p],[dx/L,0,dz/L],[-dz/L,0,dx/L],()=>{
      for(let k=0;k<rows;k++){const y0=v0+(v1-v0)*k/rows,y1=v0+(v1-v0)*(k+1)/rows,h=(y1-y0),cut=o.spandrel?.30:0;
        if(cut)glass(m,[0,y0,0],[L,y0,0],[L,y0+h*cut,0],[0,y0+h*cut,0],glassPaint(shade(tint,.72),r(),0,0,L));
        const cover=r()<.22?.3+r()*.7:0;glass(m,[0,y0+h*cut,0],[L,y0+h*cut,0],[L,y1,0],[0,y1,0],glassPaint(tint,r(),cover,.55+r()*.12,L));
        m.box(-.02,y0-.03,0,L+.02,y0+.03,.055,f,'ftb');if(cut)m.box(-.02,y0+h*cut-.018,0,L+.02,y0+h*cut+.018,.04,f,'ftb');}
      m.box(-.03,v0,-.02,.03,v1,.075,f,'flr');if(i===n-1)m.box(L-.03,v0,-.02,L+.03,v1,.075,f,'flr');m.box(-.02,v1-.05,-.05,L+.02,v1+.05,.09,f,'ftb');});}
}
/** Aluminium shop door, two leaves, with a paper on it. */
function doors(m:Mesher,u0:number,u1:number,v0:number,v1:number,w:number,leaves:number,f=ALU,note?:string){
  const s=(u1-u0)/leaves;for(let i=0;i<leaves;i++){const a=u0+i*s,b=a+s;m.box(a,v0,w-.03,a+.05,v1,w+.03,f,'flrk');m.box(b-.05,v0,w-.03,b,v1,w+.03,f,'flrk');m.box(a,v1-.07,w-.03,b,v1,w+.03,f,'ftbk');m.box(a,v0,w-.03,b,v0+.22,w+.03,f,'ftbk');clear(m,a+.05,v0+.22,b-.05,v1-.07,w,(i*.37)%1);
    m.in('trim',()=>{const x=i%2?a+.12:b-.12;m.bar([x,v0+.75,w+.07],[x,v0+1.45,w+.07],.016,METAL.steel,6);});}
  if(note)m.sign(note,(u0+u1)/2-s*.7,v0+1.25,w+.04,{});
}
/** Raised plastic letters on a rail. */
function letters(m:Mesher,name:string,uc:number,v:number,w:number,scale=1,rail=true){const s=SIGNS[name],W=s[4]*scale;if(rail)m.in('trim',()=>{m.box(uc-W/2,v+s[5]*scale*.12,w-.09,uc+W/2,v+s[5]*scale*.12+.05,w-.04,METAL.iron);m.box(uc-W/2,v+s[5]*scale*.78,w-.09,uc+W/2,v+s[5]*scale*.78+.05,w-.04,METAL.iron);for(let u=uc-W/2+.4;u<uc+W/2;u+=1.6){m.box(u,v-.35,w-.12,u+.05,v+s[5]*scale*.9,w-.07,METAL.iron);m.bar([u+.02,v+s[5]*scale*.8,w-.1],[u+.02,v-.3,w-1.3],.02,METAL.iron,4);}});m.sign(name,uc-W/2,v,w,{scale,g:.1});}
/** Vertical cloth down a facade. */
function drop(m:Mesher,name:string,u:number,v:number,w:number,o:{scale?:number}={}){m.sign(name,u,v,w,{scale:o.scale??1,sway:[.25,.25,0,0]});}
const steps=(m:Mesher,u0:number,u1:number,v:number,out:number,n:number,p=GRANITE)=>{for(let i=0;i<n;i++)m.box(u0-.3*(n-1-i)*0,KERB,0,u1,KERB+(v-KERB)*(i+1)/n,out*(1-i/n),p,'flrt');};

export function mall(m:Mesher,l:Lot){
  const r=random(l.seed),W=l.x1-l.x0,H=lotHeight(l),sk=skin('square',0xf5f4f0,.5),blue=skin('square',0x2f6f9f,.35),c=W/2,D=l.depth;
  // white tiled wings
  const wing=(a:number,b:number)=>{const holes:Hole[]=[];const n=2;for(let f=1;f<5;f++)for(let i=0;i<n;i++){const u=a+(b-a)*(i+.5)/n-1.35;holes.push({u0:u,u1:u+2.7,v0:FLOOR1+(f-1)*3.1+.95,v1:FLOOR1+(f-1)*3.1+2.5});}
    wall(m,a,b,FLOOR1,H+.9,holes,sk,0,.3,.7);for(const h of holes){windowUnit(m,h.u0,h.v0,2.7,1.55,r,{frame:0xc9cdca,tint:0x2c6f9c,skin:sk,cover:r()<.6?0:.4+r()*.5});m.box(h.u0-.1,h.v0-.14,0,h.u1+.1,h.v0-.02,.06,blue,'ftb');}
    for(let f=1;f<=5;f++)m.box(a,FLOOR1+(f-1)*3.1-.10,0,b,FLOOR1+(f-1)*3.1+.10,.04,blue,'ftb');};
  wing(0,8);wing(W-8,W);
  // the drum: eleven flat panes to the storey pretending to be a curve
  const drum=(t:number):readonly [number,number]=>{const a=(t-.5)*2.05,R=7.02;return [c+Math.sin(a)*R,Math.cos(a)*R-3.62];};
  const e0=drum(0),e1=drum(1);curtainWall(m,drum,13,4.75,H+1.7,8,0x2c74a6,r,{spandrel:true});m.panel(8,FLOOR1,8.02,H+.9,0,sk);
  for(const [a,b] of [[8,e0[0]],[e1[0],W-8]])m.panel(a,FLOOR1,b,H+1.7,0,blue);
  m.sheet((u,v)=>{const [x,z]=drum(u);return [c+(x-c)*(1.02-.0*v),H+1.7+.55*v,z*(1.0)+.08];},26,1,blue);m.sheet((u,v)=>{const [x,z]=drum(u);return [x,H+2.25,z+.08-(z+1.2)*v];},26,1,CONCRETE);
  // canopy along the pavement, with the red board and three hundred light bulbs that are off
  m.box(.3,3.55,0,W-.3,4.05,2.05,paint('plain',0xd9dcd9,{r:.35,s:.35,g:.5}),'flrb');m.floor(.3,0,W-.3,2.05,4.06,CEMENT);m.in('trim',()=>{for(let i=0;i<54;i++)m.sphere(.6+i*(W-1.2)/53,3.54,1.85,.045,paint('plain',0xf3e8c8,{r:.15,g:.1}),6);});
  m.sheet((u,v)=>{const [x,z]=drum(u);return [x,4.05+.72*v,Math.max(.02,z)+.02];},26,1,paint('plain',0xd9dcd9,{r:.35,s:.35,g:.5}));
  board(m,'mall',c,4.12,{depth:.3,w:2.05,edge:0xb0312a});letters(m,'letters_mall',c,H+2.35,2.7,1.0);
  m.sign('clk2',3.05,H-2.6+0,.075,{});m.in('trim',()=>{m.sheet((a,b)=>[4+Math.cos(a*6.2832)*(1.0+.06*b),H-1.65+Math.sin(a*6.2832)*(1.0+.06*b),.02+.06*(1-b)],28,1,ALU);});
  drop(m,'bn_mall',c-8.5,3.0+0,2.115);
  // four show windows and five pairs of doors under the canopy
  const f0=KERB+.32;m.box(0,KERB,-.02,W,f0-.004,.62,STONE,'ftlr');m.box(c-5,KERB,.6,c+5,KERB+.16,1.0,STONE,'ftlr');
  const holes:Hole[]=[{u0:1,u1:7.6,v0:f0+.25,v1:3.2},{u0:8.6,u1:W-8.6,v0:f0,v1:3.3},{u0:W-7.6,u1:W-1,v0:f0+.25,v1:3.2}];wall(m,0,W,KERB,FLOOR1,holes,RED_STONE,0,.3,.4);
  for(const h of holes)recess(m,h.u0,h.v0,h.u1,h.v1,.3,RED_STONE);doors(m,8.6,W-8.6,f0,2.75,-.2,8,METAL.steel,'n_nap');clear(m,8.6,2.8,W-8.6,3.3,-.2);m.box(8.6,2.72,-.24,W-8.6,2.82,-.14,METAL.steel,'ftb');
  m.sign('n_hours',c+.6,1.75,-.14,{});
  // inside: a deep dark hall, columns, one counter, an escalator that stopped halfway up
  const zin=-7.5;m.floor(.3,zin,W-.3,-.3,f0,paint('terrazzo',0xf0ece4,{r:.12,g:.2}));m.ceiling(.3,zin,W-.3,-.3,3.5,paint('plain',0xd8d8d2,{r:.9}));m.panel(.3,f0,W-.3,3.5,zin,paint('plaster',0xcfd4d2,{r:.9}));for(const [a,s] of [[.3,1],[W-.3,-1]] as const)m.quad(s>0?[a,f0,-.3]:[a,f0,zin],s>0?[a,f0,zin]:[a,f0,-.3],s>0?[a,3.5,zin]:[a,3.5,-.3],s>0?[a,3.5,-.3]:[a,3.5,zin],paint('plaster',0xd9dad4,{r:.9}));
  for(const u of [6,11,17,22])m.box(u-.3,f0,-4.3,u+.3,3.5,-3.7,TERRAZZO,'flrk');
  for(const a of [9.4,15.4]){m.slab(a,f0,-6,a+3.4,f0+.95,-5.3,paint('wood',0xc9b48a,{r:.35}),.02);m.sign('sh_daily',a+.4,f0+.05,-7.3,{w:2.6,h:2.1});}
  m.in('trim',()=>{for(let i=0;i<13;i++)m.box(12.8,f0+i*.17,-3.1-i*.27,14.6,f0+(i+1)*.17,-2.83-i*.27,METAL.dark,'ft');for(const x of [12.65,14.6])m.quad([x,f0+.1,-2.7],[x+.15,f0+.1,-2.7],[x+.15,f0+2.9,-6.6],[x,f0+2.9,-6.6],METAL.steel);});
  // dummies in the windows, three this side and three that, dressed for a season that is over
  const figure=(u:number,w:number,a:number,top:number,skirt:number)=>m.at(u,f0+.25,w,a,()=>{const skin_=paint('plain',0xe9dccb,{r:.35,g:.1}),t=paint('cloth',top,{g:.05}),b=paint('cloth',skirt,{g:.05});m.cyl(0,0,0,.16,.03,METAL.steel,14);for(const s of [-1,1])m.tube([[s*.075,.03,.0],[s*.08,.45,.02],[s*.095,.86,0]],.045,skin_,7,.072);m.in('cloth',()=>m.sheet((p,q)=>{const a2=p*6.2832,R=.155+(1-q)*.085;return [Math.sin(a2)*R*1.12,.60+q*.42,Math.cos(a2)*R*.82];},16,3,b,{two:true,metric:[1.2,.5]}));m.lathe(0,1.0,0,[[.135,0],[.125,.12],[.17,.34],[.155,.42],[.06,.47],[.045,.54]],t,14);m.sphere(0,1.66,0,.092,skin_,12,1.28);for(const s of [-1,1])m.tube([[s*.17,1.39,0],[s*.235,1.13,.03],[s*(s>0?.20:.27),.86,.12*(s>0?1:.2)]],.042,s>0?skin_:skin_,6,.028);});
  figure(2.3,-.95,.3,0xe2574c,0xf3efe2);figure(4.2,-1.15,-.2,0xf2efe6,0x4d79b0);figure(6.2,-.9,.1,0xf0c64c,0xe9e2cf);figure(W-2.4,-.95,-.3,0x9ec9da,0xf3efe2);figure(W-4.4,-1.1,.25,0xf3efe2,0xc8453a);figure(W-6.3,-.9,0,0x7fae8b,0x2d3440);
  for(const [a,b] of [[1,7.6],[W-7.6,W-1]]){m.box(a,f0+.0,-1.9,b,f0+.25,-.295,paint('plain',0xe8e4d8,{r:.5}),'t');m.panel(a,f0+.25,b,3.2,-1.9,paint('cloth',0xe9e1d0,{g:.2}));clear(m,a,f0+.25,b,3.2,-.16);for(const u of [a+2.2,a+4.4])m.box(u-.025,f0+.25,-.2,u+.025,3.2,-.12,METAL.steel,'flrk');m.sign('n_sale',a+.4,2.3,-.15,{});}
  m.block(-.1,-.3,W+.1,-.05);m.block(0,0,W,.0);roofBox(m,W,D,H,sk,l);roofLife(m,W,D-4,H+.02,r,.7);
  for(const [u,h] of [[8.3,3.4],[W-8.3,3.4]]){m.in('trim',()=>{m.cyl(u,KERB,1.9,.11,h,METAL.steel,14);});m.block(u-.14,1.76,u+.14,2.04);}
}

export function palace(m:Mesher,l:Lot){
  const r=random(l.seed),W=l.x1-l.x0,H=lotHeight(l),D=l.depth,c=W/2,sk=skin('mosaic',0xe9e2cf,.5),dark=skin('mosaic',0xa8553c,.4),f0=KERB+.60;
  // a broad stair, five steps, worn in the middle by thirty years of Saturday nights
  for(let i=0;i<4;i++)m.box(3.2-.0,KERB,-.02,W-3.2,KERB+(i+1)*.15,2.6-i*.42,TERRAZZO,'flrt');for(const u of [3.2,W-2.75]){m.box(u-.45,KERB,-.02,u+.0,f0+.45,2.75,GRANITE,'flrt');m.in('trim',()=>{m.lathe(u-.22,f0+.45,2.35,[[.17,0],[.22,.28],[.24,.30],[0,.301]],paint('plain',0x9a5236,{r:.8}),12);});tuft(m,u-.22,f0+.74,2.35,.8,r,6);m.block(u-.45,0,u,2.75);}
  m.block(3.2,-.2,W-3.2,2.2,0,.7);
  // blank tiled wings with four concrete fins and a poster case each
  wall(m,0,W,KERB,H,[{u0:4,u1:W-4,v0:f0,v1:3.55}],sk,0,.35,.75);recess(m,4,f0,W-4,3.55,1.6,sk,'lr');
  for(const u of [.5,1.25,2.0,2.75,W-3.1,W-2.35,W-1.6,W-.85])m.box(u,4.4,0,u+.35,H-.6,.55,CONCRETE,'flrtb',[.5,.7]);
  // the mural: a girl, a dove, a rocket, a wheel of grain. Glass tile by glass tile
  m.box(c-7.7,5.1,0,c+7.7,H-.55+.1,.10,dark,'flrtb');m.sign('mosaic',c-7.5,5.25,.115,{h:6.0,r:.30,g:.15});
  m.box(-.25,H-.30,-.4,W+.25,H+.35,1.25,CONCRETE,'flrtb',[.5,.8]);letters(m,'letters_palace',c,H+.42,.95);
  // canopy with a row of round lamps underneath
  m.box(3.0,3.62,0,W-3.0,4.12,2.75,paint('plain',0xe2ddcf,{r:.6,g:.7}),'flrb',[.7,.5]);m.floor(3.0,0,W-3.0,2.75,4.13,CEMENT);m.box(2.95,4.02,0,W-2.95,4.18,2.82,dark,'flrtb');for(let u=4.2;u<W-3.6;u+=1.95)m.lathe(u,3.52,1.6,[[0,0],[.17,.015],[.20,.10]],paint('plain',0xf6efdc,{r:.3,g:.05}),14);
  for(const u of [4.0,c-3.3,c+3.3,W-4.0]){m.cyl(u,f0,2.0-.0,.21,3.62-f0,paint('mosaic',0xb8503a,{r:.35,g:.5}),18,.21,false);m.block(u-.2,1.8,u+.2,2.2,0,3);}
  drop(m,'bn2',c-7.5,3.70,2.77);
  // doors, all chained with one thin chain, and the lobby in the dark behind
  m.panel(4,f0,W-4,3.55,-6,paint('plaster',0x9f5a48,{r:.9}));m.floor(4,-6,W-4,-1.4,f0,TERRAZZO);m.floor(4,-1.6,W-4,2.0,f0+.002,TERRAZZO);m.ceiling(4,-6,W-4,0,3.55,paint('plain',0xe6dfcf,{r:.9}));for(const [u,s] of [[4,1],[W-4,-1]] as const)m.quad(s>0?[u,f0,-1.6]:[u,f0,-6],s>0?[u,f0,-6]:[u,f0,-1.6],s>0?[u,3.55,-6]:[u,3.55,-1.6],s>0?[u,3.55,-1.6]:[u,3.55,-6],paint('plaster',0xd8cdb8,{r:.9}));
  doors(m,c-4.2,c+4.2,f0,2.95,-1.55,8,paint('plain',0x8a2f28,{r:.35,g:.3}),'n_230');clear(m,c-4.2,2.95,c+4.2,3.55,-1.55);for(const [a,b] of [[4,c-4.2],[c+4.2,W-4]])m.panel(a,f0,b,3.55,-1.55,paint('mosaic',0xd9cfb4,{r:.35,g:.4}));
  // ticket window: a hole in the wall the size of a face
  for(const [u,s] of [[c-6.1,0],[c+6.1,1]] as const){m.box(u-.55,f0+.95,-1.55,u+.55,f0+1.75,-1.50,METAL.dark,'f');m.sign('n_stamp',u-.25,f0+1.32,-1.49,{});m.box(u-.62,f0+.86,-1.55,u+.62,f0+.95,-1.30,TERRAZZO,'ftblr');m.box(u-.62,f0+1.75,-1.55,u+.62,f0+1.85,-1.45,dark,'flrtb');m.in('trim',()=>{for(let i=0;i<8;i++)m.bar([u-.5+i*.143,f0+1.05,-1.47],[u-.5+i*.143,f0+1.74,-1.47],.007,METAL.steel,4);});if(s)m.sign('n_hours',u-.25,f0+1.95,-1.53,{});}
  // poster cases on the wings
  [['film1',1.62,1.1],['film2',W-1.72,1.1],['film3',3.0,0]].forEach(([n,u,k])=>{if(!k)return;const x=u as number;m.slab(x-.68,.95,.0,x+.68,2.75,.14,METAL.steel,.02);m.sign(n as string,x-.5,1.12,.145,{});clear(m,x-.62,1.0,x+.62,2.7,.16);m.in('trim',()=>m.tube([[x-.6,2.8,.1],[x,2.86,.3],[x+.6,2.8,.1]],.012,METAL.steel,4));});
  m.sign('film3',c-2.0,f0+.75,-5.98,{scale:1.3});m.sign('film1',c+.8,f0+.75,-5.98,{scale:1.3});blade(m,'v_dance',W-.55,4.9,{out:.62});
  m.block(0,-.3,4,-.05);m.block(W-4,-.3,W,-.05);m.block(3.5,-1.9,W-3.5,-1.3);
  // the auditorium: a big blind box with one ladder
  roofBox(m,W,D,H,sk,l);m.box(2,H,-D+.6,W-2,H+3.4,-3.2,skin('plaster',0xd9d2bf,.8),'flrkt',[.5,.8]);m.in('trim',()=>{for(const u of [4,4.42])m.bar([u,H,-3.15],[u,H+3.6,-3.15],.02,METAL.iron,4);for(let i=0;i<11;i++)m.bar([4,H+.3*i+.2,-3.15],[4.42,H+.3*i+.2,-3.15],.012,METAL.iron,4);for(let i=0;i<3;i++)m.lathe(7+i*4,H+3.4,-6,[[.28,0],[.28,.5],[.45,.55],[.45,.75],[0,1.0]],METAL.steel,12);});
}

export function hotel(m:Mesher,l:Lot){
  const r=random(l.seed),W=l.x1-l.x0,H=lotHeight(l),sk=skin('square',0xf4f1e8,.5),blue=skin('square',0x2b5ba6,.35);
  // three bays of blue glass set into the white, four guest-room windows either side; every curtain drawn
  const rooms:[number,number][]=[[0,8.2],[15.8,W]];for(const [a,b] of rooms){const holes:Hole[]=[];const n=3;for(let f=1;f<6;f++)for(let i=0;i<n;i++){const u=a+(b-a)*(i+.5)/n-.85;holes.push({u0:u,u1:u+1.7,v0:FLOOR1+(f-1)*3.1+.85,v1:FLOOR1+(f-1)*3.1+2.45});}wall(m,a,b,FLOOR1,H+.9,holes,sk,0,.3,.7);for(const h of holes){windowUnit(m,h.u0,h.v0,1.7,1.6,r,{frame:0xc9cdca,tint:0x2f6a97,skin:sk,cover:.75+r()*.25,style:.62});sill(m,h.u0,h.v0,1.7,sk);m.box(h.u0-.02,h.v0-.78,0,h.u1+.02,h.v0-.12,.06,blue,'flrtb');if(r()<.9)airCon(m,h.u0+.45,h.v0-.72,.02,r,r()<.4);}}
  curtainWall(m,t=>[8.2+7.6*t,.10+.75*Math.sin(t*Math.PI)],6,4.6,H-.2,10,0x2f73a8,r,{spandrel:true});m.panel(8.2,FLOOR1,15.8,H+1.6,0,blue);m.box(8.0,H-.2,-.3,16,H+1.6,.95,blue,'flrtb');
  for(const u of [0,8.2-.35,15.8,W-.35])m.box(u,FLOOR1,0,u+.35,H+.9,.12,blue,'flr');m.box(0,H+.9,-.3,W,H+1.05,.16,CONCRETE,'flrtb');
  blade(m,'v_hotel',W-.7,7.6,{out:.4,scale:1.15});letters(m,'v_inn',5.2,H+1.1,-.6,.9,false);
  // porte-cochère with two fat columns
  const f0=KERB+.22;m.box(6.9,3.45,0,17.1,4.1,3.6,paint('plain',0xdfe2e0,{r:.3,s:.3,g:.5}),'flrb');m.floor(6.9,0,17.1,3.6,4.11,CEMENT);board(m,'hotel',12,4.15,{w:3.05,depth:.3,edge:0x2b5ba6,lamps:false});for(const u of [7.7,16.3]){m.cyl(u,KERB,3.0,.30,3.3,RED_STONE,20,.30,false);m.lathe(u,KERB,3.0,[[.40,0],[.40,.14],[.31,.20]],RED_STONE,20);m.block(u-.3,2.7,u+.3,3.3,0,3);}
  m.box(6.6,KERB,0,17.4,f0,2.4,STONE,'flrt');const door:Hole={u0:9.2,u1:14.8,v0:f0,v1:3.05};
  // restaurant bay
  const b=l.bays[1],a0=17.6,a1=23.6,holes=[door,{u0:a0,u1:a1,v0:KERB+.10,v1:3},{u0:1,u1:6,v0:1.0,v1:2.95}];wall(m,0,W,KERB,FLOOR1,holes,RED_STONE,0,.3,.4);recess(m,1,1.0,6,2.95,.24,RED_STONE);glass(m,[1,1,-.18],[6,1,-.18],[6,2.95,-.18],[1,2.95,-.18],glassPaint(0x2f6a97,.3,.8,.62,2.5));for(const u of [1,2.65,4.3,5.95])m.box(u,1,-.2,u+.05,2.95,-.12,ALU,'flr');
  shopFront(m,a0,a1,b,l,r);board(m,'resto',(a0+a1)/2,3.08,{scale:.82});awning(m,a0-.1,a1+.1,2.98,1.5,.5,b.awning??0xd98a20);
  recess(m,door.u0,door.v0,door.u1,door.v1,.4,RED_STONE,'lrt');doors(m,9.2,14.8,f0,2.6,-.25,4,METAL.steel,'n_self');clear(m,9.2,2.6,14.8,3.05,-.25);
  // lobby: desk, seven clocks all telling 2:17, one goldfish tank
  m.floor(7,-6.5,17,.01,f0-.002,paint('terrazzo',0xf6f1e6,{r:.10}));m.ceiling(7,-6.5,17,-.2,3.4,paint('plain',0xeee9dc,{r:.9}));m.panel(7,f0-.02,17,3.4,-6.5,paint('wood',0xa87848,{r:.4}));m.quad([7,f0-.02,-.2],[7,f0-.02,-6.5],[7,3.4,-6.5],[7,3.4,-.2],paint('plaster',0xe9e0c8,{}));m.quad([17,f0-.02,-6.5],[17,f0-.02,-.2],[17,3.4,-.2],[17,3.4,-6.5],paint('plaster',0xe9e0c8,{}));m.slab(9.6,f0,-5.4,14.4,f0+1.1,-4.8,RED_STONE,.03);for(let i=0;i<5;i++)m.sign(i%2?'clk3':'clk1',9.85+i*.95,2.35,-6.47,{w:.5,h:.5});
  for(const u of [6.9,16.6]){m.lathe(u+.25,f0,2.0-1.2,[[.20,0],[.28,.42],[.30,.44],[0,.441]],paint('plain',0x8a3a2a,{r:.35}),14);tuft(m,u+.25,f0+.42,.8,1.15,r,6);m.block(u,.5,u+.5,1.1);}
  m.block(0,-.3,W,-.05);roofBox(m,W,l.depth,H,sk,l);roofLife(m,W,l.depth,H+.02,r,.8);
}

export function bank(m:Mesher,l:Lot){
  const r=random(l.seed),W=l.x1-l.x0,sk=skin('square',l.tint,.45),f0=KERB+.30;tenement(m,l,{ground:false});
  const holes:Hole[]=[{u0:.9,u1:5.3,v0:f0+.55,v1:2.9},{u0:6.1,u1:8.1,v0:f0,v1:2.75},{u0:8.55,u1:9.45,v0:f0+.6,v1:2.3}];wall(m,0,W,KERB,FLOOR1,holes,STONE,0,.3,.4);for(const h of holes)recess(m,h.u0,h.v0,h.u1,h.v1,.28,STONE);
  glass(m,[.9,f0+.55,-.2],[5.3,f0+.55,-.2],[5.3,2.9,-.2],[.9,2.9,-.2],glassPaint(0x24474d,.4,.9,.72,2.2));m.in('trim',()=>{for(let u=.95;u<5.3;u+=.115)m.box(u,f0+.55,-.09,u+.014,2.9,-.076,METAL.steel,'flr');for(const v of [f0+.9,1.7,2.5])m.box(.9,v,-.095,5.3,v+.025,-.07,METAL.steel,'ftb');});
  shutter(m,6.1,8.1,f0,2.75,f0+.02,0x9fa9ab,r);m.sign('n_230',6.85,1.6,-.09,{});m.box(5.8,KERB,0,8.4,f0,1.15,STONE,'flrt');m.box(5.8,KERB,0,8.4,KERB+.15,1.5,STONE,'flrt');board(m,'credit',W/2,3.08,{depth:.25,edge:0x0d6c74});
  // cash machine asleep behind its little hood
  m.box(8.55,f0+.6,-.28,9.45,2.3,-.2,paint('plain',0x2f6f7a,{r:.4}),'f');m.box(8.72,1.42,-.2,9.25,1.85,-.185,DARK,'f');m.box(8.72,1.12,-.2,9.25,1.34,-.17,METAL.steel,'ftb');
  for(const u of [5.55,8.62])lion(m,u,KERB,1.25);sk;
}
function lion(m:Mesher,u:number,v:number,w:number){const p=paint('granite',0xd2cdbf,{r:.7,g:.6});m.slab(u-.26,v,w-.34,u+.26,v+.42,w+.34,p,.02);m.at(u,v+.42,w,0,()=>{m.sphere(0,.20,-.10,.20,p,12,1.05,.86,1.0);m.tube([[0,.10,-.02],[0,.36,.08],[0,.56,.10]],.155,p,12,.13);m.sphere(0,.66,.12,.19,p,14,.95);for(let i=0;i<10;i++){const a=i*.628;m.sphere(Math.cos(a)*.165,.66+Math.sin(a)*.165,.04,.062,p,6);}m.slab(-.085,.555,.24,.085,.66,.345,p,.03);for(const s of [-1,1])m.tube([[s*.10,.34,.12],[s*.11,.12,.20],[s*.11,.0,.22]],.055,p,8);});m.block(u-.26,w-.34,u+.26,w+.34,0,1.2);}

/** Two storeys only, so that the cloud can stand on the roof. */
export function cold(m:Mesher,l:Lot){
  const r=random(l.seed),W=l.x1-l.x0,H=lotHeight(l),sk=skin('strip',l.tint,.4),S=SHOPS.cold,U=(x:number)=>x-l.x0,d0=U(S.door[0]),d1=U(S.door[1]);tenement(m,l,{ground:false});
  const holes:Hole[]=[{u0:U(S.x0)+.25,u1:d0-.35,v0:S.floor+.88,v1:2.8},{u0:d0,u1:d1,v0:S.floor,v1:2.95},{u0:9.0,u1:12.7,v0:KERB+.10,v1:3}];wall(m,0,W,KERB,FLOOR1,holes,sk,0,.5,.65);
  recess(m,holes[0].u0,holes[0].v0,holes[0].u1,holes[0].v1,.24,sk,'lrt');recess(m,d0,S.floor,d1,2.95,.24,sk,'lrt');m.box(d0-.05,KERB-.02,-.26,d1+.05,S.floor,.32,GRANITE,'flrt');
  // the serving window: one leaf slid aside, and the ledge where change is counted
  const h=holes[0];m.box(h.u0-.05,h.v0-.06,-.26,h.u1+.05,h.v0,.16,TERRAZZO,'flrtb');for(const u of [h.u0,(h.u0+h.u1)/2-.03,h.u1-.06])m.box(u,h.v0,-.16,u+.06,h.v1,-.10,METAL.alu,'flrk');m.box(h.u0,h.v1-.06,-.16,h.u1,h.v1,-.10,METAL.alu,'fbk');clear(m,h.u0+.05,h.v0,(h.u0+h.u1)/2,h.v1-.06,-.13);
  // rolled-up shutter over the door
  m.at((d0+d1)/2,2.86,-.13,0,()=>m.tube([[-(d1-d0)/2+.02,0,0],[(d1-d0)/2-.02,0,0]],.12,paint('shutter',0xa9b2b4,{r:.5,s:.2}),12));
  shopFront(m,9.0,12.7,l.bays[1],l,r);board(m,'cold',U(-2.1),3.08,{lamps:true});board(m,'phonebar',10.85,3.08,{scale:.93});blade(m,'v_cold',8.75,3.25,{out:.32});awning(m,d0-.5,d1+.5,2.98,1.75,.55,0x3f8fbf);
  m.in('trim',()=>{for(const u of [h.u0-.3,h.u1+.17,8.55,12.85])m.box(u-.1,KERB,0,u+.1,KERB+.5,.02,skin('strip',l.band),'flrt');});
  // the soda painting on the roof, on scaffolding
  m.in('trim',()=>{for(const u of [1.2,2.7,4.2,5.4])for(const z of [-2.4,-3.6]){m.bar([u,H,z],[u,H+3.9,-2.4],.03,METAL.iron,4);}m.box(.9,H+.75,-2.5,5.7,H+.82,-2.42,METAL.iron);m.box(.9,H+3.6,-2.5,5.7,H+3.67,-2.42,METAL.iron);});m.box(1.08,H+.83,-2.42,5.52,H+3.87,-2.34,METAL.white,'flrtbk');m.sign('ad_soda',1.1,H+.85,-2.325,{});
}
/** The block you came through. */
export function entry(m:Mesher,l:Lot){
  const r=random(l.seed),W=l.x1-l.x0,sk=skin(l.skin,l.tint,.4),band=skin(l.skin,l.band),U=(x:number)=>l.x1-x;tenement(m,l,{ground:false});
  const p0=U(PASSAGE.x1),p1=U(PASSAGE.x0),v1=PASSAGE.height,A:readonly [number,number]=[.55,5.55],B:readonly [number,number]=[10.75,15.35];
  wall(m,0,W,KERB,FLOOR1,[{u0:A[0],u1:A[1],v0:KERB+.10,v1:3},{u0:B[0],u1:B[1],v0:KERB+.10,v1:3},{u0:p0,u1:p1,v0:KERB,v1}],sk,0,.5,.65);
  shopFront(m,A[0],A[1],l.bays[0],l,r);board(m,'lotto',(A[0]+A[1])/2,3.08,{});shopFront(m,B[0],B[1],l.bays[2],l,r);board(m,'barber',(B[0]+B[1])/2,3.08,{});
  // barber's pole: red, white, blue, stopped
  m.at(B[1]+.32,1.55,.16,0,()=>{for(let i=0;i<14;i++)m.lathe(0,i*.055,0,[[.075,0],[.075,.055]],paint('plain',[0xc8372d,0xf3efe4,0x2f5fa8,0xf3efe4][i%4],{r:.15,g:.1}),12);m.lathe(0,-.09,0,[[.03,0],[.095,.03],[.095,.09]],METAL.steel,12);m.lathe(0,.77,0,[[.095,0],[.095,.05],[.0,.13]],METAL.steel,12);});
  // terrazzo surround of the passage and the street number
  for(const [a,b] of [[p0-.22,p0],[p1,p1+.22]])m.box(a,KERB,0,b,v1+.22,.05,TERRAZZO,'flrt');m.box(p0-.22,v1,0,p1+.22,v1+.22,.05,TERRAZZO,'ftblr');
  m.in('trim',()=>{for(const u of [A[0]-.25,A[1]+.25,B[0]-.25])m.box(u-.12,KERB,0,u+.12,KERB+.5,.02,band,'flrt');});m.sign('rd_wuan',p0+.75,v1+.32,.02,{});m.sign('lb_no',p1+.30,2.25,.015,{});
}
/** The market gate: letters, a shallow barrel roof and the coolest air in town. */
export function marketGate(m:Mesher,l:Lot){
  const r=random(l.seed),W=l.x1-l.x0,H=lotHeight(l),sk=skin('square',l.tint,.5),blue=skin('square',l.band,.4),a=5.2,b=10.8;
  wall(m,0,W,KERB,H,[{u0:a,u1:b,v0:KERB,v1:4.3},{u0:1,u1:4.2,v0:KERB+.1,v1:3},{u0:11.8,u1:15,v0:KERB+.1,v1:3}],sk,0,.5,.7);recess(m,a,KERB,b,4.3,1.2,sk,'lrt');
  shutter(m,1,4.2,KERB+.1,3,KERB+.15,0xa9b2b4,r);shutter(m,11.8,15,KERB+.1,3,KERB+.15,0x8fa6b5,r);recess(m,1,KERB+.1,4.2,3,.24,sk);recess(m,11.8,KERB+.1,15,3,.24,sk);m.block(0,-.3,a,-.02);m.block(b,-.3,W,-.02);m.sign('n_230',2.3,1.6,-.09,{});m.sign('n_rent',13.2,1.5,-.09,{});
  board(m,'market',W/2,4.55,{depth:.26,edge:0x2f6f9f});for(const y of [3.45,6.6])m.box(0,y,0,W,y+.18,.05,blue,'ftb');
  // stepped parapet with a sunburst of tubes
  m.box(3,H,-.3,W-3,H+1.1,0,sk,'flrtk');m.box(5.4,H+1.1,-.3,W-5.4,H+1.9,0,sk,'flrtk');for(const [q,w,y] of [[3,0,H+1.1],[5.4,0,H+1.9]] as const){void w;m.box(q-.08,y,-.36,W-q+.08,y+.12,.10,blue,'flrtb');}
  letters(m,'letters_market',W/2,H+.12,.06,.8,false);m.box(0,H,-.36,W,H+.12,.10,blue,'ftb');
  m.in('trim',()=>{for(let i=0;i<6;i++){m.bar([a+.15+i*.12,KERB+.05,-1.05],[a+.15+i*.12,4.2,-1.05],.012,METAL.iron,4);m.bar([b-.15-i*.12,KERB+.05,-1.05],[b-.15-i*.12,4.2,-1.05],.012,METAL.iron,4);}});
}
export {lotFrame,room,CEMENT,STREET};
export function lotOf(m:Mesher,l:Lot){lotFrame(m,l,()=>{switch(l.special){case 'mall':return mall(m,l);case 'palace':return palace(m,l);case 'hotel':return hotel(m,l);case 'bank':return bank(m,l);case 'cold':return cold(m,l);case 'entry':return entry(m,l);case 'market':return marketGate(m,l);default:return tenement(m,l);}});}
