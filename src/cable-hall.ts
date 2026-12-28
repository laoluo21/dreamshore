import {Mesher,blend,paint,random,shade,type Dice,type Paint,type V3} from './cable-kit.ts';
import {bars,clutter,iron,lamp,leaves,pvc,rust,steel,tin,wood} from './cable-pieces.ts';
import {bulbOn,pot,room,sconce,stool,tubeLight} from './cable-street.ts';
import {BRIDGE,DOCK,FLOOR,HALL,REAR,ROPE,WATER,ropeX,ropeY} from './cable-plan.ts';

/**
 * 微光索道 · the two ends of the line. A waiting room that was somebody's pride in 1962, with a
 * ticket window still lit; and the other terminus, which is only a landing, a bench and a wheel.
 */
const terrazzo=paint('terrazzo',0xa39a86,{r:.28,g:.42}),upper=paint('plaster',0xcdc0a2,{r:.9,g:.34}),dado=paint('plain',0x4c7563,{r:.36,g:.5}),band=paint('plain',0x2f4a40,{r:.4,g:.4}),tile=paint('square',0xcfd0bf,{r:.35,g:.5}),teak=paint('wood',0x7b5436,{r:.42,g:.42}),teakT={...teak,turn:true},frame=paint('plain',0x3c5148,{r:.45,s:.15,g:.5}),brass=paint('plain',0xb59248,{r:.28,s:.85,g:.35}),boardC=paint('board',0xc4b89e,{r:.85,g:.45}),conc=paint('concrete',0x817970,{r:.85,g:.8}),dark=paint('plain',0x0d0b0a,{r:1,g:0}),pane=(k=3):Paint=>({...paint('plain',0xffffff,{r:.1}),l:k}),white=paint('plain',0xd6d4c6,{r:.4,g:.4}),chrome=paint('plain',0x9a9a96,{r:.25,s:.9,g:.3});
const F=FLOOR,{x0:X0,x1:X1,z0:Z0,z1:Z1,aisle:XA,top:TOP}=HALL;

/** A waiting-room bench: `L` long along x, you sit facing +z. */
export function settle(m:Mesher,L:number,both=false){
  for(const s of both?[1,-1]:[1])m.at(0,0,0,s>0?0:Math.PI,()=>{for(let i=0;i<5;i++)m.slab(-L/2,.405+(i===0?-.012:0),.05+i*.086,L/2,.430+(i===0?-.012:0),.128+i*.086,teak,.006,1.22);for(let i=0;i<4;i++)m.tilt(0,.52+i*.112,.035-i*.016,-.13,0,()=>m.slab(-L/2,0,-.011,L/2,.096,.011,teak,.005,1.22));m.slab(-L/2-.02,.97,-.055,L/2+.02,1.005,.0,teak,.008,1.25);
    for(const x of [-L/2+.03,0,L/2-.03]){m.tube([[x,0,.46],[x,.20,.44],[x,.395,.40]],.017,iron,5);m.tube([[x,0,.02],[x,.25,.05],[x,.44,.045],[x,.98,-.04]],.017,iron,5);m.bar([x,.385,.05],[x,.385,.45],.013,iron,4);if(x){m.tube([[x,.42,.42],[x,.62,.42],[x,.66,.36],[x,.655,.02]],.014,iron,5);m.slab(x-.028,.655,.03,x+.028,.68,.42,teak,.008,1.25);}}});
}
/** Panes that really are panes, in painted wood: n across, r up; seen from +w and from behind. */
function window_(m:Mesher,x0:number,y0:number,x1:number,y1:number,n:number,r:number,t=.10,p=frame){
  const w=(x1-x0)/n,h=(y1-y0)/r;for(let i=0;i<=n;i++){const x=x0+w*i,k=i===0||i===n?.035:.022;m.box(x-k,y0,-t,x+k,y1,.02,p,'lrkf');}for(let j=0;j<=r;j++){const y=y0+h*j,k=j===0||j===r?.035:.016;m.box(x0,y-k,-t+.012,x1,y+k,.008,p,'btkf');}
  m.in('pane',()=>{for(let i=0;i<n;i++)for(let j=0;j<r;j++)m.panel(x0+w*i,y0+h*j,x0+w*(i+1),y0+h*(j+1),-t*.5,pane(i*3+j*7+2));});
}
/** A wall with holes in it: [x0,x1,y0,y1] each, left to right, not overlapping. Green to the height of a shoulder. */
function pierced(m:Mesher,x0:number,x1:number,h:number,holes:[number,number,number,number][],p:Paint=upper,low:Paint|undefined=dado,D=1.22){
  const run=(a:number,b:number,y0:number,y1:number)=>{if(b-a<.005||y1-y0<.005)return;if(low&&y0<D){const t=Math.min(D,y1);m.panel(a,y0,b,t,.010,low);if(y1>D){m.panel(a,D,b,y1,0,p);m.box(a,D-.012,0,b,D+.022,.020,band,'btf');}}else m.panel(a,y0,b,y1,0,p);};
  let x=x0;for(const [a,b,c,d] of holes){run(x,a,0,h);run(a,b,0,c);run(a,b,d,h);x=b;}run(x,x1,0,h);
}
const reveal=(m:Mesher,[a,b,c,d]:[number,number,number,number],t:number,p:Paint)=>{m.quad([a,c,0],[a,c,-t],[a,d,-t],[a,d,0],p);m.quad([b,c,-t],[b,c,0],[b,d,0],[b,d,-t],p);m.quad([a,d,-t],[b,d,-t],[b,d,0],[a,d,0],p);if(c>.02)m.quad([a,c,0],[b,c,0],[b,c,-t],[a,c,-t],p);};
const skirting=(m:Mesher,x0:number,x1:number)=>m.box(x0,0,0,x1,.13,.024,band,'lrtf');

