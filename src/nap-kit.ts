import * as THREE from 'three';
import {SURFACES,type SurfaceName} from './nap-surfaces.ts';
import {SIGNS,SIGN_ATLAS} from './nap-signs.ts';
import {HALF,PERIOD} from './nap-plan.ts';

/**
 * 午安镇 · the workshop. Everything that never moves is poured into a few long buffers:
 * one per 26 m of street and per kind of surface. A vertex knows its texture layer, colour,
 * grime, roughness and how far the wind may push it, so a whole block is a single draw.
 */
export type V3=readonly [number,number,number];
export type Bucket='solid'|'trim'|'sign'|'glass'|'pane'|'cloth'|'leaf'|'far';
export interface Paint{l:number;c:number;r:number;s:number;e:number;g:number;k:number;turn:boolean}
/** surface, sRGB colour, then roughness, shine (0 matt … 1 metal), glow, grime, texture scale */
export function paint(surface:SurfaceName,c=0xffffff,o:{r?:number;s?:number;e?:number;g?:number;k?:number;turn?:boolean}={}):Paint{
  const [l,size]=SURFACES[surface];return {l,c,r:o.r??.7,s:o.s??0,e:o.e??0,g:o.g??.35,k:(o.k??1)/size,turn:o.turn??false};
}
export const shade=(hex:number,k:number)=>{const f=(v:number)=>Math.max(0,Math.min(255,Math.round(v*k)));return f(hex>>16)<<16|f(hex>>8&255)<<8|f(hex&255);};
export function random(seed:number){let s=(seed*2654435761)>>>0||1;return ()=>{s^=s<<13;s>>>=0;s^=s>>>17;s^=s<<5;s>>>=0;return s/4294967296;};}

export const CHUNKS=8,CHUNK=PERIOD/CHUNKS;
class Buffer_{
  n=0;ni=0;
  pos=new Float32Array(3*2048);uv=new Float32Array(2*2048);nrm=new Int8Array(4*2048);tint=new Uint8Array(4*2048);mat=new Uint8Array(4*2048);idx=new Uint32Array(3*2048);
  room(v:number,i:number){
    if((this.n+v)*3>this.pos.length){const cap=Math.max((this.n+v),this.pos.length/3*2);const g=<T extends Float32Array|Int8Array|Uint8Array>(a:T,k:number)=>{const b=new (a.constructor as new(n:number)=>T)(cap*k);b.set(a as never);return b;};this.pos=g(this.pos,3);this.uv=g(this.uv,2);this.nrm=g(this.nrm,4);this.tint=g(this.tint,4);this.mat=g(this.mat,4);}
    if(this.ni+i>this.idx.length){const b=new Uint32Array(Math.max(this.ni+i,this.idx.length*2));b.set(this.idx);this.idx=b;}
  }
}
export interface Solid{x0:number;x1:number;z0:number;z1:number;y0:number;y1:number}
export interface PackedMesh{zone:string;chunk:number;bucket:Bucket;geometry:THREE.BufferGeometry}

