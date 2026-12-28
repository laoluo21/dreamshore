import {DARK,Mesher,blend,facade,paint,random,shade,type Dice,type Lit,type Paint,type V3} from './cable-kit.ts';
import {EVENING,LIGHTS,clutter,garment,iron,lamp,leaves,pvc,rust,tin,wood,type LightName} from './cable-pieces.ts';
import {NL,RM,WATER,rmAt} from './cable-plan.ts';

/**
 * 微光索道 · the walls of the canyon. Every face is dressed the way such a place dresses itself:
 * storey by storey, column by column, each household improving its own square metre. The windows
 * that are lit in the pictures are lit here, at the same height and the same colour.
 */
export type Style='plain'|'strip'|'grid'|'cage'|'crate'|'round'|'small'|'open'|'blind'|'wide'|'slot';
export interface Face{x:number;z:number;ux:number;uz:number;long:number}
export interface Fixed{u:readonly [number,number];y:readonly [number,number];l:LightName|Lit;n?:readonly [number,number];as?:'awn'|'arch'|'bars'|'door'|'loggia'}
export interface Dress{seed:number;y0:number;y1:number;storey:number;columns:readonly (readonly [Style,number])[];walls:readonly number[];lod:0|1|2;lit:number;fixed?:readonly Fixed[];skip?:readonly (readonly [number,number,number,number])[];first?:number;ledge?:number;top?:number;wash?:number;grime?:number;lights?:readonly LightName[];wall?:Paint;pipes?:number;chaos?:number;homes?:readonly (readonly [number,number,LightName])[]}
const COMMON_LIGHTS:readonly LightName[]=['warm','white','yellow','warm','white','orange','cold','tube','dim','yellow'];
const FRAMES=[0x8b8078,0x7a7470,0x9a8f84,0x6e6a68];

