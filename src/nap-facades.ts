import {Mesher,paint,shade,random,type Paint,type V3} from './nap-kit.ts';
import {SIGNS} from './nap-signs.ts';
import {FLOOR,FLOOR1,KERB,STREET,lotHeight,type Bay,type Lot,type Skin} from './nap-plan.ts';

/** 午安镇 · the buildings along the street. Local frame: u to the right, v up, w towards the road. */
type Rnd=()=>number;
export const METAL={
  alu:paint('plain',0xc4c8c7,{r:.36,s:.55,g:.3}),steel:paint('plain',0xb8bcbb,{r:.30,s:.8,g:.25}),iron:paint('rust',0x5a6266,{r:.6,s:.25,g:.5}),
  white:paint('rust',0xe4e2da,{r:.55,s:.12,g:.5}),green:paint('rust',0x5e8f77,{r:.55,s:.12,g:.5}),blue:paint('rust',0x4f82a8,{r:.55,s:.12,g:.45}),
  dark:paint('plain',0x23282a,{r:.6,s:.1,g:.2}),pvc:paint('plain',0xdad8cd,{r:.5,g:.55}),rubber:paint('plain',0x1c1d1e,{r:.8,g:.3}),
};
export const CONCRETE=paint('concrete',0xd8d4c8,{r:.9,g:.55}),CEMENT=paint('cement',0xd9d5c8,{r:.82,g:.5}),GRANITE=paint('granite',0xe2dfd8,{r:.5,g:.35}),DARK=paint('plain',0x15171a,{r:.95,g:0});
const SKIN_ROUGH:Record<Skin,number>={strip:.24,mosaic:.42,square:.2,plaster:.93,pebble:.9,concrete:.92,brick:.9};
export const skin=(s:Skin,c:number,g=.4)=>paint(s,c,{r:SKIN_ROUGH[s],g});
/** Window glass is a shader, not a colour: hash, curtain cover, curtain style and glow travel in the same bytes. */
export const glassPaint=(tint:number,hash:number,cover:number,style:number,width=1.7):Paint=>({l:Math.floor(hash*255),c:tint,r:style,s:Math.min(1,width/4),e:0,g:cover,k:1,turn:false});

