import * as THREE from 'three';

/**
 * 天光泳池 · the workshop.
 * Architecture is made of sheets: flat patterns with holes, bent into place, that know where every
 * point of theirs is in the room. Each sheet owns a rectangle of the light map, so what the baker
 * measures at a point is what the shader reads there. Plan coordinates are (x to the right, Z ahead);
 * the world has y up and looks down −z, so Z ahead is −z.
 */
export type P2=readonly [number,number];
export type V3=readonly [number,number,number];
/** shell: lit by the map · basin: the same, but under water · prop: lit by the air around it */
export type Bucket='shell'|'basin'|'prop'|'leaf'|'glass';
/** What the shader does with a surface. */
export const M={plaster:0,tile:1,deck:2,mosaic:3,lacquer:4,steel:5,stone:6,sand:7,fabric:8,paint:9,leaf:10,bark:11,glow:12,sign:13,rib:14,curtain:15,glass:16,bare:17,print:18,block:19} as const;
export type MatName=keyof typeof M;
export interface Finish{m:MatName;c:number;gloss:number;glow:number;turn:boolean;k:number}
/** material, sRGB colour, then how much of a mirror it is (0 … 1), glow, pattern turned by 90°, pattern scale */
export const finish=(m:MatName,c=0xffffff,o:{gloss?:number;glow?:number;turn?:boolean;k?:number}={}):Finish=>({m,c,gloss:o.gloss??.5,glow:o.glow??0,turn:o.turn??false,k:o.k??1});

export const add=(a:V3,b:V3,k=1):[number,number,number]=>[a[0]+b[0]*k,a[1]+b[1]*k,a[2]+b[2]*k];
export const sub=(a:V3,b:V3):[number,number,number]=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]];
export const cross=(a:V3,b:V3):[number,number,number]=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
export const dot=(a:V3,b:V3)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
export const len=(a:V3)=>Math.hypot(a[0],a[1],a[2]);
export const norm=(a:V3):[number,number,number]=>{const l=len(a)||1;return [a[0]/l,a[1]/l,a[2]/l];};
export const mix=(a:number,b:number,t:number)=>a+(b-a)*t;
export const clamp=(x:number,a:number,b:number)=>x<a?a:x>b?b:x;
export const smooth=(a:number,b:number,x:number)=>{const t=clamp((x-a)/(b-a),0,1);return t*t*(3-2*t);};
export function random(seed:number){let s=(seed*2654435761)>>>0||1;return ()=>{s^=s<<13;s>>>=0;s^=s>>>17;s^=s<<5;s>>>=0;return s/4294967296;};}

