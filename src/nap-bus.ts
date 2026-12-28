import {Mesher,paint,random,type Paint,type V3} from './nap-kit.ts';
import {METAL} from './nap-facades.ts';

/**
 * 午安镇 · the 1路. One line walks around the body, corners and all; every panel, window and
 * bumper is a stretch of that line between two heights, so nothing ever fails to meet.
 * It points along +x. The door is on +z, open, the way he left it to go and lie down.
 */
const L=3.22,W=1.02,RF=.46,RB=.20,ARC=Math.PI/2;
const PARTS=(()=>{const side=2*L-RF-RB,front=2*(W-RF),back=2*(W-RB),list:[number,(t:number)=>[number,number,number,number]][]=[ // length, then x z and outward normal
  [side,t=>[-(L-RB)+side*t,W,0,1]],[ARC*RF,t=>{const a=ARC*(1-t);return [L-RF+Math.cos(a)*RF,W-RF+Math.sin(a)*RF,Math.cos(a),Math.sin(a)];}],[front,t=>[L,W-RF-front*t,1,0]],[ARC*RF,t=>{const a=-ARC*t;return [L-RF+Math.cos(a)*RF,-(W-RF)+Math.sin(a)*RF,Math.cos(a),Math.sin(a)];}],
  [side,t=>[L-RF-side*t,-W,0,-1]],[ARC*RB,t=>{const a=-ARC*(1+t);return [-(L-RB)+Math.cos(a)*RB,-(W-RB)+Math.sin(a)*RB,Math.cos(a),Math.sin(a)];}],[back,t=>[-L,-(W-RB)+back*t,-1,0]],[ARC*RB,t=>{const a=-ARC*(2+t);return [-(L-RB)+Math.cos(a)*RB,W-RB+Math.sin(a)*RB,Math.cos(a),Math.sin(a)];}]];
  let at=0;return list.map(([len,f])=>{const s=at;at+=len;return {s,e:at,len,f};});})();
const ROUND=PARTS[7].e,FRONT=[PARTS[1].s,PARTS[3].e] as const,BACK=[PARTS[5].s,PARTS[7].e] as const;
/** Where the line is after s metres, at height y, o metres outside the skin. */
function skin(s:number,y:number,o=0):V3{
  s=((s%ROUND)+ROUND)%ROUND;const p=PARTS.find(q=>s<q.e)??PARTS[7];let [x,z,nx,nz]=p.f((s-p.s)/p.len);x+=nx*o;z+=nz*o;
  const w=y<1?1-.030*((1-y)/.66)**2:1-.075*Math.pow((y-1)/1.26,1.8),f=Math.max(0,(x-(L-1.0))/1.0),b=Math.max(0,(-x-(L-.5))/.5);
  x+=f*f*(y>1.2?-(y-1.2)*.30:.05*(1-((y-.8)/.5)**2)-.05)-b*b*(y>1.2?-(y-1.2)*.08:0);return [x,y,z*w];
}
const right=(x:number)=>x+(L-RB),left=(x:number)=>PARTS[4].s+(L-RF-x); // arc length at a given x on either flank

