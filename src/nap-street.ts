import {Mesher,paint,shade,random,norm,sub,len,type V3} from './nap-kit.ts';
import {SIGNS,SIGN_ATLAS} from './nap-signs.ts';
import {CROSS,HALF,KERB,PERIOD,POLES,STREET,TREES} from './nap-plan.ts';
import {CEMENT,CONCRETE,GRANITE,LEAF_CELL,METAL,card} from './nap-facades.ts';

/** 午安镇 · the road, what stands beside it and what hangs above it. */
type Rnd=()=>number;
const PAVER=paint('paver',0xffffff,{r:.88,g:.75}),ASPHALT=paint('asphalt',0xffffff,{r:.86,g:.55}),DIRT=paint('dirt',0xffffff,{r:.98,g:.2}),GUTTER=paint('cement',0xc8c4b8,{r:.9,g:.9});
/** Flat print on the ground, upright for somebody looking along `yaw` (0 = north). */
export function stamp(m:Mesher,name:string,x:number,y:number,z:number,yaw=0,o:{w?:number;h?:number;scale?:number;tint?:number}={}){
  const s=SIGNS[name],w=o.w??s[4]*(o.scale??1),h=o.h??s[5]*(o.scale??1),c=Math.cos(yaw),q=Math.sin(yaw);
  m.frame([x,y,z],[c,0,-q],[0,1,0],()=>m.sign(name,-w/2,-h/2,0,{w,h,g:.25,r:.9,...(o.tint?{tint:o.tint}:{})}));
}
export function ground(m:Mesher){
  const r=random(19),S=STREET;
  // the road, cambered, in one piece per 13 m
  for(let x=-HALF;x<HALF;x+=13)m.sheet((u,v)=>{const z=S.southKerb-v*(S.southKerb-S.northKerb);return [x+u*13,.05*(1-Math.min(1,Math.abs(z-S.middle)/7.1)**2),z];},4,10,ASPHALT,{uv:(u,v)=>[(x+u*13)*ASPHALT.k,(S.southKerb-v*(S.southKerb-S.northKerb))*ASPHALT.k]});
  const spans:readonly [number,number][]=[[-HALF,CROSS.x0],[CROSS.x1,HALF]];
  for(const [a,b] of spans)for(let x=a;x<b-.01;x+=13){const e=Math.min(b,x+13);
    m.floor(x,S.southKerb,e,S.south,KERB,PAVER);m.floor(x,S.north,e,S.northKerb,KERB,PAVER);
    m.box(x,-.06,S.southKerb-.02,e,KERB+.004,S.southKerb+.13,GRANITE,'kt');m.box(x,-.06,S.northKerb-.13,e,KERB+.004,S.northKerb+.02,GRANITE,'ft');
    m.floor(x,S.southKerb-.34,e,S.southKerb,.004,GUTTER);m.floor(x,S.northKerb,e,S.northKerb+.34,.004,GUTTER);}
  // kerb joints are in the texture; every third slab has settled
  m.in('trim',()=>{for(let i=0;i<60;i++){const x=-HALF+r()*PERIOD;if(x>CROSS.x0-1&&x<CROSS.x1+1)continue;const n=r()<.5,z=n?S.northKerb-.055:S.southKerb+.055;m.slab(x,-.05,z-.085,x+.98,KERB+.012+r()*.014,z+.085,GRANITE,.012);}});
  // white paint: a broken middle line, two crossings, an instruction
  for(let x=-HALF+1;x<HALF-2;x+=6)if(!(x>CROSS.x0-5&&x<CROSS.x1+3)&&!(x>-6&&x<4))stamp(m,'d_line',x+1.2,.056,S.middle,Math.PI/2,{w:.15,h:2.4});
  const zebra=(x:number)=>{for(let i=0;i<14;i++){const z=S.southKerb-.75-i*.98,c=.05*(1-Math.min(1,Math.abs(z-S.middle)/7.1)**2);stamp(m,i*7%5<2?'d_zebra2':'d_zebra',x,c+.007,z,i%2?Math.PI/2:-Math.PI/2,{w:.46,h:3.6});}};
  zebra(-.3);zebra(64.4);zebra(83.6);stamp(m,'d_slow',-14,.05,-9.0,-Math.PI/2);stamp(m,'d_slow',52,.05,-15.8,Math.PI/2);
  const S2=S.southKerb,N2=S.northKerb,any=(z0:number,z1:number)=>z0+r()*(z1-z0),X=()=>{let x;do x=-HALF+r()*PERIOD;while(Math.abs(x+.3)<3);return x;};
  // frost cracks filled with tar: right across the road, or along the joint between two lanes
  const crack=(x:number,z:number,yaw:number,n:number,k:number)=>{for(let i=0;i<n;i++){const a=(i+.5-n/2)*3.2*k;stamp(m,r()<.5?'d_tar':'d_tar2',x+Math.cos(yaw)*a,.0572,z-Math.sin(yaw)*a,yaw+(r()<.5?0:Math.PI),{scale:k});}};
  for(let i=0;i<9;i++){const x=X();if(Math.min(Math.abs(x-64.4),Math.abs(x-83.6))>3.4)crack(x,S.middle,Math.PI/2+(r()-.5)*.16,4,1.09);}
  for(let i=0;i<7;i++)crack(X(),[-8.95,-12.85,-16.05][i%3],(r()-.5)*.03,2+Math.floor(r()*4),.95);
  for(let i=0;i<15;i++)stamp(m,'d_web',X(),.0568,[-7.3,-9.7,-15.3,-17.7][i%4]+(r()-.5)*.6,r()<.5?0:Math.PI,{scale:.8+r()*.8});
  for(let i=0;i<13;i++)stamp(m,'d_patch',X(),.057,any(N2+1.6,S2-1.6),(r()-.5)*.2+(r()<.5?0:Math.PI/2),{scale:.8+r()*.7});
  for(let i=0;i<22;i++)stamp(m,'d_oil',X(),.0585,r()<.5?-8.7+r():-16.4+r(),r()*6.28,{scale:.6+r()*.9});
  for(let i=0;i<16;i++)stamp(m,i%2?'d_rain':'d_sewer',X(),.059,i%2?(r()<.5?S2-.9:N2+.9):any(-15,-10),r()*6.28);
  for(let i=0;i<30;i++)stamp(m,'d_leaves',X(),KERB+.006,r()<.55?any(S2+.3,-.9):any(-24.4,N2-.4),r()*6.28,{scale:.7+r()*.6});
  for(let i=0;i<14;i++)stamp(m,'d_leaves',X(),.02,r()<.5?S2-.5:N2+.5,r()*6.28,{scale:.6+r()*.4});
  for(let i=0;i<14;i++)stamp(m,'d_wet',X(),KERB+.005,r()<.5?any(-1.6,-.6):any(-24.3,-23),0,{scale:.4+r()*.5});
}
/** Side street, cut off by a hoarding that promises a sky much like the real one. */
export function crossStreet(m:Mesher){
  const {x0,x1,z0,z1}=CROSS,a=x0+2,b=x1-2;
  for(const [n,f] of [[z0,STREET.north],[STREET.south,z1]] as const){
    m.floor(a,n,b,f,0,ASPHALT);for(const [p,q] of [[x0,a],[b,x1]])m.floor(p,n,q,f,KERB,PAVER);
    m.box(a-.13,-.05,n,a+.02,KERB+.004,f,GRANITE,'rt');m.box(b-.02,-.05,n,b+.13,KERB+.004,f,GRANITE,'lt');
  }
  m.floor(a,STREET.north,b,STREET.northKerb,.002,ASPHALT);m.floor(a,STREET.southKerb,b,STREET.south,.002,ASPHALT);
  for(const [p,q] of [[x0,a],[b,x1]]){m.floor(p,STREET.north,q,STREET.northKerb,KERB,PAVER);m.floor(p,STREET.southKerb,q,STREET.south,KERB,PAVER);}
  for(const [p,s] of [[a,1],[b,-1]] as const){m.box(p-.13,-.05,STREET.north,p+.02,KERB+.004,STREET.northKerb,GRANITE,'lrt');m.box(p-.02,-.05,STREET.southKerb,p+.13,KERB+.004,STREET.south,GRANITE,'lrt');void s;}
  m.box(x0,-.06,STREET.southKerb-.02,a,KERB+.004,STREET.southKerb+.13,GRANITE,'kt');m.box(b,-.06,STREET.southKerb-.02,x1,KERB+.004,STREET.southKerb+.13,GRANITE,'kt');m.box(x0,-.06,STREET.northKerb-.13,a,KERB+.004,STREET.northKerb+.02,GRANITE,'ft');m.box(b,-.06,STREET.northKerb-.13,x1,KERB+.004,STREET.northKerb+.02,GRANITE,'ft');
  for(const [z,ry] of [[z0+.35,0],[z1-.35,Math.PI]] as const)m.at((x0+x1)/2,0,z,ry,()=>{m.box(-6.05,0,-.16,6.05,.42,.06,paint('brick',0xffffff,{r:.9}),'ft');m.box(-6.05,.42,-.1,6.05,4.4,0,METAL.blue,'flrt');m.sign('hoarding',-6,.42,.012,{h:3.95});m.in('trim',()=>{for(let x=-6;x<=6;x+=2)m.box(x-.03,.42,0,x+.03,4.45,.035,METAL.alu,'flr');});for(let i=0;i<5;i++)m.at(-4.4+i*2.1,0,1.2,.1*i,()=>cone(m,0,0,0));m.block(-6,-.4,6,.9);});
}
export function cone(m:Mesher,x:number,y:number,z:number){const p=paint('plain',0xd9552c,{r:.6,g:.7}),w=paint('plain',0xece6d8,{r:.6,g:.7});m.slab(x-.19,y,z-.19,x+.19,y+.035,z+.19,p,.01);m.lathe(x,y+.03,z,[[.145,0],[.115,.17]],p,12);m.lathe(x,y+.03,z,[[.115,.17],[.092,.30]],w,12);m.lathe(x,y+.03,z,[[.092,.30],[.075,.40]],p,12);m.lathe(x,y+.03,z,[[.075,.40],[.055,.52]],w,12);m.lathe(x,y+.03,z,[[.055,.52],[.03,.66],[.0,.665]],p,12);}