/** A plan curve measured along its own length. Corners are rounded by a centripetal spline unless told otherwise. */
export class Line{
  readonly x:Float64Array;readonly z:Float64Array;readonly s:Float64Array;readonly length:number;readonly n:number;
  readonly closed:boolean;
  constructor(points:readonly P2[],o:{closed?:boolean;straight?:boolean;step?:number}={}){
    this.closed=!!o.closed;const raw:P2[]=[];
    if(o.straight){for(const p of points)raw.push(p);if(o.closed)raw.push(points[0]);}
    else{const c=new THREE.CatmullRomCurve3(points.map(p=>new THREE.Vector3(p[0],0,p[1])),this.closed,'centripetal'),m=points.length*40;for(let i=0;i<=m;i++){const q=c.getPoint(i/m);raw.push([q.x,q.z]);}}
    const at=[0];for(let i=1;i<raw.length;i++)at.push(at[i-1]+Math.hypot(raw[i][0]-raw[i-1][0],raw[i][1]-raw[i-1][1]));
    this.length=at[at.length-1];
    if(o.straight){this.n=raw.length;this.x=Float64Array.from(raw,p=>p[0]);this.z=Float64Array.from(raw,p=>p[1]);this.s=Float64Array.from(at);return;}
    const n=this.n=Math.max(2,Math.ceil(this.length/(o.step??.06))+1);this.x=new Float64Array(n);this.z=new Float64Array(n);this.s=new Float64Array(n);let k=0;
    for(let i=0;i<n;i++){const d=this.length*i/(n-1);while(k<at.length-2&&at[k+1]<d)k++;const t=clamp((d-at[k])/Math.max(1e-9,at[k+1]-at[k]),0,1);this.x[i]=mix(raw[k][0],raw[k+1][0],t);this.z[i]=mix(raw[k][1],raw[k+1][1],t);this.s[i]=d;}
  }
  private seg(d:number){let a=0,b=this.n-1;while(b-a>1){const m=(a+b)>>1;if(this.s[m]<=d)a=m;else b=m;}return a;}
  at(d:number):[number,number]{d=clamp(d,0,this.length);const i=this.seg(d),t=(d-this.s[i])/Math.max(1e-9,this.s[i+1]-this.s[i]);return [mix(this.x[i],this.x[i+1],t),mix(this.z[i],this.z[i+1],t)];}
  /** Unit direction of travel. */
  dir(d:number):[number,number]{const e=.05,a=this.at(this.closed?((d-e)+this.length)%this.length:d-e),b=this.at(this.closed?(d+e)%this.length:d+e),l=Math.hypot(b[0]-a[0],b[1]-a[1])||1;return [(b[0]-a[0])/l,(b[1]-a[1])/l];}
  /** What lies to the right of somebody walking along the curve. */
  right(d:number):[number,number]{const [x,z]=this.dir(d);return [z,-x];}
  near(x:number,z:number){let best=1e9,at=0;for(let i=0;i<this.n-1;i++){const ax=this.x[i],az=this.z[i],bx=this.x[i+1]-ax,bz=this.z[i+1]-az,t=clamp(((x-ax)*bx+(z-az)*bz)/Math.max(1e-12,bx*bx+bz*bz),0,1),q=(ax+bx*t-x)**2+(az+bz*t-z)**2;if(q<best){best=q;at=this.s[i]+(this.s[i+1]-this.s[i])*t;}}return {s:at,d:Math.sqrt(best)};}
  points(a=0,b=this.length,step=.15):[number,number][]{const n=Math.max(1,Math.ceil(Math.abs(b-a)/step));return Array.from({length:n+1},(_,i)=>this.at(mix(a,b,i/n)));}
  /** The same curve k metres to the right. */
  offset(k:number,step=.12):Line{const n=Math.max(2,Math.ceil(this.length/step)),p:P2[]=[];for(let i=0;i<=n;i++){const d=this.length*i/n,q=this.at(d),r=this.right(d);p.push([q[0]+r[0]*k,q[1]+r[1]*k]);}return new Line(p,{straight:true});}
}
export const circle=(x:number,z:number,r:number,n=64):[number,number][]=>Array.from({length:n},(_,i)=>{const a=i/n*Math.PI*2;return [x+Math.cos(a)*r,z+Math.sin(a)*r];});
export function inside(poly:readonly P2[],x:number,z:number){let r=false;for(let i=0,j=poly.length-1;i<poly.length;j=i++){const a=poly[i],b=poly[j];if((a[1]>z)!==(b[1]>z)&&x<(b[0]-a[0])*(z-a[1])/(b[1]-a[1])+a[0])r=!r;}return r;}
/** Nearest point of a closed outline. */
export function rim(poly:readonly P2[],x:number,z:number){let best=1e18,q:[number,number]=[x,z];for(let i=0,j=poly.length-1;i<poly.length;j=i++){const a=poly[j],b=poly[i],u=b[0]-a[0],v=b[1]-a[1],t=clamp(((x-a[0])*u+(z-a[1])*v)/Math.max(1e-12,u*u+v*v),0,1),px=a[0]+u*t,pz=a[1]+v*t,d=(px-x)**2+(pz-z)**2;if(d<best){best=d;q=[px,pz];}}return {d:Math.sqrt(best),p:q};}

export interface Chart{x:number;y:number;w:number;h:number}
export interface Sheet{
  name:string;bucket:Bucket;look:Finish;
  /** Extent of the pattern in metres, and light-map texels per metre. */
  s0:number;s1:number;t0:number;t1:number;density:number;
  at:(s:number,t:number)=>V3;normal:(s:number,t:number)=>V3;
  outline:readonly P2[];holes:readonly (readonly P2[])[];
  pos:number[];nrm:number[];uv:number[];st:number[];idx:number[];chart:Chart;
}
export interface SheetOptions{name?:string;bucket?:Bucket;holes?:readonly (readonly P2[])[];ds?:number;dt?:number;density?:number;tile?:(s:number,t:number)=>P2}

export const ATLAS=1024;
const clip=(poly:P2[],axis:0|1,at:number,keep:1|-1):P2[]=>{const out:P2[]=[];for(let i=0;i<poly.length;i++){const a=poly[i],b=poly[(i+1)%poly.length],da=(a[axis]-at)*keep,db=(b[axis]-at)*keep;if(da>=-1e-9)out.push(a);if((da>1e-9&&db<-1e-9)||(da<-1e-9&&db>1e-9)){const t=da/(da-db);out.push([a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t]);}}return out;};
function sliced(poly:P2[],axis:0|1,step:number,from:number):P2[][]{
  let lo=Infinity,hi=-Infinity;for(const p of poly){lo=Math.min(lo,p[axis]);hi=Math.max(hi,p[axis]);}
  const a=Math.floor((lo-from)/step+1e-6),b=Math.ceil((hi-from)/step-1e-6);if(b-a<=1)return [poly];const out:P2[][]=[];
  for(let k=a;k<b;k++){let q=poly;if(k>a)q=clip(q,axis,from+k*step,1);if(k<b-1)q=clip(q,axis,from+(k+1)*step,-1);if(q.length>2)out.push(q);}return out;
}