// ================================================================ the waiting room
function hall(m:Mesher){const d=random(3101);
  m.place('hall',0,()=>{
    // floor: terrazzo in squares, with brass between them; boards and tubes above
    m.floor(X0,Z0,X1,Z1,F,terrazzo);for(let x=X0+.95;x<X1-.2;x+=1.18)m.box(x-.004,F-.01,Z0,x+.004,F+.0025,Z1,brass,'t');for(let z=Z1-1.0;z>Z0+.2;z-=1.18)m.box(X0,F-.01,z-.004,X1,F+.003,z+.004,brass,'t');m.quad([X0,F+.004,Z1-.32],[X1,F+.004,Z1-.32],[X1,F+.004,Z1-.44],[X0,F+.004,Z1-.44],paint('terrazzo',0x5a4a40,{r:.28,g:.4}));
    m.ceiling(XA,Z0,X1,Z1,TOP,boardC);for(let i=0;i<=4;i++){const z=Z1-.12-i*(Z1-Z0-.24)/4;m.box(XA,TOP-.24,z-.10,X1,TOP+.01,z+.10,{...upper,g:.6},'bkf');m.box(XA,TOP-.27,z-.13,X1,TOP-.235,z+.13,band,'lrbkft');}
    // the low aisle, and glass above it for the last of the sky
    const lo=(z:number)=>z>-28?3.20:3.56;for(const [a,b] of [[-28,Z1],[Z0,-28]] as const)m.ceiling(X0,a,XA,b,lo((a+b)/2),{...boardC,c:0xa59a82});m.box(X0,3.2,-28.02,XA,3.57,-27.98,upper,'k');
    m.box(XA-.13,2.96,Z0,XA+.13,3.24,Z1,{...upper,g:.6},'lrb');m.box(XA-.05,3.24,Z0,XA+.13,3.62,Z1,{...upper,g:.6},'rt');m.box(XA-.05,3.24,Z0,XA+.13,3.62,Z1,upper,'l');m.box(XA-.16,2.93,Z0,XA+.16,2.97,Z1,band,'lrbt');
    m.frame([XA+.06,3.62,Z1],[0,0,-1],[1,0,0],()=>window_(m,.12,.02,Z1-Z0-.12,TOP-3.62-.02,9,1,.12));
    for(const z of [Z1-.24,-27.5,-31.5,Z0+.2]){m.slab(XA-.17,F,z-.17,XA+.17,3.0,z+.17,upper,.03,1.12);m.slab(XA-.185,F,z-.185,XA+.185,F+1.22,z+.185,tile,.028,1.1);m.box(XA-.20,F+1.20,z-.20,XA+.20,F+1.25,z+.20,band);m.box(XA-.20,F,z-.20,XA+.20,F+.13,z+.20,band,'lrtkf');m.block(XA-.2,z-.2,XA+.2,z+.2,F,3);}

    // ---------------------------------------------------- east: the ticket window
    m.frame([X1,F,Z0],[0,0,1],[-1,0,0],()=>{const w=Z1-Z0,H=TOP-F,hole:[number,number,number,number]=[6.15,8.05,.98,2.16];pierced(m,0,w,H,[hole]);skirting(m,0,w);reveal(m,hole,.16,teak);
      // surround, sill, a brass grille with a half-moon in it
      m.slab(6.02,.90,-.10,8.18,.98,.26,paint('granite',0xb8ab98,{r:.3,g:.35}),.014,1.2);m.slab(6.02,.98,-.02,6.15,2.16,.07,teak,.012,1.2);m.slab(8.05,.98,-.02,8.18,2.16,.07,teak,.012,1.2);m.slab(5.96,2.16,-.02,8.24,2.32,.10,teak,.014,1.2);for(const s of [6.3,7.9])m.slab(s-.05,.62,0,s+.05,.90,.18,teak,.01);
      for(let i=0;i<=14;i++){const x=6.21+i*.127,mid=Math.abs(x-7.1)<.20;m.bar([x,mid?1.30:.98,-.07],[x,2.16,-.07],.0075,brass,6);}m.bar([6.15,1.62,-.07],[8.05,1.62,-.07],.009,brass,6);m.tube(Array.from({length:11},(_,i):V3=>{const a=Math.PI*i/10;return [7.1+Math.cos(a)*.22,.98+Math.sin(a)*.33,-.07];}),.010,brass,6);m.lathe(6.75,.981,.08,[[0,0],[.10,0],[.115,.018],[.10,.012],[0,.004]],brass,16);
      m.sign('ticket',6.15,2.42,.03,{scale:1.36,glow:.34,g:.3});m.box(6.09,2.37,0,8.11,2.42,.05,teak,'lrbtf');m.box(6.09,2.91,0,8.11,2.96,.05,teak,'lrbtf');
      // behind it: a room for one, a green lamp, a cardigan on a chair
      m.at(0,0,-.16,0,()=>{room(m,5.5,8.7,2.2,2.6,{wall:paint('plaster',0xc6b48c,{g:.4}),dado:paint('plain',0x7a5a40,{r:.45,g:.4}),floor:paint('wood',0x6a4a34,{r:.5,g:.5})},.0);m.slab(5.7,.70,-.78,8.5,.75,-.04,teak,.01,1.2);
        m.lathe(7.62,.75,-.40,[[0,0],[.082,0],[.086,.006],[.080,.016],[.040,.026],[.016,.040],[.011,.075],[.015,.085],[.010,.100],[.009,.26],[0,.27]],brass,18);m.at(7.62,1.045,-.36,.12,()=>{
          const half=(u:number)=>{const e=Math.max(0,(Math.abs(u-.5)-.36)/.14);return Math.sqrt(Math.max(0,1-e*e));},glass=(k:number)=>(u:number,v:number)=>{const a=Math.abs(v-.5)*2,h=half(u);return blend(0x0a3a26,0x46c48c,Math.min(1,(.10+.90*a*a)*(.35+.65*h))*k);};
          const shade_=(r:number)=>(u:number,v:number):V3=>{const a=(v-.5)*Math.PI*1.06,h=.12+.88*half(u);return [(u-.5)*.31,(Math.cos(a)*.082*h+.004)*r,Math.sin(a)*.078*h*r];};
          m.sheet((u,v)=>shade_(1)(u,1-v),14,12,paint('plain',0x1f6a48,{r:.10,s:.15,g:.05,e:.115}),{c:glass(1)});m.sheet(shade_(.94),14,8,paint('plain',0xd8f0dc,{r:.4,g:0,e:.20}));
          for(const s of [-1,1])m.tube(Array.from({length:9},(_,i):V3=>{const p=shade_(1.01)(.02+.96*i/8,s<0?0:1);return [p[0],p[1]-.002,p[2]];}),.0028,brass,5);m.tube([[0,-.03,-.04],[0,.05,-.045],[0,.094,-.02],[0,.094,.0]],.006,brass,6);m.sphere(0,.092,0,.011,brass,8);m.tube([[-.105,.018,0],[.105,.018,0]],.015,lamp(0xffd28a,.74),7);m.tube([[.07,.0,.045],[.071,-.05,.047],[.07,-.095,.046]],.0014,brass,3);m.sphere(.07,-.10,.046,.005,brass,6);});
        m.slab(6.86,.75,-.52,7.30,.775,-.20,paint('paper',0xe0d2ac,{r:.8,g:.2}),.004,1.1);m.bar([7.22,.79,-.24],[7.36,.785,-.38],.005,dark,4);m.box(6.05,.75,-.50,6.62,1.02,-.16,teak,'lrtkf');for(let i=0;i<5;i++)for(let j=0;j<2;j++)m.box(6.09+i*.105,.78+j*.12,-.162,6.17+i*.105,.88+j*.12,-.152,paint('paper',d.pick([0xd6a25a,0xa8c0a0,0xc88a7a,0xe0d8b8]),{r:.85,g:.2}),'lrbtf');
        m.lathe(8.12,.75,-.42,[[0,0],[.062,0],[.066,.02],[.066,.24],[.05,.29],[.045,.30]],paint('plain',0xb8433a,{r:.3,g:.3}),12);m.lathe(8.12,1.05,-.42,[[.05,0],[.05,.04],[.03,.07],[0,.075]],chrome,12);m.lathe(8.32,.75,-.30,[[0,0],[.04,0],[.042,.09],[.038,.09],[.036,.01],[0,.01]],white,12);
        m.at(7.0,0,-1.15,.35,()=>{for(const x of [-.2,.2])for(const z of [-.2,.2])m.bar([x,0,z],[x*.9,.45,z*.9],.016,teak,5);m.slab(-.22,.45,-.22,.22,.48,.22,teak,.01);for(const x of [-.19,.19])m.bar([x,.48,-.2],[x*.96,.95,-.25],.015,teak,5);m.slab(-.2,.74,-.262,.2,.93,-.235,teak,.008);m.in('cloth',()=>m.sheet((u,v)=>[(u-.5)*.50,.97-.44*Math.abs(v*2-1)-.02*Math.sin(u*9),-.248+(v<.5?.030:-.045)+.01*Math.sin(u*17+v*5)],10,8,paint('cloth',0x6a3f45,{r:.95,g:.3}),{two:true,metric:[.5,.9]}));});
        m.sign('calendar',6.0,1.45,-2.17,{g:.25,scale:1.1});m.box(7.4,1.25,-2.18,8.35,2.05,-2.10,teak,'lrbtf');for(let j=0;j<4;j++)for(let i=0;i<7;i++)if(d.chance(.7)){const x=7.47+i*.125,y=1.92-j*.19;m.bar([x,y,-2.10],[x,y-.03,-2.075],.003,brass,3);m.box(x-.012,y-.12,-2.092,x+.012,y-.03,-2.082,d.chance(.3)?paint('plain',0xb03a2a,{r:.5}):brass,'lrbtf');}m.slab(5.55,.02,-2.15,6.25,1.0,-1.65,paint('steel',0x5c6e66,{r:.5,g:.5}),.012,1.2);m.box(6.4,2.05,-2.18,7.2,2.08,-1.98,teak);clutter(m,d,6.42,7.18,2.08,-2.16,-2.0,6,.25);
      });
      // notices, a door with light behind its glass, times of departure
      m.sign('fares',5.05,1.32,.016,{g:.4});m.box(5.02,1.28,0,5.70,1.32,.03,teak,'lrbtf');m.box(5.02,2.18,0,5.70,2.22,.03,teak,'lrbtf');
      m.slab(3.36,0,-.02,3.45,2.12,.06,teak,.01);m.slab(4.35,0,-.02,4.44,2.12,.06,teak,.01);m.slab(3.36,2.12,-.02,4.44,2.22,.06,teak,.01);m.panel(3.45,.02,4.35,2.12,.022,teakT);m.panel(3.57,1.10,4.23,1.98,.026,paint('plain',0xb9b894,{r:.5,g:.35,e:.12}));for(const [a,b,c,e] of [[3.52,1.05,4.28,1.10],[3.52,1.98,4.28,2.03],[3.52,1.05,3.57,2.03],[4.23,1.05,4.28,2.03],[3.60,.18,4.20,.24],[3.60,.84,4.20,.90]] as const)m.box(a,b,.022,c,e,.038,teak,'lrbtf');m.sphere(4.27,.98,.05,.026,brass,8);m.sign('notice',3.63,1.38,.030,{scale:.86,g:.3});
      m.sign('timetable',.80,1.26,.035,{scale:1.18,g:.3});m.box(.74,1.20,0,2.78,1.26,.07,teak,'lrbtf');m.box(.74,2.58,0,2.78,2.64,.07,teak,'lrbtf');m.box(.74,1.26,0,.80,2.58,.07,teak,'lrf');m.box(2.72,1.26,0,2.78,2.58,.07,teak,'lrf');m.tube([[1.76,2.64,.03],[1.76,2.80,.12],[1.76,2.80,.34],[1.76,2.72,.42]],.012,brass,6);m.at(1.76,2.70,.44,0,()=>m.tilt(0,0,0,.35,0,()=>{m.sheet((u,v)=>{const a=(v-.5)*Math.PI;return [(u-.5)*.6,Math.cos(a)*.06,Math.sin(a)*.07];},4,8,paint('plain',0x2e4a3e,{r:.3,g:.3}),{two:true});m.tube([[-.26,.01,0],[.26,.01,0]],.014,lamp(0xffd9a0,.46),6);}));
      m.sign('tour1',8.75,1.34,.018,{scale:1.05,g:.4});
      // hot water, for whoever brought a cup
      m.at(9.85,0,.30,0,()=>{m.slab(-.30,0,-.24,.30,.62,.22,tile,.012,1.1);m.lathe(0,.62,-.02,[[0,0],[.20,0],[.20,.62],[.17,.68],[.05,.72],[.05,.76],[0,.76]],paint('plain',0xa8a49a,{r:.28,s:.75,g:.4}),18);m.lathe(0,.80,-.02,[[.202,0],[.21,.01],[.21,.03],[.202,.04]],brass,18);for(const x of [-.09,.09]){m.bar([x,.76,.16],[x,.76,.24],.011,brass,6);m.bar([x,.76,.235],[x,.71,.24],.010,brass,6);m.bar([x-.025,.79,.21],[x+.025,.79,.21],.006,paint('plain',0x9a2f24,{r:.4}),4);}for(let i=0;i<3;i++)m.lathe(-.20+i*.19,.622,.13,[[0,0],[.035,0],[.04,.07],[.036,.07],[.032,.01],[0,.01]],paint('plain',[0xdedacb,0xc9d6cf,0xdedacb][i],{r:.25,g:.2}),12);});m.block(9.5,0,10.2,.56,0,1.4);
    });
    // ---------------------------------------------------- north: a clock, a door, a set showing snow
    m.at(0,F,Z0,0,()=>{const H=TOP-F,door:[number,number,number,number]=[.55,1.55,0,2.1];pierced(m,X0,X1,H,[door]);skirting(m,X0,.55);skirting(m,1.55,X1);reveal(m,door,.14,teak);m.box(.46,-.14,-.18,1.64,.012,.004,paint('granite',0x8f867a,{r:.4,g:.5}),'tf');m.block(X0,-.24,.55,.02,0,3);m.block(1.55,-.24,X1,.02,0,3);m.slab(.45,0,-.02,.55,2.1,.05,teak,.01);m.slab(1.55,0,-.02,1.65,2.1,.05,teak,.01);m.slab(.43,2.1,-.02,1.67,2.24,.06,teak,.01);
      m.at(-.62,2.70,.0,0,()=>{m.sign('hallclock',-.40,-.40,.052,{w:.8,h:.8,glow:.20,g:.2});m.tube(Array.from({length:25},(_,i):V3=>{const a=i/24*6.2832;return [Math.cos(a)*.40,Math.sin(a)*.40,.05];}),.030,teak,7);m.sheet((u,v)=>[Math.cos(u*6.2832)*.40,Math.sin(u*6.2832)*.40,v*.05],24,1,teak);});
      m.sign('lost',-1.42,1.30,.016,{g:.4});m.sign('fu',2.0,1.35,.016,{g:.3});m.sign('ad2',-2.75,1.34,.016,{g:.5});m.sign('upstair',.38,2.33,.066,{scale:1.0,g:.3,glow:.20});
      m.at(2.32,2.05,.42,-.5,()=>{m.slab(-.33,0,-.28,.33,.50,.22,paint('wood',0x5d4028,{r:.4,g:.4}),.02,1.25);m.quad([-.28,.05,.224],[.16,.05,.224],[.16,.45,.224],[-.28,.45,.224],{...paint('plain',0xffffff),l:242,k:1},{uv:[0,0,1,0,1,1,0,1]});m.box(.19,.05,.22,.30,.45,.228,paint('plain',0xa8a08a,{r:.4}),'f');m.bar([-.05,.50,-.1],[-.30,.95,-.14],.004,chrome,4);m.bar([.02,.50,-.1],[.22,.98,-.12],.004,chrome,4);m.beam([-.25,-.02,-.36],[-.25,-.02,.18],.03,.03,iron);m.beam([.25,-.02,-.36],[.25,-.02,.18],.03,.03,iron);});
    });
    // ---------------------------------------------------- west: panes over the water, and the way out to the dock
    m.frame([X0,F,Z1],[0,0,-1],[1,0,0],()=>{const a:[number,number,number,number]=[.45,4.85,.88,2.12],b:[number,number,number,number]=[5.3,8.5,0,2.36];pierced(m,0,5.3,2.27,[a]);pierced(m,5.3,Z1-Z0,2.62,[b]);skirting(m,0,5.3);skirting(m,8.5,Z1-Z0);reveal(m,a,.2,teak);reveal(m,b,.2,upper);window_(m,.45,.88,4.85,2.12,5,2,.14);m.slab(.38,.82,-.02,4.92,.88,.16,teak,.012,1.2);
      m.sign('carrule',8.85,1.34,.016,{scale:1.1,g:.3});m.sign('ad1',9.55,1.40,.016,{g:.5});m.box(5.25,2.36,-.2,8.55,2.44,.03,band,'lrbtf');
      m.block(0,-.2,5.3,.02,0,3);m.block(8.5,-.2,Z1-Z0,.02,0,3);});
    // ---------------------------------------------------- south, seen from inside
    m.at(0,F,Z1,Math.PI,()=>{const H=TOP-F,o:[number,number,number,number]=[-2.4,.5,0,2.5];pierced(m,-X1,-X0,H,[o]);skirting(m,-X1,-2.4);skirting(m,.5,-X0);reveal(m,o,.24,tile);m.sign('tour1',1.55,1.30,.016,{g:.4});m.sign('ad4',2.40,1.42,.016,{g:.4});m.block(-X1-.2,-.24,-2.4,.02,0,3);m.block(.5,-.24,-X0+.2,.02,0,3);});

    // ---------------------------------------------------- what people sit on, lean on, look at
    m.at(.62,F,-29.9,Math.PI/2,()=>settle(m,2.9,true));m.block(.10,-31.4,1.14,-28.4,F,F+.95);m.at(-2.98,F,-25.0,Math.PI/2,()=>settle(m,3.2));m.block(-3.1,-26.65,-2.48,-23.35,F,F+.95);m.at(2.0,F,Z0+.06,0,()=>settle(m,1.2));m.block(1.68,Z0,2.8,Z0+.56,F,F+.95);
    for(const [x,z,r,h,n,c] of [[2.42,-23.15,.20,.42,30,0x3f5f36],[-1.32,-23.05,.17,.36,24,0x55703a],[-2.72,-33.0,.20,.40,28,0x44603a]] as const){pot(m,d,x,F,z,r,h,n,c,0x7a5a46);m.block(x-r,z-r,x+r,z+r,F,F+1);}
    m.lathe(-.10,F,-28.75,[[0,0],[.13,0],[.15,.05],[.09,.12],[.10,.20],[.17,.27],[.16,.27],[.09,.20],[0,.16]],white,16);m.lathe(-.10,F+.09,-28.75,[[.105,0],[.108,.02]],paint('plain',0x3a5a8a,{r:.3}),16);
    // a public scale: it knows nothing about you
    m.at(-1.28,F,-32.6,.6,()=>{const g=paint('plain',0x8fa89c,{r:.35,g:.45});m.slab(-.20,0,-.05,.20,.10,.38,g,.02,1.2);m.box(-.16,.10,.02,.16,.108,.34,paint('ribbed',0x3a3a38,{r:.8}),'t');m.slab(-.09,.10,-.05,.09,1.30,.08,g,.02,1.2);m.at(0,1.52,.03,0,()=>{m.sheet((u,v)=>[Math.sin(u*6.2832)*.22*v,Math.cos(u*6.2832)*.22*v,.062],24,1,paint('plain',0xe8e2cc,{r:.3,g:.2}));m.sheet((u,v)=>[Math.sin(u*6.2832)*.235,Math.cos(u*6.2832)*.235,-.06+.13*v],24,1,g);m.tube(Array.from({length:21},(_,i):V3=>{const a=i/20*6.2832;return [Math.sin(a)*.225,Math.cos(a)*.225,.066];}),.016,chrome,6);for(let i=0;i<24;i++){const a=i/24*6.2832;m.bar([Math.sin(a)*.17,Math.cos(a)*.17,.064],[Math.sin(a)*.20,Math.cos(a)*.20,.064],.0028,dark,3);}m.bar([0,0,.068],[.0,.17,.068],.005,paint('plain',0x9a2f24,{r:.4}),3);});m.block(-.22,-.08,.22,.40,0,1.7);});
    // rails that make a queue out of anybody; the way through stands open
    for(const [a,b] of [[-31.3,-30.25],[-28.75,-27.7]] as const){for(const z of [a,b]){m.cyl(XA,F,z,.022,1.0,brass,8);m.sphere(XA,F+1.02,z,.034,brass,8);m.lathe(XA,F,z,[[.07,0],[.065,.02],[.03,.05]],brass,12);}for(const y of [.52,.98])m.bar([XA,F+y,a],[XA,F+y,b],.016,brass,8);m.block(XA-.06,a,XA+.06,b,F,F+1);}
    m.at(XA,F,-29.5,Math.PI/2,()=>{m.box(-.65,2.10,-.03,.65,2.50,.03,frame,'lrbtkf');m.sign('boardto',-.62,2.13,.036,{scale:.96,glow:.52,g:.15});m.at(0,0,0,Math.PI,()=>m.sign('exit',-.18,2.14,.036,{scale:.92,glow:.40,g:.15}));for(const x of [-.5,.5])m.bar([x,2.50,0],[x,TOP-F-1.0,0],.008,iron,4);});
    // light: four tubes, one of them only thinking about it
    for(const [x,z,e] of [[.55,-24.1,.46],[.55,-29.4,.46],[.55,-32.1,.40]] as const)tubeLight(m,x,TOP-.0,z,'x',0xe8ffea,e*1.14);m.box(-.07,TOP-.05,-27.24,1.17,TOP,-27.17,pvc,'lrbkf');m.tube([[-.02,TOP-.075,-27.2],[1.12,TOP-.075,-27.2]],.017,paint('plain',0x8a9488,{r:.3,e:.05}),6);tubeLight(m,-2.4,3.20,-25.2,'z',0xe8ffea,.46);
    for(const z of [-25.55,-30.75]){m.bar([.55,TOP,z],[.55,TOP-.42,z],.014,iron,5);m.lathe(.55,TOP-.05,z,[[.06,0],[.05,.05]],white,10);m.lathe(.55,TOP-.54,z,[[0,0],[.08,.01],[.10,.05],[.09,.11],[.03,.14]],white,14);}
  });
  // -------------------------------------------------------- outside of it
  m.place('hallout',0,()=>{const skin=paint('plaster',0x968c80,{r:.92,g:.85}),low=paint('plain',0x55705f,{r:.6,g:.85});
    // the front, at the top of five steps
    m.at(0,0,Z1,0,()=>{const Y=F,a=-.5,b=2.4;m.panel(-3.3,0,a,Y+1.22,.0,low);m.panel(-3.3,Y+1.22,a,3.36,0,skin);m.panel(a-1.2,3.36,a,4.6,0,skin);m.panel(b,0,3.0,Y+1.22,0,low);m.panel(b,Y+1.22,3.0,4.6,0,skin);m.panel(a,Y+2.5,b,4.6,0,skin);m.box(a-.16,Y+2.5,0,b+.16,Y+2.64,.13,conc,'lrbtf');for(const x of [a-.12,b])m.slab(x,0,-.02,x+.12,Y+2.5,.07,paint('granite',0xb0a596,{r:.5,g:.5}),.014,1.2);
      for(const x of [a-.42,b+.30]){m.box(x-.05,2.62,0,x+.05,2.80,.05,iron,'lrbtf');m.tube([[x,2.70,.04],[x,2.62,.14],[x,2.70,.22],[x,2.78,.22]],.012,iron,5);m.sphere(x,2.90,.22,.105,lamp(0xfff0cf,.30),12);m.lathe(x,2.775,.22,[[.05,0],[.06,.02],[.045,.04]],iron,10);}
      m.glass(-2.65,1.55,-1.25,2.75,.024,4,2,{c:0xd8ffe0,e:.30});bars(m,-2.68,-1.22,1.5,2.80,.08,.13,.014,iron);m.box(-2.75,1.46,0,-1.15,1.55,.13,conc,'lrbtf');});
    for(let i=0;i<5;i++)m.slab(-.5,-.02+i*.19,-21.3-(i+1)*.28-.02,2.4,(i+1)*.19,-21.3-i*.28,paint('granite',shade(0xa79c8d,1-i*.015),{r:.45,g:.65}),.012,1.3,'lrtf');
    for(const x of [-.62,2.40]){m.box(x,0,Z1,x+.12,.30,-21.2,conc,'lrtf');m.quad([x,.30,-21.2],[x+.12,.30,-21.2],[x+.12,F+.30,Z1],[x,F+.30,Z1],conc);m.quad([x,.30,Z1],[x,.30,-21.2],[x,F+.30,Z1],[x,F+.30,Z1],conc);m.quad([x+.12,.30,-21.2],[x+.12,.30,Z1],[x+.12,F+.30,Z1],[x+.12,F+.30,Z1],conc);const c=x+.06;m.tube([[c,.95,-21.15],[c,.98,-21.3],[c,F+.98,Z1-.02],[c,F+.98,Z1+.0]],.024,brass,8);for(const t of [0,.5,.97])m.bar([c,.25+F*t,-21.3-1.4*t],[c,.98+F*t,-21.3-1.4*t],.014,iron,5);m.block(x-.02,Z1,x+.14,-21.12,0,2);}
    // the two strips of paving beside the steps: a broom lives on one, a fern on the other
    for(const [a,b] of [[-3.3,-.60],[2.50,3.02]] as const)m.floor(a,Z1-.04,b,-21.27,-.004,paint('paving',0x7f776c,{r:.4,g:.75}));m.lathe(2.76,0,-22.34,[[0,0],[.11,0],[.14,.22],[.125,.22],[.115,.18],[0,.18]],paint('plain',0x8b5a42,{r:.85,g:.6}),14);leaves(m,d,2.76,.46,-22.32,.25,18,0x4a6238,true);
    // the wall and the ceiling the terrace shares with the house
    m.frame([3.0,0,Z1],[0,0,1],[-1,0,0],()=>{const w=3.14;m.panel(0,0,w,1.24,.012,low);m.panel(0,1.24,w,4.62,0,skin);m.box(0,1.23,0,w,1.27,.022,band,'btf');m.sign('timetable',.85,1.50,.02,{scale:.80,g:.5});for(const [a,b,c,e] of [[.79,1.45,2.21,1.50],[.79,2.40,2.21,2.45],[.79,1.50,.85,2.40],[2.15,1.50,2.21,2.40]] as const)m.box(a,b,0,c,e,.05,teak,'lrbtf');m.stamp('pipe',2.72,0,0,{g:.8,sy:1.54});m.stamp('tube',1.5,2.95,.0,{});m.block(-.1,-.3,w+.2,.05,0,4);});
    m.ceiling(-.42,Z1-.1,3.02,-19.42,4.60,boardC);m.box(-.44,4.42,Z1,-.26,4.78,-19.4,conc,'lrb');for(const z of [-20.5,-21.7])m.box(-.4,4.44,z-.07,3.0,4.605,z+.07,wood,'bkf');
    // west face and roofs, for people who arrive by air
    m.frame([X0-.2,0,Z0],[0,0,1],[-1,0,0],()=>{const w=Z1-Z0,g:[number,number,number,number]=[w-4.85,w-.45,F+.88,F+2.12];m.panel(0,.6,2.2,3.7,0,skin);m.panel(5.4,.6,g[0],3.36,0,skin);m.panel(g[1],.6,w+.2,3.36,0,skin);m.panel(g[0],.6,g[1],g[2],0,skin);m.panel(g[0],g[3],g[1],3.36,0,skin);m.box(g[0]-.08,g[2]-.09,0,g[1]+.08,g[2],.12,conc,'lrbtf');m.box(g[0]-.08,g[3],0,g[1]+.08,g[3]+.09,.18,conc,'lrbtf');m.panel(2.2,F+2.36,5.4,3.7,0,skin);m.stamp('ac',1.2,2.1,0,{c:0x9a968c});m.stamp('pipe',5.7,.4,0,{g:.7});});
    m.tin([X0-.55,3.30,-27.9],[0,0,1],[.98,.10,0],5.4,1.85,{...tin,c:0x7a736c,g:.8},14,.03);m.tin([DOCK.x0+.02,3.30,-33.5],[0,0,1],[.976,.12,0],5.6,1.13,{...tin,c:0x857d74,g:.8},16,.02);m.floor(X0-.22,-33.5,XA-.05,-27.9,3.66,paint('felt',0x5b5650,{g:.85}));m.box(X0-.22,3.56,-33.5,X0-.1,3.67,-27.9,conc,'lb');m.box(X0-.22,3.40,-27.9,XA-.05,3.67,-27.82,conc,'lrf');m.floor(XA-.2,Z0,-.36,Z1+.1,4.50,paint('felt',0x5b5650,{g:.85}));m.box(XA-.22,TOP-.02,Z0,XA-.08,4.52,Z1+.1,conc,'lrbt');m.box(XA-.22,4.22,Z1,-.36,4.52,Z1+.12,conc,'lrbtf');rooflife(m,d);
  });
  dock(m,d);
}
const shadeP=(p:Paint,k:number):Paint=>({...p,c:shade(p.c,k)});
function rooflife(m:Mesher,d:Dice){m.at(-1.1,4.5,-26,0,()=>m.stamp('ac',0,0,0,{c:0x8f8b82}));m.stamp('aerial',-1.2,4.5,-29.5,{ry:.4});m.stamp('tank',-1.0,4.5,-31.8,{c:0x9a9a94,sx:.8,sy:.8,sz:.8});for(let i=0;i<3;i++)leaves(m,d,-1.4+i*.3,4.7,-24.2-i*.4,.22,10,0x4a5a38);}