/** 法国梧桐: lime on the trunk against insects, crown lopped into a cup every winter. */
export function plane(m:Mesher,x:number,z:number,seed:number,k:number){
  const r=random(seed*131+7),bark=paint('bark',0xffffff,{r:.9,g:.35}),lime=paint('plaster',0xf4f1e6,{r:.95,g:.7}),red=paint('plaster',0xb0503c,{r:.95,g:.5}),y0=KERB;
  // pit
  const s=.62;m.floor(x-s,z-s,x+s,z+s,y0+.006,DIRT);m.in('trim',()=>{for(const [a,b,c,d] of [[-s-.07,-s-.07,s+.07,-s],[-s-.07,s,s+.07,s+.07],[-s-.07,-s,-s,s],[s,-s,s+.07,s]])m.box(x+a,y0-.02,z+b,x+c,y0+.05,z+d,GRANITE,'lrtfk');for(let i=0;i<3;i++)if(r()<.6)card(m,5,x+(r()-.5)*.8,y0,z+(r()-.5)*.8,.34,.3,r()*3,{sway:.15});});
  const lean:V3=[(r()-.5)*.30,0,(r()-.5)*.24+(z<-12?.12:-.12)],fork=(2.85+r()*.45)*k,R=.205*k;const T=(t:number):V3=>[x+lean[0]*t*t+.03*Math.sin(t*4+seed),y0+fork*t,z+lean[2]*t*t+.03*Math.cos(t*3.3+seed)];
  m.lathe(x,y0-.02,z,[[R*1.75,0],[R*1.28,.12],[R*1.06,.36]],lime,12);
  m.tube(Array.from({length:6},(_,i)=>T(.10+i*.055)),R*1.075,lime,12,R*1.03);const t1=.10+5*.055;m.tube([T(t1),T(t1+.03)],R*1.04,red,12);m.tube(Array.from({length:7},(_,i)=>T(t1+.03+(1-t1-.03)*i/6)),R,bark,12,R*.82);
  const top=T(1),crown:V3=[top[0]+lean[0]*.8,top[1]+3.0*k,top[2]+lean[2]*.8],tips:{p:V3;d:V3;w:number}[]=[];
  const limb=(o:V3,az:number,el:number,L:number,r0:number,r1:number,bend:number,seg:number)=>{const pts:V3[]=[o];let p=o,e=el,a=az;for(let i=0;i<4;i++){const d:V3=[Math.cos(e)*Math.sin(a),Math.sin(e),Math.cos(e)*Math.cos(a)];p=[p[0]+d[0]*L/4,p[1]+d[1]*L/4,p[2]+d[2]*L/4];pts.push(p);e+=bend+(r()-.5)*.24;a+=(r()-.5)*.36;}m.tube(pts,r0,bark,seg,r1);return pts;};
  const main=3+(r()<.55?1:0),start=r()*6.28;m.sphere(top[0],top[1]-.03,top[2],.178*k,bark,12,.9);
  for(let i=0;i<main;i++){const az=start+i*6.283/main+(r()-.5)*.5,a=limb(T(.93),az,1.04+r()*.18,(2.8+r()*.5)*k,.142*k,.072*k,-.05,9);
    for(let j=0;j<3;j++){const o=a[2+(j%3===2?2:j)],b=limb(o,az+(j-1)*.85+(r()-.5)*.5,.62+r()*.55,(2.05+r()*.8)*k,.062*k,.032*k,.02,6);tips.push({p:b[2],d:sub(b[3],b[2]),w:.8},{p:b[4],d:sub(b[4],b[3]),w:1},{p:b[3],d:sub(b[4],b[3]),w:1});
      m.in('trim',()=>{for(let q=0;q<2;q++){const c=limb(b[2+q],az+(r()-.5)*2.2,.25+r()*.8,(1.25+r()*.7)*k,.028*k,.012*k,.0,4);tips.push({p:c[2],d:sub(c[3],c[2]),w:1},{p:c[4],d:sub(c[4],c[3]),w:1.1});}});}}
  // a few new shoots from the trunk, as always
  for(let i=0;i<3;i++){const a=r()*6.28;leaf(m,T(.55+r()*.35),[Math.sin(a),.25,Math.cos(a)],.42,[Math.sin(a),.3,Math.cos(a)],0,r,'leaf');}
  const spread=(n:number,size:number,bucket:'leaf'|'far',jitter:number)=>{for(let i=0;i<n;i++){const t=tips[Math.floor(r()*tips.length)],o:V3=[t.p[0]+(r()-.5)*jitter,t.p[1]+(r()-.5)*jitter*.72+.10,t.p[2]+(r()-.5)*jitter],out=norm([o[0]-crown[0],(o[1]-crown[1])*1.15+.35,o[2]-crown[2]]),d=norm([out[0]+(r()-.5)*1.5,out[1]*.35+(r()-.35)*1.0,out[2]+(r()-.5)*1.5]);const depth=Math.min(1,len(sub(o,crown))/(3.4*k));leaf(m,o,d,size*(.8+r()*.42),out,Math.floor(r()*3),r,bucket,.60+.40*depth);}};
  spread(Math.round(900*k*k),.96*k,'leaf',1.9);spread(150,2.25*k,'far',1.4);
  m.block(x-.24,z-.24,x+.24,z+.24,0,2.4);
}
function leaf(m:Mesher,o:V3,dir:V3,s:number,n:V3,cell:number,r:Rnd,bucket:'leaf'|'far'|'cloth',light=1){
  const c=LEAF_CELL(cell),a=r()*6.283,side0=norm([dir[1]*0+dir[2]+.001,0,-dir[0]]),up:V3=[dir[1]*side0[2]-dir[2]*side0[1],dir[2]*side0[0]-dir[0]*side0[2],dir[0]*side0[1]-dir[1]*side0[0]],q=Math.cos(a),w=Math.sin(a),side:V3=[side0[0]*q+up[0]*w,side0[1]*q+up[1]*w,side0[2]*q+up[2]*w];
  const g=light*(.86+.2*r()),t=Math.round(255*Math.min(1,g)),tint=(Math.min(255,Math.round(t*(1.0+.05*(r()-.5))))<<16)|(t<<8)|Math.round(t*.94);const at=(u:number,v:number):V3=>[o[0]+side[0]*u*s+dir[0]*v*s,o[1]+side[1]*u*s+dir[1]*v*s,o[2]+side[2]*u*s+dir[2]*v*s];
  m.in(bucket,()=>m.quad(at(-.5,-.35),at(.5,-.35),at(.5,.65),at(-.5,.65),{l:200+cell,c:tint,r:.6,s:0,e:0,g:0,k:1,turn:false},{uv:[c.u0,c.v0,c.u1,c.v0,c.u1,c.v1,c.u0,c.v1],n,sway:[.45,.45,1,1]}));
}
export {leaf as leafCard};
export function trees(m:Mesher){for(const t of TREES)plane(m,t.x,t.z,t.seed,t.scale);}