/** Work on a face as if standing in front of it: x to the right from its left end, y up, z towards the viewer. */
export function onFace(m:Mesher,f:Face,fn:()=>void){m.frame([f.x,0,f.z],[f.ux,0,f.uz],[-f.uz,0,f.ux],fn);}
export function dress(m:Mesher,f:Face,o:Dress){
  const d=random(o.seed),near=o.lod===0,far=o.lod===2,H=o.storey,floors=Math.max(1,Math.round((o.y1-o.y0)/H)),h=(o.y1-o.y0)/floors,grime=o.grime??.72,chaos=o.chaos??1;
  const wallAt=(c:number):Paint=>({...(o.wall??paint('plaster',0xffffff,{r:.92,g:grime})),c});
  const blocked=(u0:number,u1:number,y0:number,y1:number)=>{for(const q of o.fixed??[])if(u1>q.u[0]-.1&&u0<q.u[1]+.1&&y1>q.y[0]-.1&&y0<q.y[1]+.1)return true;for(const q of o.skip??[])if(u1>q[0]&&u0<q[1]&&y1>q[2]&&y0<q[3])return true;return false;};
  const light=():Lit=>d.chance(o.lit)?(()=>{const l=LIGHTS[d.pick(o.lights??COMMON_LIGHTS)];return {c:l.c,e:l.e*d.in(.62,1.05)};})():DARK;
  onFace(m,f,()=>{
    // columns, stretched to fill the face exactly
    const cols:{x:number;w:number;s:Style}[]=[];let x=0;for(let i=0;x<f.long-.6;i++){const [s,w]=o.columns[i%o.columns.length];cols.push({x,w,s});x+=w;}const k=f.long/x;for(const c of cols){c.x*=k;c.w*=k;}
    const base=o.walls[0];
    if(far){/* seen across sixty metres of air: every storey of every column is one drawing, and what sticks out is an outline */
      for(const c of cols){const own=d.pick(o.walls),colour=blend(base,own,.5),v=c.s,bare=v==='blind'||v==='slot',piece=v==='round'?'roundh':v==='wide'?'wideh':v==='crate'?'crateh':v==='grid'||v==='open'||v==='strip'?'bayh':undefined,mid=c.x+c.w/2,ci=cols.indexOf(c),sway=bare?.03:.11;
        for(let j=0;j<floors;j++){const y=o.y0+j*h,t=shade(!bare&&d.chance(.18*chaos)?d.pick(o.walls):colour,d.in(1-sway,1+sway)),home=o.homes?.find(q=>q[0]===ci&&Math.abs(y+h/2-q[1])<h/2),on=d.chance(o.lit)||!!home,l=home?.[2]??d.pick(o.lights??COMMON_LIGHTS);m.quad([c.x,y,0],[c.x+c.w,y,0],[c.x+c.w,y+h,0],[c.x,y+h,0],facade(v==='slot'?5:bare||piece?0:4,c.w,h,t,on&&!piece&&!bare?EVENING.indexOf(l)+1:0),{uv:[0,0,1,0,1,1,0,1]});
          const lit:Lit=on?{c:LIGHTS[l].c,e:LIGHTS[l].e*d.in(.7,1.05)}:DARK;
          if(piece&&!(v==='crate'&&d.chance(.12)))m.stamp(piece,mid+(v==='crate'?d.in(-.12,.12):0),y,0,{c:v==='crate'?shade(d.pick([0x7a6c62,0x6d6460,0x857a70]),d.in(.7,1.2)):shade(t,1.10),lit,sx:c.w/(v==='wide'?5.3:2.72)*(v==='crate'?d.in(.90,1.06):.97),sy:h/2.66*(v==='crate'?d.in(.84,.99):1),sz:v==='crate'?d.in(.65,1.12):1});
          else if(v==='cage'&&d.chance(.66))m.stamp('crateh',mid,y+h*.26,0,{c:shade(0x6a605a,d.in(.7,1.2)),lit,sx:c.w*.86/2.6,sy:.72,sz:d.in(.42,.62)});
          else if(!piece&&!bare&&d.chance(.10*chaos))m.stamp('awnf',mid,y+h*.86,0,{c:shade(d.pick(FRAMES),d.in(.7,1.2)),g:.7,sx:c.w*.8/1.7});}}
      for(let j=0;j<=floors;j++)if(d.chance(o.ledge??.4))m.box(0,o.y0+j*h-.09,0,f.long,o.y0+j*h+.05,d.in(.14,.36),paint('cement',shade(base,.92),{r:.92,g:.85}),'btf');
      for(const q of o.fixed??[])fixture(m,q,near,base);if(o.top!==undefined)m.box(0,o.y1,-.12,f.long,o.y1+o.top,.1,wallAt(base),'lrtkf');return;
    }
    for(let j=0;j<floors;j++){const y=o.y0+j*h;for(const c of cols){const t=d.chance(.22*chaos)?d.pick(o.walls):base,skin=wallAt(shade(t,d.in(.90,1.08)));m.quad([c.x,y,0],[c.x+c.w,y,0],[c.x+c.w,y+h,0],[c.x,y+h,0],skin,{off:[d.in(0,3),d.in(0,3)]});}}
    for(const [ci,c] of cols.entries()){const mid=c.x+c.w/2,own=d.pick(o.walls),style=c.s,colour=blend(base,own,.6);
      for(let j=0;j<floors;j++){const y=o.y0+j*h,l=light(),same=d.chance(.72),tint=shade(same?colour:d.pick(o.walls),d.in(.86,1.12)),g=d.in(.45,.85),v=style;
        if(style==='blind'){if(d.chance(.10*chaos)&&!blocked(mid-.4,mid+.4,y+1,y+1.8))m.stamp(near?'ac':'acf',mid,y+1.1,0,{c:0xb9b4aa,g:.8});continue;}
        if(style==='plain'||style==='cage'){const wide=c.w>2.7,name=wide?'w4':c.w>2.1?'w3':c.w>1.5?'w2':'w1',ww={w1:.62,w2:1.22,w3:1.8,w4:2.4}[name]!,sill=y+h*.32,off=d.in(-.12,.12)*(c.w-ww);
          if(blocked(mid+off-ww/2,mid+off+ww/2,sill,sill+1.4))continue;
          m.stamp(name+(near?'':'f'),mid+off,sill,0,{c:shade(tint,1.05),g,lit:l,sy:Math.min(1.12,h/2.85)});
          const r=d();if((style==='cage'?r<.72:r<.16*chaos)&&!far)m.stamp(near?d.pick(['cageA','cageB','cageC']):'cagef',mid+off,sill-.16,.02,{c:shade(0x6a6560,d.in(.7,1.2)),g:.8,lit:l,sx:Math.max(.8,(ww+.3)/1.55)});
          else if(style==='cage'&&far)m.stamp('cagef',mid+off,sill-.16,.02,{c:0x5f5a56,g:.8,lit:l,sx:(ww+.3)/1.55});
          else if(r<.42*chaos)m.stamp(near?'awn':'awnf',mid+off,sill+1.72,0,{c:shade(d.pick(FRAMES),d.in(.7,1.25)),g:.7,sx:(ww+.3)/1.7});
          if(d.chance(.34*chaos)&&!blocked(c.x,c.x+.9,y,y+1)){const s=d.chance(.5)?-1:1;m.stamp(near&&d.chance(.75)?'ac':'acf',mid+s*(c.w*.5-.46),y+h*d.in(.05,.32),0,{c:shade(0xbab5aa,d.in(.6,1.05)),g:.8});}
          if(near&&d.chance(.10))m.stamp('pots',mid+off,sill-.08,.12,{g:.6});
        }else if(style==='grid'||style==='open'){if(blocked(mid-c.w/2,mid+c.w/2,y+.9,y+h-.4))continue;const sx=c.w/2.72,sy=h/2.78,name=style==='open'&&near?'open':near?(same?(['bayA','bayB','bayC'] as const)[(ci+(o.seed&3))%3]:d.pick(['bayA','bayB','bayC','open'])):'bayf';
          m.stamp(name,mid,y+.14*sy,0,{c:tint,g,lit:l,sx,sy});if(near&&d.chance(.3)||!near&&d.chance(.16*chaos))m.stamp(near?'ac':'acf',mid+(d.chance(.5)?-1:1)*c.w*.3,y+.22,near?.95:.92,{c:0xaaa59a,g:.8});
          if(d.chance(.22*chaos))m.stamp(near?'hood':'awnf',mid,y+h*.97,.62,{c:shade(d.pick(FRAMES),d.in(.7,1.2)),g:.75,sx:near?c.w/3:c.w/1.7});
        }else if(style==='crate'){m.stamp('cratef',mid+d.in(-.1,.1),y+.1,0,{c:shade(d.pick([0x6a5a50,0x5d5552,0x74685e]),d.in(.7,1.25)),g:.8,lit:l,sx:c.w/2.9*d.in(.92,1.1),sy:h/2.5*d.in(.86,1.02),sz:d.in(.75,1.25)});
        }else if(style==='round')m.stamp('roundf',mid,y+.12,0,{c:shade(tint,1.15),g:g*.7,lit:l,sx:c.w/3.15,sy:h/2.85});
        else if(style==='small'){const n=Math.max(1,Math.round(c.w/1.5));for(let i=0;i<n;i++){const u=c.x+c.w*(i+.5)/n;if(!blocked(u-.35,u+.35,y+.8,y+2))m.stamp('w1f',u,y+h*.34,0,{c:tint,g,lit:i?light():l,sx:1.25,sy:.85});}if(d.chance(.22*chaos))m.stamp('acf',mid,y+.2,0,{c:0xa8a39a,g:.8});}
        else if(style==='strip'){/* long parapets with life going on above them */
          const D=.62,p={...paint(d.chance(.16)?'corrug':'plaster',tint,{r:.92,g:grime+.1})};m.box(c.x,y+.02,0,c.x+c.w,y+h*.36,D,p,'btf');m.box(c.x,y+h*.36,D-.16,c.x+c.w,y+h*.385,D+.05,{...paint('cement',shade(tint,1.18),{g:.45})},'btf');m.box(c.x,y-.05,0,c.x+c.w,y+.05,D+.10,paint('cement',shade(tint,.86),{g:.8}),'btf');
          const n=Math.max(1,Math.round(c.w/1.35)),W=c.w/n;for(let i=0;i<n;i++){const u=c.x+W*(i+.5);if(!blocked(u-W/2,u+W/2,y+h*.45,y+h*.9)&&!d.chance(.10))m.stamp(near?'w2':'w2f',u,y+h*.42,.05+(d.chance(.4)?D-.12:0),{c:shade(tint,1.02),g,lit:i?light():l,sx:W/1.32,sy:h*.50/1.38});}
          if(d.chance(.30*chaos))m.stamp(near?'hood':'awnf',mid,y+h*1.0,.12,{c:shade(d.pick(FRAMES),d.in(.7,1.2)),g:.75,sx:near?c.w/3:c.w/1.7});
          if(d.chance(.22))leaves(m,d,mid+d.in(-.8,.8),y+h*.46,D-.05,.30,near?14:7,0x3f4836);if(d.chance(.3))clutter(m,d,c.x+.1,c.x+c.w-.1,y+h*.385,D-.10,D+.12,3,.26);
        }
        if(o.wash&&d.chance(o.wash)&&(v==='plain'||v==='grid'||v==='open'||v==='strip')){const z=v==='grid'||v==='open'?1.0:v==='strip'?.6:.0;m.stamp(near?d.pick(['washA','washB','washC']):'washf',mid,y+h*.80,z,{c:shade(0x8c8078,d.in(.6,1.2))});}
      }
    }
    // ledges, drains, cables that follow nobody's plan
    for(let j=0;j<=floors;j++){const y=o.y0+j*h;if(d.chance(o.ledge??.6))m.box(0,y-.09,0,f.long,y+.05,d.in(.14,.36),paint('cement',shade(base,.92),{r:.92,g:.85}),'btf');}
    const step=o.pipes??3.4;for(let u=step*.5;u<f.long;u+=step*d.in(.7,1.5)){const c=cols.find(q=>Math.abs(q.x-u)<1.6);const X=c?c.x+.02:u;if(X<.2)continue;const n=Math.floor((o.y1-o.y0)/3);for(let i=0;i<n;i++)m.stamp(near?'pipe':'pipef',X,o.y0+i*3,0,{g:.7,sy:(o.y1-o.y0)/n/3});}
    if(!far)for(let i=0;i<Math.round(f.long/(near?2.2:5));i++){const a=d.in(0,f.long*.8),y=d.in(o.y0+1,o.y1),L=d.in(3,9);m.tube(Mesher.sag([a,y,d.in(.2,.7)],[Math.min(f.long,a+L),y+d.in(-1.2,1.2),d.in(.2,.7)],d.in(.1,.6),near?8:5),near?.012:.018,iron,3);}
    for(const q of o.fixed??[])fixture(m,q,near,base);
    if(o.top!==undefined){m.box(-.15,o.y1-.02,-.1,f.long+.15,o.y1+.16,.42,paint('cement',shade(base,.95),{g:.8}),'lrbtf');m.box(0,o.y1+.16,-.12,f.long,o.y1+.16+o.top,0,wallAt(base),'lrtkf');}
  });
}
/** A window somebody has actually switched the light on in. */
function fixture(m:Mesher,q:Fixed,near:boolean,base:number){
  const l:Lit=typeof q.l==='string'?LIGHTS[q.l]:q.l,[u0,u1]=q.u,[y0,y1]=q.y,w=u1-u0,h=y1-y0,[c,r]=q.n??[Math.max(1,Math.round(w/.62)),Math.max(1,Math.round(h/.8))],p=paint('cement',shade(base,.92),{g:.7}),z=q.as==='loggia'?-.35:.03;
  if(q.as==='loggia'){m.box(u0,y0,-.36,u1,y1,-.34,paint('plaster',0x9a7a56,{g:.4}),'f');m.glass(u0,y0,u1,y1,.02,c,r,l);}
  else if(q.as==='arch'){m.glass(u0,y0,u1,y1-.18,z,c,r,l);m.shape([[u0,y1-.18],[u1,y1-.18],[u1-w*.12,y1-.05],[(u0+u1)/2,y1],[u0+w*.12,y1-.05]],z,lamp(l.c,.20));}
  else m.glass(u0,y0,u1,y1,z,c,r,l);
  m.box(u0-.07,y0-.10,0,u1+.07,y0,.15,p,'lrbtf');m.box(u0-.07,y1,0,u1+.07,y1+.09,.19,p,'lrbtf');m.box(u0-.06,y0,0,u0,y1,.07,p,'lrf');m.box(u1,y0,0,u1+.06,y1,.07,p,'lrf');
  if(q.as==='awn')m.tin([u0-.2,y1+.05,.8],[1,0,0],[0,.36,-.93],w+.4,.85,{...tin,c:0xb4b0aa},5,.02);
  if(q.as==='bars'){for(let i=0;i<=7;i++){const x=u0+w*i/7;m.box(x-.012,y0-.05,.20,x+.012,y1+.05,.224,iron,'lrf');}for(let i=0;i<=3;i++){const y=y0+h*i/3;m.box(u0-.04,y-.012,.195,u1+.04,y+.012,.22,iron,'btf');}}
  if(near)for(const s of [0])void s;
}
const roof=(m:Mesher,x0:number,z0:number,x1:number,z1:number,y:number,c=0x5d5853)=>m.floor(x0,z0,x1,z1,y,paint('felt',c,{r:.9,g:.8}));
/** Things that live on roofs. */
function rooftop(m:Mesher,d:Dice,x0:number,z0:number,x1:number,z1:number,y:number,n:number,near=false){
  for(let i=0;i<n;i++){const x=d.in(x0+1,x1-1),z=d.in(z0+1,z1-1),r=d();if(r<.25)m.stamp('tank',x,y,z,{c:0x8f8f92,g:.8,ry:d()*6});else if(r<.6)m.stamp('aerial',x,y,z,{ry:d()*3,sy:d.in(.8,1.5)});else{const w=d.in(1.6,3.6),D=d.in(1.6,3),h=d.in(1.9,2.6);m.at(x,y,z,d.in(-.1,.1),()=>{m.box(-w/2,0,-D/2,w/2,h,D/2,paint(d.pick(['corrug','ply','plaster'] as const),shade(d.pick([0x8a8078,0x7d6a5a,0x98928a]),d.in(.7,1.1)),{g:.8}),'lrkf');m.tin([-w/2-.3,h-.12,D/2+.35],[1,0,0],[0,.16,-.987],w+.6,D+.8,{...tin,c:shade(0x7a7470,d.in(.7,1.2)),g:.8},8,.03);if(d.chance(.5))m.at(0,.9,D/2,0,()=>m.stamp('w2f',0,0,0,{c:0x8a8078,lit:d.chance(near?.35:.2)?LIGHTS.warm:DARK}));});}}
}