export class Builder{
  readonly sheets:Sheet[]=[];
  /** Cut a flat pattern (s,t in metres), punch the holes, bend it into the room. */
  sheet(look:Finish,outline:readonly P2[],at:Sheet['at'],normal:Sheet['normal'],o:SheetOptions={}):Sheet{
    const holes=o.holes??[],flat=[outline,...holes].flat(),faces=THREE.ShapeUtils.triangulateShape(outline.map(p=>new THREE.Vector2(p[0],p[1])),holes.map(h=>h.map(p=>new THREE.Vector2(p[0],p[1]))));
    let s0=Infinity,s1=-Infinity,t0=Infinity,t1=-Infinity;for(const p of outline){s0=Math.min(s0,p[0]);s1=Math.max(s1,p[0]);t0=Math.min(t0,p[1]);t1=Math.max(t1,p[1]);}
    const sh:Sheet={name:o.name??'sheet',bucket:o.bucket??'shell',look,s0,s1,t0,t1,density:o.density??10,at,normal,outline,holes,pos:[],nrm:[],uv:[],st:[],idx:[],chart:{x:0,y:0,w:2,h:2}};
    const seen=new Map<number,number>(),vertex=(p:P2)=>{const key=Math.round((p[0]-s0)*4e3)*1048576+Math.round((p[1]-t0)*4e3);let i=seen.get(key);if(i!==undefined)return i;i=sh.pos.length/3;seen.set(key,i);const q=at(p[0],p[1]),n=normal(p[0],p[1]);sh.pos.push(q[0],q[1],q[2]);sh.nrm.push(n[0],n[1],n[2]);const [u,v]=o.tile?o.tile(p[0],p[1]):p;if(look.turn)sh.uv.push(v/look.k,u/look.k);else sh.uv.push(u/look.k,v/look.k);sh.st.push(p[0],p[1]);return i;};
    /* (no piece is much longer than a metre: seen from under water every straight line is a curve) */const ds=o.ds??(s1-s0>1.5?1.1:0),dt=o.dt??(t1-t0>1.5?1.1:0);
    for(const f of faces){let parts:P2[][]=[[flat[f[0]],flat[f[1]],flat[f[2]]]];if(ds)parts=parts.flatMap(q=>sliced(q,0,ds,s0));if(dt)parts=parts.flatMap(q=>sliced(q,1,dt,t0));
      for(const q of parts){const v=q.map(vertex);for(let i=1;i<v.length-1;i++){const a=v[0],b=v[i],c=v[i+1];if(a===b||b===c||a===c)continue;const A=sh.pos,p:V3=[A[a*3],A[a*3+1],A[a*3+2]],e:V3=[A[b*3]-p[0],A[b*3+1]-p[1],A[b*3+2]-p[2]],g:V3=[A[c*3]-p[0],A[c*3+1]-p[1],A[c*3+2]-p[2]],n=cross(e,g),l=len(n);if(l<1e-9)continue;const N=sh.nrm,d=n[0]*(N[a*3]+N[b*3]+N[c*3])+n[1]*(N[a*3+1]+N[b*3+1]+N[c*3+1])+n[2]*(N[a*3+2]+N[b*3+2]+N[c*3+2]);if(d>=0)sh.idx.push(a,b,c);else sh.idx.push(a,c,b);}}}
    this.sheets.push(sh);return sh;
  }
  /** Upright wall over a plan curve. facing 1: the side to the right of travel. */
  wall(look:Finish,line:Line,o:SheetOptions&{from?:number;to?:number;y0:number|((s:number)=>number);y1:number|((s:number)=>number);facing?:1|-1;lean?:(s:number,y:number)=>number}){
    const a=o.from??0,b=o.to??line.length,side=o.facing??1,lo=typeof o.y0==='number'?()=>o.y0 as number:o.y0,hi=typeof o.y1==='number'?()=>o.y1 as number:o.y1,flat=typeof o.y0==='number'&&typeof o.y1==='number',n=flat?1:Math.max(1,Math.ceil((b-a)/.12)),ring:P2[]=[];
    for(let i=0;i<=n;i++){const s=mix(a,b,i/n);ring.push([s,lo(s)]);}for(let i=n;i>=0;i--){const s=mix(a,b,i/n);ring.push([s,hi(s)]);}
    const at=(s:number,y:number):V3=>{const [x,z]=line.at(s);if(!o.lean)return [x,y,-z];const r=line.right(s),k=o.lean(s,y);return [x+r[0]*k,y,-(z+r[1]*k)];},normal=(s:number):V3=>{const r=line.right(s);return [r[0]*side,0,-r[1]*side];};
    return this.sheet(look,ring,at,normal,{ds:.2,...o});
  }
  /** Horizontal sheet over a plan outline. */
  level(look:Finish,outline:readonly P2[],y:number|((x:number,z:number)=>number),up:boolean,o:SheetOptions={}){
    const h=typeof y==='number'?()=>y:y;return this.sheet(look,outline,(x,z)=>[x,h(x,z),-z],()=>[0,up?1:-1,0],o);
  }
  /** Any smooth surface over a rectangle of w × h metres; f gets metres. */
  patch(look:Finish,w:number,h:number,f:(s:number,t:number)=>V3,nu:number,nv:number,o:SheetOptions&{flip?:boolean;normal?:Sheet['normal']}={}){
    const k=o.flip?-1:1,normal=o.normal??((s:number,t:number):V3=>{for(let q=0;q<4;q++){const e=2e-3*Math.max(w,h),S=clamp(s,q*.02*w,w-q*.02*w),T=clamp(t,q*.02*h,h-q*.02*h),n=cross(sub(f(Math.min(w,S+e),T),f(Math.max(0,S-e),T)),sub(f(S,Math.min(h,T+e)),f(S,Math.max(0,T-e)))),l=len(n);if(l>1e-10)return [n[0]/l*k,n[1]/l*k,n[2]/l*k];}return [0,k,0];});
    return this.sheet(look,[[0,0],[w,0],[w,h],[0,h]],f,normal,{ds:w/nu,dt:h/nv,...o});
  }
  /** A band that follows a chain of points; across is added to go from its first edge to its second. */
  band(look:Finish,points:readonly V3[],across:(i:number,t:number)=>V3,width:number,o:SheetOptions&{flip?:boolean;normal?:(i:number,t:number)=>V3;nv?:number}={}){
    const at=[0];for(let i=1;i<points.length;i++)at.push(at[i-1]+len(sub(points[i],points[i-1])));const L=at[at.length-1],where=(s:number)=>{let i=0;while(i<points.length-2&&at[i+1]<s)i++;return i+clamp((s-at[i])/Math.max(1e-9,at[i+1]-at[i]),0,1);};
    const P=(q:number):V3=>{const i=Math.min(points.length-2,Math.floor(q)),t=q-i,a=points[i],b=points[i+1];return [mix(a[0],b[0],t),mix(a[1],b[1],t),mix(a[2],b[2],t)];},f=(s:number,t:number):V3=>{const q=where(s),p=P(q),d=across(q,t/width);return [p[0]+d[0],p[1]+d[1],p[2]+d[2]];};
    const n=o.normal,k=o.flip?-1:1;return this.patch(look,L,width,f,points.length-1,o.nv??1,{...o,...(n?{normal:(s:number,t:number)=>{const v=n(where(s),t/width);return [v[0]*k,v[1]*k,v[2]*k];}}:{}),...{ds:L/Math.max(1,points.length-1)}});
  }
  /** Give every sheet its place in the light map. The order is fixed, so the baker and the game agree. */
  pack():number{
    const list=this.sheets.map((s,i)=>{s.chart.w=Math.max(2,Math.ceil((s.s1-s.s0)*s.density)+1);s.chart.h=Math.max(2,Math.ceil((s.t1-s.t0)*s.density)+1);if(s.chart.w>ATLAS)s.chart.w=ATLAS;return {s,i};}).sort((a,b)=>b.s.chart.h-a.s.chart.h||b.s.chart.w-a.s.chart.w||a.i-b.i);
    // skyline, lowest place first
    let sky:{x:number;y:number;w:number}[]=[{x:0,y:0,w:ATLAS}],top=0;
    for(const {s} of list){const {w,h}=s.chart;let best=-1,by=1e9,bx=0;for(let i=0;i<sky.length;i++){const x=sky[i].x;if(x+w>ATLAS)break;let y=0,r=w,j=i;while(r>0&&j<sky.length){y=Math.max(y,sky[j].y);r-=sky[j].w;j++;}if(r<=0&&y<by){by=y;best=i;bx=x;}}
      if(best<0)throw new Error('light map: no room for '+s.name);s.chart.x=bx;s.chart.y=by;top=Math.max(top,by+h);const next:{x:number;y:number;w:number}[]=[];for(const q of sky){if(q.x+q.w<=bx||q.x>=bx+w){next.push(q);continue;}if(q.x<bx)next.push({x:q.x,y:q.y,w:bx-q.x});if(q.x+q.w>bx+w)next.push({x:bx+w,y:q.y,w:q.x+q.w-bx-w});}next.push({x:bx,y:by+h,w});next.sort((a,b)=>a.x-b.x);sky=[];for(const q of next){const l=sky[sky.length-1];if(l&&l.y===q.y&&l.x+l.w===q.x)l.w+=q.w;else sky.push({...q});}}
    return top;
  }
  /** One geometry for each bucket. */
  build(height:number):Partial<Record<Bucket,THREE.BufferGeometry>>{
    const out:Partial<Record<Bucket,THREE.BufferGeometry>>={};
    for(const bucket of ['shell','basin'] as const){const list=this.sheets.filter(s=>s.bucket===bucket);let n=0,m=0;for(const s of list){n+=s.pos.length/3;m+=s.idx.length;}if(!m)continue;
      const pos=new Float32Array(n*3),nrm=new Int16Array(n*4),uv=new Float32Array(n*2),lit=new Float32Array(n*2),tint=new Uint8Array(n*4),mat=new Uint8Array(n*4),idx=new Uint32Array(m);let v=0,k=0;
      for(const s of list){const c=s.look.c,q=s.chart;pos.set(s.pos,v*3);uv.set(s.uv,v*2);for(let i=0;i<s.pos.length/3;i++){const j=v+i;for(let a=0;a<3;a++)nrm[j*4+a]=Math.round(s.nrm[i*3+a]*32767);lit[j*2]=(q.x+.5+(s.st[i*2]-s.s0)/Math.max(1e-6,s.s1-s.s0)*(q.w-1))/ATLAS;lit[j*2+1]=(q.y+.5+(s.st[i*2+1]-s.t0)/Math.max(1e-6,s.t1-s.t0)*(q.h-1))/height;tint.set([c>>16,c>>8&255,c&255,255],j*4);mat.set([M[s.look.m],Math.round(s.look.gloss*255),Math.round(s.look.glow*255),0],j*4);}
        for(const i of s.idx)idx[k++]=v+i;v+=s.pos.length/3;}
      const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(pos,3));g.setAttribute('nrm',new THREE.BufferAttribute(nrm,4,true));g.setAttribute('uv',new THREE.BufferAttribute(uv,2));g.setAttribute('lit',new THREE.BufferAttribute(lit,2));g.setAttribute('tint',new THREE.BufferAttribute(tint,4,true));g.setAttribute('mat',new THREE.BufferAttribute(mat,4,true));g.setIndex(new THREE.BufferAttribute(idx,1));g.computeBoundingSphere();g.computeBoundingBox();out[bucket]=g;}
    return out;
  }
}