/** Inner faces of a hole: the thickness of the wall. */
/** What is behind an open door: four walls and not much else. Local frame, opening at w=0. */
export function den(m:Mesher,u0:number,u1:number,v0:number,h:number,D:number,p:Paint,fl:Paint=CEMENT){
  m.panel(u0,v0,u1,v0+h,-D,p);m.quad([u0,v0,0],[u0,v0,-D],[u0,v0+h,-D],[u0,v0+h,0],p);m.quad([u1,v0,-D],[u1,v0,0],[u1,v0+h,0],[u1,v0+h,-D],p);m.ceiling(u0,-D,u1,0,v0+h,p);m.floor(u0,-D,u1,0,v0,fl);
}
export function recess(m:Mesher,u0:number,v0:number,u1:number,v1:number,d:number,p:Paint,sides='lrtb'){
  const e=.0015; /* a hair proud of the wall, so the two never part */
  if(sides.includes('l'))m.quad([u0,v0,e],[u0,v0,-d],[u0,v1,-d],[u0,v1,e],p);if(sides.includes('r'))m.quad([u1,v0,-d],[u1,v0,e],[u1,v1,e],[u1,v1,-d],p);
  if(sides.includes('t'))m.quad([u0,v1,-d],[u1,v1,-d],[u1,v1,e],[u0,v1,e],p);if(sides.includes('b'))m.quad([u0,v0,e],[u1,v0,e],[u1,v0,-d],[u0,v0,-d],p);
}
export interface Hole{u0:number;u1:number;v0:number;v1:number}
/** A wall with rectangular holes, cut into as few panels as possible. Rain leaves its marks under every ledge. */
export function wall(m:Mesher,u0:number,u1:number,v0:number,v1:number,holes:readonly Hole[],p:Paint,w=0,top=.5,bottom=.25){
  const rows=[v0,v1];for(const h of holes){if(h.v0>v0&&h.v0<v1)rows.push(h.v0);if(h.v1>v0&&h.v1<v1)rows.push(h.v1);}rows.sort((a,b)=>a-b);
  const g=(v:number)=>bottom+(top-bottom)*(v-v0)/(v1-v0);
  for(let i=0;i<rows.length-1;i++){const a=rows[i]-(i?.003:0),b=rows[i+1];if(b-a<4e-3)continue;const mid=(a+b)/2,cut=holes.filter(h=>h.v0<mid&&h.v1>mid).sort((x,y)=>x.u0-y.u0);let u=u0;for(const h of cut){if(h.u0>u+1e-4)m.panel(u,a,h.u0,b,w,p,[g(a),g(b)]);u=Math.max(u,h.u1);}if(u<u1-1e-4)m.panel(u,a,u1,b,w,p,[g(a),g(b)]);}
}
/** Two aluminium sashes on a rail, or three wooden casements. */
export function windowUnit(m:Mesher,u:number,v:number,w:number,h:number,r:Rnd,o:{frame:number;tint:number;skin:Paint;wood?:boolean;open?:number;depth?:number;cover?:number;style?:number}){
  const d=o.depth??.13,f=paint(o.wood?'wood':'plain',o.frame,o.wood?{r:.7,g:.5}:{r:.38,s:.5,g:.3}),hash=r(),cover=o.cover??(r()<.30?0:r()<.55?.35+.4*r():.86+.14*r()),style=o.style??r();
  recess(m,u,v,u+w,v+h,d,o.skin);const q=.052,z=-d+.05;
  m.box(u,v,-d,u+w,v+q,z,f,'ft');m.box(u,v+h-q,-d,u+w,v+h,z,f,'fb');m.box(u,v+q,-d,u+q,v+h-q,z,f,'fr');m.box(u+w-q,v+q,-d,u+w,v+h-q,z,f,'fl');
  const pane=(a:number,b:number,c:number,e:number,y:number)=>m.in('glass',()=>m.quad([a,b,y],[c,b,y],[c,e,y],[a,e,y],glassPaint(o.tint,hash,cover,style,w),{uv:[(a-u)/w,(b-v)/h,(c-u)/w,(b-v)/h,(c-u)/w,(e-v)/h,(a-u)/w,(e-v)/h]}));
  if(o.wood){const n=w>1.3?3:2,t=v+h*.72;m.box(u,t,-d,u+w,t+.045,z,f,'ftb');for(let i=1;i<n;i++)m.box(u+w*i/n-.024,v+q,-d,u+w*i/n+.024,v+h-q,z+.004,f,'flr');pane(u+q,v+q,u+w-q,t,-d+.01);pane(u+q,t+.045,u+w-q,v+h-q,-d+.01);
    if((o.open??0)>.01){const s=w/n;m.frame([u+q,v+q,-d+.05],[Math.cos(-1.1),0,Math.sin(1.1)],[-Math.sin(1.1),0,Math.cos(1.1)],()=>{m.box(0,0,0,s,h*.70,.035,f,'lrbt');m.in('trim',()=>{m.box(0,0,.0,.05,h*.7,.036,f,'fk');m.box(s-.05,0,.0,s,h*.7,.036,f,'fk');});});}
  }else{
    const lite=h>1.35?v+h*.74:0,t=lite||v+h-q;if(lite){m.box(u+q,lite,-d,u+w-q,lite+.05,z,f,'fbt');pane(u+q,lite+.05,u+w-q,v+h-q,-d+.012);m.box(u+w/2-.018,lite+.05,-d,u+w/2+.018,v+h-q,z-.01,f,'flr');}
    const gap=(o.open??0)*w*.42,c=u+w/2;
    m.box(c-.03,v+q,-d+.012,c+.02,t,-d+.036,f,'flr');m.box(c-gap-.02,v+q,-d+.03,c-gap+.03,t,-d+.052,f,'flr');m.box(u+q,v+q,-d+.012,u+q+.035,t,-d+.03,f,'fr');m.box(u+w-q-.035,v+q,-d+.012,u+w-q,t,-d+.03,f,'fl');
    pane(u+q,v+q,c-gap,t,-d+.022);pane(c,v+q,u+w-q,t,-d+.01);
  }
}
/** The burglar cage every flat below the fifth floor grew in the nineties, and what lives in it. */
export function cage(m:Mesher,u:number,v:number,w:number,h:number,r:Rnd){
  const p=[METAL.steel,METAL.steel,METAL.white,METAL.green,METAL.iron,METAL.blue][Math.floor(r()*6)],d=.36+r()*.2,a=u-.10,b=u+w+.10,y=v-.12,t=v+h+.12,s=.0075,step=.125,roof=r();
  m.in('trim',()=>{
    const rod=(x:number,z:number)=>{m.quad([x-s,y,z+s],[x+s,y,z+s],[x+s,t,z+s],[x-s,t,z+s],p);m.quad([x-s,y,z-s],[x-s,y,z+s],[x-s,t,z+s],[x-s,t,z-s],p);m.quad([x+s,y,z+s],[x+s,y,z-s],[x+s,t,z-s],[x+s,t,z+s],p);};
    const n=Math.round((b-a)/step);for(let i=0;i<=n;i++)rod(a+(b-a)*i/n,d);const k=Math.max(2,Math.round(d/step));for(let i=1;i<k;i++){rod(a,d*i/k);rod(b,d*i/k);}
    for(const q of [y,y+(t-y)*.34,y+(t-y)*.68,t]){m.box(a-.012,q-.012,d-.012,b+.012,q+.012,d+.014,p,'ftb');m.box(a-.013,q-.012,0,a+.012,q+.012,d,p,'lrtb');m.box(b-.012,q-.012,0,b+.013,q+.012,d,p,'lrtb');}
    m.box(a,y-.02,.0,b,y,d,paint('rust',0x9aa0a0,{r:.7,g:.8}),'btf');
    // the small life on the ledge
    let x=a+.16;while(x<b-.2){const k2=r();if(k2<.34){const s2=.07+r()*.05;m.cyl(x,y,d*.5,s2*.8,s2*1.5,paint('plain',r()<.6?0x9a5236:0xd8d4c6,{r:.8,g:.5}),8,s2,false);tuft(m,x,y+s2*1.5,d*.5,.18+r()*.22,r);x+=.26;}
      else if(k2<.46){m.slab(x-.12,y,d*.2,x+.14,y+.20+r()*.14,d*.85,paint('plain',r()<.5?0xb08a58:0xd5cfbc,{r:.9,g:.6}));x+=.34;}
      else if(k2<.56){m.cyl(x,y,d*.55,.10,.19,paint('plain',[0xc8372d,0x3a7fc0,0xe7c23e,0x49a868][Math.floor(r()*4)],{r:.4}),10,.125);x+=.32;}else x+=.24;}
  });
  if(roof<.55)m.in('trim',()=>{const c=[0x4d93b8,0x4e9a7a,0xa9b0ae,0xa9b0ae,0x9a5a3a][Math.floor(r()*5)],q=paint('corrug',c,{r:.45,g:.7});m.quad([a-.08,t+.02,d+.14],[b+.08,t+.02,d+.14],[b+.08,t+.20,0],[a-.08,t+.20,0],q,{uv:[a*q.k,0,b*q.k,0,b*q.k,d*q.k,a*q.k,d*q.k],g:[.8,.8,.4,.4]});m.quad([a-.08,t+.19,0],[b+.08,t+.19,0],[b+.08,t+.01,d+.14],[a-.08,t+.01,d+.14],q,{uv:[a*q.k,d*q.k,b*q.k,d*q.k,b*q.k,0,a*q.k,0]});});
}
/** Leaves in a pot: crossed cards from the foliage sheet live in 'cloth' with style 1. */
export const LEAF_CELL=(i:number)=>({u0:(i%4)/4,v0:i<4?.5:0,u1:(i%4+1)/4,v1:i<4?1:.5});
export function card(m:Mesher,cell:number,x:number,y:number,z:number,w:number,h:number,ry:number,o:{tint?:number;sway?:number;lean?:number;hang?:boolean}={}){
  const c=LEAF_CELL(cell),p:Paint={l:200+cell,c:o.tint??0xffffff,r:.6,s:0,e:0,g:0,k:1,turn:false},s=Math.sin(ry),q=Math.cos(ry),l=o.lean??0,sw=o.sway??.3;
  const at=(a:number,b:number):V3=>[x+q*a*w+s*b*h*l,y+b*h*Math.sqrt(Math.max(.05,1-l*l)),z-s*a*w+q*b*h*l];
  m.in('cloth',()=>m.quad(at(-.5,0),at(.5,0),at(.5,1),at(-.5,1),p,{uv:[c.u0,c.v0,c.u1,c.v0,c.u1,c.v1,c.u0,c.v1],sway:o.hang?[sw,sw,0,0]:[0,0,sw,sw],n:[s*.35,.85,q*.35]}));
}
export function tuft(m:Mesher,x:number,y:number,z:number,s:number,r:Rnd,cell=r()<.35?6:5){const a=r()*3;for(let i=0;i<3;i++)card(m,cell,x,y-.02,z,s*1.25,s*1.15,a+i*1.05,{sway:.12,tint:shade(0xffffff,.8+.2*r())});}
export function airCon(m:Mesher,u:number,v:number,w:number,r:Rnd,rust=true){
  const c=paint('rust',r()<.7?0xe9e6da:0xdcdcd2,{r:.5,s:.08,g:.75}),W=.80,H=.56,D=.29;
  m.slab(u,v,w+.05,u+W,v+H,w+.05+D,c,.02);const z=w+.05+D+.002,cx=u+W*.37,cy=v+H*.5,R=H*.40;
  m.in('trim',()=>{m.lathe(cx,cy,z,[[0,0],[0,0]],c,3);m.sheet((a,b)=>[cx+Math.cos(a*6.2832)*R*b,cy+Math.sin(a*6.2832)*R*b,z],16,1,DARK);for(let i=1;i<=4;i++){const q=R*i/4.1;for(let k=0;k<14;k++){const a=k/14*6.2832,b=(k+1)/14*6.2832;m.quad([cx+Math.cos(a)*q,cy+Math.sin(a)*q,z+.012],[cx+Math.cos(a)*(q+.012),cy+Math.sin(a)*(q+.012),z+.012],[cx+Math.cos(b)*(q+.012),cy+Math.sin(b)*(q+.012),z+.012],[cx+Math.cos(b)*q,cy+Math.sin(b)*q,z+.012],c);}}
    for(let i=0;i<4;i++){const a=i*.785+.3;m.bar([cx-Math.cos(a)*R,cy-Math.sin(a)*R,z+.008],[cx+Math.cos(a)*R,cy+Math.sin(a)*R,z+.008],.005,c,3);}
    m.box(u+W*.78,v+H*.12,z-.002,u+W*.95,v+H*.2,z+.004,METAL.dark,'f');for(const x of [u+.08,u+W-.12]){m.box(x,v-.05,w,x+.035,v,w+D+.1,METAL.iron);m.bar([x+.017,v-.04,w+D],[x+.017,v-.36,w+.01],.012,METAL.iron,4);}
    m.tube([[u+W-.02,v+.12,w+.14],[u+W+.10,v+.10,w+.08],[u+W+.13,v+.35,w+.05],[u+W+.12,v+.85,w+.04],[u+W+.10,v+1.1,w-.02]],.028,METAL.pvc,6);
    m.tube([[u+.30,v,w+.16],[u+.31,v-.22,w+.08],[u+.29,v-1.0,w+.03],[u+.31,v-1.7,w+.03]],.011,METAL.pvc,4);});
  if(rust)m.sign(r()<.5?'d_rust':'d_drip',u-.05,v-1.65,w+.012,{w:.85+r()*.2,h:1.6,g:0});
}
/** Retractable shop awning: striped canvas, two steel arms, a scalloped hem that moves a little. */
export function awning(m:Mesher,u0:number,u1:number,v:number,out:number,drop:number,colour:number,cream=0xf1ead6){
  const n=Math.max(4,Math.round((u1-u0)/.30)),s=(u1-u0)/n;
  m.in('cloth',()=>{for(let i=0;i<n;i++){const p=paint('cloth',i%2?cream:colour,{r:.92,g:.55}),a=u0+i*s;
    m.sheet((x,y)=>[a+x*s,v-drop*y-.09*Math.sin(Math.PI*y)*(1-.6*y),out*y],1,5,p,{two:false,metric:[s,out],g:(_x,y)=>.35+.4*y});
    m.sheet((x,y)=>[a+x*s,v-drop-(.17+.065*Math.sin(Math.PI*x))*y,out+.012*Math.sin(y*3)],3,1,p,{metric:[s,.2],sway:(_x,y)=>y*.22,g:()=>.7});}});
  m.in('trim',()=>{for(const x of [u0+.12,u1-.12])m.bar([x,v-drop-.03,out-.04],[x,v-drop-.36,.03],.014,METAL.steel,5);m.bar([u0,v-drop-.012,out-.02],[u1,v-drop-.012,out-.02],.019,METAL.steel,6);m.box(u0-.03,v-.05,0,u1+.03,v+.09,.10,METAL.alu);});
}
/** Printed board on an angle-iron frame. Returns its height. */
export function board(m:Mesher,name:string,uc:number,v:number,o:{scale?:number;depth?:number;edge?:number;lamps?:boolean;w?:number}={}){
  const k=o.scale??1,s=SIGNS[name],w=s[4]*k,h=s[5]*k,d=o.depth??.20,z=o.w??0,u0=uc-w/2,p=paint('plain',o.edge??0xb9bcb8,{r:.45,s:.4,g:.6});
  m.box(u0-.03,v-.03,z,u0+w+.03,v+h+.03,z+d,p,'lrtbf');m.sign(name,u0,v,z+d+.006,{scale:k,r:.42});
  if(o.lamps)m.in('trim',()=>{const n=Math.max(2,Math.round(w/2.4));for(let i=0;i<n;i++){const x=u0+w*(i+.5)/n;m.tube([[x,v+h,z+d*.6],[x,v+h+.22,z+d+.10],[x,v+h+.26,z+d+.32],[x,v+h+.17,z+d+.42]],.012,METAL.dark,5);m.lathe(x,v+h+.06,z+d+.43,[[.075,0],[.04,.08],[.015,.12]],METAL.dark,8);}});
  return h;
}
/** Vertical sign at right angles to the wall, readable from both ends of the street. */
export function blade(m:Mesher,name:string,u:number,v:number,o:{scale?:number;out?:number;edge?:number}={}){
  const k=o.scale??1,s=SIGNS[name],w=s[4]*k,h=s[5]*k,z=o.out??.28,p=paint('plain',o.edge??0xaab0ae,{r:.45,s:.4,g:.6}),t=.085;
  m.box(u-t,v-.02,z,u+t,v+h+.02,z+w,p,'fktb');m.at(u,v,z+w/2,Math.PI/2,()=>m.sign(name,-w/2,0,t+.004,{scale:k}));m.at(u,v,z+w/2,-Math.PI/2,()=>m.sign(name,-w/2,0,t+.004,{scale:k}));
  m.in('trim',()=>{for(const y of [v+h*.14,v+h*.86]){m.bar([u,y,0],[u,y,z+.02],.018,METAL.iron,4);m.bar([u,y+.35,0],[u,y,z+.02],.010,METAL.iron,4);}});
}
export function shutter(m:Mesher,u0:number,u1:number,v0:number,v1:number,to:number,colour:number,r:Rnd){
  const p=paint('shutter',colour,{r:.5,s:.22,g:.6});m.quad([u0,to,-.10],[u1,to,-.10],[u1,v1,-.10],[u0,v1,-.10],p,{g:[.85,.85,.35,.35]});
  m.in('trim',()=>{for(const [a,b] of [[u0,u0+.055],[u1-.055,u1]])m.box(a,v0,-.12,b,v1,-.055,METAL.alu,'flr');m.box(u0+.05,to-.05,-.118,u1-.05,to+.02,-.075,METAL.alu,'ftb');const c=(u0+u1)/2;m.bar([c-.10,to+.10,-.07],[c+.10,to+.10,-.07],.012,METAL.steel,5);m.box(c-.05,to+.24,-.10,c+.05,to+.36,-.082,METAL.steel,'flrt');});
  if(r()<.45)m.sign('d_stencil',u0+.2+r()*(u1-u0-1.3),to+.25+r()*.7,-.094,{g:0});
}
const taped=(m:Mesher,name:string,u:number,v:number,w:number,r:Rnd)=>{const s=SIGNS[name],a=(r()-.5)*.09;m.tilt(u,v,w,0,a,()=>{m.sign(name,-s[4]/2,-s[5]/2,0,{});m.in('trim',()=>{for(const x of [-1,1])m.box(x*s[4]*.44-.02,s[5]/2-.02,.001,x*s[4]*.44+.02,s[5]/2+.025,.003,paint('plain',0xe9e2c4,{r:.3,g:0}),'f');});});};
/** What a closed shop looks like when you press your forehead against the glass. */
export function room(m:Mesher,u0:number,u1:number,v:number,h:number,depth:number,goods:string|undefined,r:Rnd,o:{wall?:number;floor?:Paint;plain?:boolean}={}){
  const w=paint('plaster',o.wall??0xe3dfd0,{r:.93,g:.3}),f=o.floor??paint('floor',0xf2ece0,{r:.25,g:.35}),z0=-depth,z1=-.24;
  m.floor(u0,z0,u1,z1,v,f);m.ceiling(u0,z0,u1,z1,v+h,w);m.panel(u0,v,u1,v+h,z0,w);
  m.quad([u0,v,z1],[u0,v,z0],[u0,v+h,z0],[u0,v+h,z1],w);m.quad([u1,v,z0],[u1,v,z1],[u1,v+h,z1],[u1,v+h,z0],w);
  if(goods&&SIGNS[goods]){const s=SIGNS[goods],isShelf=goods.startsWith('sh_');
    if(isShelf){const n=Math.max(1,Math.floor((u1-u0-.2)/2.3)),g=(u1-u0-n*2.3)/2;for(let i=0;i<n;i++){const a=u0+g+i*2.3;m.box(a,v,z0,a+2.26,v+2.1,z0+.28,paint('wood',0xb9a98a,{r:.7}),'lrt');m.sign(goods,a,v+.05,z0+.285,{w:2.26,h:2.0});}
      m.at(u0+.02,v,(z0+z1)/2,Math.PI/2,()=>m.sign(goods,-Math.min(1.1,(z1-z0)/2-.1),.05,.12,{w:Math.min(2.2,z1-z0-.2),h:2.0}));m.at(u1-.02,v,(z0+z1)/2,-Math.PI/2,()=>m.sign(goods,-Math.min(1.1,(z1-z0)/2-.1),.05,.12,{w:Math.min(2.2,z1-z0-.2),h:2.0}));
    }else{for(let i=0;i<3;i++){const a=u0+(u1-u0)*(i+.5)/3-s[4]/2;if(s[4]*3<u1-u0)m.sign(goods,a,v+1.25,z0+.02,{});}if(s[4]*3>=u1-u0)m.sign(goods,(u0+u1)/2-s[4]/2,v+1.35,z0+.02,{});}}
  if(o.plain)return;
  const c=u0+(u1-u0)*(.25+.35*r()),cw=Math.min(2.2,(u1-u0)*.5);m.slab(c,v,-depth*.62,c+cw,v+.86,-depth*.62+.55,paint('wood',[0x9a6b43,0xd9d2c0,0x6d8f7b][Math.floor(r()*3)],{r:.5}),.02);m.in('pane',()=>m.box(c+.03,v+.87,-depth*.62+.03,c+cw-.03,v+1.12,-depth*.62+.5,glassPaint(0xcfe3e0,.5,0,0),'flrt'));
  m.in('trim',()=>{const x=(u0+u1)/2,z=-depth*.45;m.box(x-.62,v+h-.10,z-.03,x+.62,v+h-.05,z+.03,paint('plain',0xf4f4ee,{r:.5,g:.1}));ceilingFan(m,x,v+h,z-.9,.6);});
}
export function ceilingFan(m:Mesher,x:number,y:number,z:number,drop:number,a=.4){const p=paint('plain',0xdfe5df,{r:.4,s:.1,g:.5});m.cyl(x,y-drop,z,.012,drop,p,5,.012,false);m.lathe(x,y-drop-.10,z,[[0,0],[.09,.01],[.11,.07],[.03,.13]],p,10);for(let i=0;i<3;i++)m.at(x,y-drop-.05,z,a+i*2.094,()=>m.quad([-.05,.012,.10],[.07,-.012,.10],[.085,-.012,.62],[-.065,.012,.62],p));}

