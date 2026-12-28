import * as THREE from 'three';
import {SURFACES,type SurfaceName} from './cable-surfaces.ts';
import {SIGNS,SIGN_ATLAS} from './cable-signs.ts';

/**
 * 微光索道 · the workshop. What exists once is poured into long buffers, one per place, stretch of
 * canyon and kind of surface. What exists a thousand times — a caged balcony, a window, an air
 * conditioner — is made once and then stamped: 56 bytes a piece, each with its own colour, its own
 * light and its own disorder.
 */
export type V3=readonly [number,number,number];
export type Bucket='solid'|'trim'|'sign'|'pane'|'cloth'|'leaf';
export interface Paint{l:number;c:number;r:number;s:number;e:number;g:number;k:number;turn:boolean}
/** Colours a stamp may replace with its own. */
export const OWN=0xff00ff,OWN2=0xfe01fe;
/** surface, sRGB colour, then roughness, shine (0 matt … 1 metal), glow, grime, texture scale */
export function paint(surface:SurfaceName,c=0xffffff,o:{r?:number;s?:number;e?:number;g?:number;k?:number;turn?:boolean}={}):Paint{
  const [l,size]=SURFACES[surface];return {l,c,r:o.r??.75,s:o.s??0,e:o.e??0,g:o.g??.45,k:(o.k??1)/size,turn:o.turn??false};
}
export const shade=(hex:number,k:number)=>{const f=(v:number)=>Math.max(0,Math.min(255,Math.round(v*k)));return f(hex>>16)<<16|f(hex>>8&255)<<8|f(hex&255);};
export const blend=(a:number,b:number,t:number)=>{const f=(s:number)=>Math.round((a>>s&255)*(1-t)+(b>>s&255)*t);return f(16)<<16|f(8)<<8|f(0);};
export interface Dice{():number;pick<T>(list:readonly T[]):T;in(a:number,b:number):number;chance(p:number):boolean;int(n:number):number}
export function random(seed:number):Dice{let s=(seed*2654435761)>>>0||1;const f=(()=>{s^=s<<13;s>>>=0;s^=s>>>17;s^=s<<5;s>>>=0;return s/4294967296;}) as Dice;f.pick=l=>l[Math.floor(f()*l.length)];f.in=(a,b)=>a+(b-a)*f();f.chance=p=>f()<p;f.int=n=>Math.floor(f()*n);for(let i=0;i<4;i++)f();return f;}

/** Window glass. Panes are drawn by the shader: columns, rows, metres. */
export const GLASS=240,LAMP=241,HOUSE=243;
/** A stretch of tower wall, drawn by the shader: 0 wall, 1 closed-in balcony, 2 its side, 3 a room of angle iron, 4 wall with windows. `lit`: which lamp of the evening. */
export const facade=(kind:number,w:number,h:number,c=0xffffff,lit=0):Paint=>({l:HOUSE,c,r:kind/255,s:Math.min(1,w/8),e:Math.min(1,h/8),g:lit/255,k:1,turn:false});
export interface Lit{c:number;e:number}
export const DARK:Lit={c:0,e:0};

class Buffer_{
  n=0;ni=0;
  pos=new Float32Array(3*512);uv=new Float32Array(2*512);nrm=new Int8Array(4*512);tint=new Uint8Array(4*512);mat=new Uint8Array(4*512);idx=new Uint32Array(3*512);
  room(v:number,i:number){
    if((this.n+v)*3>this.pos.length){const cap=Math.max((this.n+v),this.pos.length/3*2);const g=<T extends Float32Array|Int8Array|Uint8Array>(a:T,k:number)=>{const b=new (a.constructor as new(n:number)=>T)(cap*k);b.set(a as never);return b;};this.pos=g(this.pos,3);this.uv=g(this.uv,2);this.nrm=g(this.nrm,4);this.tint=g(this.tint,4);this.mat=g(this.mat,4);}
    if(this.ni+i>this.idx.length){const b=new Uint32Array(Math.max(this.ni+i,this.idx.length*2));b.set(this.idx);this.idx=b;}
  }
}
/** Something nobody walks through: an upright box, turned by `a`. */
export interface Solid{x:number;z:number;a:number;hx:number;hz:number;y0:number;y1:number}
interface Stamp{m:number[];tint:number;grime:number;lit:Lit;seed:number}
export interface PackedMesh{zone:string;chunk:number;bucket:Bucket;geometry:THREE.BufferGeometry;stamps:number;name?:string}
export interface StampOptions{c?:number;g?:number;lit?:Lit;seed?:number;sx?:number;sy?:number;sz?:number;ry?:number;rx?:number;rz?:number}