export function buildCity(m:Mesher){
  // ================================================================ NL: the houses across the water, sixteen metres away
  m.place('nl',0,()=>{
    const X=NL.x,grey=[0x7f766c,0x8a8176,0x6f675f,0x93897b,0x7a6a5b],face:Face={x:X,z:2,ux:0,uz:-1,long:13.6};
    // 2 → −11.6: the one with the lit cage. Read from its left end, as in the pictures
    dress(m,face,{seed:11,y0:WATER,y1:-5.6,storey:3.1,columns:[['plain',2.2],['cage',1.9],['plain',2.6]],walls:grey,lod:0,lit:.05,ledge:.5,wash:.08,fixed:[{u:[12.2,12.9],y:[-4.62,-4.0],l:'white'}]});
    dress(m,face,{seed:12,y0:-5.6,y1:-2.7,storey:2.9,columns:[['plain',2.0],['cage',2.0]],walls:grey,lod:0,lit:0,ledge:1,fixed:[{u:[12.2,12.9],y:[-4.62,-4.0],l:'white',n:[2,1]},{u:[9.2,10.0],y:[-4.9,-3.9],l:'dim'}]});
    dress(m,face,{seed:13,y0:-2.7,y1:.05,storey:2.75,columns:[['cage',2.0],['plain',2.2]],walls:[0x8a7a66,0x7f766c],lod:0,lit:0,ledge:1,skip:[[10.3,11.3,-2.7,-.3],[12.4,13.6,-2.7,0]],fixed:[{u:[11.52,12.2],y:[-1.62,-.52],l:{c:0xffba86,e:.40},n:[2,1]},{u:[9.72,10.05],y:[-1.55,-.5],l:'tube',n:[1,2]}]});
    dress(m,face,{seed:14,y0:.05,y1:2.1,storey:2.05,columns:[['plain',2.1],['blind',1.2]],walls:[0x8c7459,0x7a6248],lod:0,lit:0,ledge:1,skip:[[9.4,13.6,.05,2.1]],fixed:[{u:[10.98,11.62],y:[.82,1.52],l:{c:0xffae70,e:.52},n:[2,1]}]});
    dress(m,face,{seed:15,y0:2.1,y1:4.2,storey:2.1,columns:[['strip',2.3]],walls:[0x7d766c,0x6b645b],lod:0,lit:0,ledge:1});
    dress(m,face,{seed:16,y0:4.2,y1:7.1,storey:2.9,columns:[['plain',2.4],['cage',1.8]],walls:grey,lod:0,lit:0,ledge:1,skip:[[8.8,13.6,4.2,7.1]],fixed:[{u:[10.08,10.42],y:[4.98,6.28],l:{c:0xe2eee4,e:.36},n:[1,2]},{u:[10.98,11.98],y:[5.62,6.28],l:{c:0xe6f0e6,e:.38},n:[4,1]},{u:[9.02,9.38],y:[5.66,6.32],l:{c:0xe2eee4,e:.36},n:[1,1]}]});
    dress(m,face,{seed:17,y0:7.1,y1:10.6,storey:3.5,columns:[['plain',2.4]],walls:[0x857868],lod:0,lit:0,ledge:1,skip:[[9,13.6,7,10.6]]});
    onFace(m,face,()=>{const d=random(19);
      // the box room with the orange window
      const plank=paint('board',0xcbb6a6,{r:.9,g:.6,e:.03}),trim=paint('cement',0x9b8f8a,{r:.9,g:.55}),lath=paint('wood',0x6d6058,{r:.88,g:.6});m.box(8.35,6.92,0,11.95,9.75,1.15,plank,'lrbtf');m.box(8.24,6.80,0,12.06,6.97,1.28,trim,'lrbtf');m.box(8.24,9.42,0,12.06,9.78,1.30,trim,'lrbtf');m.box(8.30,6.9,1.1,8.52,9.5,1.22,trim,'lrf');m.box(11.76,6.9,1.1,12.0,9.5,1.22,trim,'lrf');
      m.at(0,0,1.15,0,()=>{fixture(m,{u:[8.86,10.14],y:[7.40,8.82],l:{c:0xffa04c,e:.245},n:[2,1]},true,0x8a7c74);m.box(8.86,8.0,.03,10.14,8.06,.075,lath,'btf');m.box(9.47,7.4,.03,9.53,8.82,.08,lath,'lrf');for(let i=1;i<10;i++){const x=8.86+i*.128;m.box(x-.007,7.36,.05,x+.007,8.0,.064,iron,'lrf');}for(const y of [7.56,7.74,7.88])m.box(8.86,y,.05,10.14,y+.014,.066,iron,'btf');
        // the other window was boarded up, and then the boards were hung with things
        m.box(10.42,7.42,0,11.60,8.72,.03,{...lath,c:0x5a4f49},'lrbtf');for(let i=0;i<7;i++)m.box(10.36,7.44+i*.185,.02,11.66,7.56+i*.185+d.in(0,.03),.045,{...plank,c:shade(0x94857b,d.in(.72,1.08))},'btf');for(let i=0;i<5;i++)m.bar([10.5+i*.24,7.36,.07],[10.52+i*.24+d.in(-.04,.04),8.80,.07],.009,iron,3);for(const y of [7.7,8.1,8.5])m.bar([10.36,y,.08],[11.66,y+d.in(-.05,.05),.08],.009,iron,3);
        for(let i=0;i<4;i++)m.box(8.5,9.0+i*.11,0,11.8,9.0+i*.11+.05,.03+i*.03,lath,'btf');});
      // the edge of the roof: a slab, a second slab, and the cables of three companies
      m.box(-.2,10.58,0,13.75,10.98,.42,trim,'lrbtf');m.box(-.2,10.22,0,13.72,10.40,.30,{...trim,c:0x7f7470},'lrbtf');for(let i=0;i<8;i++){const y=d.in(9.95,10.95),q=d.in(.34,.62);m.tube(Mesher.sag([d.in(-1,6),y+.25,q],[d.in(11.6,14.2),y-.05,q+.04],d.in(.15,.45),9),d.in(.012,.026),i%3?iron:paint('plain',0xa49c9a,{r:.6}),4);}
      // the arcade on the roof: a flat canopy of boards, posts, and a dark place behind them where a family lives
      m.at(0,0,0,0,()=>{const y0=10.92,y1=12.98,back=-2.0,front=.08,end_=12.45,under=paint('wood',0x6d5f57,{r:.9,g:.8,turn:true});m.box(-.3,y1,back,end_,y1+.14,front,paint('felt',0x6a6563,{g:.7}),'lrtkf');m.ceiling(-.3,back,end_,front,y1,under);for(let i=0;i<9;i++)m.box(-.3,y1-.07,back+i*.25,end_,y1,back+i*.25+.05,{...under,c:0x5a4e48},'lrbkf');m.box(-.35,y1-.05,front-.02,end_+.05,y1+.18,front+.06,trim,'lrbtf');m.box(-.35,y1+.18,front-.12,end_+.05,y1+.23,front+.02,{...trim,c:0xb1a6a2},'lrtf');
        for(const u of [-.1,2.4,5.0,7.3,9.5,11.8]){m.beam([u,y0,-.02],[u,y1,-.02],.09,.09,paint('plain',0x5d585a,{r:.7,g:.5}));m.tube([[u+.04,y1-.75,-.02],[u+.2,y1-.3,-.02],[u+.62,y1-.04,-.02]],.03,iron,4);}m.beam([-.1,y0+.95,-.02],[8.9,y0+.95,-.02],.05,.05,iron);m.beam([-.1,y0+.52,-.02],[8.9,y0+.52,-.02],.03,.03,iron);
        m.box(-.3,y0,back-.05,10.6,y1,back,paint('plaster',0x7d7678,{r:.92,g:.8}),'f');for(const [u,k] of [[1.6,0],[4.4,1],[6.9,0],[9.9,1]] as const){if(k){m.box(u-.42,y0,back,u+.42,y0+1.95,back+.04,paint('wood',0x4d4440,{g:.6}),'lrtf');m.box(u-.34,y0+1.2,back+.03,u+.34,y0+1.8,back+.05,paint('plain',0x15161a,{r:.3}),'f');}else m.at(0,0,back+.02,0,()=>m.glass(u-.55,y0+.85,u+.55,y0+1.85,.02,3,2,u<3?LIGHTS.dim:{c:LIGHTS.orange.c,e:LIGHTS.orange.e*.9}));}
        clutter(m,d,.4,10.4,y0,back+.03,back+.45,16,.9);clutter(m,d,.4,8.6,y0,-.5,-.1,8,.5);for(const u of [3.4,8.2,10.7])m.box(u,y0,-.55,u+.62,y0+d.in(.8,1.4),-.12,paint('tarp',shade(0x6a6468,d.in(.7,1.1)),{g:.6}),'lrtkf');garment(m,d,5.9,y1-.12,-.1,.5,.8,'shirt',0x6d6a6c,.6);garment(m,d,6.5,y1-.12,-.1,.36,.95,'trousers',0x4c4a50,.6);
        // somebody's old shop sign, holding up the other side of a hen house
        m.box(12.6,13.35,-1.25,13.9,14.72,-1.18,paint('board',0xa39488,{r:.88,g:.5}),'lrbtkf');m.beam([12.7,10.9,-1.3],[12.7,14.6,-1.3],.06,.06,wood);m.beam([13.8,10.9,-1.3],[13.8,14.6,-1.3],.06,.06,wood);for(let i=0;i<5;i++)m.box(d.in(.3,11),y1+.14,-d.in(.9,1.7),d.in(.3,11)+.01,y1+.15,-.5,trim,'t');for(let i=0;i<7;i++){const u=d.in(.3,11);m.box(u,y1+.14,-d.in(1.1,1.8),u+d.in(.5,1.3),y1+.14+d.in(.2,.7),-d.in(.3,.8),paint(d.pick(['corrug','tarp','paper'] as const),shade(0x746d6a,d.in(.6,1.15)),{g:.7}),'lrtkf');}});
      // loggia, ducts, drying frame, the fan
      m.stamp('fan',10.0,.66,.02);m.stamp('ac',12.85,-1.15,0,{c:0xb0aa9e});m.stamp('acf',13.0,1.02,0,{c:0x9b958a});m.box(12.45,.55,0,12.68,1.45,.03,paint('wood',0x3a3028,{g:.6}),'lrtf');
      m.box(10.45,-2.62,0,10.52,-.4,.10,iron,'lrf');m.box(11.18,-2.62,0,11.25,-.4,.10,iron,'lrf');m.box(10.45,-.46,0,11.25,-.40,.10,iron,'lrbtf');m.glass(10.52,-2.5,11.18,-.46,.03,2,3,DARK);
      for(const [y,l] of [[4.25,4.3],[2.12,4.4],[.02,4.4],[-2.72,4.2]] as const)m.tin([9.2,y,.98],[1,0,0],[0,.16,-.987],l,1.05,{...tin,c:0x6b635b},12,.05);
      for(let i=0;i<9;i++)m.tube(Mesher.sag([d.in(6,9),d.in(3,11),d.in(.2,1)],[d.in(12,13.6),d.in(3,11),d.in(.3,1.2)],d.in(.2,.9),8),.013,iron,3);
      m.tube([[13.42,WATER,.10],[13.42,3,.10],[13.42,3.2,.14],[13.42,10.2,.14]],.055,pvc,8);m.tube([[13.2,WATER,.09],[13.2,7,.09]],.04,rust,6);
      leaves(m,d,9.3,9.95,1.0,.24,9,0x434a3e);
      // somebody stands at the lit window below, and looks across
      const who=paint('cloth',0x17120f,{r:.95});m.sphere(11.33,1.335,.075,.060,who,10,1.18,1,.35);m.sheet((u,v)=>{const a=(u-.5)*2,w=v<.5?.155:.155*Math.cos((v-.5)*2.7)**.6;return [11.33+a*w,.80+.46*v,.072];},8,8,who,{two:true,metric:[.3,.46]});
    });
    // the pole with three coats, and the little lamp above them
    const d=random(23),dark=0x23242a;m.tube([[X+.2,8.06,-11.7],[X+.75,7.98,-12.6],[X+1.0,7.86,-13.4]],.032,wood,6);m.bar([X+.95,8.06,-12.1],[X+.95,7.8,-13.3],.02,iron,4);
    m.at(X+.92,0,-12.75,Math.PI/2,()=>{for(const [q,w,h] of [[.46,.42,1.62],[-.02,.36,1.95],[-.46,.42,1.70]] as const)garment(m,d,q,7.84,0,w,h,'coat',dark,.35);});
    m.lathe(X+.95,8.25,-12.6,[[.05,0],[.085,.02],[.085,.20],[.05,.24],[.02,.32]],iron,8);m.sphere(X+.95,8.22,-12.6,.035,lamp(0xffe2b0,.45),8);m.bar([X+.95,8.1,-12.6],[X+.95,8.6,-12.6],.008,iron,3);
    // the end wall, seen from the car
    dress(m,{x:X,z:-11.6,ux:-1,uz:0,long:14},{seed:29,y0:WATER,y1:10.6,storey:2.95,columns:[['plain',2.4],['blind',1.4],['cage',2.0]],walls:grey,lod:0,lit:.07,ledge:.4,wash:.08});
  });
  // the rest of the row, each house from another decade
  const row:[number,number,number,readonly number[],Dress['columns'],number,number][]=[[14.2,2,18.4,[0x8d8577,0x9c9484,0x7c7367],[['grid',2.8],['plain',2.2],['grid',2.8],['cage',2.0]],2.95,31],[27.4,14.2,24.6,[0x75685f,0x84766b,0x655a53],[['strip',2.7],['strip',2.7],['plain',2.2],['open',2.6]],3.05,37],[41,27.4,15.6,[0x808a82,0x8f958a,0x6d766f],[['cage',2.0],['plain',2.4],['grid',2.8],['grid',2.8],['blind',1.0]],2.9,41]];
  for(const [z1,z0,top,walls,columns,storey,seed] of row)m.place('nl'+seed,0,()=>{const X=NL.x;
    dress(m,{x:X,z:z1,ux:0,uz:-1,long:z1-z0},{seed,y0:WATER,y1:10.7,storey,columns,walls,lod:0,lit:.10,wash:.12,ledge:.55,wall:paint(seed===41?'mosaic':'plaster',0xffffff,{r:.9,g:.75})});
    dress(m,{x:X-NL.deep,z:z1,ux:0,uz:-1,long:z1-z0},{seed:seed+1,y0:13.84,y1:top+3,storey,columns,walls,lod:1,lit:.09,wash:.05,top:.9});
    roof(m,X-13,z0,X-NL.deep,z1,top+3.02);rooftop(m,random(seed+2),X-11,z0,X-NL.deep-.5,z1,top+3.02,6,true);
  });
  // ================================================================ LM: long parapets, a terrace with plants, the arched window
  m.place('lm',0,()=>{const X=-33.9,Z=-8,off=12/* s=0 of the unfolded picture is z=−20 */,W=[0xaca6a2,0xc0b9b4,0x9b9592,0xb8ada3],f:Face={x:X,z:Z,ux:0,uz:-1,long:36};
    const fx:Fixed[]=([[[16.75,17.2],[8.4,8.84],'yellow'],[[22.95,23.6],[7.75,9.2],'white',[2,3]],[[15.1,16.05],[5.2,6.0],'warm',[2,2]],[[9.6,10.3],[5.2,5.62],'cold'],[[10.85,11.35],[5.2,5.95],'cold'],[[17.05,17.55],[5.12,5.42],'warm'],[[19.3,19.75],[5.1,5.42],'warm'],[[9.35,10.25],[1.72,2.28],'yellow'],[[10.35,11.2],[1.70,2.25],'orange'],[[16.35,16.85],[1.85,2.25],'orange'],[[17.6,19.3],[1.62,2.32],'orange',[5,1]],[[22.4,23.1],[2.5,2.92],'orange'],[[17.62,18.6],[-.62,.82],'white',[2,2],'arch'],[[20.95,21.35],[-7.3,-6.95],'white'],[[17.5,18.1],[-13.2,-11.6],'orange'],[[18.7,19.5],[-13.4,-11.4],'orange']] as [[number,number],[number,number],LightName,[number,number]?,Fixed['as']?][]).map(([u,y,l,n,as])=>({u:[u[0]+off,u[1]+off],y,l,...(n?{n}:{}),...(as?{as}:{})}));
    const S=(y0:number,y1:number,seed:number,columns:Dress['columns'],o:Partial<Dress>={})=>dress(m,f,{seed,y0,y1,storey:y1-y0,columns,walls:W,lod:1,lit:0,fixed:fx.filter(q=>q.y[0]>=y0-.05&&q.y[0]<y1),ledge:1,wash:.05,...o});
    const strip:Dress['columns']=[['strip',3.3],['strip',2.7]];
    S(7.0,9.8,101,strip);S(4.1,7.0,102,strip);S(1.0,3.95,103,strip,{chaos:1.6});S(-1.9,1.0,104,strip);S(-4.75,-1.9,105,[['grid',2.7],['cage',2.0],['strip',3.0]],{chaos:1.5});S(-7.6,-4.75,106,[['plain',2.4],['grid',2.8],['strip',2.8]],{chaos:1.8});S(-10.6,-7.6,107,strip);S(WATER,-10.6,108,[['plain',2.4],['open',2.6],['plain',2.2]]);
    onFace(m,f,()=>{const d=random(110);m.box(-.2,3.95,0,34.4,4.12,.75,paint('cement',0x8d867f,{g:.7}),'lrbtf');
      // the roof edge: tiles, weeds, white walls that belong to nobody's plan
      m.tin([-.4,9.72,1.35],[1,0,0],[0,.34,-.94],36.8,1.7,{...tin,c:0x7c6a5e},90,.05);for(let i=0;i<40;i++)leaves(m,d,d.in(0,36),10.6+d.in(-.1,.5),-d.in(.2,1.6),d.in(.25,.6),7,d.pick([0x4c5638,0x5e6238,0x3a4430]));
      for(const [a,b,h,c] of [[27.6,31.2,1.5,0xb9b2ac],[31.6,35.0,1.35,0xc4beb8],[24.6,26.8,1.2,0x8b857f],[17.5,21,2.2,0x8d867e]] as const)m.box(a,10.3,-2.1,b,10.7+h,-1.9,paint('plaster',c,{g:.7}),'lrtkf');for(let i=0;i<9;i++)m.stamp('aerial',d.in(1,34),10.4,-d.in(2.4,8),{ry:d()*3});
      // torn canopies at −2.4 and −4.7, and the long corrugated one at −6.5
      for(const [y,D,n,c] of [[-2.35,1.5,9,0xb4aeac],[-4.7,1.5,8,0xaaa5a4],[-6.45,2.0,11,0xe2dedc]] as const)for(let i=0;i<n;i++){const w=36/n;m.tin([i*w+d.in(-.3,.3),y+d.in(-.12,.12),D*d.in(.8,1.2)],[1,0,d.in(-.05,.05)],[0,.30+d.in(-.08,.08),-.95],w*d.in(.8,1.12),D*1.15,{...tin,c:shade(c,d.in(.6,1.25)),g:.7},8,.10);}
      for(let i=0;i<26;i++){const a=d.in(0,34),y=d.pick([-2.2,-4.5,-6.3,3.2,6.4])+d.in(-.2,.3);m.bar([a,y,d.in(.9,1.8)],[a+d.in(1,3.6),y+d.in(-.4,.4),d.in(.9,2.2)],.022,iron,3);}
    });
    dress(m,{x:X,z:-44,ux:-1,uz:0,long:12},{seed:115,y0:WATER,y1:9.8,storey:2.95,columns:[['plain',2.4],['cage',2]],walls:W,lod:1,lit:.06});dress(m,{x:X-12,z:Z,ux:1,uz:0,long:12},{seed:116,y0:WATER,y1:9.8,storey:2.95,columns:[['plain',2.4],['blind',1.4]],walls:W,lod:1,lit:.06});
    roof(m,X-12,-44,X+.3,Z,10.35);rooftop(m,random(117),X-11,-43,X-3,Z-1,10.36,8);
  });
  // ================================================================ RM: the oblique house
  m.place('rm',0,()=>{const L=22.88,[ox,oz]=rmAt(L),f:Face={x:ox,z:oz,ux:-RM.ux,uz:-RM.uz,long:L},W=[0x7f7679,0x8b8180,0x756a68,0x8f8078],wall=paint('plaster',0xffffff,{r:.92,g:.7}),left=L-RM.long;
    const fx:Fixed[]=[{u:[16.35,17.0],y:[6.42,7.62],l:'white',n:[1,3]},{u:[9.4,10.35],y:[6.4,7.4],l:'yellow',n:[2,1]},{u:[10.8,11.6],y:[6.35,7.3],l:'yellow',n:[2,1]},{u:[4.1,5.2],y:[4.12,4.52],l:'white',as:'awn'},{u:[16.0,18.0],y:[.62,1.5],l:'white',n:[4,1]},{u:[14.65,16.7],y:[-1.98,-.92],l:'orange',n:[3,1]},{u:[5.95,6.95],y:[-2.45,-1.22],l:'white',n:[1,2]},{u:[9.0,9.85],y:[-2.2,-1.25],l:'yellow',n:[2,1]},{u:[10.6,11.05],y:[-2.2,-1.3],l:'warm'},{u:[15.3,16.0],y:[-4.62,-3.9],l:'white'}];
    // three bodies: a set-back wing on the left, a flat middle, and a stack of glazed balconies
    const part=(u0:number,u1:number,out:number,o:Omit<Dress,'fixed'>)=>dress(m,{x:f.x+f.ux*u0-f.uz*out,z:f.z+f.uz*u0+f.ux*out,ux:f.ux,uz:f.uz,long:u1-u0},{...o,fixed:fx.filter(q=>q.u[0]>=u0&&q.u[0]<u1).map(q=>({...q,u:[q.u[0]-u0,q.u[1]-u0]}))});
    part(left,11.7,0,{seed:121,y0:WATER,y1:11,storey:2.9,columns:[['plain',2.3],['grid',2.6],['plain',1.8]],walls:W,lod:1,lit:0,wall,ledge:.8,wash:.04});
    part(11.7,17.2,.55,{seed:122,y0:-14.6,y1:14.0,storey:2.86,columns:[['grid',2.75],['grid',2.75]],walls:W,lod:0,lit:0,wall,ledge:.9,skip:[]});
    part(17.2,L,0,{seed:123,y0:WATER,y1:14.4,storey:2.94,columns:[['plain',2.4],['cage',1.9],['plain',1.5]],walls:W,lod:0,lit:0,wall,ledge:.9,top:.5});
    m.frame([f.x,0,f.z],[f.ux,0,f.uz],[-f.uz,0,f.ux],()=>{const d=random(126);
      m.box(11.6,14.0,-.1,17.3,14.35,.9,paint('cement',0x8a8180,{g:.8}),'lrbtf');m.quad([11.7,WATER,0],[11.7,WATER,.55],[11.7,14,.55],[11.7,14,0],{...wall,c:W[1]});m.quad([17.2,WATER,.55],[17.2,WATER,0],[17.2,14,0],[17.2,14,.55],{...wall,c:W[1]});
      // the long tin awnings that catch the last of the light
      for(const [a,b,y] of [[11.2,14.6,-3.35],[11.0,14.3,-6.35],[12.0,17.3,2.2],[11.5,17.2,5.92],[14.5,17.3,-3.4]] as const)m.tin([a,y-.25,1.65],[1,0,0],[0,.30,-.954],b-a,1.15,{...tin,c:0xc2bdba,g:.45},Math.round((b-a)*3),.05);
      // antennas, sticks and clothes-frames on the left wing's edge
      for(let i=0;i<16;i++){const y=d.in(-14,11),u=left-.02;m.bar([u+.3,y,d.in(0,.3)],[u-d.in(.6,2.2),y+d.in(-.3,.35),d.in(.2,1.2)],.02,iron,3);}for(let i=0;i<7;i++)m.stamp('aerial',left+d.in(.5,6),11.0,-d.in(4,9),{ry:d()*3});
      // a glazed attic, all of it lit, seen under the big box
      m.box(12.4,14.35,-3.2,L,17.0,-3.0,{...wall,c:W[0]},'lrtkf');for(let i=0;i<4;i++)m.glass(13+i*2.4,14.9,14.9+i*2.4,16.4,-2.985,4,2,{c:0xdfe9ff,e:.30});m.box(12.2,17,-6,L,17.15,-2.4,paint('cement',0x8a8180),'lrbtkf');
    });
    // the end of the left wing, turned away from us
    const [ax,az]=rmAt(RM.long,-12);dress(m,{x:ax,z:az,ux:RM.uz,uz:-RM.ux,long:12},{seed:124,y0:WATER,y1:11,storey:2.9,columns:[['plain',2.4],['blind',1.2]],walls:W,lod:1,lit:.05,wall});
    // roofs
    const q=(s:number,o:number):V3=>{const [x,z]=rmAt(s,-o);return [x,0,z];},at=(s:number,o:number,y:number):V3=>{const p=q(s,o);return [p[0],y,p[2]];};const felt=paint('felt',0x5d5853,{g:.8});m.quad(at(RM.step,0,14.42),at(0,0,14.42),at(0,12,14.42),at(RM.step,12,14.42),felt);
  });
}
export {roof,rooftop,fixture};