/** One shop bay: opening u0..u1, from the pavement to the beam. */
export function shopFront(m:Mesher,u0:number,u1:number,b:Bay,l:Lot,r:Rnd){
  const v0=KERB+.10,v1=3.0,sk=skin(l.skin,l.tint),shut=[0xa9b2b4,0x8fa6b5,0xb8b2a0,0x9db0a2][Math.floor(r()*4)];
  m.box(u0-.06,KERB,-.02,u1+.06,v0,.30,GRANITE,'ftlr');m.floor(u0-.05,-.36,u1+.05,-.01,v0-.003,GRANITE);recess(m,u0,v0,u1,v1,.24,sk,'lrt');
  if(b.front==='shut'){shutter(m,u0,u1,v0,v1,v0+.05,shut,r);if(b.note)taped(m,b.note,u0+(u1-u0)*(.36+.28*r()),1.58,-.09,r);m.block(u0,-.3,u1,-.05);return;}
  if(b.front==='half'){const to=v0+.62+.55*r();shutter(m,u0,u1,v0,v1,to,shut,r);room(m,u0-.05,u1+.05,v0,2.95,3.6,b.goods,r);if(b.note)taped(m,b.note,u0+(u1-u0)*(.3+.4*r()),to+.42,-.09,r);
    m.in('trim',()=>{const x=u0+(u1-u0)*(.2+.6*r());m.slab(x-.15,v0,.02,x+.15,v0+.42,.30,paint('plain',[0xc8372d,0x3a7fc0,0xe8b52d][Math.floor(r()*3)],{r:.45}),.03);});m.block(u0,-.3,u1,-.05);return;}
  // glass front: doors in the middle, display on both sides
  const f=METAL.alu,w=u1-u0,dw=Math.min(1.7,w*.42),d0=(u0+u1)/2-dw/2,d1=d0+dw,z=-.16,base=v0+.42;room(m,u0-.05,u1+.05,v0,2.95,3.8,b.goods,r);
  const bar=(a:number,c:number,e:number,g:number)=>m.box(a,c,z-.03,e,g,z+.03,f,'flrtbk');bar(u0,v0,u0+.06,v1);bar(u1-.06,v0,u1,v1);bar(d0-.05,v0,d0,v1);bar(d1,v0,d1+.05,v1);bar(u0,v1-.07,u1,v1);bar(u0,2.38,u1,2.44);bar((d0+d1)/2-.045,v0,(d0+d1)/2+.045,2.38);
  for(const [a,c] of [[u0+.06,d0-.05],[d1+.05,u1-.06]]){if(c-a<.15)continue;m.box(a,v0,z-.12,c,base,z+.02,sk,'ft');const n=Math.max(1,Math.round((c-a)/1.3));for(let i=1;i<n;i++)bar(a+(c-a)*i/n-.02,base,a+(c-a)*i/n+.02,2.38);}
  const pane=(a:number,c:number,e:number,g:number)=>m.in('pane',()=>m.quad([a,c,z],[e,c,z],[e,g,z],[a,g,z],glassPaint(0xd5e4e2,r(),0,0),{uv:[a,c,e,c,e,g,a,g]}));
  pane(u0+.06,base,d0-.05,2.38);pane(d1+.05,base,u1-.06,2.38);pane(d0,v0+.07,(d0+d1)/2-.045,2.38);pane((d0+d1)/2+.045,v0+.07,d1,2.38);pane(u0+.06,2.44,u1-.06,v1-.07);
  m.in('trim',()=>{for(const x of [(d0+d1)/2-.12,(d0+d1)/2+.12])m.bar([x,v0+.8,z+.07],[x,v0+1.25,z+.07],.014,METAL.steel,6);m.tube([[(d0+d1)/2-.14,v0+1.02,z+.08],[(d0+d1)/2,v0+.94,z+.11],[(d0+d1)/2+.14,v0+1.02,z+.08]],.012,METAL.iron,5);m.box(d0,v0,z-.03,d1,v0+.07,z+.03,f,'ft');});
  if(b.note)taped(m,b.note,d0+dw*.26,1.62,z+.012,r);m.block(u0,-.3,u1,-.05);
}
/** The way up to the flats: an iron door, a bulb, meters, and everybody's phone number. */
export function stairDoor(m:Mesher,u:number,r:Rnd,sk:Paint){
  const w=1.15,v0=KERB+.02,v1=2.35;recess(m,u,v0,u+w,v1,.30,sk);const p=[METAL.green,METAL.blue,METAL.iron][Math.floor(r()*3)];m.panel(u,v0,u+w,v1,-1.6,DARK);
  if(r()<.55){m.box(u,v0,-.30,u+w,v1,-.26,p,'f');m.in('trim',()=>{for(let i=0;i<7;i++)m.box(u+.08+i*(w-.18)/6.6,v0+1.1,-.26,u+.10+i*(w-.18)/6.6,v1-.12,-.245,METAL.dark,'f');m.bar([u+w-.16,v0+.95,-.23],[u+w-.16,v0+1.1,-.23],.012,METAL.steel,5);});}
  else{m.floor(u,-1.6,u+w,-.3,v0,CEMENT);for(let i=0;i<7;i++)m.box(u,v0+i*.17,-.75-i*.27-.27,u+w,v0+(i+1)*.17,-.75-i*.27,CEMENT,'ft');}
  m.sign('d_flyers',u+w+.05,1.1,.012,{w:.8,h:.75,g:0});m.in('trim',()=>{m.slab(u+w+.12,2.05,0,u+w+.62,2.55,.14,paint('rust',0x9fb0a8,{r:.6,g:.8}),.01);m.cyl(u+w/2,v1+.12,.10,.05,.07,paint('plain',0xf0ecd8,{r:.3}),8);});m.block(u,-.3,u+w,-.1);
}
/** Things on roofs that everybody had and nobody looked at. */
export function roofLife(m:Mesher,W:number,D:number,y:number,r:Rnd,busy=1){
  const spot=()=>({u:1.4+r()*(W-3.2),w:-1.6-r()*Math.min(6,D-3)});
  const tank=()=>{const {u,w}=spot(),R=.55+r()*.2;m.in('trim',()=>{for(const [a,b] of [[-1,-1],[1,-1],[1,1],[-1,1]])m.bar([u+a*R*.7,y,w+b*R*.7],[u+a*R*.7,y+.8,w+b*R*.7],.03,METAL.iron,4);});m.lathe(u,y+.8,w,[[0,0],[R,.02],[R,1.05],[R*.75,1.28],[.18,1.36],[.18,1.44],[0,1.45]],METAL.steel,16);m.in('trim',()=>m.tube([[u+R,y+1.0,w],[u+R+.2,y+.95,w],[u+R+.2,y+.1,w],[u+R+1.2,y+.06,w+.4]],.02,METAL.pvc,5));};
  const solar=()=>{const {u,w}=spot(),n=15;m.in('trim',()=>{for(let i=0;i<n;i++)m.bar([u+i*.085,y+.25,w+.75],[u+i*.085,y+1.25,w-.25],.026,paint('plain',0x16202c,{r:.12,s:.3,g:.1}),6);for(const x of [-.06,n*.085])m.tube([[u+x,y,w+.8],[u+x,y+1.4,w-.35],[u+x,y,w-.5]],.02,METAL.alu,4);});m.at(u-.12,y+1.42,w-.36,0,()=>m.tube([[0,0,0],[n*.085+.16,0,0]],.23,METAL.steel,14));for(const x of [u-.12,u+n*.085+.04])m.sheet((a,b)=>[x,y+1.42+Math.sin(a*6.283)*.23*b,w-.36+Math.cos(a*6.283)*.23*b],14,1,METAL.steel,{two:true});};
  const fishbone=()=>{const {u,w}=spot(),h=2.6+r()*2.2,a=r()*3;m.in('trim',()=>{m.bar([u,y,w],[u+.05,y+h,w],.018,METAL.iron,4);m.at(u+.05,y+h-.1,w,a,()=>{m.bar([-.7,0,0],[.7,0,0],.010,METAL.alu,4);for(let i=0;i<7;i++)m.bar([-.66+i*.22,0,-.42+i*.035],[-.66+i*.22,0,.42-i*.035],.007,METAL.alu,3);});m.tube([[u,y+h*.9,w],[u+.12,y+h*.4,w],[u+.4,y+.1,w+.3]],.008,METAL.rubber,3);});};
  const dish=()=>{const {u,w}=spot();m.in('trim',()=>{m.bar([u,y,w],[u,y+.8,w],.03,METAL.iron,5);m.tilt(u,y+1.0,w+.1,.8,0,()=>{m.sheet((a,b)=>[Math.cos(a*6.283)*b*.62,Math.sin(a*6.283)*b*.62,-.16+.18*b*b],16,3,METAL.white,{two:true});m.bar([0,0,-.15],[0,0,.42],.012,METAL.iron,4);});});};
  const lines=()=>{const u=1.2+r()*Math.max(.2,W-7),w=-1.2-r()*2.5,n=4+Math.floor(r()*3);m.in('trim',()=>{for(const x of [u,u+n*1.25])m.bar([x,y,w],[x,y+1.75,w],.022,METAL.iron,5);m.tube(Mesher.sag([u,y+1.7,w],[u+n*1.25,y+1.7,w],.05,6),.006,METAL.steel,3);});for(let i=0;i<n;i++)if(r()<.8)sheetOnLine(m,u+.12+i*1.25,y+1.66,w,1.0,.8+r()*.65,[0xf3efe4,0xc9dbe8,0xe8b9b4,0xf0dfa4,0xb9d3bd,0xd86a5a,0xf3efe4][Math.floor(r()*7)],r);};
  const shed=()=>{const u=1.5+r()*(W-5),w=-3.4;m.box(u,y,w-2.6,u+2.8,y+2.3,w,skin('plaster',0xd8d0b8),'flrk');m.box(u-.15,y+2.3,w-2.75,u+2.95,y+2.42,w+.25,CONCRETE,'flrtk');m.box(u+.9,y,w-.02,u+1.75,y+1.95,w+.02,METAL.iron,'f');};
  const all=[tank,solar,fishbone,dish,lines,shed];for(const f of all)if(r()<.62*busy)f();if(r()<.5*busy)fishbone();if(W>12&&r()<.7*busy)solar();
}
/** Cotton drying in no wind at all. */
/** plaid: the bed sheet every family in the country had, stripes over stripes. [stripe, where two stripes cross] */
export function sheetOnLine(m:Mesher,u:number,v:number,w:number,W:number,H:number,c:number,r:Rnd,plaid?:readonly [number,number]){const a=r()*6,b=1.5+r()*2,at=(x:number,y:number):V3=>[u+x*W,v-y*H,w+.045*Math.sin(x*b*6.283+a)*(.35+y)];
  if(!plaid){m.in('cloth',()=>m.sheet(at,8,3,paint('cloth',c,{r:.95,g:.12}),{metric:[W,H],sway:(_x,y)=>y*.55}));return;}
  const X=[0],Y=[0];for(const [l,n] of [[X,W],[Y,H]] as const){let k=0;while(l[l.length-1]<.999){l.push(Math.min(1,l[l.length-1]+(k%4===0?.20:k%4===1?.035:k%4===2?.05:.105)/n));k++;}}
  m.in('cloth',()=>{for(let i=0;i<X.length-1;i++)for(let j=0;j<Y.length-1;j++){const col=i%2&&j%2?plaid[1]:i%2||j%2?plaid[0]:c;m.sheet((x,y)=>at(X[i]+(X[i+1]-X[i])*x,Y[j]+(Y[j+1]-Y[j])*y),1,1,paint('cloth',col,{r:.95,g:.12}),{metric:[(X[i+1]-X[i])*W,(Y[j+1]-Y[j])*H],sway:(_x,y)=>(Y[j]+(Y[j+1]-Y[j])*y)*.55});}});}