export class Mesher{
  zone='town';bucket:Bucket='solid';sway=0;
  /** Length of a stretch along z; places seen as one thing use one chunk. */
  stretch=0;
  readonly solids:Solid[]=[];
  private readonly buffers=new Map<string,Buffer_>();
  private readonly modules=new Map<string,Map<Bucket,Buffer_>>();
  private readonly stamps=new Map<string,Stamp[]>();
  private making:Map<Bucket,Buffer_>|undefined;
  private m=[1,0,0,0, 0,1,0,0, 0,0,1,0];
  private readonly stack:number[][]=[];
  // ------------------------------------------------------------ where we are
  /** Axes are given as columns: u to the right, v up, w towards the viewer. */
  frame(o:V3,u:V3,w:V3,fn:()=>void){const v:V3=[w[1]*u[2]-w[2]*u[1],w[2]*u[0]-w[0]*u[2],w[0]*u[1]-w[1]*u[0]];this.into([u[0],v[0],w[0],o[0],u[1],v[1],w[1],o[1],u[2],v[2],w[2],o[2]],fn);}
  at(x:number,y:number,z:number,ry:number,fn:()=>void,scale=1){const c=Math.cos(ry)*scale,s=Math.sin(ry)*scale;this.into([c,0,s,x, 0,scale,0,y, -s,0,c,z],fn);}
  tilt(x:number,y:number,z:number,rx:number,rz:number,fn:()=>void){const a=Math.cos(rx),b=Math.sin(rx),c=Math.cos(rz),s=Math.sin(rz);this.into([c,-s,0,x, a*s,a*c,-b,y, b*s,b*c,a,z],fn);}
  stretchBy(sx:number,sy:number,sz:number,fn:()=>void){this.into([sx,0,0,0, 0,sy,0,0, 0,0,sz,0],fn);}
  private mul(t:number[]){const m=this.m,r=new Array<number>(12);for(let i=0;i<3;i++){const a=m[i*4],b=m[i*4+1],c=m[i*4+2];r[i*4]=a*t[0]+b*t[4]+c*t[8];r[i*4+1]=a*t[1]+b*t[5]+c*t[9];r[i*4+2]=a*t[2]+b*t[6]+c*t[10];r[i*4+3]=a*t[3]+b*t[7]+c*t[11]+m[i*4+3];}return r;}
  private into(t:number[],fn:()=>void){const r=this.mul(t);this.stack.push(this.m);this.m=r;fn();this.m=this.stack.pop()!;}
  world(x:number,y:number,z:number):[number,number,number]{const m=this.m;return [m[0]*x+m[1]*y+m[2]*z+m[3],m[4]*x+m[5]*y+m[6]*z+m[7],m[8]*x+m[9]*y+m[10]*z+m[11]];}
  in<T>(bucket:Bucket,fn:()=>T):T{const b=this.bucket;this.bucket=bucket;const r=fn();this.bucket=b;return r;}
  place(zone:string,stretch:number,fn:()=>void){const z=this.zone,s=this.stretch;this.zone=zone;this.stretch=stretch;fn();this.zone=z;this.stretch=s;}
  swaying(k:number,fn:()=>void){const s=this.sway;this.sway=k;fn();this.sway=s;}
  /** Something the player cannot walk through, in local coordinates. */
  block(x0:number,z0:number,x1:number,z1:number,y0=0,y1=2.2){const c=this.world((x0+x1)/2,y0,(z0+z1)/2),h=this.world((x0+x1)/2,y1,(z0+z1)/2)[1],m=this.m;this.solids.push({x:c[0],z:c[2],a:Math.atan2(-m[8],m[0]),hx:Math.abs(x1-x0)/2,hz:Math.abs(z1-z0)/2,y0:c[1],y1:h});}
  // ------------------------------------------------------------ made once, used often
  /** Make a piece in its own space: x along the wall, y up, z out of it. */
  define(name:string,fn:()=>void){if(this.modules.has(name))return;const keep=[this.m,this.making,this.bucket,this.sway] as const,own=new Map<Bucket,Buffer_>();this.modules.set(name,own);this.m=[1,0,0,0, 0,1,0,0, 0,0,1,0];this.making=own;this.bucket='solid';this.sway=0;fn();[this.m,this.making,this.bucket,this.sway]=keep;}
  has(name:string){return this.modules.has(name);}
  stamp(name:string,x:number,y:number,z:number,o:StampOptions={}){
    if(!this.modules.has(name))throw new Error('no such piece: '+name);const ry=o.ry??0,sx=o.sx??1,sy=o.sy??1,sz=o.sz??1,c=Math.cos(ry),s=Math.sin(ry);let t=[c*sx,0,s*sz,x, 0,sy,0,y, -s*sx,0,c*sz,z];
    if(o.rx||o.rz){const a=Math.cos(o.rx??0),b=Math.sin(o.rx??0),d=Math.cos(o.rz??0),e=Math.sin(o.rz??0),q=[d,-e,0,0, a*e,a*d,-b,0, b*e,b*d,a,0],r=new Array<number>(12);for(let i=0;i<3;i++){for(let j=0;j<3;j++)r[i*4+j]=t[i*4]*q[j]+t[i*4+1]*q[4+j]+t[i*4+2]*q[8+j];r[i*4+3]=t[i*4+3];}t=r;}
    const m=this.mul(t),key=this.zone+'|'+this.stretchOf(m[11])+'|'+name;let l=this.stamps.get(key);if(!l)this.stamps.set(key,l=[]);
    l.push({m,tint:o.c??0xffffff,grime:o.g??.5,lit:o.lit??DARK,seed:o.seed??((l.length*7919+Math.round(m[3]*131+m[7]*37+m[11]*71))&255)});
  }
  // ------------------------------------------------------------ the buffers
  private stretchOf(z:number){return this.stretch?Math.floor((z+200)/this.stretch):0;}
  private open(z:number){
    if(this.making){let b=this.making.get(this.bucket);if(!b)this.making.set(this.bucket,b=new Buffer_());return b;}
    const key=this.zone+'|'+this.stretchOf(z)+'|'+this.bucket;let b=this.buffers.get(key);if(!b)this.buffers.set(key,b=new Buffer_());return b;
  }
  private put(b:Buffer_,x:number,y:number,z:number,nx:number,ny:number,nz:number,u:number,v:number,p:Paint,grime:number,sway:number){
    const m=this.m,i=b.n++;const i3=i*3,i4=i*4;
    b.pos[i3]=m[0]*x+m[1]*y+m[2]*z+m[3];b.pos[i3+1]=m[4]*x+m[5]*y+m[6]*z+m[7];b.pos[i3+2]=m[8]*x+m[9]*y+m[10]*z+m[11];
    let a=m[0]*nx+m[1]*ny+m[2]*nz,c=m[4]*nx+m[5]*ny+m[6]*nz,d=m[8]*nx+m[9]*ny+m[10]*nz;const l=127/(Math.hypot(a,c,d)||1);
    b.nrm[i4]=Math.round(a*l);b.nrm[i4+1]=Math.round(c*l);b.nrm[i4+2]=Math.round(d*l);b.nrm[i4+3]=Math.round(Math.max(-1,Math.min(1,sway))*127);
    b.uv[i*2]=u;b.uv[i*2+1]=v;b.tint[i4]=p.c>>16;b.tint[i4+1]=p.c>>8&255;b.tint[i4+2]=p.c&255;b.tint[i4+3]=Math.round(Math.max(0,Math.min(1,grime))*255);
    b.mat[i4]=p.l;b.mat[i4+1]=Math.round(p.r*255);b.mat[i4+2]=Math.round(p.s*255);b.mat[i4+3]=Math.round(Math.min(1,p.e)*255);return i;
  }
  /** Counter-clockwise seen from the front. uv: explicit, or box-projected in metres. */
  quad(a:V3,b:V3,c:V3,d:V3,p:Paint,o:{uv?:readonly number[];g?:readonly [number,number,number,number];n?:V3;sway?:readonly [number,number,number,number];off?:readonly [number,number]}={}){
    const mid=this.m[8]*(a[0]+c[0])*.5+this.m[9]*(a[1]+c[1])*.5+this.m[10]*(a[2]+c[2])*.5+this.m[11],q=this.open(mid);q.room(4,6);
    let nx:number,ny:number,nz:number;if(o.n)[nx,ny,nz]=o.n;else{const e=c[0]-a[0],f=c[1]-a[1],g=c[2]-a[2],h=d[0]-b[0],i=d[1]-b[1],j=d[2]-b[2];nx=f*j-g*i;ny=g*h-e*j;nz=e*i-f*h;const l=Math.hypot(nx,ny,nz)||1;nx/=l;ny/=l;nz/=l;}
    const ax=Math.abs(nx),ay=Math.abs(ny),az=Math.abs(nz),mode=az>=ax&&az>=ay?0:ax>=ay?1:2,pts=[a,b,c,d],first=q.n;
    for(let i=0;i<4;i++){const v=pts[i];let s:number,t:number;if(o.uv){s=o.uv[i*2];t=o.uv[i*2+1];}else{s=mode===1?-v[2]*Math.sign(nx||1):v[0]*(mode===0?Math.sign(nz||1):1);t=mode===2?-v[2]:v[1];if(o.off){s+=o.off[0];t+=o.off[1];}if(p.turn){const w=s;s=t;t=w;}s*=p.k;t*=p.k;}
      this.put(q,v[0],v[1],v[2],nx,ny,nz,s,t,p,o.g?o.g[i]:p.g,o.sway?o.sway[i]:this.sway);}
    /* both halves end on the same corner: whatever is flat in the shader is then one value per quad */const x=q.idx;x[q.ni++]=first+1;x[q.ni++]=first+2;x[q.ni++]=first;x[q.ni++]=first+2;x[q.ni++]=first+3;x[q.ni++]=first;
  }
  tri(a:V3,b:V3,c:V3,p:Paint,w?:readonly [number,number,number]){let k=0;const z=this.m[8]*a[0]+this.m[9]*a[1]+this.m[10]*a[2]+this.m[11],q=this.open(z);q.room(3,3);const n=norm(cross(sub(b,a),sub(c,a))),ax=Math.abs(n[0]),ay=Math.abs(n[1]),az=Math.abs(n[2]),mode=az>=ax&&az>=ay?0:ax>=ay?1:2,f=q.n;for(const v of [a,b,c])this.put(q,v[0],v[1],v[2],n[0],n[1],n[2],(mode===1?-v[2]:v[0])*p.k,(mode===2?-v[2]:v[1])*p.k,p,p.g,w?w[k++]:this.sway);q.idx[q.ni++]=f;q.idx[q.ni++]=f+1;q.idx[q.ni++]=f+2;}
  /** Wall panel facing +w at depth w. */
  panel(u0:number,v0:number,u1:number,v1:number,w:number,p:Paint,g?:readonly [number,number]){this.quad([u0,v0,w],[u1,v0,w],[u1,v1,w],[u0,v1,w],p,g?{g:[g[0],g[0],g[1],g[1]]}:{});}
  floor(x0:number,z0:number,x1:number,z1:number,y:number,p:Paint){this.quad([x0,y,z1],[x1,y,z1],[x1,y,z0],[x0,y,z0],p);}
  ceiling(x0:number,z0:number,x1:number,z1:number,y:number,p:Paint){this.quad([x0,y,z0],[x1,y,z0],[x1,y,z1],[x0,y,z1],p);}
  /** A flat outline (counter-clockwise from the front) at depth w. */
  shape(points:readonly (readonly [number,number])[],w:number,p:Paint){for(let i=1;i<points.length-1;i+=2){const a=points[0],b=points[i],c=points[i+1],d=points[i+2];if(d)this.quad([a[0],a[1],w],[b[0],b[1],w],[c[0],c[1],w],[d[0],d[1],w],p,{n:[0,0,1]});else this.tri([a[0],a[1],w],[b[0],b[1],w],[c[0],c[1],w],p);}}
  /** Window glass facing +w: the shader draws cols × rows of panes, and whatever goes on behind them. */
  glass(u0:number,v0:number,u1:number,v1:number,w:number,cols=2,rows=2,lit?:Lit,o:{frame?:number;n?:V3}={}){
    const p:Paint={l:GLASS,c:lit?lit.c:OWN,r:(Math.min(15,cols)*16+Math.min(15,rows))/255,s:Math.min(1,Math.abs(u1-u0)/8),e:Math.min(1,Math.abs(v1-v0)/8),g:lit?lit.e:0,k:1,turn:false};
    this.quad([u0,v0,w],[u1,v0,w],[u1,v1,w],[u0,v1,w],p,{uv:[0,0,1,0,1,1,0,1],...(o.n?{n:o.n}:{})});
  }
  glassQuad(a:V3,b:V3,c:V3,d:V3,cols=2,rows=2,lit?:Lit){const p:Paint={l:GLASS,c:lit?lit.c:OWN,r:(Math.min(15,cols)*16+Math.min(15,rows))/255,s:Math.min(1,len(sub(b,a))/8),e:Math.min(1,len(sub(d,a))/8),g:lit?lit.e:0,k:1,turn:false};this.quad(a,b,c,d,p,{uv:[0,0,1,0,1,1,0,1]});}
  /** faces: any of l r b t k f (left, right, bottom, top, back, front). */
  box(x0:number,y0:number,z0:number,x1:number,y1:number,z1:number,p:Paint,faces='lrbtkf',g?:readonly [number,number]){
    const G=g?[g[0],g[0],g[1],g[1]] as const:undefined,o=G?{g:G}:{};
    if(faces.includes('f'))this.quad([x0,y0,z1],[x1,y0,z1],[x1,y1,z1],[x0,y1,z1],p,o);
    if(faces.includes('k'))this.quad([x1,y0,z0],[x0,y0,z0],[x0,y1,z0],[x1,y1,z0],p,o);
    if(faces.includes('l'))this.quad([x0,y0,z0],[x0,y0,z1],[x0,y1,z1],[x0,y1,z0],p,o);
    if(faces.includes('r'))this.quad([x1,y0,z1],[x1,y0,z0],[x1,y1,z0],[x1,y1,z1],p,o);
    if(faces.includes('t'))this.quad([x0,y1,z1],[x1,y1,z1],[x1,y1,z0],[x0,y1,z0],p);
    if(faces.includes('b'))this.quad([x0,y0,z0],[x1,y0,z0],[x1,y0,z1],[x0,y0,z1],p);
  }
  /** Box with a catching edge: the difference between a model and a thing. `worn`: how much paler the edge is, or (above 8) its colour. */
  slab(x0:number,y0:number,z0:number,x1:number,y1:number,z1:number,p:Paint,e=.015,worn=1.22,faces='lrbtkf'){
    e=Math.min(e,(x1-x0)*.45,(y1-y0)*.45,(z1-z0)*.45);const X=[x0,x0+e,x1-e,x1],Y=[y0,y0+e,y1-e,y1],Z=[z0,z0+e,z1-e,z1],q:Paint=p.c===OWN||p.c===OWN2?p:{...p,c:worn>8?worn:shade(p.c,worn),g:p.g*.4},f=faces;
    if(f.includes('f'))this.quad([X[1],Y[1],Z[3]],[X[2],Y[1],Z[3]],[X[2],Y[2],Z[3]],[X[1],Y[2],Z[3]],p);if(f.includes('k'))this.quad([X[2],Y[1],Z[0]],[X[1],Y[1],Z[0]],[X[1],Y[2],Z[0]],[X[2],Y[2],Z[0]],p);
    if(f.includes('l'))this.quad([X[0],Y[1],Z[1]],[X[0],Y[1],Z[2]],[X[0],Y[2],Z[2]],[X[0],Y[2],Z[1]],p);if(f.includes('r'))this.quad([X[3],Y[1],Z[2]],[X[3],Y[1],Z[1]],[X[3],Y[2],Z[1]],[X[3],Y[2],Z[2]],p);
    if(f.includes('t'))this.quad([X[1],Y[3],Z[2]],[X[2],Y[3],Z[2]],[X[2],Y[3],Z[1]],[X[1],Y[3],Z[1]],p);if(f.includes('b'))this.quad([X[1],Y[0],Z[1]],[X[2],Y[0],Z[1]],[X[2],Y[0],Z[2]],[X[1],Y[0],Z[2]],p);
    const both=(a:string,b:string)=>f.includes(a)&&f.includes(b);
    if(e>.006)for(const i of [0,1])for(const j of [0,1])for(const k of [0,1]){if(!f.includes('lr'[i])||!f.includes('bt'[j])||!f.includes('kf'[k]))continue;const a:V3=[X[i*3],Y[1+j],Z[1+k]],b:V3=[X[1+i],Y[j*3],Z[1+k]],c:V3=[X[1+i],Y[1+j],Z[k*3]];if((i+j+k)%2)this.tri(a,b,c,q);else this.tri(a,c,b,q);}
    if(both('t','f'))this.quad([X[1],Y[2],Z[3]],[X[2],Y[2],Z[3]],[X[2],Y[3],Z[2]],[X[1],Y[3],Z[2]],q);if(both('b','f'))this.quad([X[1],Y[0],Z[2]],[X[2],Y[0],Z[2]],[X[2],Y[1],Z[3]],[X[1],Y[1],Z[3]],q);
    if(both('t','k'))this.quad([X[2],Y[2],Z[0]],[X[1],Y[2],Z[0]],[X[1],Y[3],Z[1]],[X[2],Y[3],Z[1]],q);if(both('b','k'))this.quad([X[2],Y[0],Z[1]],[X[1],Y[0],Z[1]],[X[1],Y[1],Z[0]],[X[2],Y[1],Z[0]],q);
    if(both('t','l'))this.quad([X[0],Y[2],Z[1]],[X[0],Y[2],Z[2]],[X[1],Y[3],Z[2]],[X[1],Y[3],Z[1]],q);if(both('t','r'))this.quad([X[3],Y[2],Z[2]],[X[3],Y[2],Z[1]],[X[2],Y[3],Z[1]],[X[2],Y[3],Z[2]],q);
    if(both('b','l'))this.quad([X[1],Y[0],Z[1]],[X[1],Y[0],Z[2]],[X[0],Y[1],Z[2]],[X[0],Y[1],Z[1]],q);if(both('b','r'))this.quad([X[2],Y[0],Z[2]],[X[2],Y[0],Z[1]],[X[3],Y[1],Z[1]],[X[3],Y[1],Z[2]],q);
    if(both('l','f'))this.quad([X[0],Y[1],Z[2]],[X[1],Y[1],Z[3]],[X[1],Y[2],Z[3]],[X[0],Y[2],Z[2]],q);if(both('r','f'))this.quad([X[2],Y[1],Z[3]],[X[3],Y[1],Z[2]],[X[3],Y[2],Z[2]],[X[2],Y[2],Z[3]],q);
    if(both('l','k'))this.quad([X[1],Y[1],Z[0]],[X[0],Y[1],Z[1]],[X[0],Y[2],Z[1]],[X[1],Y[2],Z[0]],q);if(both('r','k'))this.quad([X[3],Y[1],Z[1]],[X[2],Y[1],Z[0]],[X[2],Y[2],Z[0]],[X[3],Y[2],Z[1]],q);
  }
  /** Any smooth surface; f maps (0..1,0..1) to a point. du × dv points to the front. */
  sheet(f:(u:number,v:number)=>V3,nu:number,nv:number,p:Paint,o:{two?:boolean;uv?:(u:number,v:number)=>readonly [number,number];sway?:(u:number,v:number)=>number;g?:(u:number,v:number)=>number;/** A colour of its own for every corner. */c?:(u:number,v:number)=>number;metric?:readonly [number,number]}={}){
    const c=f(.5,.5),b=this.open(this.world(...c)[2]),rows=(nu+1)*(nv+1);
    /* at a pole or along a crease the surface has no direction of its own: ask its neighbour */
    const normal=(u:number,v:number):[number,number,number]=>{const e=1e-3;for(let k=0;k<5;k++){const s=k*.012*(1+k),p_=u+(u<.5?s:-s),q_=v+(v<.5?s:-s),n=cross(sub(f(Math.min(1,p_+e),q_),f(Math.max(0,p_-e),q_)),sub(f(p_,Math.min(1,q_+e)),f(p_,Math.max(0,q_-e)))),l=len(n);if(l>1e-11)return [n[0]/l,n[1]/l,n[2]/l];}return [0,1,0];};
    for(const side of o.two?[1,-1]:[1]){b.room(rows,nu*nv*6);const first=b.n;
      for(let j=0;j<=nv;j++)for(let i=0;i<=nu;i++){const u=i/nu,v=j/nv,q=f(u,v),n=normal(u,v);
        const t=o.uv?o.uv(u,v):o.metric?[u*o.metric[0]*p.k,v*o.metric[1]*p.k]:[u,v];this.put(b,q[0],q[1],q[2],n[0]*side,n[1]*side,n[2]*side,p.turn?t[1]:t[0],p.turn?t[0]:t[1],o.c?{...p,c:o.c(u,v)}:p,o.g?o.g(u,v):p.g,o.sway?o.sway(u,v):this.sway);}
      for(let j=0;j<nv;j++)for(let i=0;i<nu;i++){const k=first+j*(nu+1)+i,l=k+1,m=l+nu+1,r=k+nu+1;const x=b.idx;if(side>0){x[b.ni++]=k;x[b.ni++]=l;x[b.ni++]=m;x[b.ni++]=k;x[b.ni++]=m;x[b.ni++]=r;}else{x[b.ni++]=k;x[b.ni++]=m;x[b.ni++]=l;x[b.ni++]=k;x[b.ni++]=r;x[b.ni++]=m;}}
    }
  }
  /** Turned on a lathe around +y. profile: [radius, height] from the bottom up. */
  lathe(x:number,y:number,z:number,profile:readonly (readonly [number,number])[],p:Paint,seg=16,arc=Math.PI*2){
    for(let i=0;i<profile.length-1;i++){const [r0,h0]=profile[i],[r1,h1]=profile[i+1],l=Math.hypot(r1-r0,h1-h0);if(l<1e-5)continue;
      const ring=this.open(this.world(x,y,z)[2]);ring.room((seg+1)*2,seg*6);const first=ring.n,ny=(r0-r1)/l,nr=(h1-h0)/l,R=Math.max(r0,r1);
      for(let k=0;k<=seg;k++){const a=k/seg*arc,s=Math.sin(a),c=Math.cos(a),u=k/seg*arc*R*p.k;this.put(ring,x+s*r0,y+h0,z+c*r0,s*nr,ny,c*nr,u,h0*p.k,p,p.g,this.sway);this.put(ring,x+s*r1,y+h1,z+c*r1,s*nr,ny,c*nr,u,(h0+(nr>.3?h1-h0:l))*p.k,p,p.g,this.sway);}
      for(let k=0;k<seg;k++){const q=first+k*2,t=ring.idx;t[ring.ni++]=q;t[ring.ni++]=q+2;t[ring.ni++]=q+3;t[ring.ni++]=q;t[ring.ni++]=q+3;t[ring.ni++]=q+1;}
    }
  }
  cyl(x:number,y:number,z:number,r:number,h:number,p:Paint,seg=12,top=r,caps=true){const pr:[number,number][]=[[r,0],[top,h]];if(caps){pr.unshift([0,0]);pr.push([0,h]);}this.lathe(x,y,z,pr,p,seg);}
  /** Pipe, cable or bar through a list of points; end is the last radius, or one radius for every point. */
  tube(points:readonly V3[],r:number,p:Paint,seg=6,end:number|readonly number[]=r,caps=false){
    const mid=points[points.length>>1],b=this.open(this.world(...mid)[2]),n=points.length;b.room(n*(seg+1),(n-1)*seg*6);const first=b.n;let up:V3=[0,1,0],along=0;
    for(let i=0;i<n;i++){const t=norm(sub(points[Math.min(n-1,i+1)],points[Math.max(0,i-1)]));if(Math.abs(t[1])>.94&&i===0)up=[1,0,0];const s=norm(cross(t,up)),q=cross(s,t);up=q;const R=typeof end==='number'?r+(end-r)*i/Math.max(1,n-1):end[i];if(i)along+=len(sub(points[i],points[i-1]));
      for(let k=0;k<=seg;k++){const a=k/seg*Math.PI*2,c=Math.cos(a),d=Math.sin(a),x=s[0]*c+q[0]*d,y=s[1]*c+q[1]*d,z=s[2]*c+q[2]*d,o=points[i];this.put(b,o[0]+x*R,o[1]+y*R,o[2]+z*R,x,y,z,k/seg*Math.PI*2*r*p.k,along*p.k,p,p.g,this.sway);}
      if(caps&&(i===0||i===n-1)){b.room(seg+2,seg*3);const f=b.n,d=i?1:-1;this.put(b,points[i][0],points[i][1],points[i][2],t[0]*d,t[1]*d,t[2]*d,0,0,p,p.g,this.sway);for(let k=0;k<=seg;k++){const a=k/seg*Math.PI*2,x=Math.cos(a),y=Math.sin(a);this.put(b,points[i][0]+(s[0]*x+q[0]*y)*R,points[i][1]+(s[1]*x+q[1]*y)*R,points[i][2]+(s[2]*x+q[2]*y)*R,t[0]*d,t[1]*d,t[2]*d,x*R*p.k,y*R*p.k,p,p.g,this.sway);}for(let k=0;k<seg;k++){b.idx[b.ni++]=f;b.idx[b.ni++]=i?f+2+k:f+1+k;b.idx[b.ni++]=i?f+1+k:f+2+k;}}}
    b.room(0,(n-1)*seg*6);let row=first;const step=seg+1;for(let i=0;i<n-1;i++){const skip=caps&&i===0?seg+2:0,next=row+step+skip;for(let k=0;k<seg;k++){const a=row+k,c=next+k,x=b.idx;x[b.ni++]=a;x[b.ni++]=c+1;x[b.ni++]=a+1;x[b.ni++]=a;x[b.ni++]=c;x[b.ni++]=c+1;}row=next;}
  }
  bar(a:V3,b:V3,r:number,p:Paint,seg=4){this.tube([a,b],r,p,seg);}
  /** Rolled steel: a bar with a flat rectangular section, `w` wide and `h` high, kept upright. */
  beam(a:V3,b:V3,w:number,h:number,p:Paint,o:{up?:V3;ends?:boolean}={}){
    const t=norm(sub(b,a)),u=norm(cross(t,o.up??(Math.abs(t[1])>.94?[0,0,1]:[0,1,0]))),v=cross(u,t),c=(q:V3,s:number,k:number):V3=>[q[0]+u[0]*w*.5*s+v[0]*h*.5*k,q[1]+u[1]*w*.5*s+v[1]*h*.5*k,q[2]+u[2]*w*.5*s+v[2]*h*.5*k],L=len(sub(b,a));
    const S=[[1,-1],[1,1],[-1,1],[-1,-1]] as const,N:V3[]=[u,v,[-u[0],-u[1],-u[2]],[-v[0],-v[1],-v[2]]];
    for(let i=0;i<4;i++){const [s0,k0]=S[i],[s1,k1]=S[(i+1)%4],d=i%2?w:h;this.quad(c(a,s0,k0),c(b,s0,k0),c(b,s1,k1),c(a,s1,k1),p,{uv:p.turn?[0,0,0,L*p.k,d*p.k,L*p.k,d*p.k,0]:[0,0,L*p.k,0,L*p.k,d*p.k,0,d*p.k],n:N[i]});}
    if(o.ends!==false){this.quad(c(b,1,-1),c(b,-1,-1),c(b,-1,1),c(b,1,1),p,{n:t});this.quad(c(a,-1,-1),c(a,1,-1),c(a,1,1),c(a,-1,1),p,{n:[-t[0],-t[1],-t[2]]});}
  }
  sphere(x:number,y:number,z:number,r:number,p:Paint,seg=12,sy=1,sx=1,sz=1){this.sheet((u,v)=>{const a=u*Math.PI*2,e=(v-.5)*Math.PI;return [x+Math.sin(a)*Math.cos(e)*r*sx,y+Math.sin(e)*r*sy,z+Math.cos(a)*Math.cos(e)*r*sz];},seg,Math.max(4,seg>>1),p,{metric:[r*6.28,r*3.14]});}
  /** Corrugated sheet from a corner along u (across the ribs) and v (along them). */
  tin(o:V3,u:V3,v:V3,w:number,h:number,p:Paint,cols=0,curl=0){const n=norm(cross(u,v)),k=cols||Math.max(3,Math.round(w/.25));this.sheet((a,b)=>{const c=curl*Math.sin(a*7.3+b*2.1)*(b*b);return [o[0]+u[0]*w*a+v[0]*h*b+n[0]*c,o[1]+u[1]*w*a+v[1]*h*b+n[1]*c,o[2]+u[2]*w*a+v[2]*h*b+n[2]*c];},k,curl?4:1,p,{two:true,metric:[w,h]});}
  /** Rope sagging between two points. */
  /** `n` points of a smooth curve through the given ones. */
  static through(P:readonly V3[],n:number):V3[]{const K=P.length-1,at=(i:number,j:number)=>i<0?2*P[0][j]-P[1][j]:i>K?2*P[K][j]-P[K-1][j]:P[i][j];return Array.from({length:n},(_,i):V3=>{const t=i/(n-1)*K,k=Math.min(K-1,Math.floor(t)),q=t-k,c=(j:number)=>{const a=at(k-1,j),b=at(k,j),e=at(k+1,j),f=at(k+2,j);return .5*(2*b+(e-a)*q+(2*a-5*b+4*e-f)*q*q+(3*b-a-3*e+f)*q*q*q);};return [c(0),c(1),c(2)];});}
  static sag(a:V3,b:V3,drop:number,n=10):V3[]{return Array.from({length:n+1},(_,i)=>{const t=i/n;return [a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t-drop*4*t*(1-t),a[2]+(b[2]-a[2])*t] as const;});}
  /** A printed surface from the atlas, lower left corner at (x,y), facing +z. */
  sign(name:string,x:number,y:number,z:number,o:{w?:number;h?:number;scale?:number;glow?:number;s?:number;g?:number;crop?:readonly [number,number,number,number];r?:number;sway?:readonly [number,number,number,number];tint?:number}={}){
    const s=SIGNS[name];if(!s)throw new Error('no such sign: '+name);const k=o.scale??1,w=o.w??s[4]*k,h=o.h??s[5]*k,[cx0,cy0,cx1,cy1]=o.crop??[0,0,1,1];
    const U=(q:number)=>(s[0]+q*s[2])/SIGN_ATLAS[0],W=(q:number)=>1-(s[1]+(1-q)*s[3])/SIGN_ATLAS[1];
    this.in('sign',()=>this.quad([x,y,z],[x+w,y,z],[x+w,y+h,z],[x,y+h,z],{l:0,c:o.tint??0xffffff,r:o.r??.6,s:o.s??0,e:o.glow??0,g:o.g??.35,k:1,turn:false},{uv:[U(cx0),W(cy0),U(cx1),W(cy0),U(cx1),W(cy1),U(cx0),W(cy1)],...(o.sway?{sway:o.sway}:{})}));
    return [w,h] as const;
  }
  // ------------------------------------------------------------ freezing
  private static freeze(b:Buffer_,into:THREE.BufferGeometry){
    into.setAttribute('position',new THREE.BufferAttribute(b.pos.slice(0,b.n*3),3));into.setAttribute('uv',new THREE.BufferAttribute(b.uv.slice(0,b.n*2),2));
    into.setAttribute('nrm',new THREE.BufferAttribute(b.nrm.slice(0,b.n*4),4,true));into.setAttribute('tint',new THREE.BufferAttribute(b.tint.slice(0,b.n*4),4,true));into.setAttribute('mat',new THREE.BufferAttribute(b.mat.slice(0,b.n*4),4,true));
    into.setIndex(new THREE.BufferAttribute(b.n<65536?new Uint16Array(b.idx.subarray(0,b.ni)):b.idx.slice(0,b.ni),1));return into;
  }
  private static melt(from:Buffer_,s:Stamp,to:Buffer_){
    to.room(from.n,from.ni);const first=to.n,m=s.m,q=[0,1,2].map(j=>1/(m[j]*m[j]+m[4+j]*m[4+j]+m[8+j]*m[8+j]||1)),own=s.tint,own2=shade(s.tint,.62);
    for(let i=0;i<from.n;i++){const x=from.pos[i*3],y=from.pos[i*3+1],z=from.pos[i*3+2],k=to.n++,a=from.nrm[i*4]*q[0],b=from.nrm[i*4+1]*q[1],c=from.nrm[i*4+2]*q[2];
      to.pos[k*3]=m[0]*x+m[1]*y+m[2]*z+m[3];to.pos[k*3+1]=m[4]*x+m[5]*y+m[6]*z+m[7];to.pos[k*3+2]=m[8]*x+m[9]*y+m[10]*z+m[11];
      const nx=m[0]*a+m[1]*b+m[2]*c,ny=m[4]*a+m[5]*b+m[6]*c,nz=m[8]*a+m[9]*b+m[10]*c,l=127/(Math.hypot(nx,ny,nz)||1);to.nrm[k*4]=Math.round(nx*l);to.nrm[k*4+1]=Math.round(ny*l);to.nrm[k*4+2]=Math.round(nz*l);to.nrm[k*4+3]=from.nrm[i*4+3];
      to.uv[k*2]=from.uv[i*2];to.uv[k*2+1]=from.uv[i*2+1];const g=from.mat[i*4]===GLASS,r=from.tint[i*4],e=from.tint[i*4+1],f=from.tint[i*4+2],mark=r>=254&&e<=1&&f>=254;let col=r<<16|e<<8|f;if(mark)col=g?s.lit.c:r===255?own:own2;
      to.tint[k*4]=col>>16;to.tint[k*4+1]=col>>8&255;to.tint[k*4+2]=col&255;to.tint[k*4+3]=g&&mark?Math.round(s.lit.e*255):Math.round(from.tint[i*4+3]*s.grime*2>255?255:from.tint[i*4+3]*s.grime*2);
      for(let j=0;j<4;j++)to.mat[k*4+j]=from.mat[i*4+j];}
    for(let i=0;i<from.ni;i++)to.idx[to.ni++]=from.idx[i]+first;
  }
  /** Everything melted down to plain triangles per zone, for the light baker and the tests. */
  melted(){const out=new Map<string,Buffer_>();for(const [k,b] of this.buffers){const [zone,,bucket]=k.split('|');const q=zone+'|'+bucket;let t=out.get(q);if(!t)out.set(q,t=new Buffer_());t.room(b.n,b.ni);const first=t.n;t.pos.set(b.pos.subarray(0,b.n*3),t.n*3);t.uv.set(b.uv.subarray(0,b.n*2),t.n*2);t.nrm.set(b.nrm.subarray(0,b.n*4),t.n*4);t.tint.set(b.tint.subarray(0,b.n*4),t.n*4);t.mat.set(b.mat.subarray(0,b.n*4),t.n*4);t.n+=b.n;for(let i=0;i<b.ni;i++)t.idx[t.ni++]=b.idx[i]+first;}
    for(const [k,l] of this.stamps){const [zone,,name]=k.split('|');for(const [bucket,b] of this.modules.get(name)!){const q=zone+'|'+bucket;let t=out.get(q);if(!t)out.set(q,t=new Buffer_());for(const s of l)Mesher.melt(b,s,t);}}
    return out;
  }
  /** Freeze into geometries. A piece that is rare in its stretch is melted into it: one draw call less. */
  build(limit=900):PackedMesh[]{
    const out:PackedMesh[]=[];
    for(const [key,l] of this.stamps){const [zone,chunk,name]=key.split('|');
      for(const [bucket,b] of this.modules.get(name)!){
        if(b.ni/3*l.length<=limit){const k=zone+'|'+chunk+'|'+bucket;let t=this.buffers.get(k);if(!t)this.buffers.set(k,t=new Buffer_());for(const s of l)Mesher.melt(b,s,t);continue;}
        const g=new THREE.InstancedBufferGeometry();Mesher.freeze(b,g);const n=l.length,M=new Float32Array(n*12),T=new Uint8Array(n*4),E=new Uint8Array(n*4),lo=new THREE.Vector3(1e9,1e9,1e9),hi=lo.clone().negate(),v=new THREE.Vector3(),own=new THREE.Box3().setFromBufferAttribute(g.getAttribute('position') as THREE.BufferAttribute);
        l.forEach((s,i)=>{const m=s.m;M.set(m,i*12);T.set([s.tint>>16,s.tint>>8&255,s.tint&255,Math.round(s.grime*255)],i*4);E.set([s.lit.c>>16,s.lit.c>>8&255,s.lit.c&255,Math.round(s.lit.e*255)],i*4);for(let c=0;c<8;c++){const x=c&1?own.max.x:own.min.x,y=c&2?own.max.y:own.min.y,z=c&4?own.max.z:own.min.z;v.set(m[0]*x+m[1]*y+m[2]*z+m[3],m[4]*x+m[5]*y+m[6]*z+m[7],m[8]*x+m[9]*y+m[10]*z+m[11]);lo.min(v);hi.max(v);}});
        const buffer=new THREE.InstancedInterleavedBuffer(M,12);for(let r=0;r<3;r++)g.setAttribute('iM'+r,new THREE.InterleavedBufferAttribute(buffer,4,r*4));g.setAttribute('iTint',new THREE.InstancedBufferAttribute(T,4,true));g.setAttribute('iLit',new THREE.InstancedBufferAttribute(E,4,true));
        g.instanceCount=n;g.boundingBox=new THREE.Box3(lo,hi);g.boundingSphere=g.boundingBox.getBoundingSphere(new THREE.Sphere());out.push({zone,chunk:+chunk,bucket,geometry:g,stamps:n,name});}
    }
    for(const [key,b] of this.buffers){if(!b.ni)continue;const [zone,chunk,bucket]=key.split('|'),g=Mesher.freeze(b,new THREE.BufferGeometry());g.computeBoundingSphere();g.computeBoundingBox();out.push({zone,chunk:+chunk,bucket:bucket as Bucket,geometry:g,stamps:0});}
    this.buffers.clear();this.stamps.clear();this.modules.clear();return out;
  }
  /** Triangles as drawn, and as stored. */
  census(){const r:Record<string,number>={};const add=(k:string,n:number)=>{r[k]=(r[k]??0)+n;};for(const [k,b] of this.buffers){const [z,,q]=k.split('|');add(z+'.'+q,b.ni/3);}for(const [k,l] of this.stamps){const [z,,name]=k.split('|');for(const [q,b] of this.modules.get(name)!)add(z+'*'+q,b.ni/3*l.length);}return r;}
  pieces(){const r:Record<string,[number,number]>={};for(const [k,l] of this.stamps){const name=k.split('|')[2],t=[...this.modules.get(name)!.values()].reduce((a,b)=>a+b.ni/3,0);r[name]=[t,(r[name]?.[1]??0)+l.length];}return r;}
}
export const sub=(a:V3,b:V3):[number,number,number]=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]];
export const add=(a:V3,b:V3,k=1):[number,number,number]=>[a[0]+b[0]*k,a[1]+b[1]*k,a[2]+b[2]*k];
export const cross=(a:V3,b:V3):[number,number,number]=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
export const len=(a:V3)=>Math.hypot(a[0],a[1],a[2]);
export const norm=(a:V3):[number,number,number]=>{const l=len(a)||1;return [a[0]/l,a[1]/l,a[2]/l];};