/** Poles, transformers, and enough cable to hang the whole town from. */
export function wires(m:Mesher){
  const r=random(77),z=-20.05,pole=paint('concrete',0xd6d2c6,{r:.9,g:.7}),black=METAL.rubber;
  for(const x of POLES){
    m.lathe(x,-.1,z,[[.165,0],[.105,9.7],[0,9.71]],pole,12);m.in('trim',()=>{for(const [y,w] of [[9.15,1.0],[8.35,.82]]){m.box(x-.04,y,z-w,x+.04,y+.08,z+w,METAL.iron);for(const q of [-w+.08,-w*.45,w*.45,w-.08])m.lathe(x,y+.08,z+q,[[.035,0],[.05,.05],[.025,.08],[.04,.12],[0,.15]],paint('plain',0xe6e0d2,{r:.25,g:.4}),8);}
      m.slab(x-.24,5.2,z+.13,x+.24,5.95,z+.36,paint('rust',0xa7b3ac,{r:.55,g:.8}),.01);m.tube([[x+.05,5.2,z+.22],[x+.06,3.0,z+.16],[x+.05,.3,z+.17]],.022,black,5);});
    m.sign('d_flyers',x-.13,1.15,z+.165,{w:.26,h:.5,g:0});m.block(x-.18,z-.18,x+.18,z+.18);
  }
  // one transformer platform
  {const x=POLES[1];m.in('trim',()=>{m.box(x-.1,3.9,z-.6,x+2.2,4.05,z+.6,METAL.iron);});m.slab(x+.35,4.05,z-.42,x+1.75,5.3,z+.42,paint('rust',0x7f9a8e,{r:.6,g:.8}),.03);m.lathe(x+2.05,-.1,z,[[.165,0],[.11,8.2],[0,8.21]],pole,12);m.in('trim',()=>{for(let i=0;i<7;i++){m.box(x+.45+i*.18,4.2,z+.42,x+.49+i*.18,5.1,z+.56,paint('rust',0x7f9a8e,{r:.6}),'flrtb');}for(let i=0;i<3;i++)m.lathe(x+.6+i*.42,5.3,z,[[.07,0],[.09,.05],[.05,.09],[.09,.14],[.05,.18],[.08,.24],[0,.3]],paint('plain',0x7a4632,{r:.2}),8);});}
  const n=POLES.length;m.in('trim',()=>{for(let i=0;i<n;i++){const a=POLES[i],b=i===n-1?POLES[0]+PERIOD:POLES[i+1],seg=Math.max(10,Math.round((b-a)/1.6)),drop=.012*(b-a)+.10;
    const lift=i===1?1.9:0; /* the footbridge passes under this one */
    const run=(y:number,q:number,d:number,rad:number)=>{const Y=y<7?y+lift:y,pts=Mesher.sag([a,Y,z+q],[b,Y,z+q],d*(y<7&&lift?.55:1),seg);
      // cut where the buffers change hands, so that every copy of the street carries its own cable
      for(let k=0;k<pts.length-1;k+=4)m.tube(pts.slice(k,k+5),rad,black,4);};
    for(const q of [-.92,-.45,.45,.92])run(9.28,q,drop,.0085);for(const q of [-.74,-.37,.37,.74])run(8.48,q,drop*1.15,.0095);run(6.6,.15,drop*1.7,.026);run(6.45,.19,drop*2.0,.018);run(6.3,.13,drop*1.45,.014);if(i%2)run(5.9,.2,drop*2.4,.012);
  }
  // service drops across the road to the shady side
  for(const [x,to,y] of [[-96,-92,7.4],[-70,-66,8.0],[-32,-29,7.6],[-19,-14,7.9],[10.2,14,8.1],[35,30,7.5],[60,57,8.0],[84,87,7.7]] as const){for(let k=0;k<2+(r()<.5?1:0);k++){const p=Mesher.sag([x,8.3-k*.2,z+.1],[to+k*.35,y-k*.25,-.05],.75+r()*.5,14);m.tube(p,.009,black,4);}}
  for(let i=0;i<10;i++){const x=POLES[i%n],s=r()<.5?-1:1;m.tube(Mesher.sag([x,8.2-r(),z],[x+s*(2+r()*6),5.2+r()*3,-24.95],.35,8),.008,black,4);}
  // a pair of shoes on the wire
  });
  m.in('trim',()=>{const x=2.4,y=7.95;m.tube([[x,y+.36,z+.15],[x-.02,y,z+.15]],.004,paint('plain',0xe9e4d8),3);m.tube([[x+.05,y+.36,z+.15],[x+.09,y-.08,z+.15]],.004,paint('plain',0xe9e4d8),3);for(const [q,h] of [[-.02,0],[.09,-.08]])m.slab(x+q-.05,y+h-.09,z+.05,x+q+.05,y+h,z+.29,paint('plain',0xe9e6dc,{r:.9}),.03);});
}
/** Lamps on the shady kerb: a steel pole, a tired arm, a lens full of last year's insects. */
export function lamps(m:Mesher){
  const steel=paint('rust',0xb9c0bd,{r:.45,s:.3,g:.6});
  for(let i=0;i<10;i++){const x=-93.6+i*20.8;if(x>66&&x<82)continue;const z=-5.05;m.lathe(x,KERB,z,[[.13,0],[.13,.55],[.075,.62],[.05,7.0]],steel,10);m.tube([[x,7.1,z],[x,7.75,z-.25],[x,8.15,z-.95],[x,8.28,z-1.9],[x,8.25,z-2.4]],.042,steel,8,.034);
    m.sheet((u,v)=>{const a=u*6.283,e=v*Math.PI/2;return [x+Math.cos(a)*Math.cos(e)*.17,8.24+Math.sin(e)*.12,z-2.72+Math.sin(a)*Math.cos(e)*.42];},14,4,steel);m.sheet((u,v)=>{const a=-u*6.283,e=v*Math.PI/2;return [x+Math.cos(a)*Math.cos(e)*.14,8.235-Math.sin(e)*.10,z-2.75+Math.sin(a)*Math.cos(e)*.36];},14,4,paint('plain',0xd9d2b8,{r:.15,g:.6}));
    m.in('trim',()=>m.box(x-.045,KERB+.62,z+.045,x+.045,KERB+.95,z+.08,METAL.iron));m.block(x-.13,z-.13,x+.13,z+.13);}
}
/** Red cloth between two poles, printed on both sides, breathing a little. */
export function banner(m:Mesher,name:string,x:number,y:number,z0:number,z1:number){
  const s=SIGNS[name],W=Math.abs(z1-z0),H=s[5]*W/s[4]*1.0,U=(q:number)=>(s[0]+q*s[2])/SIGN_ATLAS[0],V=(q:number)=>1-(s[1]+(1-q)*s[3])/SIGN_ATLAS[1],N=26;
  for(const side of [1,-1]){const at=(q:number,v:number):V3=>{const t=side>0?1-q:q,z=z0+(z1-z0)*t;return [x+side*.004+.10*Math.sin(t*9+1)*(1-v)*.6,y+v*H-.34*4*t*(1-t),z];};
    m.in('sign',()=>{for(let i=0;i<N;i++){const a=i/N,b=(i+1)/N;const sw=(q:number)=>Math.min(1,Math.min(q,1-q)*8);m.quad(at(a,0),at(b,0),at(b,1),at(a,1),{l:0,c:0xffffff,r:.9,s:0,e:0,g:.25,k:1,turn:false},{uv:[U(a),V(0),U(b),V(0),U(b),V(1),U(a),V(1)],sway:[.8*sw(a),.8*sw(b),.35*sw(b),.35*sw(a)]});}});}
  m.in('trim',()=>{const rope=paint('cloth',0xd8cfb8);for(const v of [0,1])m.tube(Array.from({length:14},(_,i)=>{const t=i/13;return [x,y+v*H-.34*4*t*(1-t),z0+(z1-z0)*t] as V3;}),.007,rope,3);for(const [z,d] of [[z0,z0>z1?1:-1],[z1,z0>z1?-1:1]])for(const v of [0,1])m.bar([x,y+v*H,z],[x,y+v*H+.25,z+d*1.6],.006,rope,3);});
}
export {CEMENT,CONCRETE,DIRT,PAVER,ASPHALT,shade};
