import {Builder,Line,Mesher,add,circle,cross,finish,mix,norm,sub,type Finish,type P2,type SheetOptions,type V3} from './pool-kit.ts';
import {BALCONY,BASIN_FLOOR,BEACH,BEACH_FLOOR,CAVE,COLUMN,CRESCENT,CURB,DEEP,DIP,EDGE,FACADE,FARSIDE,FIN,HALL_FLOOR,HUB_D,JAMB,LEFT,LOUNGE,NEARSIDE,PILLAR,POOL_EDGE,PORCH,RIGHT,SCREEN,SHELF,STAIR,STEPS,THICK,WALK,WALK_END,WELLS,WELL_EDGE,Y,facade,inWalk,onStair,roofAt,throughWall,toFacade,vaultAt} from './pool-plan.ts';

/** 天光泳池 · walls, floors, water basins: everything that keeps still and carries its own light. */
export const WHITE=0xf3f6f7;
export const F={
  tile:finish('tile',WHITE,{gloss:.62}),fascia:finish('tile',0xcfdde4,{gloss:.4}),teal:finish('paint',0x3dbccd,{gloss:.34}),screen:finish('tile',0xfafffe,{gloss:.40}),
  lacquer:finish('lacquer',0x9fd3d8,{gloss:.9}),soffit:finish('lacquer',0x74d2d8,{gloss:.95}),plaster:finish('plaster',WHITE,{gloss:.15}),deck:finish('deck',0xe9eef0,{gloss:.85}),coping:finish('stone',0xe9eef0,{gloss:.7}),
  mosaic:finish('mosaic',0xd7f0f2,{gloss:.3}),shelf:finish('mosaic',0xeef7f6,{gloss:.3}),lagoon:finish('mosaic',0x7fcfdc,{gloss:.3}),jade:finish('mosaic',0x35c3c9,{gloss:.3}),port:finish('plaster',0x86bdd8,{gloss:.3}),den:finish('paint',0x2fb4ae,{gloss:.28}),grotto:finish('paint',0x3bcdb4,{gloss:.30}),cheek:finish('paint',0x18bfd4,{gloss:.30}),mouth:finish('paint',0x45d9c6,{gloss:.30}),lantern:finish('tile',0x3a9dbd,{gloss:.6}),step:finish('stone',0xf4f6f6,{gloss:.5}),
};
const v=(p:P2,y:number):V3=>[p[0],y,-p[1]];
/** Half of a round arch from the ground up and over, as (offset, height). */
export const arch=(r:number,spring:number,foot:number,n=28):P2[]=>{const p:P2[]=[[-r,foot]];for(let i=0;i<=n;i++){const a=Math.PI*(1-i/n);p.push([Math.cos(a)*r,spring+Math.sin(a)*r]);}p.push([r,foot]);return p;};
/** The edge of a vault, corner for corner as it is cut: whatever meets it there leaves no crack. */
const edgeOf=(r:number,spring:number,foot:number,ds:number,shift=0,mean=r):P2[]=>{const s=spring-foot,half=Math.PI*mean,U=s*2+half,list=Array.from({length:Math.ceil(U/ds-1e-6)},(_,k)=>k*ds);list.push(U);return list.map(u=>{if(u<=s)return [shift-r,foot+u] as const;if(u>=s+half)return [shift+r,foot+U-u] as const;const a=Math.PI*(1-(u-s)/half);return [shift+Math.cos(a)*r,spring+Math.sin(a)*r] as const;});};
const ring=(a:number,y:number,r:number,n=96):P2[]=>Array.from({length:n},(_,i)=>{const t=i/n*Math.PI*2;return [a+Math.cos(t)*r,y+Math.sin(t)*r] as const;});
/** A point of the sea wall: a along it, y up, d into the room. */
export const onWall=(a:number,y:number,d=0):V3=>{const p=facade(a,d);return [p[0],y,-p[1]];};
const OUT:V3=(()=>{const a=facade(0,0),b=facade(0,-1);return [b[0]-a[0],0,-(b[1]-a[1])];})();
const IN:V3=[-OUT[0],0,-OUT[2]],ALONG:V3=(()=>{const a=facade(0),b=facade(1);return [b[0]-a[0],0,-(b[1]-a[1])];})();

/** What the deck's tiles follow: rings round a middle, squeezed so that they stay parallel to the pool. */
const HUB:P2=[-3.9,3.95],RING=3.7;
const reach=(()=>{const n=144,t=new Float64Array(n);for(let i=0;i<n;i++){const a=i/n*Math.PI*2-Math.PI,c=Math.cos(a),s=Math.sin(a);let best=0;for(let k=0;k<CRESCENT.n-1;k++){const ax=CRESCENT.x[k]-HUB[0],az=CRESCENT.z[k]-HUB[1],bx=CRESCENT.x[k+1]-CRESCENT.x[k],bz=CRESCENT.z[k+1]-CRESCENT.z[k],det=c*bz-s*bx;if(Math.abs(det)<1e-9)continue;const r=(ax*bz-az*bx)/det,q=(ax*s-az*c)/det;if(r>0&&q>=0&&q<=1)best=r;}t[i]=best;}
  for(let k=0;k<n;k++)for(let i=0;i<n;i++)if(!t[i]){const a=t[(i+1)%n],b=t[(i+n-1)%n];if(a&&b)t[i]=(a+b)/2;else if(a||b)t[i]=mix(a||b,RING,.12);}
  for(let k=0;k<3;k++){const c=t.slice();for(let i=0;i<n;i++)t[i]=(c[i]*2+c[(i+1)%n]+c[(i+n-1)%n])/4;}return t;})();
export function rings(x:number,z:number):P2{const u=x-HUB[0],w=z-HUB[1],a=Math.atan2(w,u),r=Math.hypot(u,w),q=(a+Math.PI)/(Math.PI*2)*reach.length,i=Math.floor(q)%reach.length,k=mix(reach[i],reach[(i+1)%reach.length],q-Math.floor(q));return [a,r*mix(1,RING/k,Math.min(1,r/2.4))];}