/** A brass bell on an iron arm, a cord to pull, and the plate that says what it is for. Local: the wall is z=0, the bell hangs at (x,y). */
const callBell=(m:Mesher,x:number,y:number)=>m.at(x,y,0,0,()=>{
  m.slab(-.022,.07,0,.022,.22,.010,iron,.003);m.tube([[0,.19,.006],[0,.205,.07],[0,.195,.14],[0,.165,.16],[0,.135,.155]],.0075,iron,6);m.tube([[0,.085,.008],[0,.12,.05],[0,.19,.085]],.005,iron,5);
  m.lathe(0,0,.155,[[.090,0],[.093,.006],[.084,.022],[.069,.045],[.061,.078],[.050,.106],[.028,.124],[.012,.128],[.012,.142],[0,.144]],brass,20);m.lathe(0,0,.155,[[0,.116],[.044,.100],[.056,.074],[.064,.042],[.090,.001]],paint('plain',0x5a4420,{r:.5,s:.5}),20);
  m.tube([[0,.10,.155],[0,.012,.155]],.004,iron,4);m.sphere(0,.002,.155,.017,iron,8);
  m.tube([[0,-.01,.155],[.003,-.10,.157],[-.002,-.21,.155]],.0045,paint('cloth',0xb8a888,{r:.95}),5);m.lathe(-.002,-.275,.155,[[0,0],[.013,.004],[.017,.022],[.012,.048],[.006,.062],[.006,.070],[0,.071]],paint('wood',0xa8683a,{r:.4,g:.3}),10);});