export function minibus(m:Mesher,x:number,y:number,z:number,ry=0){m.at(x,y,z,ry,()=>{
  const white=paint('plain',0xf0ede2,{r:.20,s:.03,g:.34}),blue=paint('plain',0x2c74b4,{r:.20,s:.03,g:.3}),sky=paint('plain',0x86bfe0,{r:.22,s:.03,g:.25}),tired=paint('rust',0xe6e2d6,{r:.45,g:.30}),black=paint('plain',0x15171a,{r:.42,g:.15}),rubber=METAL.rubber,steel=paint('plain',0xb9bec2,{r:.26,s:.75,g:.3}),r=random(41);
  const band=(s0:number,s1:number,y0:number,y1:number,p:Paint,o=0,rows=3,two=true)=>{const n=Math.max(2,Math.ceil((s1-s0)/.20));m.sheet((u,v)=>skin(s0+(s1-s0)*u,y0+(y1-y0)*v,o),n,rows,p,{two,metric:[s1-s0,y1-y0],g:(_,v)=>p.g*(1.25-.6*v)});};
  // the skin, with a gap where the door is
  const D0=right(1.02),D1=right(1.96),turn=ROUND+D0;
  for(const [a,b] of [[.34,.46],[.46,.92],[.92,1.12],[1.12,1.16],[1.16,1.34]] as const)band(D1,turn,a,b,a<.4?tired:a===.92?blue:a===1.12?sky:white,0,a===.46?4:2);band(D1,turn,2.06,2.27,white,0,3);band(D0,D1,2.14,2.27,white,0,2);
  // roof: over the shoulder, then flat to the middle
  m.sheet((u,v)=>{const s=ROUND*u,k=Math.min(1,v/.45),a=k*Math.PI/2,p=skin(s,2.27,-.30*(1-Math.cos(a))),q=Math.max(0,(v-.45)/.55);return [p[0]*(1-q*.12),2.27+.17*Math.sin(a)+.03*Math.sin(q*Math.PI/2),p[2]*(1-q)];},56,9,white,{two:true,metric:[13,1.4]});
  // windows: rubber, glass, and a curtain somebody drew against the sun
  const pillar=(s:number,w:number,p=white)=>band(s-w/2,s+w/2,1.34,2.06,p,0,4),gasket=(s0:number,s1:number,y0=1.35,y1=2.05,c=.014)=>{const pts:V3[]=[],n=Math.max(2,Math.ceil((s1-s0)/.18));for(let i=0;i<=n;i++)pts.push(skin(s0+(s1-s0)*i/n,y0,.004));for(let i=1;i<=3;i++)pts.push(skin(s1,y0+(y1-y0)*i/3,.004));for(let i=1;i<=n;i++)pts.push(skin(s1+(s0-s1)*i/n,y1,.004));for(let i=1;i<=3;i++)pts.push(skin(s0,y1+(y0-y1)*i/3,.004));m.in('trim',()=>m.tube(pts,c,rubber,5));};
  const pane=(s0:number,s1:number,y0=1.35,y1=2.05)=>m.in('pane',()=>m.sheet((u,v)=>skin(s0+(s1-s0)*u,y0+(y1-y0)*v,-.006),Math.max(1,Math.ceil((s1-s0)/.22)),2,paint('plain',0xd8e6e2,{r:.04}),{}));
  const curtain=(s0:number,s1:number,c:number)=>m.in('trim',()=>m.sheet((u,v)=>{const w=(s1-s0)*(1-.25*Math.sin(v*Math.PI)*.6);return skin(s0+w*u,1.38+.64*v,-.07-.022*Math.sin(u*Math.PI*7));},22,3,paint('cloth',c,{r:.95,g:.25}),{two:true,metric:[.4,.64]}));
  const wins:[number,number][]=[];const flank=(at:(q:number)=>number,list:readonly (readonly [number,number])[])=>{for(const [a,b] of list){const p=at(a),q=at(b);wins.push(p<q?[p,q]:[q,p]);}};
  flank(right,[[-2.86,-1.98],[-1.90,-1.02],[-.94,-.06],[.02,.94]]);flank(left,[[-2.86,-1.98],[-1.90,-1.02],[-.94,-.06],[.02,.90],[.98,1.86],[1.94,2.60]]);
  for(const [a,b] of wins){pane(a,b);gasket(a,b);m.in('trim',()=>m.tube([skin((a+b)/2,1.36,-.002),skin((a+b)/2,1.70,-.002),skin((a+b)/2,2.04,-.002)],.011,steel,5));if(r()<.62){const c=[0x7fa8c8,0xc8b48a,0x7fa8c8][Math.floor(r()*3)],w=.16+r()*.22;curtain(a+.02,a+w,c);if(r()<.6)curtain(b-w*.8,b-.02,c);}}
  for(const q of [-2.93,-1.94,-.98,-.02])pillar(right(q),.10);pillar(right(.98),.08);for(const q of [-2.93,-1.94,-.98,-.02,.94,1.90])pillar(left(q),.10);
  const F0=FRONT[0]+.20,F1=FRONT[1]-.20,B0=BACK[0]+.36,B1=BACK[1]-.36;
  band(right(1.98),F0,1.34,2.06,white,0,4);band(F1,left(2.62),1.34,2.06,white,0,4);band(left(-2.98),B0,1.34,2.06,white,0,4);band(B1,ROUND+right(-2.96),1.34,2.06,white,0,4);
  pane(F0,F1,1.30,2.06);gasket(F0,F1,1.31,2.07,.022);band(F0,F1,1.985,2.06,black,.002,1);pane(B0,B1,1.42,2.02);gasket(B0,B1,1.42,2.02,.018);band(B0,B1,1.34,1.42,white,0,1);band(B0,B1,2.02,2.06,white,0,1);
  const mid=(FRONT[0]+FRONT[1])/2;m.in('trim',()=>{m.tube([1.31,1.55,1.80,2.06].map(h=>skin(mid,h,.004)),.014,rubber,5);for(const k of [-.36,.24]){m.tube([skin(mid+k,1.30,.03),skin(mid+k+.20,1.44,.030),skin(mid+k+.40,1.66,.022)],.0065,black,5);}});
  // nose
  const X=(s:number,h:number,o=0)=>skin(mid+s,h,o)[0];m.at(0,0,0,0,()=>{for(let i=0;i<6;i++){const h=.66+i*.043;band(mid-.50,mid+.50,h,h+.026,black,.012,1,false);}band(mid-.52,mid+.52,.64,.93,paint('plain',0x2a2d30,{r:.6}),.003,2,false);
    for(const s of [-1,1]){m.in('trim',()=>{const c=skin(mid+s*.68,.79,.0);m.frame([c[0]-.03,c[1],c[2]],[0,0,-1],[1,0,0],()=>{const q=(R:number,d:number,p:Paint)=>m.sheet((u,v)=>{const a=u*Math.PI*2;return [Math.cos(a)*R*v,Math.sin(a)*R*v,d+.030*(1-v*v)];},20,3,p);q(.118,.028,paint('plain',0xf4f6ef,{r:.04,s:.35,g:.05}));m.tube(Array.from({length:21},(_,i)=>{const a=i/20*Math.PI*2;return [Math.cos(a)*.124,Math.sin(a)*.124,.032] as V3;}),.014,steel,6);});});}
    for(const [a,b] of [[FRONT[0]+.13,FRONT[0]+.33],[FRONT[1]-.33,FRONT[1]-.13]] as const)band(a,b,.70,.87,paint('plain',0xe88a24,{r:.10,g:.05}),.012,1,false);
    const face=X(0,2.075,.004);m.frame([face,2.075,.50],[0,0,-1],norm3(1,.30),()=>m.sign('lb_bus',0,0,.012,{w:1.0,h:.18,g:.1}));m.frame([X(0,.46,.105),.40,.22],[0,0,-1],[1,0,0],()=>m.sign('lb_plate',0,0,.012,{g:.3}));});
  // bumpers follow the line too
  for(const [a,b] of [[FRONT[0]-.10,FRONT[1]+.10],[BACK[0]-.12,BACK[1]+.12]] as const)m.sheet((u,v)=>{const q=v*Math.PI*2;return skin(a+(b-a)*u,.455+.082*Math.sin(q),.040+.042*Math.cos(q));},30,10,paint('plain',0xcfd2cf,{r:.34,s:.45,g:.55}),{metric:[3,.5]});
  // tail
  for(const [a,b] of [[BACK[0]+.05,BACK[0]+.24],[BACK[1]-.24,BACK[1]-.05]] as const){band(a,b,.86,1.10,paint('plain',0xb4201a,{r:.12,g:.1}),.010,1,false);band(a,b,.77,.85,paint('plain',0xe88a24,{r:.12,g:.1}),.010,1,false);band(a,b,.68,.76,paint('plain',0xf0efe6,{r:.12,g:.1}),.010,1,false);}
  m.frame([-L-.012,.60,-.22],[0,0,1],[-1,0,0],()=>m.sign('lb_plate',0,0,.004,{g:.4}));m.in('trim',()=>{for(const q of [-.62,-.30])m.tube([[-L-.10,.62,q],[-L-.10,1.6,q],[-L-.02,2.40,q],[-L+.24,2.56,q]],.013,steel,6);for(let i=0;i<7;i++)m.bar([-L-.10+(i>5?.05:0),.74+i*.26,-.62],[-L-.10+(i>5?.05:0),.74+i*.26,-.30],.011,steel,6);
    // a rack with last week's market on it
    for(const s of [-1,1]){m.tube([[-2.55,2.60,s*.66],[1.15,2.60,s*.66]],.014,steel,6);for(let i=0;i<5;i++)m.bar([-2.5+i*.9,2.44,s*.66],[-2.5+i*.9,2.60,s*.66],.011,steel,5);}for(let i=0;i<9;i++)m.bar([-2.5+i*.45,2.505,-.66],[-2.5+i*.45,2.505,.66],.010,steel,5);});
  for(const [bx,bz,w,h,c] of [[-1.95,.1,.52,.34,0x5f86a8],[-1.1,-.18,.40,.26,0xb8a77e]] as const)m.sheet((u,v)=>{const q=u*Math.PI*2,e=v*Math.PI,f=(a:number,k:number)=>Math.sign(a)*Math.pow(Math.abs(a),k);return [bx+f(Math.cos(q),.6)*Math.pow(Math.sin(e),.45)*w,2.52+h*.5-Math.cos(e)*h*.5+.012*Math.sin(q*6),bz-f(Math.sin(q),.6)*Math.pow(Math.sin(e),.45)*.44];},22,8,paint('cloth',c,{r:.95,g:.5}),{metric:[2.6,.8]});
  // wheels in their wells
  for(const q of [-2.02,2.18])for(const s of [-1,1]){const o=s*(skin(s>0?right(q):left(q),.6)[2]*s);m.at(q,.40,o,s>0?0:Math.PI,()=>{m.sheet((u,v)=>{const a=Math.PI*(1-u)*1.10-.05*Math.PI;return [Math.cos(a)*.49*v,Math.max(-.07,Math.sin(a)*.49*v),.008];},20,1,black,{two:true});m.in('trim',()=>m.tube(Array.from({length:17},(_,i)=>{const a=Math.PI*(1-i/16);return [Math.cos(a)*.50,Math.sin(a)*.50-.02,.012] as V3;}),.022,white,6));
    m.lathe(0,0,0,[],rubber);m.frame([0,0,0],[1,0,0],[0,-1,0],()=>m.lathe(0,-.12,0,[[.10,-.05],[.36,-.05],[.395,.0],[.395,.12],[.37,.158],[.255,.168]].map(([a,b])=>[a,b] as const),rubber,28));
    m.sheet((u,v)=>{const a=-u*Math.PI*2;return [Math.cos(a)*.26*v,Math.sin(a)*.26*v,.034+(v<.45?.028:.028*Math.cos(Math.min(1,(v-.45)/.4)*Math.PI*.5))];},24,6,paint('rust',0xd2d4cf,{r:.35,s:.45,g:.35}));m.in('trim',()=>{for(let i=0;i<6;i++){const a=i*1.0472;m.sphere(Math.cos(a)*.15,Math.sin(a)*.15,.058,.014,steel,6);}});});}
  m.box(-L+.2,.30,-W+.10,L-.3,.36,W-.10,black,'lrbfk');
  // the door, folded back against its post
  m.in('trim',()=>{for(const [a,b] of [[0,.40],[.03,.43]] as const){const X0=1.02+a*.14;m.slab(X0,.42,W-.02+a,X0+.028,2.10,W-.02+a+.045,white,.006);m.slab(X0,.42,W-.02+b-.045,X0+.028,2.10,W-.02+b,white,.006);m.slab(X0,.42,W-.02+a+.03,X0+.028,.98,W-.02+b-.03,a?blue:white,.004);m.slab(X0,2.02,W-.02+a+.03,X0+.028,2.10,W-.02+b-.03,white,.004);}m.bar([1.10,.62,W-.30],[1.10,2.14,W-.30],.015,steel,8);m.bar([1.90,.62,W-.30],[1.90,2.14,W-.30],.015,steel,8);});
  m.box(1.03,.36,W-.34,1.95,.40,W-.01,steel,'tfr');m.box(1.03,.40,W-.36,1.95,.62,W-.34,black,'f');for(const s of [D0,D1])m.in('trim',()=>m.tube([.36,.7,1.0,1.4,1.8,2.14].map(h=>skin(s,h,.002)),.016,rubber,5));
  // inside: twelve seats, white headcloths, one steering wheel
  const lino=paint('floor',0x9aa8a4,{r:.55,g:.6});m.floor(-L+.12,-W+.05,L-.4,W-.34,.62,lino);m.floor(-L+.12,W-.34,1.03,W-.05,.62,lino);m.floor(1.95,W-.34,L-.4,W-.05,.62,lino);
  m.in('trim',()=>{const seat=paint('cloth',0x3f6f8c,{r:.9,g:.35}),cover=paint('cloth',0xf2efe6,{r:.95,g:.2});const chair=(X:number,Z:number,w=.40)=>{m.slab(X,.96,Z-w,X+.42,1.08,Z+w,seat,.035);m.at(X+.02,1.06,Z,0,()=>m.tilt(0,0,0,0,.12,()=>{m.slab(-.06,0,-w,.05,.66,w,seat,.035);m.slab(-.07,.44,-w-.006,.06,.672,w+.006,cover,.03);}));m.box(X+.10,.62,Z-.04,X+.16,.96,Z+.04,black);};
    for(let i=0;i<4;i++)for(const s of [-1,1])chair(-2.75+i*.93,s*.56);chair(.98,-.56);chair(1.98,-.55,.27);
    m.at(2.62,1.42,-.55,Math.PI/2,()=>m.tilt(0,0,0,-.85,0,()=>{m.tube(Array.from({length:23},(_,i)=>{const a=i/22*Math.PI*2;return [Math.cos(a)*.205,Math.sin(a)*.205,0] as V3;}),.014,black,7);m.bar([-.2,0,0],[.2,0,0],.011,black,5);m.bar([0,0,0],[0,-.2,0],.011,black,5);m.bar([0,0,0],[0,-.02,-.38],.018,black,6);}));m.slab(2.62,.98,-W+.12,2.86,1.24,W-.14,black,.05);
    // a tea jar and a dozing paper fan on the dashboard, and the rear-view mirror with a red knot
    m.cyl(2.72,1.24,-.10,.036,.15,paint('plain',0xc8dcc8,{r:.05,g:0}),12);m.cyl(2.72,1.39,-.10,.037,.022,paint('plain',0xd8332a,{r:.4}),12);m.slab(2.60,1.90,-.14,2.62,1.97,.14,black,.008);m.bar([2.61,1.90,0],[2.61,1.78,0],.003,paint('plain',0xd8332a),4);m.slab(2.603,1.70,-.028,2.617,1.78,.028,paint('plain',0xd8332a,{r:.7}),.004);
    for(const s of [-1,1]){m.tube([[L-.42,1.98,s*(W-.10)],[L-.10,2.02,s*(W+.10)],[L-.02,1.92,s*(W+.16)]],.011,black,6);m.slab(L-.05,1.56,s*(W+.17)-.075,L-.01,1.92,s*(W+.17)+.075,black,.015);m.quad([L-.052,1.58,s*(W+.17)-.062],[L-.052,1.58,s*(W+.17)+.062],[L-.052,1.90,s*(W+.17)+.062],[L-.052,1.90,s*(W+.17)-.062],paint('plain',0xdfe6ea,{r:.03,s:.9,g:0}));}});
  m.block(-L-.12,-W,L+.10,W,0,2.5);
});}
function norm3(x:number,y:number):V3{const l=Math.hypot(x,y);return [x/l,y/l,0];}