/** Small things: rails, pots, chairs, leaves. They take their light from the air instead of from a map. */
class Pile{
  n=0;ni=0;pos=new Float32Array(3*1024);uv=new Float32Array(2*1024);nrm=new Int16Array(4*1024);tint=new Uint8Array(4*1024);mat=new Uint8Array(4*1024);idx=new Uint32Array(3*2048);
  room(v:number,i:number){if((this.n+v)*3>this.pos.length){const cap=Math.max(this.n+v,this.pos.length/3*2),g=<T extends Float32Array|Int16Array|Uint8Array>(a:T,k:number)=>{const b=new (a.constructor as new(n:number)=>T)(cap*k);b.set(a as never);return b;};this.pos=g(this.pos,3);this.uv=g(this.uv,2);this.nrm=g(this.nrm,4);this.tint=g(this.tint,4);this.mat=g(this.mat,4);}if(this.ni+i>this.idx.length){const b=new Uint32Array(Math.max(this.ni+i,this.idx.length*2));b.set(this.idx);this.idx=b;}}
}
export class Mesher{
  bucket:Bucket='prop';zone='';sway=0;readonly piles=new Map<string,Pile>();
  private m=[1,0,0,0, 0,1,0,0, 0,0,1,0];private readonly stack:number[][]=[];
  private into(t:number[],fn:()=>void){const m=this.m,r=new Array<number>(12);for(let i=0;i<3;i++){const a=m[i*4],b=m[i*4+1],c=m[i*4+2];for(let j=0;j<4;j++)r[i*4+j]=a*t[j]+b*t[4+j]+c*t[8+j]+(j===3?m[i*4+3]:0);}this.stack.push(m);this.m=r;fn();this.m=this.stack.pop()!;}
  /** Origin in world coordinates, turned by ry about the vertical. */
  at(x:number,y:number,z:number,ry:number,fn:()=>void,scale=1){const c=Math.cos(ry)*scale,s=Math.sin(ry)*scale;this.into([c,0,s,x, 0,scale,0,y, -s,0,c,z],fn);}
  tilt(x:number,y:number,z:number,rx:number,rz:number,fn:()=>void){const a=Math.cos(rx),b=Math.sin(rx),c=Math.cos(rz),s=Math.sin(rz);this.into([c,-s,0,x, a*s,a*c,-b,y, b*s,b*c,a,z],fn);}
  /** Axes given as columns: u to the right, v up, w towards the viewer. */
  frame(o:V3,u:V3,v:V3,w:V3,fn:()=>void){this.into([u[0],v[0],w[0],o[0],u[1],v[1],w[1],o[1],u[2],v[2],w[2],o[2]],fn);}
  world(x:number,y:number,z:number):[number,number,number]{const m=this.m;return [m[0]*x+m[1]*y+m[2]*z+m[3],m[4]*x+m[5]*y+m[6]*z+m[7],m[8]*x+m[9]*y+m[10]*z+m[11]];}
  in(bucket:Bucket,fn:()=>void){const b=this.bucket;this.bucket=bucket;fn();this.bucket=b;}
  named(zone:string,fn:()=>void){const z=this.zone;this.zone=zone;fn();this.zone=z;}
  open(v:number,i:number){const key=this.zone+'|'+this.bucket;let b=this.piles.get(key);if(!b)this.piles.set(key,b=new Pile());b.room(v,i);return b;}
  put(b:Pile,x:number,y:number,z:number,nx:number,ny:number,nz:number,u:number,v:number,p:Finish,sway=this.sway,c=p.c){
    const m=this.m,i=b.n++,i3=i*3,i4=i*4;b.pos[i3]=m[0]*x+m[1]*y+m[2]*z+m[3];b.pos[i3+1]=m[4]*x+m[5]*y+m[6]*z+m[7];b.pos[i3+2]=m[8]*x+m[9]*y+m[10]*z+m[11];
    const a=m[0]*nx+m[1]*ny+m[2]*nz,d=m[4]*nx+m[5]*ny+m[6]*nz,e=m[8]*nx+m[9]*ny+m[10]*nz,l=32767/(Math.hypot(a,d,e)||1);b.nrm[i4]=Math.round(a*l);b.nrm[i4+1]=Math.round(d*l);b.nrm[i4+2]=Math.round(e*l);b.nrm[i4+3]=Math.round(clamp(sway,0,1)*32767);
    b.uv[i*2]=u/p.k;b.uv[i*2+1]=v/p.k;b.tint[i4]=c>>16;b.tint[i4+1]=c>>8&255;b.tint[i4+2]=c&255;b.tint[i4+3]=255;b.mat[i4]=M[p.m];b.mat[i4+1]=Math.round(p.gloss*255);b.mat[i4+2]=Math.round(p.glow*255);b.mat[i4+3]=0;return i;
  }
  /** Counter-clockwise seen from the front. */
  quad(a:V3,b:V3,c:V3,d:V3,p:Finish,o:{uv?:readonly number[];n?:V3;sway?:readonly number[]}={}){
    const q=this.open(4,6),n=o.n??norm(cross(sub(c,a),sub(d,b))),ax=Math.abs(n[0]),ay=Math.abs(n[1]),az=Math.abs(n[2]),pts=[a,b,c,d],f=q.n;
    for(let i=0;i<4;i++){const v=pts[i],s=o.uv?o.uv[i*2]:az>=ax&&az>=ay?v[0]:ax>=ay?-v[2]*Math.sign(n[0]):v[0],t=o.uv?o.uv[i*2+1]:ay>ax&&ay>az?-v[2]:v[1];this.put(q,v[0],v[1],v[2],n[0],n[1],n[2],s,t,p,o.sway?o.sway[i]:this.sway);}
    const x=q.idx;x[q.ni++]=f;x[q.ni++]=f+1;x[q.ni++]=f+2;x[q.ni++]=f;x[q.ni++]=f+2;x[q.ni++]=f+3;
  }
  box(x0:number,y0:number,z0:number,x1:number,y1:number,z1:number,p:Finish,faces='lrbtkf'){
    if(faces.includes('f'))this.quad([x0,y0,z1],[x1,y0,z1],[x1,y1,z1],[x0,y1,z1],p);if(faces.includes('k'))this.quad([x1,y0,z0],[x0,y0,z0],[x0,y1,z0],[x1,y1,z0],p);
    if(faces.includes('l'))this.quad([x0,y0,z0],[x0,y0,z1],[x0,y1,z1],[x0,y1,z0],p);if(faces.includes('r'))this.quad([x1,y0,z1],[x1,y0,z0],[x1,y1,z0],[x1,y1,z1],p);
    if(faces.includes('t'))this.quad([x0,y1,z1],[x1,y1,z1],[x1,y1,z0],[x0,y1,z0],p);if(faces.includes('b'))this.quad([x0,y0,z0],[x1,y0,z0],[x1,y0,z1],[x0,y0,z1],p);
  }
  /** Any smooth surface over the unit square. */
  sheet(f:(u:number,v:number)=>V3,nu:number,nv:number,p:Finish,o:{two?:boolean;flip?:boolean;uv?:(u:number,v:number)=>P2;sway?:(u:number,v:number)=>number}={}){
    const normal=(u:number,v:number):V3=>{const e=1e-3;for(let k=0;k<5;k++){const s=k*.012*(1+k),a=u+(u<.5?s:-s),b=v+(v<.5?s:-s),n=cross(sub(f(Math.min(1,a+e),b),f(Math.max(0,a-e),b)),sub(f(a,Math.min(1,b+e)),f(a,Math.max(0,b-e)))),l=len(n);if(l>1e-11)return [n[0]/l,n[1]/l,n[2]/l];}return [0,1,0];};
    for(const side of o.two?[1,-1]:[o.flip?-1:1]){const b=this.open((nu+1)*(nv+1),nu*nv*6),first=b.n;
      for(let j=0;j<=nv;j++)for(let i=0;i<=nu;i++){const u=i/nu,v=j/nv,q=f(u,v),n=normal(u,v),t=o.uv?o.uv(u,v):[u,v] as const;this.put(b,q[0],q[1],q[2],n[0]*side,n[1]*side,n[2]*side,t[0],t[1],p,o.sway?o.sway(u,v):this.sway);}
      for(let j=0;j<nv;j++)for(let i=0;i<nu;i++){const k=first+j*(nu+1)+i,l=k+1,m=l+nu+1,r=k+nu+1,x=b.idx;if(side>0){x[b.ni++]=k;x[b.ni++]=l;x[b.ni++]=m;x[b.ni++]=k;x[b.ni++]=m;x[b.ni++]=r;}else{x[b.ni++]=k;x[b.ni++]=m;x[b.ni++]=l;x[b.ni++]=k;x[b.ni++]=r;x[b.ni++]=m;}}}
  }
  /** Turned on a lathe around +y; profile [radius, height] from the bottom up. Smooth where the profile bends gently. */
  lathe(x:number,y:number,z:number,profile:readonly P2[],p:Finish,seg=24){
    const n=profile.length,N:P2[][]=[];for(let i=0;i<n-1;i++){const a=profile[i],b=profile[i+1],l=Math.hypot(b[0]-a[0],b[1]-a[1])||1;N.push([[(b[1]-a[1])/l,(a[0]-b[0])/l],[(b[1]-a[1])/l,(a[0]-b[0])/l]]);}
    for(let i=1;i<n-1;i++){const a=N[i-1][1],b=N[i][0];if(a[0]*b[0]+a[1]*b[1]>.72){const m:[number,number]=[a[0]+b[0],a[1]+b[1]],l=Math.hypot(m[0],m[1]);N[i-1][1]=N[i][0]=[m[0]/l,m[1]/l];}}
    let along=0;for(let i=0;i<n-1;i++){const [r0,h0]=profile[i],[r1,h1]=profile[i+1],l=Math.hypot(r1-r0,h1-h0);if(l<1e-6)continue;const b=this.open((seg+1)*2,seg*6),f=b.n,R=Math.max(r0,r1);
      for(let k=0;k<=seg;k++){const a=k/seg*Math.PI*2,s=Math.sin(a),c=Math.cos(a);this.put(b,x+s*r0,y+h0,z+c*r0,s*N[i][0][0],N[i][0][1],c*N[i][0][0],a*R,along,p);this.put(b,x+s*r1,y+h1,z+c*r1,s*N[i][1][0],N[i][1][1],c*N[i][1][0],a*R,along+l,p);}
      for(let k=0;k<seg;k++){const q=f+k*2,t=b.idx;t[b.ni++]=q;t[b.ni++]=q+2;t[b.ni++]=q+3;t[b.ni++]=q;t[b.ni++]=q+3;t[b.ni++]=q+1;}along+=l;}
  }
  cyl(x:number,y:number,z:number,r:number,h:number,p:Finish,seg=20,top=r){this.lathe(x,y,z,[[0,0],[r,0],[top,h],[0,h]],p,seg);}
  tube(points:readonly V3[],r:number|readonly number[],p:Finish,seg=10,caps=false,closed=false){
    const n=points.length,b=this.open(n*(seg+1)+(caps?2*(seg+2):0),(n-1)*seg*6+(caps?seg*6:0)),f=b.n;let up:V3=[0,1,0],along=0;const rings:{o:V3;t:V3;s:V3;q:V3;R:number}[]=[];
    for(let i=0;i<n;i++){const t=norm(sub(points[closed?(i+1)%(n-1):Math.min(n-1,i+1)],points[closed?(i-1+n-1)%(n-1):Math.max(0,i-1)]));if(i===0&&Math.abs(t[1])>.94)up=[1,0,0];const s=norm(cross(t,up)),q=cross(s,t);up=q;const R=typeof r==='number'?r:r[i];if(i)along+=len(sub(points[i],points[i-1]));rings.push({o:points[i],t,s,q,R});
      for(let k=0;k<=seg;k++){const a=k/seg*Math.PI*2,c=Math.cos(a),d=Math.sin(a),x=s[0]*c+q[0]*d,y=s[1]*c+q[1]*d,z=s[2]*c+q[2]*d,o=points[i];this.put(b,o[0]+x*R,o[1]+y*R,o[2]+z*R,x,y,z,a*R,along,p);}}
    for(let i=0;i<n-1;i++)for(let k=0;k<seg;k++){const a=f+i*(seg+1)+k,c=a+seg+1,x=b.idx;x[b.ni++]=a;x[b.ni++]=c+1;x[b.ni++]=a+1;x[b.ni++]=a;x[b.ni++]=c;x[b.ni++]=c+1;}
    if(caps)for(const [g,sg] of [[rings[0],-1],[rings[n-1],1]] as const){const c=this.put(b,g.o[0],g.o[1],g.o[2],g.t[0]*sg,g.t[1]*sg,g.t[2]*sg,0,0,p),e=b.n;for(let k=0;k<=seg;k++){const a=k/seg*Math.PI*2,C=Math.cos(a),D=Math.sin(a);this.put(b,g.o[0]+(g.s[0]*C+g.q[0]*D)*g.R,g.o[1]+(g.s[1]*C+g.q[1]*D)*g.R,g.o[2]+(g.s[2]*C+g.q[2]*D)*g.R,g.t[0]*sg,g.t[1]*sg,g.t[2]*sg,C*g.R,D*g.R,p);}for(let k=0;k<seg;k++){const x=b.idx;x[b.ni++]=c;if(sg>0){x[b.ni++]=e+k+1;x[b.ni++]=e+k;}else{x[b.ni++]=e+k;x[b.ni++]=e+k+1;}}}
  }
  sphere(x:number,y:number,z:number,r:number,p:Finish,seg=20,sy=1){this.sheet((u,v)=>{const a=u*Math.PI*2,e=(v-.5)*Math.PI;return [x+Math.sin(a)*Math.cos(e)*r,y+Math.sin(e)*r*sy,z+Math.cos(a)*Math.cos(e)*r];},seg,Math.max(6,seg>>1),p,{uv:(u,v)=>[u*r*6.28,v*r*3.14]});}
  /** Box with rounded vertical corners and softened edges: cushions, pads, plinths. */
  pad(x0:number,y0:number,z0:number,x1:number,y1:number,z1:number,r:number,p:Finish,e=.02,seg=6){
    const ring=(k:number):P2[]=>{const q=Math.max(.001,r-k),c=[[x1-r,z1-r],[x0+r,z1-r],[x0+r,z0+r],[x1-r,z0+r]],o:P2[]=[];c.forEach(([cx,cz],i)=>{for(let j=0;j<=seg;j++){const a=(i+j/seg)*Math.PI/2;o.push([cx+Math.cos(a)*q,cz+Math.sin(a)*q]);}});return o;};
    const levels:[number,number][]=[[e,y0],[e*.3,y0+e*.3],[0,y0+e],[0,y1-e],[e*.3,y1-e*.3],[e,y1]],R=levels.map(l=>ring(l[0])),n=R[0].length,mx=(x0+x1)/2,mz=(z0+z1)/2;
    for(let i=0;i<levels.length-1;i++)for(let k=0;k<n;k++){const a=R[i][k],b=R[i][(k+1)%n],c=R[i+1][(k+1)%n],d=R[i+1][k];if(Math.hypot(a[0]-b[0],a[1]-b[1])<1e-6)continue;this.quad([b[0],levels[i][1],b[1]],[a[0],levels[i][1],a[1]],[d[0],levels[i+1][1],d[1]],[c[0],levels[i+1][1],c[1]],p);}
    for(const [y,ny,l] of [[y0,-1,R[0]],[y1,1,R[R.length-1]]] as const){const b=this.open(n+1,n*3),c=this.put(b,mx,y,mz,0,ny,0,mx,mz,p);for(const q of l)this.put(b,q[0],y,q[1],0,ny,0,q[0],q[1],p);for(let k=0;k<n;k++){const x=b.idx;x[b.ni++]=c;if(ny>0){x[b.ni++]=c+1+(k+1)%n;x[b.ni++]=c+1+k;}else{x[b.ni++]=c+1+k;x[b.ni++]=c+1+(k+1)%n;}}}
  }
  build():{zone:string;bucket:Bucket;geometry:THREE.BufferGeometry}[]{
    const out:{zone:string;bucket:Bucket;geometry:THREE.BufferGeometry}[]=[];
    for(const [key,b] of this.piles){if(!b.ni)continue;const [zone,bucket]=key.split('|'),g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(b.pos.slice(0,b.n*3),3));g.setAttribute('uv',new THREE.BufferAttribute(b.uv.slice(0,b.n*2),2));g.setAttribute('nrm',new THREE.BufferAttribute(b.nrm.slice(0,b.n*4),4,true));g.setAttribute('tint',new THREE.BufferAttribute(b.tint.slice(0,b.n*4),4,true));g.setAttribute('mat',new THREE.BufferAttribute(b.mat.slice(0,b.n*4),4,true));g.setIndex(new THREE.BufferAttribute(b.n<65536?new Uint16Array(b.idx.subarray(0,b.ni)):b.idx.slice(0,b.ni),1));g.computeBoundingSphere();g.computeBoundingBox();out.push({zone,bucket:bucket as Bucket,geometry:g});}
    this.piles.clear();return out;
  }
}
