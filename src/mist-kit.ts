import * as THREE from 'three';
import {TAU, mix, type XYZ} from './mist-plan.ts';

/** One paint index per vertex. Geometry is batched by spatial district rather than
 * colour. All colours below are in display space, as on the exposure chart. */
export const IRON=0,WORKS=1,WINDOWS=2,STEEL=3,LIT=4,ENAMEL=5,GLASS=6,CHROME=7,
  WEAVE=8,SKIN=9,HAIR=10,CEMENT=11,RUBBER=12,SHUTTER=13,SKIRT=14;
export const rgb=(v:number):XYZ=>[((v>>>16)&255)/255,((v>>>8)&255)/255,(v&255)/255];
export function tint(v:number,amount:number){
  const [r,g,b]=rgb(v),c=(n:number)=>Math.min(255,Math.round(255*amount*n));
  return (c(r)<<16)|(c(g)<<8)|c(b);
}
export const add=(a:XYZ,b:XYZ):XYZ=>[a[0]+b[0],a[1]+b[1],a[2]+b[2]];
export const scale=(a:XYZ,k:number):XYZ=>[a[0]*k,a[1]*k,a[2]*k];
export const sub=(a:XYZ,b:XYZ):XYZ=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]];
export const norm=(v:XYZ)=>scale(v,1/(Math.hypot(...v)||1));
export const cross=(a:XYZ,b:XYZ):XYZ=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
export const blend=(a:XYZ,b:XYZ,t:number):XYZ=>[mix(a[0],b[0],t),mix(a[1],b[1],t),mix(a[2],b[2],t)];
const Y:XYZ=[0,1,0],X:XYZ=[1,0,0];
const roundCache=new Map<number,[number,number][]>();
function ring(n:number){
  let r=roundCache.get(n);
  if(!r){r=Array.from({length:n+1},(_,i)=>[Math.cos(i*TAU/n),Math.sin(i*TAU/n)]);roundCache.set(n,r);}
  return r;
}
export type Profile=readonly (readonly [number,number])[];
export type Shell=(angle:number,f:number,j:number,i:number)=>XYZ;
export class Batch {
  private p:number[]=[];
  private n:number[]=[];
  private c:number[]=[];
  private uv:number[]=[];
  private id:number[]=[];
  private ix:number[]=[];
  get count(){return this.id.length;}
  vertex(p:XYZ,normal:XYZ,c:XYZ,kind:number,u:number,v:number){
    this.p.push(p[0],p[1],p[2]);this.n.push(normal[0],normal[1],normal[2]);
    this.c.push(c[0],c[1],c[2]);this.uv.push(u,v);this.id.push(kind);
  }
  quad(a:XYZ,b:XYZ,c:XYZ,d:XYZ,col:number,kind=IRON,uw=1,vh=1,ou=0,ov=0){
    const v=rgb(col),n=norm(cross(sub(b,a),sub(d,a))),k=this.count;
    this.vertex(a,n,v,kind,ou,ov);this.vertex(b,n,v,kind,ou+uw,ov);
    this.vertex(c,n,v,kind,ou+uw,ov+vh);this.vertex(d,n,v,kind,ou,ov+vh);
    this.ix.push(k,k+1,k+2,k,k+2,k+3);
  }
  box(x:number,y:number,z:number,w:number,h:number,d:number,col:number,kind=IRON,unit=4,ou=0,ov=0){
    const a=x-w*.5,b=x+w*.5,l=y-h*.5,t=y+h*.5,f=z+d*.5,r=z-d*.5;
    const u=w/unit,v=h/unit,q=d/unit;
    this.quad([a,l,f],[b,l,f],[b,t,f],[a,t,f],col,kind,u,v,ou,ov);
    this.quad([b,l,r],[a,l,r],[a,t,r],[b,t,r],col,kind,u,v,ou,ov);
    this.quad([b,l,f],[b,l,r],[b,t,r],[b,t,f],col,kind,q,v,ou,ov);
    this.quad([a,l,r],[a,l,f],[a,t,f],[a,t,r],col,kind,q,v,ou,ov);
    const top=kind===WORKS||kind===WINDOWS?STEEL:kind;
    this.quad([a,t,f],[b,t,f],[b,t,r],[a,t,r],col,top,u,q);
    this.quad([a,l,r],[b,l,r],[b,l,f],[a,l,f],col,top,u,q);
  }
  private grid(k:number,n:number,m:number){
    for(let j=0;j<m;j++)for(let i=0;i<n;i++){
      const a=k+j*(n+1)+i,b=a+n+1;
      this.ix.push(a,a+1,b,b,a+1,b+1);
    }
  }
  /** Continuous swept cylinder through any number of bends. Parallel transport
   * avoids a pinched seam at the top of a vertical stack. */
  sweep(points:XYZ[],r:number|number[],col:number,kind=IRON,n=8,cap=false,unit=4){
    if(points.length<2)return;
    const k=this.count,colour=rgb(col),verts=ring(n);
    let left:XYZ=[0,0,0],v=0;
    for(let j=0;j<points.length;j++){
      const end=j===points.length-1,p=points[j];
      const dir=norm(sub(points[end?j:j+1],points[j?j-1:0]));
      if(!j)left=norm(cross(Math.abs(dir[1])>.85?X:Y,dir));
      const up=norm(cross(dir,left));left=norm(cross(up,dir));
      const radius=typeof r==='number'?r:r[j];
      if(j)v+=Math.hypot(...sub(p,points[j-1]))/unit;
      for(let i=0;i<=n;i++){
        const [a,b]=verts[i],normal=add(scale(left,a),scale(up,b));
        this.vertex(add(p,scale(normal,radius)),normal,colour,kind,i/n*Math.max(.2,TAU*radius/unit),v);
      }
    }
    const last=k+(points.length-1)*(n+1);
    this.grid(k,n,points.length-1);
    if(cap){
      // Hard rim: sharing the side normals across a cap makes a specular pinwheel.
      for(const far of [false,true]){
        const end=points.length-1,first=far?last:k;
        const direction=norm(far?sub(points[end],points[end-1]):sub(points[0],points[1]));
        const corner=this.count;
        for(let i=0;i<n;i++){
          const j=(first+i)*3,[a,b]=verts[i];
          this.vertex([this.p[j],this.p[j+1],this.p[j+2]],direction,colour,kind,.5+.5*a,.5+.5*b);
        }
        for(let i=1;i<n-1;i++){
          if(far)this.ix.push(corner,corner+i,corner+i+1);
          else this.ix.push(corner,corner+i+1,corner+i);
        }
      }
    }
  }
  bar(a:XYZ,b:XYZ,r:number,col:number,n=6,kind=IRON,cap=false){this.sweep([a,b],r,col,kind,n,cap);}
  pipe(knots:XYZ[],r:number,col:number,bend=2.4*r,n=10,kind=STEEL){
    const points:XYZ[]=[knots[0]];
    for(let i=1;i<knots.length-1;i++){
      const p=knots[i],prev=sub(knots[i-1],p),next=sub(knots[i+1],p);
      const d=Math.min(bend,Math.hypot(...prev)*.46,Math.hypot(...next)*.46);
      const a=add(p,scale(norm(prev),d)),b=add(p,scale(norm(next),d));
      for(let k=0;k<=5;k++){const t=k/5;points.push(blend(blend(a,p,t),blend(p,b,t),t));}
    }
    points.push(knots[knots.length-1]);
    this.sweep(points,r,col,kind,n,false,Math.max(.6,r*3.5));
  }
  /** A radial surface with a continuous UV seam. θ=0 faces the walkway camera (+z). */
  shell(n:number,m:number,fn:Shell,col:number,kind:number,us=1,vs=1,shade?:(a:number,t:number)=>number){
    const k=this.count,grid:XYZ[]=[],color=rgb(col);
    for(let j=0;j<=m;j++)for(let i=0;i<n;i++)grid.push(fn(i*TAU/n,j/m,j,i));
    for(let j=0;j<=m;j++)for(let i=0;i<=n;i++){
      const v=j*n+i%n,p=grid[v];
      const x=sub(grid[j*n+(i+1)%n],grid[j*n+(i+n-1)%n]);
      const y=sub(grid[j===m?v:v+n],grid[j?v-n:v]);
      const normal=norm(cross(x,y)),c=shade?scale(color,shade(i*TAU/n,j/m)):color;
      this.vertex(p,normal,c,kind,i/n*us,j/m*vs);
    }
    this.grid(k,n,m);
  }
  vessel(x:number,z:number,profile:Profile,col:number,kind=STEEL,n=16,unit=5){
    const k=this.count,c=rgb(col),points=ring(n),maxRadius=Math.max(...profile.map(p=>p[1]));
    for(let j=0;j<profile.length;j++){
      const [y,r]=profile[j],a=profile[Math.max(0,j-1)],b=profile[Math.min(profile.length-1,j+1)];
      const rise=b[0]-a[0],dr=b[1]-a[1],len=Math.hypot(rise,dr)||1;
      for(let i=0;i<=n;i++){
        const [v,u]=points[i];
        this.vertex([x+r*u,y,z+r*v],[u*rise/len,-dr/len,v*rise/len],c,kind,i/n*Math.max(1,Math.round(TAU*maxRadius/unit)),(y-profile[0][0])/unit);
      }
    }
    this.grid(k,n,profile.length-1);
  }
  ball(x:number,y:number,z:number,rx:number,ry:number,rz:number,c:number,kind=IRON,n=12,m=8){
    this.shell(n,m,(a,t)=>{const b=(t-.5)*3.1412;return [x+rx*Math.cos(b)*Math.sin(a),y+ry*Math.sin(b),z+rz*Math.cos(b)*Math.cos(a)];},c,kind);
  }
  hoop(x:number,y:number,z:number,r:number,wire:number,c:number,n=20,kind=IRON){
    const path:XYZ[]=ring(n).map(([a,b])=>[x+a*r,y,z+b*r]);this.sweep(path,wire,c,kind,5);
  }
  geometry(){
    const g=new THREE.BufferGeometry();
    g.setAttribute('position',new THREE.Float32BufferAttribute(this.p,3));
    g.setAttribute('normal',new THREE.Float32BufferAttribute(this.n,3));
    g.setAttribute('tint',new THREE.Float32BufferAttribute(this.c,3));
    g.setAttribute('uv',new THREE.Float32BufferAttribute(this.uv,2));
    g.setAttribute('paint',new THREE.Uint8BufferAttribute(this.id,1));
    g.setIndex(this.ix);g.computeBoundingSphere();
    this.p=[];this.n=[];this.c=[];this.uv=[];this.id=[];this.ix=[];
    return g;
  }
  attach(parent:THREE.Object3D,mat:THREE.Material,name:string){
    const mesh=new THREE.Mesh(this.geometry(),mat);mesh.name=name;parent.add(mesh);return mesh;
  }
}

export type Lamp={p:XYZ;size:number;col:number;gain?:number};
export function addLights(parent:THREE.Object3D,lamps:Lamp[],mat:THREE.Material,name:string){
  const g=new THREE.BufferGeometry(),p:number[]=[],c:number[]=[],w:number[]=[];
  for(const l of lamps){p.push(...l.p);c.push(...scale(rgb(l.col),l.gain??1));w.push(l.size);}
  g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));
  g.setAttribute('tint',new THREE.Float32BufferAttribute(c,3));g.setAttribute('size',new THREE.Float32BufferAttribute(w,1));
  const lights=new THREE.Points(g,mat);lights.name=name;parent.add(lights);return lights;
}