/** The open landing where the plank comes down. */
function dock(m:Mesher,d:Dice){const {x0,x1,z0,z1}=DOCK;m.place('hallout',0,()=>{
  m.box(x0,.62,z0,x1+.0,F,z1,conc,'lbkf');m.floor(x0,z0,x1,z1,F,paint('paving',0x8f877a,{r:.5,g:.7}));m.floor(X0-.2,z0,X0,z1,F+.001,terrazzo);m.box(x0-.02,F-.10,z0-.02,x0+.10,F+.006,z1+.02,steel,'lrbtkf');m.frame([x0+.42,F+.006,z0+.05],[0,0,1],[0,1,0],()=>m.sign('edge',.05,-.17,0,{w:3.0,h:.24,g:.6}));
  m.floor(x0,Z0,X0-.2,z0,.62,paint('felt',0x5b5650,{g:.85}));m.floor(x0,z1,X0-.2,Z1+.1,.62,paint('felt',0x5b5650,{g:.85}));clutter(m,d,x0+.1,X0-.3,.62,-26.6,-23.2,9,.5);clutter(m,d,x0+.1,X0-.3,.62,-33.2,-31.6,5,.5);
  // rails either side of the plank
  const rail=(a:V3,b:V3)=>{const n=Math.max(1,Math.round(Math.hypot(b[0]-a[0],b[2]-a[2])/.13));for(const y of [.06,.55,1.05])m.bar([a[0],F+y,a[2]],[b[0],F+y,b[2]],y>1?.022:.013,iron,6);for(let i=0;i<=n;i++){const t=i/n,x=a[0]+(b[0]-a[0])*t,z=a[2]+(b[2]-a[2])*t;m.bar([x,F,z],[x,F+1.05,z],i%6===0||i===n?.018:.007,iron,i%6===0?5:3);}};
  rail([x0+.05,0,z0+.04],[x0+.05,0,BRIDGE.z-BRIDGE.wide/2-.06]);rail([x0+.05,0,BRIDGE.z+BRIDGE.wide/2+.06],[x0+.05,0,z1-.04]);rail([x0+.05,0,z0+.04],[X0-.2,0,z0+.04]);rail([x0+.05,0,z1-.04],[X0-.2,0,z1-.04]);
  m.block(x0-.05,z0-.05,x0+.12,BRIDGE.z-BRIDGE.wide/2-.04,F,2.2);m.block(x0-.05,BRIDGE.z+BRIDGE.wide/2+.04,x0+.12,z1+.05,F,2.2);m.block(x0,z0-.06,X0,z0+.08,F,2.2);m.block(x0,z1-.08,X0,z1+.06,F,2.2);
  // the post with the winch, a bell, a lamp in a cage
  m.at(x0+.16,F,BRIDGE.z+BRIDGE.wide/2+.24,0,()=>{m.slab(-.08,0,-.08,.08,2.36,.08,paint('steel',0x5f7a6c,{r:.5,g:.6}),.012,1.25);m.frame([.09,1.05,0],[0,0,-1],[1,0,0],()=>{m.sheet((u,v)=>[Math.sin(u*6.2832)*.13*v,Math.cos(u*6.2832)*.13*v,.05],16,1,steel);m.sheet((u,v)=>[Math.sin(u*6.2832)*.13,Math.cos(u*6.2832)*.13,.05*v],16,1,rust);m.bar([0,0,.06],[.10,.12,.07],.012,iron,5);m.bar([.10,.12,.07],[.10,.12,.17],.014,wood,6);});/* on the side one comes from: the bell, and a lamp to find it by */m.frame([.08,0,.075],[0,0,-1],[1,0,0],()=>{m.sign('bell',.0,1.21,.004,{g:.3});callBell(m,.075,1.97);sconce(m,.075,2.24,.0,0xffbe72,.46);});});m.block(x0+.05,BRIDGE.z+BRIDGE.wide/2+.12,x0+.28,BRIDGE.z+BRIDGE.wide/2+.40,F,3);
  for(const z of [z0+.1,z1-.1])m.beam([x0+.1,F,z],[x0+.1,3.28,z],.07,.07,paint('steel',0x5f7a6c,{r:.5,g:.6}));m.beam([x0+.1,3.26,z0],[x0+.1,3.26,z1],.07,.12,paint('steel',0x5f7a6c,{r:.5,g:.6}));bulbOn(m,x0+.62,3.34,-30.5,.36,0xffbe72,.56);
  m.beam([x0+.15,.62,z0+.4],[X0-.2,-1.0,z0+.4],.12,.16,iron);m.beam([x0+.15,.62,z1-.4],[X0-.2,-1.0,z1-.4],.12,.16,iron);});
  // the plank: hinged at the edge, folded up against the evening
  m.place('mvPlank',0,()=>{const L=BRIDGE.long,w=BRIDGE.wide/2,p=paint('steel',0x6f6a5e,{r:.5,s:.4,g:.6});m.box(-L,-.07,-w,0,-.004,w,p,'lrbkf');m.floor(-L,-w,0,w,0,paint('checker',0x8f8a7c,{r:.4,s:.45,g:.5}));for(const s of [-1,1])m.beam([-L,-.09,s*(w-.05)],[0,-.09,s*(w-.05)],.06,.12,iron);for(let i=1;i<8;i++)m.box(-L*i/8-.012,0,-w+.04,-L*i/8+.012,.014,w-.04,wood,'lrtkf');m.box(-L-.02,-.05,-w,-L,.0,w,rust,'lrbtkf');for(const s of [-1,1])m.sphere(-L+.1,-.12,s*(w-.05),.05,paint('plain',0x1a1a1a,{r:.9}),8);});
  for(const [zone,s] of [['mvRailN',-1],['mvRailS',1]] as const)m.place(zone,0,()=>{const L=BRIDGE.long;for(const y of [.5,.96])m.bar([-L+.08,y,0],[-.06,y,0],y>.9?.020:.012,y>.9?brass:iron,6);for(let i=0;i<=5;i++){const x=-.08-(L-.18)*i/5;m.bar([x,.0,0],[x,.96,0],.013,iron,5);}m.box(-L+.04,.0,-.012,-.04,.07,.012,paint('plain',s>0?0xc9a83a:0xc9a83a,{r:.5,g:.6}),'btkf');});
}
/** Four leaves, white enamel, one of them a little bent. */
function fan(m:Mesher){m.place('mvFan',0,()=>{for(let i=0;i<4;i++)m.at(0,0,0,i*Math.PI/2+(i===2?.05:0),()=>{m.box(.08,-.006,-.018,.22,.006,.018,iron);m.sheet((u,v)=>[.18+.52*u,(v-.5)*-.035+(i===2?-.02*u*u:0),(v-.5)*(.11+.05*u)],5,2,paint('plain',0xb9bdb0,{r:.4,g:.55}),{two:true});});m.lathe(0,-.05,0,[[0,0],[.07,.005],[.09,.03],[.085,.09],[.05,.11]],white,14);});}