export function buildHall(b:Builder){
  const near:SheetOptions={density:12},mid:SheetOptions={density:10},far:SheetOptions={density:6};
  // ------------------------------------------------------------ the left wall, the pillar, the lintel, the front of the balcony: one skin
  const DOOR=.95,wet=LEFT.near(-5.62,7.9).s;
  b.wall(F.tile,LEFT,{name:'left over door',from:0,to:DOOR,y0:2.5,y1:Y.ceiling+.02,...mid});
  b.wall(F.tile,LEFT,{name:'left',from:DOOR,to:wet,y0:Y.deck-.02,y1:Y.ceiling+.02,...near});
  b.wall(F.tile,LEFT,{name:'pillar',from:wet,to:PILLAR,y0:Y.shelf-.03,y1:Y.ceiling+.02,...near});
  b.wall(F.tile,LEFT,{name:'lintel',from:PILLAR,to:JAMB,y0:Y.lip,y1:Y.ceiling+.02,...near});
  b.wall(F.fascia,LEFT,{name:'fascia',from:JAMB,to:LEFT.length,y0:Y.lip,y1:Y.mezz,...near});
  { // the pillar's edge, the underside of the lintel and the little upstand behind it
    const p=LEFT.at(PILLAR),r=LEFT.right(PILLAR),d=LEFT.dir(PILLAR),n:V3=[d[0],0,-d[1]];
    b.sheet(F.tile,[[0,Y.shelf-.03],[THICK,Y.shelf-.03],[THICK,Y.soffit+.02],[0,Y.soffit+.02]],(s,t)=>[p[0]-r[0]*s,t,-(p[1]-r[1]*s)],()=>n,{name:'pillar edge',...near});
    const lip=(from:number,to:number)=>{const pts=LEFT.points(from,to,.12).map(q=>v(q,Y.lip)),k=pts.length;b.band(F.soffit,pts,(i,t)=>{const s=mix(from,to,i/(k-1)),q=LEFT.right(s);return [-q[0]*.34*t,0,q[1]*.34*t];},.34,{name:'lip',normal:()=>[0,-1,0],...near});};lip(PILLAR-.02,LEFT.length);
    b.wall(F.teal,LEFT.offset(-.34),{name:'upstand',from:PILLAR-.3,y0:Y.lip,y1:Y.soffit+.02,facing:-1,...mid});
    // where the balcony opens the wall just stops
    const j=LEFT.at(JAMB),q=LEFT.right(JAMB),e=LEFT.dir(JAMB);b.sheet(F.tile,[[0,Y.mezz-.02],[.4,Y.mezz-.02],[.4,Y.slab],[0,Y.slab]],(s,t)=>[j[0]-q[0]*s,t,-(j[1]-q[1]*s)],()=>[e[0],0,-e[1]],{name:'jamb',...near});
    const z=LEFT.at(LEFT.length),e2=onStair(0,0),L=Math.hypot(e2[0]-z[0],e2[1]-z[1]),cap=norm([e2[1]-z[1],0,e2[0]-z[0]]);b.sheet(F.fascia,[[0,Y.lip],[L,Y.lip],[L,Y.mezz],[0,Y.mezz]],(s,t)=>[mix(z[0],e2[0],s/L),t,-mix(z[1],e2[1],s/L)],()=>cap,{name:'fascia end',...near});const g=onStair(0,STAIR.width);b.sheet(F.fascia,[[0,Y.lip],[STAIR.width,Y.lip],[STAIR.width,Y.mezz],[0,Y.mezz]],(s,t)=>v([mix(e2[0],g[0],s/STAIR.width),mix(e2[1],g[1],s/STAIR.width)],t),()=>[STAIR.run[0],0,-STAIR.run[1]],{name:'landing edge',...near});
  }
  // ------------------------------------------------------------ the balcony
  b.level(F.deck,BALCONY,Y.mezz,true,{name:'balcony floor',ds:.6,dt:.6,density:8,tile:(x,z)=>[x+z*.0+40,z+40]});
  {
    const L_=WALK.lamp,back=LEFT.offset(-.32),front=back.points(back.near(-4.1,11.6).s,back.length,.12),left=CAVE.points(0,CAVE.length,.3).map(q=>[q[0]-.05,q[1]-.02] as const);
    b.level(F.soffit,[...front,onStair(0,0),...WELL_EDGE.points(0,WELL_EDGE.length,.15),facade(FACADE.left+.2),[-10,24],...left],Y.soffit,false,{name:'soffit',holes:[[[L_.d0-.08,L_.w0-.08],[L_.d1+.08,L_.w0-.08],[L_.d1+.08,L_.w1+.08],[L_.d0-.08,L_.w1+.08]].map(q=>inWalk(q[0],q[1]))],ds:.8,dt:.8,density:8});
    b.wall(F.fascia,WELL_EDGE,{name:'light well edge',y0:Y.soffit,y1:Y.mezz,...mid});
  }
  b.wall(F.plaster,LOUNGE,{name:'lounge wall',y0:Y.mezz-.02,y1:s=>{const [x,z]=LOUNGE.at(s);return Math.max(Y.slab,roofAt(x,z)+.02);},facing:-1,...mid});
  // ------------------------------------------------------------ the big ceiling and its skylights
  {
    const end=RIGHT.near(11.62,11.3).s,out:P2[]=[...LEFT.points(0,JAMB,.2),...EDGE.points(.01,EDGE.length,.1),...RIGHT.points(end,RIGHT.length-.001,.2)],holes=WELLS.map(w=>circle(w.x,w.z,w.r-.004,72)); // (4 mm under the wall of the well: no light creeps between them)
    b.level(F.lacquer,out,Y.ceiling,false,{name:'ceiling',holes,ds:1,dt:1,density:8});
    b.level(F.plaster,out,Y.slab,true,{name:'roof',holes:WELLS.map(w=>circle(w.x,w.z,w.r+.1,48)),ds:2,dt:2,density:3});
    const brim=new Line([[-2.956,12.234],...EDGE.points(0,EDGE.length,.1),[11.74,11.296]],{straight:true}); // (runs into the walls at both ends)
    b.wall(F.plaster,brim,{name:'ceiling edge',y0:Y.ceiling-.022,y1:Y.slab,facing:-1,density:8});b.wall(F.plaster,brim,{name:'ceiling lip',y0:Y.ceiling-.022,y1:Y.ceiling+.004,facing:1,density:8});
    for(const w of WELLS){const c=new Line(circle(w.x,w.z,w.r,72),{closed:true});b.wall(F.tile,c,{name:'well',y0:Y.ceiling,y1:Y.slab+.12,facing:-1,density:16});
      const o=new Line(circle(w.x,w.z,w.r+.1,48),{closed:true});b.wall(F.plaster,o,{name:'well curb',y0:Y.slab-.01,y1:Y.slab+.12,density:4});
      b.level(F.plaster,circle(w.x,w.z,w.r+.107,72),Y.slab+.12,true,{name:'well rim',holes:[circle(w.x,w.z,w.r-.004,72)],density:5});}
    // over the slab the side wall goes on up to the glass
    b.wall(F.plaster,RIGHT,{name:'right wall over slab',from:end-.05,to:RIGHT.near(11.35,4.6).s,y0:Y.slab-.02,y1:s=>{const [x,z]=RIGHT.at(s);return Math.max(Y.slab,roofAt(x,z)+.02);},density:6});
  }
  // ------------------------------------------------------------ the sea wall
  {
    const {to,round:R,narrow:N,door:D}=FACADE,top=Math.min(N.y1,Y.soffit-.03);
    // the walk of arches goes straight through its left end
    const cut=throughWall(WALK.den.right+.08)[1],over=WALK.den.top+.10;
    const holes:P2[][]=[ring(R.a,R.y,R.r),[[N.a0,N.y0],[N.a1,N.y0],[N.a1,top],[N.a0,top]],[[D.a0,Y.deck-.01],[D.a1,Y.deck-.01],[D.a1,D.y1],[D.a0,D.y1]],NOOK];
    const M_=4.9,h_=Y.mezz;b.sheet(F.teal,[[cut,-.4],[to,-.4],[to,h_],[M_,h_],[M_,Y.parapet],[FACADE.left,Y.parapet],[FACADE.left,over],[cut,over]],(a,y)=>onWall(a,y),()=>IN,{name:'sea wall',holes,ds:1.5,dt:1.5,...mid});
    b.sheet(F.plaster,[[M_,h_],[to,h_],[to,Y.parapet],[M_,Y.parapet]],(a,y)=>onWall(a,y),()=>IN,{name:'sea wall high',ds:1.5,dt:.5,...mid}); // white from the top of the stairs on
    { // the tiled wall that stands behind the big pot upstairs
      const [p,q]=FIN,L=Math.hypot(q[0]-p[0],q[1]-p[1]),u:P2=[(q[0]-p[0])/L,(q[1]-p[1])/L],r:P2=[-u[1],u[0]],T_=.16,at=(s:number,k:number,y:number):V3=>[p[0]+u[0]*s-r[0]*k,y,-(p[1]+u[1]*s-r[1]*k)],high=(s:number)=>roofAt(p[0]+u[0]*s,p[1]+u[1]*s)-.02,box:P2[]=[[0,Y.mezz-.01],[L,Y.mezz-.01],[L,high(L)],[0,high(0)]];
      b.sheet(F.tile,box,(s,y)=>at(s,0,y),()=>[r[0],0,-r[1]],{name:'fin',ds:1,dt:1,...near});b.sheet(F.tile,box,(s,y)=>at(s,T_,y),()=>[-r[0],0,r[1]],{name:'fin back',ds:1,dt:1,...mid});b.sheet(F.tile,[[0,Y.mezz-.01],[T_,Y.mezz-.01],[T_,high(L)],[0,high(L)]],(k,y)=>at(L,k,y),()=>[u[0],0,-u[1]],{name:'fin end',dt:1,...near});}
    b.sheet(F.plaster,[[cut,-.7],[to+.4,-.7],[to+.4,Y.parapet],[FACADE.left,Y.parapet],[FACADE.left,over],[cut,over]],(a,y)=>onWall(a,y,-.35),()=>OUT,{name:'sea wall outside',holes:[ring(R.a,R.y,R.r+.24),holes[1],holes[2],holes[3]],ds:2,dt:2,density:4});
    b.sheet(F.plaster,[[FACADE.left,0],[to+.2,0],[to+.2,.35],[FACADE.left,.35]],(a,t)=>onWall(a,Y.parapet,-t),()=>[0,1,0],{name:'parapet',density:8});
    // reveals of the square openings
    const frame=(q:readonly P2[],depth:number,look:Finish,name:string,sides='brtl')=>{for(let i=0;i<4;i++){if(!sides.includes('brtl'[i]))continue;const s=q[i],e=q[(i+1)%4],L=Math.hypot(e[0]-s[0],e[1]-s[1]),n:V3=(['b','r','t','l'][i]==='b'?[0,1,0]:i===2?[0,-1,0]:i===1?[-ALONG[0],0,-ALONG[2]]:[...ALONG]) as V3;
      b.sheet(look,[[0,0],[L,0],[L,depth],[0,depth]],(u,t)=>onWall(mix(s[0],e[0],u/L),mix(s[1],e[1],u/L),-t),()=>n,{name,density:14});}};
    frame(holes[1],.35,F.plaster,'narrow reveal');frame(holes[2],.35,F.tile,'door reveal','rtl');frame(NOOK,.35,F.plaster,'nook reveal');
    b.sheet(F.coping,[[D.a0-.01,0],[D.a1+.01,0],[D.a1+.01,.47],[D.a0-.01,.47]],(a,t)=>onWall(a,Y.deck+.004,.03-t),()=>[0,1,0],{name:'door sill',...near});
    // the round window: a deep cylinder, a shoulder, a second cylinder, the pane
    const turn=(r0:number,d0:number,r1:number,d1:number,look:Finish,name:string,inward=true)=>{const L=Math.PI*2*Math.max(r0,r1),W=Math.hypot(r1-r0,d1-d0);const nr=(d1-d0)/W*(inward?-1:1),nd=(r1-r0)/W*(inward?1:-1);b.sheet(look,[[0,0],[L,0],[L,W],[0,W]],(s,t)=>{const a=s/L*Math.PI*2,r=mix(r0,r1,t/W);return onWall(R.a+Math.cos(a)*r,R.y+Math.sin(a)*r,-mix(d0,d1,t/W));},(s)=>{const a=s/L*Math.PI*2;return norm(add(add(add([0,0,0],ALONG,Math.cos(a)*nr),[0,1,0],Math.sin(a)*nr),OUT,-nd*-1));},{name,ds:L/96,density:14});};
    turn(R.r,0,R.r,.36,F.port,'round reveal');turn(R.r,.36,1.9,.40,F.port,'round shoulder');turn(1.9,.40,1.9,1.10,F.plaster,'round throat');
    turn(R.r+.24,.35,R.r+.24,1.18,F.plaster,'round collar',false);turn(R.r+.24,1.18,1.9,1.18,F.plaster,'round collar face',false);turn(1.9,1.10,1.9,1.18,F.plaster,'round lip');
  }
  // ------------------------------------------------------------ the wall with the arch and the sign, the cave beside it, the nook behind it
  {
    const c=SCREEN.near(WALK.x,WALK.z).s,L=SCREEN.length,low=Y.shelf-.03,a=edgeOf(WALK.r,WALK.spring,low,.12,c),top=Y.soffit+.02;
    b.sheet(F.screen,[[0,low],...a,[L,low],[L,top],[0,top]],(s,y)=>v(SCREEN.at(s),y),s=>{const r=SCREEN.right(s);return [r[0],0,-r[1]];},{name:'screen',ds:.2,...near});
    const e=SCREEN.at(L),r=SCREEN.right(L),d=SCREEN.dir(L);b.sheet(F.screen,[[0,low],[.3,low],[.3,top],[0,top]],(s,y)=>[e[0]-r[0]*s,y,-(e[1]-r[1]*s)],()=>[d[0],0,-d[1]],{name:'screen end',...near});
    const back=SCREEN.offset(-.3),from=back.near(-3.05,19.3).s;b.wall(F.plaster,back,{name:'screen back',from,y0:low,y1:top,facing:-1,...mid});
    const p0=back.at(from),W_=WALK.den.right+.12,side:Line=new Line([p0,inWalk(5.2,W_),facade(throughWall(W_)[1],.0)],{straight:true});b.wall(F.plaster,side,{name:'nook side',y0:low,y1:top,facing:1,...mid});
    b.wall(F.teal,CAVE,{name:'cave',y0:low,y1:top,facing:-1,density:8});
    // a bench under the low window behind the sign: nobody finds it by accident
    b.sheet(F.tile,[[NOOK[0][0]-.35,low],[NOOK[1][0]+.35,low],[NOOK[1][0]+.35,.43],[NOOK[0][0]-.35,.43]],(s,y)=>onWall(s,y,.44),()=>IN,{name:'nook bench',...near});
    b.sheet(F.step,[[NOOK[0][0]-.35,0],[NOOK[1][0]+.35,0],[NOOK[1][0]+.35,.46],[NOOK[0][0]-.35,.46]],(s,t)=>onWall(s,.43,t),()=>[0,1,0],{name:'nook seat',...near});
    for(const [q,k] of [[NOOK[0][0]-.35,-1],[NOOK[1][0]+.35,1]] as const)b.sheet(F.tile,[[0,low],[.44,low],[.44,.43],[0,.43]],(s,y)=>onWall(q,y,s),()=>[ALONG[0]*k,0,ALONG[2]*k],{name:'nook bench end',...near});
  }
  // ------------------------------------------------------------ column, right wall
  b.wall(F.tile,new Line(circle(COLUMN.x,COLUMN.z,COLUMN.r,72),{closed:true}),{name:'column',y0:Y.deck-.02,y1:Y.ceiling+.02,...near});
  {
    const end=RIGHT.near(11.62,11.3).s,top=(s:number)=>{const [x,z]=RIGHT.at(s);return roofAt(x,z)+.02;},holes=ARCHES.map(q=>arch(q.r,q.spring,q.foot,24).map(p=>[p[0]+RIGHT.near(q.x,q.z).s,p[1]] as const)),first=holes.filter(h=>h[0][0]<end),second=holes.filter(h=>h[0][0]>=end);
    b.wall(F.tile,RIGHT,{name:'right wall high',from:0,to:end,y0:Y.deck-.02,y1:top,holes:first,...mid});
    b.wall(F.tile,RIGHT,{name:'right wall',from:end,to:RIGHT.length-DOOR,y0:Y.deck-.02,y1:Y.ceiling+.02,holes:second,...mid});
    b.wall(F.tile,RIGHT,{name:'right over door',from:RIGHT.length-DOOR,to:RIGHT.length,y0:2.5,y1:Y.ceiling+.02,...mid});
    for(const h of holes){const pts=[...h].map(p=>{const q=RIGHT.at(p[0]),r=RIGHT.right(p[0]);return {p:v(q,p[1]),n:[-r[0],0,r[1]] as V3};}),n=pts.length;
      const nr=(i:number):V3=>{const k=Math.max(0,Math.min(n-2,Math.floor(i))),a=pts[k].p,c=pts[k+1].p,d=norm(sub(c,a)),o=pts[k].n;return norm([d[1]*o[2]-d[2]*o[1],d[2]*o[0]-d[0]*o[2],d[0]*o[1]-d[1]*o[0]]);};
      // flat at the jambs, round over the top
      const jamb=(i0:number,i1:number,name:string)=>b.band(F.tile,pts.slice(i0,i1+1).map(q=>q.p),(i,t)=>{const o=pts[i0+Math.min(i1-i0,Math.round(i))].n;return [o[0]*.55*t,0,o[2]*.55*t];},.55,{name,density:12,normal:i=>{const j=i0+i,a=nr(Math.max(i0,j-.5)),c=nr(Math.min(i1-1,j+.5));const m=norm(add(a,c));return [-m[0]*sgn,-m[1]*sgn,-m[2]*sgn];}});const mid0=pts[2],m0=nr(1),sgn=(()=>{const q=pts[n>>1].p,dn=nr(n>>1);void mid0;void m0;return (dn[1]>0?1:-1)*(q[1]>0?1:1);})();
      jamb(0,1,'arch jamb');jamb(1,n-2,'arch head');jamb(n-2,n-1,'arch jamb');
      const a=h[0][0],c=h[n-1][0],L=c-a,foot=h[0][1];b.sheet(F.step,[[0,0],[L,0],[L,.55],[0,.55]],(s,t)=>{const q=RIGHT.at(a+s),r=RIGHT.right(a+s);return [q[0]-r[0]*t,foot,-(q[1]-r[1]*t)];},()=>[0,1,0],{name:'arch sill',density:12});}
  }
  // ------------------------------------------------------------ floors
  b.level(F.deck,HALL_FLOOR,Y.deck,true,{name:'deck',ds:.3,dt:.3,density:14,tile:rings});
  for(const [line,name] of [[CRESCENT,'crescent'],[NEARSIDE,'near side'],[FARSIDE,'far side']] as const){const c=line===CRESCENT;
    b.wall(F.coping,line,{name:name+' edge',y0:-.03,y1:Y.deck,facing:c?1:-1,density:8});b.wall(F.mosaic,line,{name:name+' wall',bucket:'basin',y0:Y.floor-.01,y1:0,facing:c?1:-1,ds:.25,dt:.25,density:6});}
  {const n=HALL_FLOOR.length;void n;const p:P2[]=[],R=COLUMN.plinth,a=Math.atan2(5.65-COLUMN.z,5.5-COLUMN.x),z=Math.atan2(8.05-COLUMN.z,5.35-COLUMN.x)-Math.PI*2;for(let i=0;i<=42;i++){const t=mix(a,z,i/42);p.push([COLUMN.x+Math.cos(t)*R,COLUMN.z+Math.sin(t)*R]);}const line=new Line(p,{straight:true});
    b.wall(F.coping,line,{name:'plinth edge',y0:-.03,y1:Y.deck,facing:-1,density:8});b.wall(F.mosaic,line,{name:'plinth wall',bucket:'basin',y0:Y.floor-.01,y1:0,facing:-1,ds:.25,dt:.25,density:6});}
  b.level(F.mosaic,POOL_EDGE,Y.floor,true,{name:'pool floor',bucket:'basin',ds:.3,dt:.3,density:6,holes:[circle(DEEP.x,DEEP.z,DEEP.r,40)]});
  {const e=new Line(circle(DEEP.x,DEEP.z,DEEP.r,40),{closed:true,straight:true});b.wall(F.shelf,e,{name:'deep window',bucket:'basin',y0:Y.floor-DEEP.deep,y1:Y.floor,facing:-1,density:8});}
  b.wall(F.mosaic,SHELF,{name:'shelf face',bucket:'basin',y0:Y.floor-.01,y1:-.04,facing:1,ds:.2,dt:.2,density:10});
  { // the curb: white tiles, a hand high
    const inner=SHELF.offset(-CURB,.1),n=SHELF.points(0,SHELF.length,.12).map(q=>v(q,Y.curb)),k=n.length-1;b.wall(F.tile,SHELF,{name:'curb front',y0:-.05,y1:Y.curb,facing:1,...near});b.wall(F.tile,inner,{name:'curb back',y0:Y.shelf-.02,y1:Y.curb,facing:-1,...near});
    b.band(F.coping,n,(i,t)=>{const q=SHELF.right(SHELF.length*i/k);return [-q[0]*CURB*t,0,q[1]*CURB*t];},CURB,{name:'curb top',normal:()=>[0,1,0],...near});
    const e=SHELF.at(0),q=SHELF.right(0),d=SHELF.dir(0);b.sheet(F.tile,[[0,Y.shelf-.02],[CURB,Y.shelf-.02],[CURB,Y.curb],[0,Y.curb]],(s_,y)=>[e[0]-q[0]*s_,y,-(e[1]-q[1]*s_)],()=>[-d[0],0,d[1]],{name:'curb end',...near});
  }
  {const {a0}=FACADE.door;b.sheet(F.mosaic,[[.9,Y.floor-.01],[a0+.2,Y.floor-.01],[a0+.2,.0],[.9,.0]],(a,y)=>onWall(a,y),()=>IN,{name:'sea wall below',bucket:'basin',ds:.25,dt:.25,density:6});}
  {
    b.level(F.lagoon,BASIN_FLOOR,Y.shelf,true,{name:'upper basin',bucket:'basin',ds:.35,dt:.35,density:10});
    b.level(F.shelf,BEACH_FLOOR,Y.beach,true,{name:'beach',bucket:'basin',ds:.35,dt:.35,density:10});
    b.wall(F.shelf,BEACH,{name:'beach edge',bucket:'basin',y0:Y.shelf-.01,y1:Y.beach,facing:1,density:12});
  }
  { // one step from the deck into the upper basin
    const y=(Y.deck+Y.shelf)/2,[p,q,r,s]=DIP,L=Math.hypot(r[0]-s[0],r[1]-s[1]);b.level(F.shelf,DIP,y,true,{name:'dip',bucket:'basin',density:10});b.sheet(F.shelf,[[0,Y.shelf-.01],[L,Y.shelf-.01],[L,y],[0,y]],(u,t)=>[mix(s[0],r[0],u/L),t,-s[1]],()=>[0,0,-1],{name:'dip riser',bucket:'basin',density:10});void p;void q;
    const W=DIP[1][0]-DIP[0][0]+.1;b.sheet(F.coping,[[0,-.14],[W,-.14],[W,Y.deck],[0,Y.deck]],(u,t)=>[DIP[0][0]-.05+u,t,-mix(DIP[0][1],DIP[1][1],u/W)-.012],()=>[0,0,-1],{name:'dip top',density:10});}
  // ------------------------------------------------------------ the way in: a passage with a lamp, and a wall of light behind the door
  {const {half:h,top,z,deep}=PORCH,L=z-deep+.02,o:SheetOptions={...mid};
    b.sheet(F.deck,[[-h,deep],[h,deep],[h,z+.05],[-h,z+.05]],(x,q)=>[x,Y.deck,-q],()=>[0,1,0],{name:'porch floor',ds:.3,dt:.3,density:14,tile:rings});
    for(const k of [-1,1])b.sheet(F.tile,[[0,Y.deck-.02],[L,Y.deck-.02],[L,top],[0,top]],(s,y)=>[k*h,y,-(z-s)],()=>[-k,0,0],{name:'porch side',...o});
    b.sheet(F.teal,[[-h,deep],[h,deep],[h,z+.02],[-h,z+.02]],(x,q)=>[x,top,-q],()=>[0,-1,0],{name:'porch ceiling',...o});}
  // ------------------------------------------------------------ steps down into the water
  {
    const {from,to,count,run}=STEPS,h=(Y.deck-Y.floor)/(count+1);
    for(let i=0;i<count;i++){const y=Y.deck-h*(i+1),line=NEARSIDE.offset(-run*(i+1),.08),k=line.length/NEARSIDE.length,a=from*k,z=to*k,inner=i?NEARSIDE.offset(-run*i,.08):NEARSIDE,ki=inner.length/NEARSIDE.length,A=inner.points(from*ki,to*ki,.1),Z=line.points(a,z,.1);
      b.level(F.shelf,[...A,...Z.slice().reverse()],y,true,{name:'pool step',bucket:'basin',ds:.35,density:10});b.wall(F.shelf,line,{name:'pool riser',bucket:'basin',from:a,to:z,y0:Math.max(Y.floor,y-h)-.01,y1:y,facing:-1,density:8});
      for(const [p,q,s] of [[A[0],Z[0],-1],[A[A.length-1],Z[Z.length-1],1]] as const){const l=Math.hypot(q[0]-p[0],q[1]-p[1]),n:V3=[(q[1]-p[1])/l*s,0,(q[0]-p[0])/l*s];b.sheet(F.shelf,[[0,Y.floor],[l,Y.floor],[l,y],[0,y]],(u,t)=>[mix(p[0],q[0],u/l),t,-mix(p[1],q[1],u/l)],()=>n,{name:'pool step end',bucket:'basin',density:8});}}
  }
  // ------------------------------------------------------------ the stairs
  {
    const {steps,rise,tread,width,thick,run,side}=STAIR,slope=rise/tread,n=steps-1,out:P2[]=[[0,Y.mezz]],foot=(Y.mezz-thick+.1)/slope;
    for(let i=0;i<n;i++){const y=Y.mezz-rise*(i+1);out.push([i*tread,y],[(i+1)*tread,y]);}out.push([n*tread,-.1],[foot,-.1],[.75,Y.mezz-thick-slope*.75],[.32,Y.mezz-thick-.30],[0,Y.lip]);
    const N:V3=[-side[0],0,side[1]];b.sheet(F.fascia,out,(l,y)=>v(onStair(l,0),y),()=>N,{name:'stair side',...near});b.sheet(F.fascia,out,(l,y)=>v(onStair(l,width),y),()=>[-N[0],0,-N[2]],{name:'stair far side',density:6});
    const R:V3=[run[0],0,-run[1]];
    for(let i=0;i<=n;i++){const y=Y.mezz-rise*(i+1),l=i*tread;b.sheet(F.step,[[0,y-.002],[width,y-.002],[width,y+rise],[0,y+rise]],(w,t)=>v(onStair(l,w),t),()=>R,{name:'riser',density:12});if(i<n)b.sheet(F.step,[[0,0],[width,0],[width,tread],[0,tread]],(w,t)=>v(onStair(l+t,w),y),()=>[0,1,0],{name:'tread',density:12});}
    const L=Math.hypot(foot,Y.mezz-thick+.1),d=norm([run[0]*foot,-(Y.mezz-thick+.1),-run[1]*foot]),down=norm([-run[0]*slope,-1,run[1]*slope]);b.sheet(F.plaster,[[0,0],[width,0],[width,L],[0,L]],(w,t)=>{const p=onStair(0,w);return [p[0]+d[0]*t,Y.mezz-thick+d[1]*t,-p[1]+d[2]*t];},()=>down,{name:'stair soffit',density:8});
  }
  // ------------------------------------------------------------ the walk of arches
  walk(b);
}
/** Behind the arch: a dim pool, a wide bay, then vault after vault out over the sea, and a round room at the end. */
function walk(b:Builder){
  const W=WALK,sp=W.spring,low=W.floor-.03,{den:N,lamp:Q,bay:B}=W,at=(d:number,w:number,y:number):V3=>v(inWalk(d,w),y),D:V3=[W.dir[0],0,-W.dir[1]],S:V3=[W.side[0],0,-W.side[1]],neg=(a:V3):V3=>[-a[0],-a[1],-a[2]];
  const ports=(d0:number,d1:number)=>W.ports.filter(d=>d>d0&&d<d1);
  /** Round a vault of this radius the cuts come so that one of them falls on the upper edge of the slits. */
  const cutOf=(mean:number)=>{const uo=sp-low+(Math.PI-W.over)*mean;return uo/Math.round(uo/.2);};
  /** A piece of vault: u runs from the left foot over the top to the right foot, t along the walk. */
  const vault=(r0:number,r1:number,d0:number,d1:number,look:Finish,name:string,o:{shift?:number;slit?:P2;eye?:boolean;ports?:readonly number[];density?:number}={})=>{
    const s=sp-low,rn=r0,half=Math.PI*rn,U=s*2+half,T=d1-d0,k0=o.shift??0,lean=(r1-r0)/T,m=1/Math.hypot(1,lean),turn=(u:number)=>Math.PI*(1-(u-s)/half);
    const f=(u:number,t:number):V3=>{const r=mix(r0,r1,t/T);if(u<=s)return at(d0+t,k0-r,low+u);if(u>=s+half)return at(d0+t,k0+r,low+U-u);const a=turn(u);return at(d0+t,k0+Math.cos(a)*r,sp+Math.sin(a)*r);};
    const n=(u:number):V3=>{const a=u<=s?Math.PI:u>=s+half?0:turn(u),c=Math.cos(a);return [(-S[0]*c+D[0]*lean)*m,-Math.sin(a)*m,(-S[2]*c+D[2]*lean)*m];};
    const holes:P2[][]=[],up=W.portY-low,rp=W.port;for(const d of o.ports??[])holes.push(ring(up,d-d0,rp,48));
    const uo=s+half*(1-W.over/Math.PI),uf=U-(W.foot-low),ue=W.eye.y-low,te=W.eye.d-d0,cut=cutOf(rn),edge=[...Array.from({length:Math.ceil((uf-uo)/cut-1e-6)},(_,i)=>uo+i*cut),uf];
    if(o.slit){const [a,z]=[o.slit[0]-d0,o.slit[1]-d0];holes.push([...edge.map(u=>[u,a] as const),...edge.slice().reverse().map(u=>[u,z] as const)]);}
    if(o.eye)holes.push(ring(ue,te,W.eye.r,72));
    b.sheet(look,[[0,0],[U,0],[U,T],[0,T]],f,n,{name,ds:cut,dt:Math.abs(lean)>.01?.4:undefined,density:o.density??6,holes});
    // portholes: straight through the wall
    for(const d of o.ports??[]){const L=Math.PI*2*rp;b.sheet(F.plaster,[[0,0],[L,0],[L,W.thick],[0,W.thick]],(q,t)=>{const a=q/L*Math.PI*2,p=f(up+Math.cos(a)*rp,d-d0+Math.sin(a)*rp);return [p[0]-S[0]*t,p[1],p[2]-S[2]*t];},q=>{const a=q/L*Math.PI*2;return [-D[0]*Math.sin(a),-Math.cos(a),-D[2]*Math.sin(a)];},{name:name+' port',ds:L/48,density:12});}
    const out=(u:number,t:number,h:number):V3=>{const p=f(u,t),q=n(u);return [p[0]-q[0]*h,p[1]-q[1]*h,p[2]-q[2]*h];};
    if(o.slit){const [a,z]=[o.slit[0]-d0,o.slit[1]-d0],L=uf-uo;
      for(const [t,g] of [[a,D],[z,neg(D)]] as const)b.sheet(F.mouth,[[0,0],[L,0],[L,W.thick],[0,W.thick]],(q,h)=>out(uo+q,t,h),()=>g,{name:name+' slit',ds:cut,density:8});
      b.sheet(F.mouth,[[0,0],[z-a,0],[z-a,W.thick],[0,W.thick]],(q,h)=>out(uf,a+q,h),()=>[0,1,0],{name:name+' slit foot',density:8});
      const e=norm(sub(f(uo+.01,0),f(uo-.01,0)));b.sheet(F.mouth,[[0,0],[z-a,0],[z-a,W.thick],[0,W.thick]],(q,h)=>out(uo,a+q,h),()=>e,{name:name+' slit top',density:8});}
    if(o.eye){const R_=W.eye.r,L=Math.PI*2*R_,g=(a:number)=>norm(sub(f(ue+Math.cos(a+.02)*R_,te+Math.sin(a+.02)*R_),f(ue+Math.cos(a-.02)*R_,te+Math.sin(a-.02)*R_)));b.sheet(F.plaster,[[0,0],[L,0],[L,W.eye.deep],[0,W.eye.deep]],(q,t)=>{const a=q/R_,p=f(ue+Math.cos(a)*R_,te+Math.sin(a)*R_);return [p[0]-S[0]*t,p[1],p[2]-S[2]*t];},q=>{const a=q/R_,n=norm(cross(g(a),S)),c=f(ue,te),p=f(ue+Math.cos(a)*R_,te+Math.sin(a)*R_),d=n[0]*(c[0]-p[0])+n[1]*(c[1]-p[1])+n[2]*(c[2]-p[2]);return d<0?neg(n):n;},{name:name+' eye',ds:L/72,density:12});}
  };
  const rimOf=(r:number,shift=0,mean=r)=>edgeOf(r,sp,low,cutOf(mean),shift,mean);
  /** The wall between a small arch and a big one. */
  const face=(d:number,r:number,R:number,front:boolean,shift=0,look=F.mouth,mean=R)=>{const i=rimOf(r,shift).reverse();b.sheet(look,[...rimOf(R,0,mean),...i],(w,y)=>at(d,w,y),()=>front?neg(D):D,{name:'ring face',density:8});};
  // ------------------------------------------------------------ the way in slants through the wall with the sign
  const c=SCREEN.near(W.x,W.z).s,foot=Y.shelf-.03;
  {const s=sp-foot,half=Math.PI*W.r,U=s*2+half,deep=N.from,pos=(u:number):P2=>u<s?[-W.r,foot+u]:u>s+half?[W.r,foot+U-u]:[Math.cos(Math.PI*(1-(u-s)/half))*W.r,sp+Math.sin(Math.PI*(1-(u-s)/half))*W.r],f=(u:number,t:number):V3=>{const k=t/deep,[w,y]=pos(u),p=v(SCREEN.at(c+w),y),q=at(deep,w+N.skew,y);return [mix(p[0],q[0],k),y,mix(p[2],q[2],k)];};
    b.sheet(F.mouth,[[0,0],[U,0],[U,deep],[0,deep]],f,(u,t)=>{const e=.02,U0=clampTo(u-e,0,U),U1=clampTo(u+e,0,U),a=sub(f(U1,t),f(U0,t)),z=sub(f(u,deep),f(u,0)),n=norm([a[1]*z[2]-a[2]*z[1],a[2]*z[0]-a[0]*z[2],a[0]*z[1]-a[1]*z[0]]),m=at(deep/2,N.skew/2,sp*.6),p=f(u,t),d=n[0]*(m[0]-p[0])+n[1]*(m[1]-p[1])+n[2]*(m[2]-p[2]);return d<0?neg(n):n;},{name:'mouth',ds:.12,density:14});
    b.level(F.lagoon,[...SCREEN.points(c-W.r-.05,c+W.r+.05,.2),inWalk(deep,W.r+N.skew+.05),inWalk(deep,-W.r+N.skew-.05)],Y.shelf,true,{name:'mouth floor',bucket:'basin',ds:.35,dt:.35,density:10});}
  // ------------------------------------------------------------ the dim pool
  {const {from,to,left,right,top}=N,H=top-low,L=to-from,way=edgeOf(W.r,sp,foot,.12,N.skew).map(p=>[p[0],Math.max(p[1],Y.shelf)] as const),on=rimOf(W.ring,N.on).map(p=>[p[0],Math.max(p[1],low+.005)] as const),o:SheetOptions={density:7};void H;
    b.sheet(F.den,[[left,low],[right,low],[right,top+.03],[left,top+.03]],(w,y)=>at(from,w,y),()=>D,{name:'den front',holes:[way],...o});
    b.sheet(F.den,[[left,low],...on,[right,low],[right,top+.03],[left,top+.03]],(w,y)=>at(to,w,y),()=>neg(D),{name:'den end',...o});
    for(const [w,n] of [[left,S],[right,neg(S)]] as const)b.sheet(F.den,[[0,low],[L,low],[L,top+.03],[0,top+.03]],(q,y)=>at(from+q,w,y),()=>n,{name:'den side',ds:2,...o});
    b.sheet(F.den,[[left,from],[right,from],[right,to],[left,to]],(w,d)=>at(d,w,top),()=>[0,-1,0],{name:'den ceiling',holes:[[[Q.w0,Q.d0],[Q.w1,Q.d0],[Q.w1,Q.d1],[Q.w0,Q.d1]]],ds:2,dt:2,...o});
    for(const [d,n] of [[Q.d0,D],[Q.d1,neg(D)]] as const)b.sheet(F.plaster,[[Q.w0,top],[Q.w1,top],[Q.w1,Q.y],[Q.w0,Q.y]],(w,y)=>at(d,w,y),()=>n,{name:'light box',density:8});
    for(const [w,n] of [[Q.w0,S],[Q.w1,neg(S)]] as const)b.sheet(F.plaster,[[Q.d0,top],[Q.d1,top],[Q.d1,Q.y],[Q.d0,Q.y]],(d,y)=>at(d,w,y),()=>n,{name:'light box',density:8});
    // one step, then the floor
    const y=(Y.shelf+W.floor)/2,w0=N.skew-W.r-.05,w1=N.skew+W.r+.05,d1=from+.5;b.sheet(F.lagoon,[[w0,from],[w1,from],[w1,d1],[w0,d1]],(w,d)=>at(d,w,y),()=>[0,1,0],{name:'den step',bucket:'basin',density:10});b.sheet(F.lagoon,[[w0,low],[w1,low],[w1,y],[w0,y]],(w,h)=>at(d1,w,h),()=>D,{name:'den riser',bucket:'basin',density:10});for(const [w,n] of [[w0,neg(S)],[w1,S]] as const)b.sheet(F.lagoon,[[from,low],[d1,low],[d1,y],[from,y]],(d,h)=>at(d,w,h),()=>n,{name:'den step end',bucket:'basin',density:10});
    b.sheet(F.jade,[[left-.05,from-.02],[right+.05,from-.02],[right+.05,to+.25],[left-.05,to+.25]],(w,d)=>at(d,w,W.floor),()=>[0,1,0],{name:'den floor',bucket:'basin',ds:.5,dt:.5,density:7});
    vault(W.ring,W.ring,to,B.from,F.mouth,'ring',{shift:N.on,density:8});}
  // ------------------------------------------------------------ the bay, open to the sky at its beginning, and its narrowing
  face(B.from,W.ring,B.wide,false,N.on);
  vault(B.wide,B.wide,B.from,B.flare,F.grotto,'bay',{slit:W.slits[0],ports:ports(B.from,B.flare)});
  vault(B.wide,B.neck,B.flare,B.to,F.cheek,'flare',{eye:true,density:10});
  face(B.to,W.ring,B.neck,true,0,F.mouth,B.wide);
  b.sheet(F.jade,[[-B.wide-.05,N.to+.25],[B.wide+.05,N.to+.25],[B.wide+.05,B.to+.2],[-B.wide-.05,B.to+.2]],(w,d)=>at(d,w,W.floor),()=>[0,1,0],{name:'bay floor',bucket:'basin',ds:.6,dt:.6,density:6});
  // ------------------------------------------------------------ ring after ring
  W.rings.forEach((d,k)=>{if(k)face(d,W.ring,W.wide,true);vault(W.ring,W.ring,d,d+W.thick,F.mouth,'ring',{density:8});if(k===W.rings.length-1)return;face(d+W.thick,W.ring,W.wide,false);const a=d+W.thick,z=W.rings[k+1];vault(W.wide,W.wide,a,z,F.grotto,'walk',{ports:ports(a,z),slit:W.slits.find(q=>q[0]>a&&q[1]<z)});});
  b.sheet(F.jade,[[-W.wide-.05,B.to+.2],[W.wide+.05,B.to+.2],[W.wide+.05,WALK_END+.6],[-W.wide-.05,WALK_END+.6]],(w,d)=>at(d,w,W.floor),()=>[0,1,0],{name:'walk floor',bucket:'basin',ds:.6,dt:.6,density:6});
  // ------------------------------------------------------------ at the end a round room with a hole in the sky
  const R=W.rotunda,[cx,cz]=inWalk(HUB_D,0),wall=new Line(circle(cx,cz,R,96),{closed:true}),door=wall.near(...inWalk(WALK_END+.4,0)).s,L=wall.length,gap=Math.asin(W.ring/R)*R,H=3.9;
  const cut=arch(gap,sp,low,26).map(p=>[p[0]+L/2,p[1]] as const),on=(s:number)=>((s-L/2+door)%L+L)%L;
  b.sheet(F.lantern,[[0,low],...cut,[L,low],[L,H+.05],[0,H+.05]],(s,y)=>v(wall.at(on(s)),y),s=>{const r=wall.right(on(s));return [-r[0],0,r[1]];},{name:'rotunda',ds:.2,density:8});
  const q=1.05,dome=(t:number):P2=>{const a=t*Math.acos((q-.006)/R);return [R*Math.cos(a),H+Math.sin(a)*R*.62];};
  b.sheet(F.lacquer,[[0,0],[L,0],[L,3],[0,3]],(s,t)=>{const a=s/L*Math.PI*2,[r,y]=dome(t/3);return [cx+Math.cos(a)*r,y,-(cz+Math.sin(a)*r)];},(s,t)=>{const a=s/L*Math.PI*2,p=dome(Math.max(0,t/3-.01)),e=dome(Math.min(1,t/3+.01)),l=Math.hypot(e[0]-p[0],e[1]-p[1])||1,nr=-(e[1]-p[1])/l,ny=(e[0]-p[0])/l;return [Math.cos(a)*nr,ny,-Math.sin(a)*nr];},{name:'dome',ds:.22,dt:.25,density:6});
  const lip=new Line(circle(cx,cz,q,48),{closed:true}),h=dome(1)[1];b.wall(F.plaster,lip,{name:'oculus',y0:h-.01,y1:h+.35,facing:-1,density:10});
  b.level(F.shelf,circle(cx,cz,R+.02,72),W.floor-.002,true,{name:'rotunda floor',bucket:'basin',ds:.5,dt:.5,density:8});
}
const clampTo=(x:number,a:number,b:number)=>x<a?a:x>b?b:x;
/** Low window behind the wall with the sign, as (along the sea wall, height). */
export const NOOK:P2[]=[[-3.55,.62],[-1.75,.62],[-1.75,1.72],[-3.55,1.72]];
/** Tall windows in the right wall. */
export const ARCHES:readonly {x:number;z:number;r:number;spring:number;foot:number}[]=[{x:10.75,z:16.6,r:.8,spring:3.1,foot:.42},{x:11.42,z:13.55,r:.95,spring:3.3,foot:.42},{x:11.7,z:10.15,r:.95,spring:3.3,foot:.42},{x:11.42,z:5.1,r:.95,spring:2.9,foot:.42},{x:10.4,z:1.05,r:.95,spring:2.9,foot:.42}];
export type {Mesher};