export class Mesher{
  zone='town';bucket:Bucket='solid';sway=0;
  readonly solids:Solid[]=[];
  private readonly buffers=new Map<string,Buffer_>();
  private m=[1,0,0,0, 0,1,0,0, 0,0,1,0];
  private readonly stack:number[][]=[];
  // ------------------------------------------------------------ where we are
  /** Axes are given as columns: u to the right, v up, w towards the viewer. */
  frame(o:V3,u:V3,w:V3,fn:()=>void){const v:V3=[w[1]*u[2]-w[2]*u[1],w[2]*u[0]-w[0]*u[2],w[0]*u[1]-w[1]*u[0]];this.into([u[0],v[0],w[0],o[0],u[1],v[1],w[1],o[1],u[2],v[2],w[2],o[2]],fn);}
  at(x:number,y:number,z:number,ry:number,fn:()=>void,scale=1){const c=Math.cos(ry)*scale,s=Math.sin(ry)*scale;this.into([c,0,s,x, 0,scale,0,y, -s,0,c,z],fn);}
  tilt(x:number,y:number,z:number,rx:number,rz:number,fn:()=>void){const a=Math.cos(rx),b=Math.sin(rx),c=Math.cos(rz),s=Math.sin(rz);this.into([c,-s,0,x, a*s,a*c,-b,y, b*s,b*c,a,z],fn);}
  private into(t:number[],fn:()=>void){
    const m=this.m,r=new Array<number>(12);
    for(let i=0;i<3;i++){const a=m[i*4],b=m[i*4+1],c=m[i*4+2];r[i*4]=a*t[0]+b*t[4]+c*t[8];r[i*4+1]=a*t[1]+b*t[5]+c*t[9];r[i*4+2]=a*t[2]+b*t[6]+c*t[10];r[i*4+3]=a*t[3]+b*t[7]+c*t[11]+m[i*4+3];}
    this.stack.push(m);this.m=r;fn();this.m=this.stack.pop()!;
  }
  world(x:number,y:number,z:number):[number,number,number]{const m=this.m;return [m[0]*x+m[1]*y+m[2]*z+m[3],m[4]*x+m[5]*y+m[6]*z+m[7],m[8]*x+m[9]*y+m[10]*z+m[11]];}
  in<T>(bucket:Bucket,fn:()=>T):T{const b=this.bucket;this.bucket=bucket;const r=fn();this.bucket=b;return r;}
  swaying(k:number,fn:()=>void){const s=this.sway;this.sway=k;fn();this.sway=s;}
  /** Something the player cannot walk through, in local coordinates. */
  block(x0:number,z0:number,x1:number,z1:number,y0=0,y1=2.2){const c=[this.world(x0,y0,z0),this.world(x1,y0,z0),this.world(x0,y0,z1),this.world(x1,y0,z1)],h=this.world(x0,y1,z0)[1];this.solids.push({x0:Math.min(...c.map(p=>p[0])),x1:Math.max(...c.map(p=>p[0])),z0:Math.min(...c.map(p=>p[2])),z1:Math.max(...c.map(p=>p[2])),y0:c[0][1],y1:h});}
  // ------------------------------------------------------------ the buffers
  private open(x:number){const k=Math.max(0,Math.min(CHUNKS-1,Math.floor((x+HALF)/CHUNK))),key=this.zone+'|'+k+'|'+this.bucket;let b=this.buffers.get(key);if(!b)this.buffers.set(key,b=new Buffer_());return b;}
  private put(b:Buffer_,x:number,y:number,z:number,nx:number,ny:number,nz:number,u:number,v:number,p:Paint,grime:number,sway:number){
    const m=this.m,i=b.n++;const i3=i*3,i4=i*4;
    b.pos[i3]=m[0]*x+m[1]*y+m[2]*z+m[3];b.pos[i3+1]=m[4]*x+m[5]*y+m[6]*z+m[7];b.pos[i3+2]=m[8]*x+m[9]*y+m[10]*z+m[11];
    let a=m[0]*nx+m[1]*ny+m[2]*nz,c=m[4]*nx+m[5]*ny+m[6]*nz,d=m[8]*nx+m[9]*ny+m[10]*nz;const l=127/(Math.hypot(a,c,d)||1);
    b.nrm[i4]=Math.round(a*l);b.nrm[i4+1]=Math.round(c*l);b.nrm[i4+2]=Math.round(d*l);b.nrm[i4+3]=Math.round(Math.max(-1,Math.min(1,sway))*127);
    b.uv[i*2]=u;b.uv[i*2+1]=v;b.tint[i4]=p.c>>16;b.tint[i4+1]=p.c>>8&255;b.tint[i4+2]=p.c&255;b.tint[i4+3]=Math.round(Math.max(0,Math.min(1,grime))*255);
    b.mat[i4]=p.l;b.mat[i4+1]=Math.round(p.r*255);b.mat[i4+2]=Math.round(p.s*255);b.mat[i4+3]=Math.round(Math.min(1,p.e)*255);return i;
  }
  /** Counter-clockwise seen from the front. uv: explicit, or box-projected in metres. */
  quad(a:V3,b:V3,c:V3,d:V3,p:Paint,o:{uv?:readonly number[];g?:readonly [number,number,number,number];n?:V3;sway?:readonly [number,number,number,number]}={}){
    const mid=this.m[0]*(a[0]+c[0])*.5+this.m[1]*(a[1]+c[1])*.5+this.m[2]*(a[2]+c[2])*.5+this.m[3],q=this.open(mid);q.room(4,6);
    let nx:number,ny:number,nz:number;if(o.n)[nx,ny,nz]=o.n;else{const e=c[0]-a[0],f=c[1]-a[1],g=c[2]-a[2],h=d[0]-b[0],i=d[1]-b[1],j=d[2]-b[2];nx=f*j-g*i;ny=g*h-e*j;nz=e*i-f*h;const l=Math.hypot(nx,ny,nz)||1;nx/=l;ny/=l;nz/=l;}
    const ax=Math.abs(nx),ay=Math.abs(ny),az=Math.abs(nz),mode=az>=ax&&az>=ay?0:ax>=ay?1:2,pts=[a,b,c,d],first=q.n;
    for(let i=0;i<4;i++){const v=pts[i];let s:number,t:number;if(o.uv){s=o.uv[i*2];t=o.uv[i*2+1];}else{s=mode===1?-v[2]*Math.sign(nx||1):v[0]*(mode===0?Math.sign(nz||1):1);t=mode===2?-v[2]:v[1];if(p.turn){const w=s;s=t;t=w;}s*=p.k;t*=p.k;}
      this.put(q,v[0],v[1],v[2],nx,ny,nz,s,t,p,o.g?o.g[i]:p.g,o.sway?o.sway[i]:this.sway);}
    const x=q.idx;x[q.ni++]=first;x[q.ni++]=first+1;x[q.ni++]=first+2;x[q.ni++]=first;x[q.ni++]=first+2;x[q.ni++]=first+3;
  }
  tri(a:V3,b:V3,c:V3,p:Paint){this.quad(a,b,c,c,p,{n:norm(cross(sub(b,a),sub(c,a)))});}
  /** Wall panel facing +w at depth w. */
  panel(u0:number,v0:number,u1:number,v1:number,w:number,p:Paint,g?:readonly [number,number]){this.quad([u0,v0,w],[u1,v0,w],[u1,v1,w],[u0,v1,w],p,g?{g:[g[0],g[0],g[1],g[1]]}:{});}
  floor(x0:number,z0:number,x1:number,z1:number,y:number,p:Paint){this.quad([x0,y,z1],[x1,y,z1],[x1,y,z0],[x0,y,z0],p);}
  ceiling(x0:number,z0:number,x1:number,z1:number,y:number,p:Paint){this.quad([x0,y,z0],[x1,y,z0],[x1,y,z1],[x0,y,z1],p);}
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
  /** Box with a catching edge: the difference between a model and a thing. */
  slab(x0:number,y0:number,z0:number,x1:number,y1:number,z1:number,p:Paint,e=.015){
    e=Math.min(e,(x1-x0)*.45,(y1-y0)*.45,(z1-z0)*.45);const X=[x0,x0+e,x1-e,x1],Y=[y0,y0+e,y1-e,y1],Z=[z0,z0+e,z1-e,z1];
    this.quad([X[1],Y[1],Z[3]],[X[2],Y[1],Z[3]],[X[2],Y[2],Z[3]],[X[1],Y[2],Z[3]],p);this.quad([X[2],Y[1],Z[0]],[X[1],Y[1],Z[0]],[X[1],Y[2],Z[0]],[X[2],Y[2],Z[0]],p);
    this.quad([X[0],Y[1],Z[1]],[X[0],Y[1],Z[2]],[X[0],Y[2],Z[2]],[X[0],Y[2],Z[1]],p);this.quad([X[3],Y[1],Z[2]],[X[3],Y[1],Z[1]],[X[3],Y[2],Z[1]],[X[3],Y[2],Z[2]],p);
    this.quad([X[1],Y[3],Z[2]],[X[2],Y[3],Z[2]],[X[2],Y[3],Z[1]],[X[1],Y[3],Z[1]],p);this.quad([X[1],Y[0],Z[1]],[X[2],Y[0],Z[1]],[X[2],Y[0],Z[2]],[X[1],Y[0],Z[2]],p);
    // twelve chamfers, and eight corners wherever somebody could look into them
    if(e>.004)for(const i of [0,1])for(const j of [0,1])for(const k of [0,1]){const a:V3=[X[i*3],Y[1+j],Z[1+k]],b:V3=[X[1+i],Y[j*3],Z[1+k]],c:V3=[X[1+i],Y[1+j],Z[k*3]];if((i+j+k)%2)this.tri(a,b,c,p);else this.tri(a,c,b,p);}
    this.quad([X[1],Y[2],Z[3]],[X[2],Y[2],Z[3]],[X[2],Y[3],Z[2]],[X[1],Y[3],Z[2]],p);this.quad([X[1],Y[0],Z[2]],[X[2],Y[0],Z[2]],[X[2],Y[1],Z[3]],[X[1],Y[1],Z[3]],p);
    this.quad([X[2],Y[2],Z[0]],[X[1],Y[2],Z[0]],[X[1],Y[3],Z[1]],[X[2],Y[3],Z[1]],p);this.quad([X[2],Y[0],Z[1]],[X[1],Y[0],Z[1]],[X[1],Y[1],Z[0]],[X[2],Y[1],Z[0]],p);
    this.quad([X[0],Y[2],Z[1]],[X[0],Y[2],Z[2]],[X[1],Y[3],Z[2]],[X[1],Y[3],Z[1]],p);this.quad([X[3],Y[2],Z[2]],[X[3],Y[2],Z[1]],[X[2],Y[3],Z[1]],[X[2],Y[3],Z[2]],p);
    this.quad([X[1],Y[0],Z[1]],[X[1],Y[0],Z[2]],[X[0],Y[1],Z[2]],[X[0],Y[1],Z[1]],p);this.quad([X[2],Y[0],Z[2]],[X[2],Y[0],Z[1]],[X[3],Y[1],Z[1]],[X[3],Y[1],Z[2]],p);
    this.quad([X[0],Y[1],Z[2]],[X[1],Y[1],Z[3]],[X[1],Y[2],Z[3]],[X[0],Y[2],Z[2]],p);this.quad([X[2],Y[1],Z[3]],[X[3],Y[1],Z[2]],[X[3],Y[2],Z[2]],[X[2],Y[2],Z[3]],p);
    this.quad([X[1],Y[1],Z[0]],[X[0],Y[1],Z[1]],[X[0],Y[2],Z[1]],[X[1],Y[2],Z[0]],p);this.quad([X[3],Y[1],Z[1]],[X[2],Y[1],Z[0]],[X[2],Y[2],Z[0]],[X[3],Y[2],Z[1]],p);
  }
  /** Any smooth surface; f maps (0..1,0..1) to a point. du × dv points to the front. */
  sheet(f:(u:number,v:number)=>V3,nu:number,nv:number,p:Paint,o:{two?:boolean;uv?:(u:number,v:number)=>readonly [number,number];sway?:(u:number,v:number)=>number;g?:(u:number,v:number)=>number;metric?:readonly [number,number]}={}){
    const c=f(.5,.5),b=this.open(this.world(...c)[0]),rows=(nu+1)*(nv+1);
    /* at a pole or along a crease the surface has no direction of its own: ask its neighbour */
    const normal=(u:number,v:number):[number,number,number]=>{const e=1e-3;for(let k=0;k<5;k++){const s=k*.012*(1+k),p_=u+(u<.5?s:-s),q_=v+(v<.5?s:-s),n=cross(sub(f(Math.min(1,p_+e),q_),f(Math.max(0,p_-e),q_)),sub(f(p_,Math.min(1,q_+e)),f(p_,Math.max(0,q_-e)))),l=len(n);if(l>1e-11)return [n[0]/l,n[1]/l,n[2]/l];}return [0,1,0];};
    for(const side of o.two?[1,-1]:[1]){b.room(rows,nu*nv*6);const first=b.n;
      for(let j=0;j<=nv;j++)for(let i=0;i<=nu;i++){const u=i/nu,v=j/nv,q=f(u,v),n=normal(u,v);
        const t=o.uv?o.uv(u,v):o.metric?[u*o.metric[0]*p.k,v*o.metric[1]*p.k]:[u,v];this.put(b,q[0],q[1],q[2],n[0]*side,n[1]*side,n[2]*side,t[0],t[1],p,o.g?o.g(u,v):p.g,o.sway?o.sway(u,v):this.sway);}
      for(let j=0;j<nv;j++)for(let i=0;i<nu;i++){const k=first+j*(nu+1)+i,l=k+1,m=l+nu+1,r=k+nu+1;const x=b.idx;if(side>0){x[b.ni++]=k;x[b.ni++]=l;x[b.ni++]=m;x[b.ni++]=k;x[b.ni++]=m;x[b.ni++]=r;}else{x[b.ni++]=k;x[b.ni++]=m;x[b.ni++]=l;x[b.ni++]=k;x[b.ni++]=r;x[b.ni++]=m;}}
    }
  }
  /** Turned on a lathe around +y. profile: [radius, height] from the bottom up. */
  lathe(x:number,y:number,z:number,profile:readonly (readonly [number,number])[],p:Paint,seg=16,arc=Math.PI*2){
    for(let i=0;i<profile.length-1;i++){const [r0,h0]=profile[i],[r1,h1]=profile[i+1],len=Math.hypot(r1-r0,h1-h0);if(len<1e-5)continue;
      const ring=this.open(this.world(x,y,z)[0]);ring.room((seg+1)*2,seg*6);const first=ring.n,ny=(r0-r1)/len,nr=(h1-h0)/len,R=Math.max(r0,r1);
      for(let k=0;k<=seg;k++){const a=k/seg*arc,s=Math.sin(a),c=Math.cos(a),u=k/seg*arc*R*p.k;this.put(ring,x+s*r0,y+h0,z+c*r0,s*nr,ny,c*nr,u,h0*p.k,p,p.g,this.sway);this.put(ring,x+s*r1,y+h1,z+c*r1,s*nr,ny,c*nr,u,(h0+(nr>.3?h1-h0:len))*p.k,p,p.g,this.sway);}
      for(let k=0;k<seg;k++){const q=first+k*2,t=ring.idx;t[ring.ni++]=q;t[ring.ni++]=q+2;t[ring.ni++]=q+3;t[ring.ni++]=q;t[ring.ni++]=q+3;t[ring.ni++]=q+1;}
    }
  }
  cyl(x:number,y:number,z:number,r:number,h:number,p:Paint,seg=12,top=r,caps=true){const pr:[number,number][]=[[r,0],[top,h]];if(caps){pr.unshift([0,0]);pr.push([0,h]);}this.lathe(x,y,z,pr,p,seg);}
  /** Pipe, cable or bar through a list of points; end is the last radius, or one radius for every point. */
  tube(points:readonly V3[],r:number,p:Paint,seg=6,end:number|readonly number[]=r){
    const mid=points[points.length>>1],b=this.open(this.world(...mid)[0]),n=points.length;b.room(n*(seg+1),(n-1)*seg*6);const first=b.n;let up:V3=[0,1,0],along=0;
    for(let i=0;i<n;i++){const t=norm(sub(points[Math.min(n-1,i+1)],points[Math.max(0,i-1)]));if(Math.abs(t[1])>.94&&i===0)up=[1,0,0];const s=norm(cross(t,up)),q=cross(s,t);up=q;const R=typeof end==='number'?r+(end-r)*i/Math.max(1,n-1):end[i];if(i)along+=len(sub(points[i],points[i-1]));
      for(let k=0;k<=seg;k++){const a=k/seg*Math.PI*2,c=Math.cos(a),d=Math.sin(a),x=s[0]*c+q[0]*d,y=s[1]*c+q[1]*d,z=s[2]*c+q[2]*d,o=points[i];this.put(b,o[0]+x*R,o[1]+y*R,o[2]+z*R,x,y,z,k/seg*Math.PI*2*r*p.k,along*p.k,p,p.g,this.sway);}}
    for(let i=0;i<n-1;i++)for(let k=0;k<seg;k++){const a=first+i*(seg+1)+k,c=a+seg+1,x=b.idx;x[b.ni++]=a;x[b.ni++]=c+1;x[b.ni++]=a+1;x[b.ni++]=a;x[b.ni++]=c;x[b.ni++]=c+1;}
  }
  bar(a:V3,b:V3,r:number,p:Paint,seg=4){this.tube([a,b],r,p,seg);}
  sphere(x:number,y:number,z:number,r:number,p:Paint,seg=12,sy=1,sx=1,sz=1){this.sheet((u,v)=>{const a=u*Math.PI*2,e=(v-.5)*Math.PI;return [x+Math.sin(a)*Math.cos(e)*r*sx,y+Math.sin(e)*r*sy,z+Math.cos(a)*Math.cos(e)*r*sz];},seg,Math.max(4,seg>>1),p,{metric:[r*6.28,r*3.14]});}
  /** Rope sagging between two points. */
  static sag(a:V3,b:V3,drop:number,n=10):V3[]{return Array.from({length:n+1},(_,i)=>{const t=i/n;return [a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t-drop*4*t*(1-t),a[2]+(b[2]-a[2])*t] as const;});}
  /** A printed surface from the atlas, lower left corner at (x,y), facing +z. */
  sign(name:string,x:number,y:number,z:number,o:{w?:number;h?:number;scale?:number;glow?:number;s?:number;g?:number;crop?:readonly [number,number,number,number];r?:number;sway?:readonly [number,number,number,number];tint?:number}={}){
    const s=SIGNS[name];if(!s)throw new Error('no such sign: '+name);const k=o.scale??1,w=o.w??s[4]*k,h=o.h??s[5]*k,[cx0,cy0,cx1,cy1]=o.crop??[0,0,1,1];
    const U=(q:number)=>(s[0]+q*s[2])/SIGN_ATLAS[0],W=(q:number)=>1-(s[1]+(1-q)*s[3])/SIGN_ATLAS[1];
    this.in('sign',()=>this.quad([x,y,z],[x+w,y,z],[x+w,y+h,z],[x,y+h,z],{l:0,c:o.tint??0xffffff,r:o.r??.55,s:o.s??0,e:o.glow??0,g:o.g??.2,k:1,turn:false},{uv:[U(cx0),W(cy0),U(cx1),W(cy0),U(cx1),W(cy1),U(cx0),W(cy1)],...(o.sway?{sway:o.sway}:{})}));
    return [w,h] as const;
  }
  /** Freeze into geometries. Chunks far from the player keep only 'solid', 'glass' and 'sign'. */
  build():PackedMesh[]{
    const out:PackedMesh[]=[];
    for(const [key,b] of this.buffers){if(!b.ni)continue;const [zone,chunk,bucket]=key.split('|'),g=new THREE.BufferGeometry();
      g.setAttribute('position',new THREE.BufferAttribute(b.pos.slice(0,b.n*3),3));g.setAttribute('uv',new THREE.BufferAttribute(b.uv.slice(0,b.n*2),2));
      g.setAttribute('nrm',new THREE.BufferAttribute(b.nrm.slice(0,b.n*4),4,true));g.setAttribute('tint',new THREE.BufferAttribute(b.tint.slice(0,b.n*4),4,true));g.setAttribute('mat',new THREE.BufferAttribute(b.mat.slice(0,b.n*4),4,true));
      g.setIndex(new THREE.BufferAttribute(b.n<65536?new Uint16Array(b.idx.subarray(0,b.ni)):b.idx.slice(0,b.ni),1));g.computeBoundingSphere();g.computeBoundingBox();out.push({zone,chunk:+chunk,bucket:bucket as Bucket,geometry:g});}
    this.buffers.clear();return out;
  }
  get vertices(){let n=0;for(const b of this.buffers.values())n+=b.n;return n;}
  /** Vertices per bucket, for the budget. */
  census(){const r:Record<string,number>={};for(const [k,b] of this.buffers){const q=k.split('|')[2];r[q]=(r[q]??0)+b.ni/3;}return r;}
}
export const sub=(a:V3,b:V3):[number,number,number]=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]];
export const cross=(a:V3,b:V3):[number,number,number]=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
export const len=(a:V3)=>Math.hypot(a[0],a[1],a[2]);
export const norm=(a:V3):[number,number,number]=>{const l=len(a)||1;return [a[0]/l,a[1]/l,a[2]/l];};