// ================================================================ the other end: 街尾站
function rear(m:Mesher){const {x0,x1,z0,z1,gate}=REAR,d=random(3207),paintwork=paint('steel',0x55705f,{r:.5,g:.65});
  m.place('back',0,()=>{
    m.box(x0,.64,z0,x1,F,z1,conc,'lrbkf');m.floor(x0,z0,x1,z1,F,paint('paving',0x8d8578,{r:.5,g:.7}));m.box(x0-.02,F-.09,z0-.02,x0+.09,F+.006,z1,steel,'lrbtkf');m.frame([x0+.36,F+.006,z0+.4],[0,0,1],[0,1,0],()=>m.sign('edge',.0,-.15,0,{w:4.4,h:.24,g:.6}));
    // five steps up from the street
    const s0=REAR.stairs.z0,s1=REAR.stairs.z1;for(let i=0;i<5;i++)m.slab(-.10-(i+1)*.28-.02,-.02+i*.19,s0,-.10-i*.28,(i+1)*.19,s1,paint('granite',shade(0xa1968a,1-i*.015),{r:.45,g:.7}),.012,1.3,'rtkf');m.box(-.34,-.4,s0,.02,-.005,s1,conc,'t');
    for(const z of [s0-.12,s1]){m.box(x1,0,z,-.10,.28,z+.12,conc,'rtkf');m.quad([-.10,.28,z+.12],[-.10,.28,z],[x1,F+.28,z],[x1,F+.28,z+.12],conc);m.quad([x1,.28,z+.12],[-.10,.28,z+.12],[x1,F+.28,z+.12],[x1,F+.28,z+.12],conc);m.quad([-.10,.28,z],[x1,.28,z],[x1,F+.28,z],[x1,F+.28,z],conc);const c=z+.06;m.tube([[-.02,.95,c],[-.12,.98,c],[x1+.02,F+.98,c],[x1-.2,F+.98,c]],.022,brass,8);for(const t of [.02,.5,.98])m.bar([-.12-1.4*t,.2+F*t,c],[-.12-1.4*t,.98+F*t,c],.013,iron,5);}
    m.block(x1,s0-.14,-.08,s0-.0,0,2.1);m.block(x1,s1,-.08,s1+.14,0,2.1);
    // rails; the sliding gate hangs between them
    const rail=(a:V3,b:V3)=>{const n=Math.max(1,Math.round(Math.hypot(b[0]-a[0],b[2]-a[2])/.13));for(const y of [.06,.55,1.05])m.bar([a[0],F+y,a[2]],[b[0],F+y,b[2]],y>1?.022:.013,iron,6);for(let i=0;i<=n;i++){const t=i/n,x=a[0]+(b[0]-a[0])*t,z=a[2]+(b[2]-a[2])*t;m.bar([x,F,z],[x,F+1.05,z],i%6===0||i===n?.018:.007,iron,i%6===0?5:3);}};
    rail([x0+.06,0,z0+.04],[x0+.06,0,gate-.56]);rail([x0+.06,0,gate+.56],[x0+.06,0,z1]);rail([x0+.06,0,z0+.04],[x1,0,z0+.04]);rail([x1,0,z0+.04],[x1,0,s0-.10]);
    m.block(x0-.04,z0-.04,x0+.14,gate-.54,F,2.2);m.block(x0-.04,gate+.54,x0+.14,z1,F,2.2);m.block(x0,z0-.06,x1+.05,z0+.10,F,2.2);m.block(x1-.06,z0,x1+.06,s0,F,2.2);
    // planter in the corner by the balustrade
    m.box(-1.46,-.02,37.62,-.12,.52,s0-.12,conc,'lrtkf');for(let i=0;i<5;i++)leaves(m,d,-1.2+i*.24,.80+d.in(-.05,.12),38.2+d.in(-.4,.6),.32,18,d.pick([0x4a6238,0x5c7040,0x3f5534]),true);m.block(-1.5,37.5,.0,s0-.1,0,1.1);
    // a cabin for the man with the bell: tea still warm, nobody in
    const cz=s1+.12;m.box(-1.5,0,cz,-.10,2.55,z1,paint('board',0x7b8676,{r:.7,g:.7}),'k');m.frame([-.10,0,z1],[0,0,-1],[1,0,0],()=>{const w=z1-cz;m.panel(0,0,w,.92,0,paint('board',0x7b8676,{r:.7,g:.7}));m.panel(0,2.05,w,2.55,0,paint('board',0x7b8676,{r:.7,g:.7}));m.panel(0,.92,.18,2.05,0,frame);m.panel(w-.14,.92,w,2.05,0,frame);window_(m,.18,.92,w-.14,2.05,3,2,.08);m.slab(.08,.86,-.02,w-.04,.92,.16,teak,.01);});
    room_(m,-1.44,cz+.06,-.20,z1-.02,2.5);bulbOn(m,-.80,2.5,(cz+z1)/2,.42,0xffc27c,.50);m.slab(-.62,.70,cz+.10,-.20,.74,z1-.10,teak,.01);m.lathe(-.40,.74,cz+.5,[[0,0],[.045,0],[.05,.10],[.045,.10],[.04,.01],[0,.01]],white,12);m.slab(-.55,.74,cz+.8,-.30,.92,cz+1.2,paint('wood',0x5a3c28,{r:.4,g:.4}),.012);m.at(-1.0,0,cz+.7,Math.PI/2,()=>stool(m,0,0,0x2f6f9a));m.frame([-1.44,0,z1],[0,0,-1],[1,0,0],()=>{m.sign('calendar',.5,1.3,.016,{g:.3});m.sign('carrule',1.1,1.3,.016,{g:.3});});m.block(-1.5,cz,-.02,z1,0,2.6);m.frame([x1,F,cz],[0,0,1],[-1,0,0],()=>{const w=z1-cz;m.panel(0,-F,w,1.7,0,paint('board',0x7b8676,{r:.7,g:.7}));m.sign('notice',.46,.75,.012,{g:.4});m.sign('tour1',1.22,.62,.012,{g:.4});m.box(.10,1.16,0,.26,1.50,.03,paint('plain',0x8a2f24,{r:.4,g:.4}),'lrbtf');m.at(0,0,.03,0,()=>callBell(m,.18,1.27));m.sign('bell',.285,1.06,.014,{g:.3});});m.box(-1.6,2.55,cz-.1,.12,2.64,z1,paint('felt',0x5b5650,{g:.8}),'lrbtkf');
    // a tin roof on thin legs, one bench, one lamp
    for(const [x,z] of [[x0+.38,z0+.2],[x0+.38,z1-.3],[x1-.12,z0+.2]] as const){m.beam([x,F,z],[x,3.9,z],.07,.07,paintwork);m.bar([x,3.35,z],[x+(x<-2?.55:-.5),3.88,z],.016,iron,5);m.block(x-.06,z-.06,x+.06,z+.06,F,3);}
    m.tin([x0+.40,3.91,z0-.3],[0,0,1],[.985,.17,0],z1-z0+.4,3.1,{...tin,c:0x7f776d,g:.75},20,.03);for(const z of [z0+.2,40.2,z1-.3])m.beam([x0+.42,3.89,z],[-.35,4.40,z],.06,.10,paintwork);m.beam([x0+.46,3.85,z0],[x0+.46,3.85,z1],.06,.10,paintwork);
    m.at(-1.72,F,38.55,-Math.PI/2,()=>settle(m,1.7));m.block(-2.26,37.7,-1.5,39.42,F,F+.95);m.at(-2.6,3.05,z0+.30,0,()=>{m.box(-.67,0,-.03,.67,.36,.03,frame,'lrbtkf');m.sign('boardrear',-.65,.01,.036,{glow:.48,g:.15});m.at(0,0,0,Math.PI,()=>m.sign('boardrear',-.65,.01,.036,{glow:.48,g:.15}));for(const x of [-.5,.5])m.bar([x,.36,0],[x,.95,0],.008,iron,4);});tubeLight(m,-2.55,3.98,41.7,'z',0xe2ffe6,.42);
    pot(m,d,x1-.3,F,z1-.35,.17,.34,24,0x4a6638,0x8a4a34);
    // what holds it up over nothing
    for(const z of [z0+.5,40.2,z1-.5]){m.beam([x0+.3,.62,z],[-.2,-2.6,z],.14,.20,iron);m.beam([x0+.1,.52,z],[-.2,.52,z],.14,.22,iron);}
    // the engine house, and the wheel that sends everything back
    const hx0=-5.85/* car 12 carries its loop of cable past this corner */,hx1=-.12,hz=z1,hb=47.8;m.box(hx0,-3.2,hz,hx1,4.5,hb,paint('concrete',0x857d73,{r:.9,g:.9}),'lrk');m.box(hx0-.1,4.4,hz-.12,hx1+.1,4.62,hb,conc,'lrbtkf');m.quad([hx0,-3.2,hb],[hx0,-3.2,hz],[hx1,-3.2,hz],[hx1,-3.2,hb],conc);m.quad([hx0,-3.2,hz],[-.3,-6.4,hz+.5],[-.3,-6.4,hb],[hx0,-3.2,hb],conc);
    m.at(0,0,hz,Math.PI,()=>{m.at(2.55,1.95,0,0,()=>{m.glass(-.55,0,.55,1.2,.022,3,3,{c:0xffd08a,e:.42});m.box(-.62,-.09,0,.62,0,.14,conc,'lrbtf');m.box(-.62,1.2,0,.62,1.29,.16,conc,'lrbtf');bars(m,-.55,.55,-.02,1.22,.09,.14,.014,iron);});m.at(4.6,2.1,0,0,()=>{for(let i=0;i<9;i++)m.box(-.6,i*.12,0,.6,i*.12+.05,.07,rust,'lrbtf');m.panel(-.6,0,.6,1.1,.004,dark);});m.sign('no12',5.0,3.45,.012,{scale:1.1,g:.7});m.sign('danger',3.4,1.9,.012,{g:.5});m.stamp('pipe',5.66,-1.5,0,{sy:1.95,g:.7});m.stamp('ac',3.95,3.3,0,{c:0x9a968c});});
    const cx=ropeX(ROPE.from)+ROPE.second/2;for(const x of [cx-1.35,cx+1.35])for(const z of [45.3,47.4])m.beam([x,4.6,z],[x,9.5,z],.20,.20,rust);for(const x of [cx-1.35,cx+1.35]){m.beam([x,9.5,45.0],[x,9.5,47.7],.20,.24,rust);m.beam([x,4.7,45.3],[x,9.3,47.4],.08,.08,iron);m.beam([x,4.7,47.4],[x,9.3,45.3],.08,.08,iron);m.beam([x,8.15,45.3],[x,8.15,47.4],.14,.18,rust);}for(const z of [45.3,46.5,47.4])m.beam([cx-1.35,8.15,z],[cx+1.35,8.15,z],.14,.18,rust);for(const z of [45.0,47.7])m.beam([cx-1.5,9.5,z],[cx+1.5,9.5,z],.16,.20,rust);m.cyl(cx,8.2,46.5,.10,.95,iron,12);m.tin([cx-1.8,9.65,48.1],[1,0,0],[0,.13,-.99],3.6,3.5,{...tin,c:0x7a736c,g:.8},12,.04);m.box(cx+1.45,4.62,45.4,cx+2.2,5.9,46.6,paintwork,'lrtkf');clutter(m,d,-1.8,-.6,4.62,45.6,47.4,5,.6);
    m.beam([hx0+.5,WATER-.5,hz+.6],[hx0+.5,-3.2,hz+.6],.5,.5,conc);m.beam([hx0+.5,WATER-.5,hb-.6],[hx0+.5,-3.2,hb-.6],.5,.5,conc);
  });
  m.place('mvWheel',0,()=>{const r=ROPE.second/2;m.lathe(0,-.05,0,[[r-.05,0],[r+.05,.0],[r+.05,.018],[r-.01,.05],[r+.05,.082],[r+.05,.10],[r-.05,.10],[r-.05,0]],paint('steel',0x77706a,{r:.45,s:.6,g:.6}),40);for(let i=0;i<6;i++)m.at(0,0,0,i*Math.PI/3,()=>m.beam([.08,0,0],[r-.03,0,0],.055,.07,paint('steel',0x6a5148,{r:.5,g:.6})));m.lathe(0,-.09,0,[[0,0],[.13,0],[.13,.18],[0,.18]],iron,14);for(let i=0;i<6;i++){const a=i*Math.PI/3+.5;m.sphere(Math.cos(a)*.09,.095,Math.sin(a)*.09,.016,steel,6);}});
  m.place('mvGate',0,()=>{const p=paint('steel',0xa8873a,{r:.5,g:.6});for(const y of [.10,1.02])m.beam([0,y,-.54],[0,y,.54],.035,.05,p);for(const z of [-.52,.52])m.beam([0,.06,z],[0,1.05,z],.035,.05,p);for(let i=1;i<8;i++)m.bar([0,.12,-.52+i*.13],[0,1.0,-.52+i*.13],.008,p,4);m.at(.02,.45,0,Math.PI/2,()=>m.sign('danger',-.15,-.02,.012,{scale:.9,g:.4}));m.box(-.02,.44,-.17,.018,.82,.17,p,'lrbtkf');});
  m.place('mvFlap',0,()=>{m.box(-.27,-.03,-.52,0,0,.52,paint('checker',0x8f8a7c,{r:.4,s:.45,g:.5}),'lrbtkf');});
}
function room_(m:Mesher,x0:number,z0:number,x1:number,z1:number,h:number){const p=paint('plaster',0xb9ac8c,{g:.25});m.floor(x0,z0,x1,z1,.02,paint('wood',0x6a4a34,{r:.5,g:.5}));m.ceiling(x0,z0,x1,z1,h,boardC);m.quad([x0,0,z0],[x1,0,z0],[x1,h,z0],[x0,h,z0],p);m.quad([x1,0,z1],[x0,0,z1],[x0,h,z1],[x1,h,z1],p);m.quad([x0,0,z1],[x0,0,z0],[x0,h,z0],[x0,h,z1],p);}
export {band,brass,dado,pierced,reveal,skirting,teak,teakT,terrazzo,tile,upper,window_};
export function buildHall(m:Mesher){hall(m);fan(m);rear(m);}