export function lotFrame(m:Mesher,l:Lot,fn:()=>void){if(l.side==='n')m.frame([l.x0,0,STREET.north],[1,0,0],[0,0,1],fn);else m.frame([l.x1,0,STREET.south],[-1,0,0],[0,0,-1],fn);}

/** Flats above shops: nine tenths of any Chinese county town. */
export function tenement(m:Mesher,l:Lot,o:{ground?:boolean;holes?:Hole[]}={}){
  const r=random(l.seed*97+13),W=l.x1-l.x0,D=l.depth,H=lotHeight(l),sk=skin(l.skin,l.tint),band=skin(l.skin==='plaster'||l.skin==='pebble'?'plaster':l.skin,l.band),wood=l.skin==='plaster'||l.skin==='pebble';
  // ---- ground floor
  if(o.ground!==false){
    const used=l.bays.reduce((s,b)=>s+b.width,0),stair=W-used>1.6&&l.floors>2,gap=(W-used-(stair?1.35:0))/(l.bays.length+1);let u=Math.max(.05,gap);const holes:Hole[]=[];const shops:{a:number;b:number;bay:Bay}[]=[];
    const doorAt=stair?Math.floor(r()*(l.bays.length+1)):-1;
    l.bays.forEach((b,i)=>{if(i===doorAt){holes.push({u0:u,u1:u+1.15,v0:KERB+.02,v1:2.35});stairDoor(m,u,r,sk);u+=1.35;}const inset=.28,a=u+inset,c=u+b.width-inset;shops.push({a,b:c,bay:b});holes.push({u0:a,u1:c,v0:KERB+.10,v1:3});u+=b.width+gap;});
    if(doorAt===l.bays.length){const q=Math.min(u,W-1.25);holes.push({u0:q,u1:q+1.15,v0:KERB+.02,v1:2.35});stairDoor(m,q,r,sk);}
    wall(m,0,W,KERB,FLOOR1,holes,sk,0,.5,.65);
    for(const s of shops){
      if(s.bay.front!=='open')shopFront(m,s.a,s.b,s.bay,l,r);const c=(s.a+s.b)/2;if(s.bay.sign)board(m,s.bay.sign,c,3.08,{scale:s.bay.scale??Math.min(1,(s.bay.width-.1)/SIGNS[s.bay.sign][4]),lamps:r()<.4});
      if(s.bay.awning!==undefined)awning(m,s.a-.1,s.b+.1,2.98,1.35+.25*r(),.52,s.bay.awning);if(s.bay.blade)blade(m,s.bay.blade,s.b+.32<W?s.b+.30:s.a-.30,3.35,{out:.30});
      m.in('trim',()=>{for(const x of [s.a-.14,s.b+.14])m.box(x-.14,KERB,.0,x+.14,KERB+.5,.02,band,'flrt');});}
  }
  // ---- floors above
  const mods=Math.max(2,Math.round(W/3.15)),mw=W/mods,stairMod=Math.floor(mods*(.3+.4*r()));
  const kinds=Array.from({length:mods},(_,i)=>i===stairMod&&!l.balcony?'S':r()<.24?'K':r()<.32?'B':'W');
  for(let f=1;f<l.floors;f++){
    const y=FLOOR1+(f-1)*FLOOR,holes:Hole[]=[...(o.holes??[])];const todo:(()=>void)[]=[];
    for(let i=0;i<mods;i++){const c=(i+.5)*mw,k=kinds[i];
      if(k==='S'){const v=y-1.15,h=1.05;if(f>0){holes.push({u0:c-.5,u1:c+.5,v0:v+.3,v1:v+.3+h});todo.push(()=>{const a=c-.5,b=v+.3;recess(m,a,b,a+1,b+h,.22,sk);m.panel(a,b,a+1,b+h,-.22,DARK);m.in('trim',()=>{for(let x=0;x<4;x++)for(let q=0;q<4;q++){m.box(a+x*.25+.015,b+q*.2625,-.16,a+x*.25+.045,b+(q+1)*.2625,-.02,CONCRETE,'flr');m.box(a+x*.25,b+q*.2625+.012,-.16,a+(x+1)*.25,b+q*.2625+.042,-.015,CONCRETE,'ftb');}});});}continue;}
      if(k==='K'){for(const s of [-1,1]){const w=.92,h=1.2,a=c+s*mw*.23-w/2,b=y+1.15;holes.push({u0:a,u1:a+w,v0:b,v1:b+h});todo.push(()=>{windowUnit(m,a,b,w,h,r,{frame:l.frame,tint:l.glass,skin:sk,wood});sill(m,a,b,w,sk);if(r()<l.cages*(f<5?.8:.3))cage(m,a,b,w,h,r);else if(r()<.3)m.in('trim',()=>m.tube([[a+w*.5,b+h+.06,0],[a+w*.5,b+h+.10,.32],[a+w*.5,b+h+.03,.36]],.045,METAL.steel,7));});}continue;}
      if(k==='B'){const w=Math.min(2.5,mw-.6),a=c-w/2,b=y+.05,h=2.55,d=1.15;holes.push({u0:a+.02,u1:a+w-.02,v0:b+.1,v1:b+h});todo.push(()=>balcony(m,a,b,w,h,d,l,r,sk,band));continue;}
      const w=wood?1.6:1.95,h=wood?1.6:1.62,a=c-w/2+(r()-.5)*.1,b=y+.86;holes.push({u0:a,u1:a+w,v0:b,v1:b+h});
      todo.push(()=>{windowUnit(m,a,b,w,h,r,{frame:l.frame,tint:l.glass,skin:sk,wood,open:r()<.3?r():0});sill(m,a,b,w,sk);const caged=r()<l.cages*(f<5?1:.4);if(caged)cage(m,a,b,w,h,r);
        if(r()<(wood?.3:.62)){const left=r()<.5,x=left?a-.98:a+w+.18;if(x>.1&&x<W-.9)airCon(m,x,b-.12+r()*.5,0,r);else if(!caged)airCon(m,a+.4,b-.82,0,r);}
        if(!caged&&r()<.35){const q=r()<.6?paint('corrug',[0x4d93b8,0x4e9a7a,0xb9bdb9][Math.floor(r()*3)],{r:.4,g:.65}):CONCRETE;if(q===CONCRETE)m.box(a-.15,b+h+.08,0,a+w+.15,b+h+.17,.55,CONCRETE,'flrtb');else m.in('trim',()=>{m.quad([a-.15,b+h+.10,.62],[a+w+.15,b+h+.10,.62],[a+w+.15,b+h+.34,0],[a-.15,b+h+.34,0],q,{uv:[a*q.k,0,(a+w)*q.k,0,(a+w)*q.k,.6*q.k,a*q.k,.6*q.k]});m.quad([a-.15,b+h+.33,0],[a+w+.15,b+h+.33,0],[a+w+.15,b+h+.09,.62],[a-.15,b+h+.09,.62],q,{uv:[a*q.k,.6*q.k,(a+w)*q.k,.6*q.k,(a+w)*q.k,0,a*q.k,0]});});}
        if(!caged&&r()<.22)m.in('trim',()=>{for(const x of [a+.1,a+w-.1])m.bar([x,b-.2,0],[x,b-.12,1.15],.013,METAL.steel,4);for(let i=0;i<3;i++){const z=.45+i*.3;m.bar([a+.05,b-.14+z*.05,z],[a+w-.05,b-.14+z*.05,z],.006,METAL.steel,3);}const n=2+Math.floor(r()*3);for(let i=0;i<n;i++)garment(m,a+.2+i*.42,b-.13,.45+Math.floor(r()*3)*.3,r);});});
    }
    wall(m,0,W,y,y+FLOOR,holes.filter(h=>h.v1>y&&h.v0<y+FLOOR),sk,0,.34,.62);for(const t of todo)t();
    // colour band at slab level: the only ornament the budget allowed
    if(l.skin==='strip'||l.skin==='mosaic'||l.skin==='square')m.box(0,y-.16,0,W,y+.12,.03,band,'ftb');if(l.fins)m.box(0,y-.10,0,W,y+.02,.42,CONCRETE,'ftb');
  }
  // ---- pilasters, drainpipes, wires
  if(l.skin!=='plaster')for(const u of [0,W-.32])m.box(u,FLOOR1,0,u+.32,H,.05,band,'flr');
  m.in('trim',()=>{const u=mw*(1+Math.floor(r()*(mods-1)))+.12;m.bar([u,.25,.09],[u,H+.1,.09],.055,METAL.pvc,7);for(let y=1.6;y<H;y+=2.6)m.box(u-.075,y,0,u+.075,y+.05,.155,METAL.iron,'flrt');m.tube([[u,.27,.09],[u+.03,.17,.16],[u+.03,.16,.26]],.055,METAL.pvc,7);
    for(let k=0;k<3;k++){const y=4.32+k*.07+r()*.05;m.tube(Array.from({length:Math.ceil(W/1.1)+1},(_,i,a=Math.ceil(W/1.1))=>[W*i/a,y+.05*Math.sin(i*2.4+k)-.03*(i%2),.045+.02*k] as V3),.009+.007*r(),METAL.rubber,4);}const j=1+r()*(W-2);m.slab(j,4.18,0,j+.42,4.7,.16,paint('rust',0x8fa09a,{r:.6,g:.8}),.01);});
  // ---- top
  m.box(0,H,-.24,W,H+.92,0,sk,'fk',[.35,.85]);m.box(-.04,H+.92,-.30,W+.04,H+1.02,.07,CONCRETE,'ftblrk');if(l.skin==='strip'&&r()<.6)m.box(0,H+.30,0,W,H+.72,.03,band,'ftb');
  if(l.id==='salon'||l.id==='seeds'||l.id==='books')m.quad([-.05,H+.18,.75],[W+.05,H+.18,.75],[W+.05,H+.98,.02],[-.05,H+.98,.02],paint('glazed',l.id==='salon'?0xb8773a:0x3f7f5c,{r:.22,g:.4}));
  roofBox(m,W,D,H,sk,l);roofLife(m,W,D,H+.02,r);
}
export function sill(m:Mesher,u:number,v:number,w:number,p:Paint){m.box(u-.06,v-.07,0,u+w+.06,v,.07,p,'flrtb');}
export function garment(m:Mesher,u:number,v:number,w:number,r:Rnd){const c=[0xf4f2ec,0xf4f2ec,0x4d79b0,0xc8453a,0x2d3440,0xe6b5bf,0x7fae8b,0xe5c456][Math.floor(r()*8)],k=r()<.6;m.at(u,v,w,Math.PI/2+(r()-.5)*.3,()=>m.in('cloth',()=>{const p=paint('cloth',c,{r:.95,g:.1});if(k)m.sheet((x,y)=>{const s=y<.32?1:.62;return [(x-.5)*.62*s,-.05-y*.62,.03*Math.sin(x*9+r()*0)];},4,3,p,{metric:[.5,.6],sway:(_x,y)=>y*.4});else for(const s of [-1,1])m.sheet((x,y)=>[s*.10+(x-.5)*.17,-.04-y*.85,.02*Math.sin(y*5)],1,3,p,{metric:[.2,.8],sway:(_x,y)=>y*.4});}));}
/** Half the town glazed its balconies; the rest still keeps bicycles and chilli in them. */
export function balcony(m:Mesher,u:number,v:number,w:number,h:number,d:number,l:Lot,r:Rnd,sk:Paint,band:Paint){
  const open=r()<.42||!!l.balcony;m.box(u-.006,v-.10,0,u+w+.006,v+.064,d+.008,CONCRETE,'flrtb');
  const back=-.02;m.panel(u+.02,v+.06,u+w-.02,v+h,back-.25,paint('plaster',0xd8d2c0,{g:.5}));recess(m,u+.02,v+.1,u+w-.02,v+h,.27,sk);
  // the door to the room, always ajar
  m.in('glass',()=>m.quad([u+w*.30,v+.08,back-.23],[u+w*.72,v+.08,back-.23],[u+w*.72,v+2.2,back-.23],[u+w*.30,v+2.2,back-.23],glassPaint(l.glass,r(),.7,r(),w*.42),{uv:[0,0,1,0,1,1,0,1]}));
  if(l.balcony||r()<.5){m.box(u,v+.06,d-.09,u+w,v+.95,d,band,'flrkt');for(const s of [u,u+w-.09])m.box(s,v+.06,0,s+.09,v+.95,d-.09,band,'lrt');}
  else m.in('trim',()=>{const p=r()<.5?METAL.white:METAL.green;for(let i=0;i<=w/.12;i++)m.box(u+i*.12-.007,v+.06,d-.03,u+i*.12+.007,v+.98,d-.016,p,'flr');for(const s of [u,u+w])for(let i=1;i<d/.12;i++)m.box(s-.007,v+.06,i*.12-.007,s+.007,v+.98,i*.12+.007,p,'lrf');m.box(u-.02,v+.98,d-.05,u+w+.02,v+1.03,d,p);for(const s of [u,u+w])m.box(s-.02,v+.98,0,s+.02,v+1.03,d,p);});
  if(!open){const f=METAL.alu,t=v+h;for(let i=0;i<=3;i++){const x=u+w*i/3;m.box(x-.025,v+.95,d-.07,x+.025,t,d-.02,f,'flr');}for(const s of [u+.02,u+w-.02])m.box(s-.02,v+.95,.0,s+.02,t,.056,f,'lrf');m.box(u,t-.06,d-.08,u+w,t,d,f,'fb');m.box(u+.004,v+.95,d-.08,u+w-.004,v+1.0,d-.008,f,'ft');const hash=r(),cover=r()<.5?.3+.6*r():0,st=r();
    m.in('glass',()=>{m.quad([u+.03,v+1,d-.045],[u+w-.03,v+1,d-.045],[u+w-.03,t-.06,d-.045],[u+.03,t-.06,d-.045],glassPaint(l.glass,hash,cover,st,w),{uv:[0,0,1,0,1,1,0,1]});for(const s of [0,1]){const x=u+.012+s*(w-.024);const a:V3=[x,v+1,s?d-.05:0],b:V3=[x,v+1,s?0:d-.05],c:V3=[x,t-.06,s?0:d-.05],e:V3=[x,t-.06,s?d-.05:0];m.quad(a,b,c,e,glassPaint(l.glass,hash,cover,st),{uv:[0,0,.4,0,.4,1,0,1]});}});m.box(u-.03,t+.004,-.02,u+w+.03,t+.10,d+.04,CONCRETE,'flrtb');}
  else{ // washing, a plant, a folded chair
    m.in('trim',()=>{for(const z of [d*.45,d*.85])m.bar([u+.05,v+2.35,z],[u+w-.05,v+2.35,z],.012,METAL.steel,4);const n=2+Math.floor(r()*4);for(let i=0;i<n;i++)garment(m,u+.35+i*(w-.6)/n,v+2.33,d*(r()<.5?.45:.85),r);for(let i=0;i<2+r()*3;i++){const x=u+.2+r()*(w-.4),s=.10+r()*.05;m.cyl(x,v+(r()<.5?.06:.96),d-.05,s*.75,s*1.5,paint('plain',0x9a5236,{r:.85,g:.5}),8,s,false);tuft(m,x,v+.06+s*1.5+(i%2?.9:0),d-.05,.3+r()*.25,r);}});if(r()<.5)airCon(m,u+w+.12,v+.2,0,r);
  }
}
/** Side walls, back wall and the flat roof. */
export function roofBox(m:Mesher,W:number,D:number,H:number,sk:Paint,l:Lot){
  const side=l.skin==='strip'||l.skin==='mosaic'||l.skin==='square'?skin('plaster',shade(l.tint,.93),.6):sk;
  m.quad([W,KERB*0,0],[W,0,-D],[W,H+.92,-D],[W,H+.92,0],side,{g:[.6,.6,.8,.8]});m.quad([0,0,-D],[0,0,0],[0,H+.92,0],[0,H+.92,-D],side,{g:[.6,.6,.8,.8]});m.quad([W,0,-D],[0,0,-D],[0,H+.92,-D],[W,H+.92,-D],side,{g:[.6,.6,.8,.8]});
  m.floor(0,-D,W,-.2,H,paint('cement',0xc9c3b4,{r:.95,g:.7}));m.quad([.2,H,-.24],[.2,H,-D+.2],[.2,H+.92,-D+.2],[.2,H+.92,-.24],side);m.quad([W-.2,H,-D+.2],[W-.2,H,-.24],[W-.2,H+.92,-.24],[W-.2,H+.92,-D+.2],side);
  m.box(-.02,H+.92,-D,.24,H+1.0,-.2,CONCRETE,'lrtk');m.box(W-.24,H+.92,-D,W+.02,H+1.0,-.2,CONCRETE,'lrtk');
}
