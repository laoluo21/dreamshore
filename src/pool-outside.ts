import * as THREE from 'three';
import {Mesher,finish,mix,random,type P2,type V3} from './pool-kit.ts';
import {FACADE,HUB_D,WALK,WALK_END,Y,facade,inWalk,throughWall,vaultAt} from './pool-plan.ts';
import {coco} from './pool-palms.ts';
import {farPalm,tallPalm,windowPalm} from './pool-foliage.ts';
import type {Piece} from './pool-things.ts';

/** 天光泳池 · the lagoon it stands in: sand banks, palms, nothing else as far as the horizon. */
const SAND=finish('sand',0xf4ead2,{gloss:0});
/** fine: how many leaflets the palms of the picture have; rest: the share of that for all the others. */
export function buildOutside(o:{fine?:number;rest?:number}={}):Piece[]{
  const m=new Mesher(),fine=o.fine??1,rest=fine*(o.rest??1);
  const bank=(x:number,z:number,rx:number,rz:number,h:number,turn:number,seed:number)=>{const r=random(seed),p1=r()*6,p2=r()*6,c=Math.cos(turn),s=Math.sin(turn);m.sheet((u,v)=>{const a=u*Math.PI*2,q=v*(1+.13*Math.sin(a*2+p1)+.08*Math.sin(a*3+p2)),X=Math.cos(a)*q*rx,Z=Math.sin(a)*q*rz,y=h*Math.pow(Math.max(0,1-v*v),1.15)*(1+.12*Math.sin(X*1.3+p1)*Math.sin(Z*1.7+p2))-.16*Math.pow(v,6);return [x+X*c-Z*s,y,-(z+X*s+Z*c)];},56,16,SAND,{flip:true});};
  const ground=(x:number,z:number,y:number,opt:Parameters<typeof coco>[4])=>coco(m,x,y,-z,opt);
  // ------------------------------------------------------------ the three palms of the picture
  m.named('picture',()=>{
    tallPalm(m,fine);farPalm(m,fine);windowPalm(m,fine);
  });
  // ------------------------------------------------------------ a grove on the sand to the right: it lends its shadow to the deck
  m.named('grove',()=>{
    bank(18.8,9.2,6.4,9.5,.62,.1,21);bank(21,22.6,5.2,3.8,.4,.4,22);
    const r=random(44);for(const [x,z,h,lx,lz,c,nf] of ([[14.6,8.9,24.1,-3.85,.12,3.4,13],[18.6,7.3,20.8,-.9,-.2,3.2],[16.7,6.4,22.4,-2.6,.6,3.3],[17.9,12.6,19.6,-2.2,.9,3.2],[21.2,8.4,12.2,1.4,.5,3.1],[19.3,3.4,9.8,.8,1.6,3.0],[22.6,13.4,8.4,1.1,-.8,2.9],[20.8,23.2,7.6,-.9,.7,2.8],[16.0,15.4,6.2,-.5,-1.3,2.7],[20.4,24.4,24.6,-2.0,-1.0,3.5],[22.8,22.0,22.8,-2.4,-.8,3.4],[19.2,20.4,20.0,-1.6,1.6,3.2]] as readonly (readonly [number,number,number,number,number,number,number?])[]))ground(x,z,.45,{height:h,lean:[lx,0,lz],crown:c,seed:60+Math.floor(r()*900),fronds:nf??18,fine:rest*(h>18?.8:.6),turn:r()*6});
  });
  // ------------------------------------------------------------ further off, on both sides of the walk of arches
  m.named('far',()=>{
    const r=random(91);for(const [x,z,rx,rz,n] of [[-34,42,9,5,3],[36,80,8,5,3],[-52,74,12,6,4],[38,64,10,6,4],[-24,14,6,8,3],[-9,104,10,5,3],[44,24,9,7,3],[62,-8,12,9,3],[-40,-14,11,8,3],[8,-44,12,7,3]] as const){bank(x,z,rx,rz,.7,r()*2,Math.floor(r()*999));for(let i=0;i<n;i++){const a=r()*6.28,q=.55*Math.sqrt(r());ground(x+Math.cos(a)*q*rx,z+Math.sin(a)*q*rz,.45,{height:mix(5,13,r()),lean:[(r()-.5)*4,0,(r()-.5)*3],crown:mix(2.6,3.3,r()),seed:Math.floor(r()*9999),fronds:13,fine:rest*.2,turn:r()*6});}}
  });
  // ------------------------------------------------------------ the outside of the building, for whoever goes out: a skin, a landing with steps into the lagoon
  m.named('skin',()=>{
    const W=finish('paint',0xf4f7f8,{gloss:.3}),STONE=finish('stone',0xf1f4f4,{gloss:.3});
    // the walk of arches from outside
    const T=WALK.thick,sp=WALK.spring,low=-.7,B=WALK.bay,den=WALK.den,at=(d:number,w:number,y:number):V3=>{const p=inWalk(d,w);return [p[0],y,-p[1]];},outer=(d:number)=>vaultAt(d)+T,turn=(a:number,d:number):V3=>at(d,Math.cos(a)*outer(d),sp+Math.sin(a)*outer(d));
    const cuts=[B.from-.2,...WALK.slits.flat(),B.flare,B.to-.01,B.to+.01,WALK_END+.6].sort((a,b)=>a-b);
    for(let k=0;k<cuts.length-1;k++){const d0=cuts[k],d1=cuts[k+1];if(d1-d0<.05)continue;const e=.004,a=d0+(k?e:0),z=d1-e,open=WALK.slits.some(q=>a>q[0]-.01&&z<q[1]+.01),nv=d0===B.flare?8:1;
      const lift=WALK.ports.some(d=>d>a&&d<z)?.75:0;m.sheet((u,v)=>{const d=mix(a,z,v);return turn(mix(Math.PI-Math.asin(lift/outer(d)),open?WALK.over:0,u),d);},24,nv,W,{flip:false});if(!open)m.sheet((u,v)=>{const d=mix(a,z,v);return at(d,outer(d),mix(sp,low,u));},1,nv,W,{flip:false});
      // the left side with its portholes: a fan of quads round every one
      const holes=WALK.ports.filter(d=>d>a&&d<z),ends=[a,...holes.slice(1).map((d,i)=>(d+holes[i])/2),z],r=WALK.port,py=WALK.portY;if(!holes.length){m.sheet((u,v)=>{const d=mix(a,z,v);return at(d,-outer(d),mix(low,sp,u));},1,nv,W,{flip:false});continue;}
      holes.forEach((c,i)=>{const l=ends[i],h=ends[i+1],edge=(q:number):P2=>{const x=Math.cos(q),y=Math.sin(q),tx=x>1e-6?(h-c)/x:x<-1e-6?(l-c)/x:1e9,ty=y>1e-6?(sp+.75-py)/y:y<-1e-6?(low-py)/y:1e9,t=Math.min(tx,ty);return [c+x*t,py+y*t];},R=(d:number,y:number):V3=>{const o=outer(d);return at(d,y<=sp?-o:-Math.sqrt(Math.max(0,o*o-(y-sp)**2)),y);};
        const as=[...Array.from({length:40},(_,j)=>j/40*Math.PI*2-Math.PI),...[[h,sp+.75],[l,sp+.75],[l,low],[h,low]].map(q=>Math.atan2(q[1]-py,q[0]-c))].sort((x,y)=>x-y);
        for(let j=0;j<as.length;j++){const q=as[j],w=as[(j+1)%as.length]+(j===as.length-1?Math.PI*2:0),e0=edge(q),e1=edge(w);m.quad(R(c+Math.cos(q)*r,py+Math.sin(q)*r),R(c+Math.cos(w)*r,py+Math.sin(w)*r),R(e1[0],e1[1]),R(e0[0],e0[1]),W);}});}
    // the house of the dim pool
    const l=den.left-.35,h=den.right+.35,t=den.top+.45,d1=B.from-.04,dl=throughWall(l)[0]-.3,dh=throughWall(h)[0]-.3;m.quad(at(dl,l,low),at(dl,l,t),at(d1,l,t),at(d1,l,low),W);m.quad(at(dh,h,low),at(d1,h,low),at(d1,h,t),at(dh,h,t),W);m.quad(at(dl,l,t),at(dh,h,t),at(d1,h,t),at(d1,l,t),W);
    m.quad(at(d1,l,low),at(d1,l,t),at(d1,-B.wide-T+.3,t),at(d1,-B.wide-T+.3,low),W);
    const [cx,cz]=inWalk(HUB_D,0);{const o=Math.asin(1.95/3.75),h=Math.atan2(-WALK.dir[1],-WALK.dir[0]);m.sheet((u,v)=>{const t=h-o-u*(Math.PI*2-2*o);return [cx+Math.cos(t)*3.75,mix(low,3.95,v),-(cz+Math.sin(t)*3.75)];},64,1,W,{flip:false});}
    m.lathe(cx,0,-cz,[[3.75,3.95],[3.6,4.25],[3.1,4.95],[2.4,5.5],[1.6,5.85],[1.3,5.93],[1.3,6.05],[1.06,6.05]],W,72);
    // the landing outside the door
    const mid=(FACADE.door.a0+FACADE.door.a1)/2,pad=(a:number,y:number,d:number):V3=>{const p=facade(a,d);return [p[0],y,-p[1]];},ring:P2[]=[];const N=40,RR=2.9;for(let i=0;i<=N;i++){const t=Math.PI*i/N;ring.push([mid-.0+Math.cos(t)*RR,-.35-Math.sin(t)*RR*1.05]);}
    for(let k=0;k<4;k++){const g=k*.34,y=Y.deck-k*.17,P=(q:P2,grow:number,h:number)=>{const dx=q[0]-mid,dy=q[1]+.35,l=Math.hypot(dx,dy)||1;return pad(mid+dx*(1+grow/l),h,-.35+dy*(1+grow/l));};
      const b=m.open((N+2),N*3),c=m.put(b,...pad(mid,y,-.35),0,1,0,0,0,STONE);for(const q of ring){const p=P(q,g,y);m.put(b,p[0],p[1],p[2],0,1,0,p[0],p[2],STONE);}for(let i=0;i<N;i++){b.idx[b.ni++]=c;b.idx[b.ni++]=c+1+i;b.idx[b.ni++]=c+2+i;}
      for(let i=0;i<N;i++){const a=P(ring[i],g,y),e=P(ring[i+1],g,y),a1=P(ring[i],g,y-(k===3?.9:.17)),e1=P(ring[i+1],g,y-(k===3?.9:.17));m.quad(a1,e1,e,a,STONE);}}
  });
  return m.build();
}
/** A sheet of water: the lagoon reaches the horizon, finer near the house. */
export function lagoonGeometry(){
  const seg=96,rings=[0,30,60,100,160,260,420,700,1200,2000,3200],p:number[]=[],x:number[]=[];for(const r of rings)for(let i=0;i<=seg;i++){const a=i/seg*Math.PI*2;p.push(Math.cos(a)*r,-.006,-20+Math.sin(a)*r);}
  for(let j=0;j<rings.length-1;j++)for(let i=0;i<seg;i++){const a=j*(seg+1)+i,b=a+seg+1;x.push(a,b+1,b,a,a+1,b+1);}const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(new Float32Array(p),3));g.setIndex(x);return g;
}
