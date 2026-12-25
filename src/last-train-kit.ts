import * as THREE from 'three';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';

/** Interior metres. The aisle runs along z, the traveller arrives at +z and the open platform is at -z. */
export const CAR={W:1.56,B:1.8,Z0:3.85,BAYS:10,CEIL:2.62,EAVE:2.14,ZE:-14.15,DOOR:-15.8,TAIL:-17.62,FRONT:5.98,
  WIN:{y:1.41,h:.55,w:.58,r:.1,bar:1.61}} as const;
export const bayZ=(i:number)=>CAR.Z0-(i+.5)*CAR.B;

/** Surface patterns drawn by the carriage shader. */
export const PAINT=0,FLOOR=1,PANEL=2,VINYL=3,CLOTH=4,PRINT=5,WOOD=6,METAL=7,GLOW=8,WOVEN=9;
export interface Finish {color?:string;gloss?:number;kind?:number;glow?:number;uv?:[number,number,number,number]}
type V=readonly [number,number,number];
const tint=new THREE.Color();

/** Collects any three.js geometry into one lit, vertex-coloured mesh. */
export class Joinery {
  position:number[]=[];normal:number[]=[];color:number[]=[];mat:number[]=[];uv:number[]=[];index:number[]=[];
  private frame=new THREE.Matrix4();private stack:THREE.Matrix4[]=[];
  get count(){return this.position.length/3;}
  within(at:V,yaw:number,build:()=>void,scale=1,tilt=0){
    this.stack.push(this.frame.clone());
    this.frame.multiply(new THREE.Matrix4().compose(new THREE.Vector3(...at),new THREE.Quaternion().setFromEuler(new THREE.Euler(tilt,yaw,0,'YXZ')),new THREE.Vector3(scale,scale,scale)));
    build();this.frame=this.stack.pop()!;
  }
  add(geometry:THREE.BufferGeometry,f:Finish={},at:V=[0,0,0],turn:V=[0,0,0]){
    const m=this.frame.clone().multiply(new THREE.Matrix4().compose(new THREE.Vector3(...at),new THREE.Quaternion().setFromEuler(new THREE.Euler(...turn)),new THREE.Vector3(1,1,1)));
    // Neighbouring triangles keep sharing their vertices: a third of the memory, and of the light to bake.
    const g=geometry,first=this.count,order=g.index;
    g.applyMatrix4(m);
    if(order)for(let i=0;i<order.count;i++)this.index.push(first+order.getX(i));
    else for(let i=0;i<g.getAttribute('position').count;i++)this.index.push(first+i);
    const p=g.getAttribute('position'),n=g.getAttribute('normal'),u=g.getAttribute('uv');
    tint.set(f.color??'#ffffff');
    for(let i=0;i<p.count;i++){
      this.position.push(p.getX(i),p.getY(i),p.getZ(i));
      this.normal.push(n.getX(i),n.getY(i),n.getZ(i));
      this.color.push(tint.r,tint.g,tint.b);
      this.mat.push(f.kind??PAINT,f.gloss??.2,f.glow??0);
      if(f.uv&&u)this.uv.push(f.uv[0]+u.getX(i)*f.uv[2],f.uv[1]+u.getY(i)*f.uv[3]);else this.uv.push(-1,-1);
    }
    g.dispose();
  }
  box(at:V,size:V,f:Finish={},r=.012,turn:V=[0,0,0]){
    const radius=Math.min(r,size[0]*.49,size[1]*.49,size[2]*.49);
    this.add(radius<.004?new THREE.BoxGeometry(...size):new RoundedBoxGeometry(...size,radius>.03?3:1,radius),f,at,turn);
  }
  /** Large boxes need interior vertices for the light bake. */
  slab(at:V,size:V,f:Finish,step=.16){
    this.add(new THREE.BoxGeometry(...size,...size.map(v=>Math.max(1,Math.round(v/step))) as [number,number,number]),f,at);
  }
  ball(at:V,r:V|number,f:Finish={},seg=14){
    const s=typeof r==='number'?[r,r,r]:r;
    this.add(new THREE.SphereGeometry(1,seg,Math.ceil(seg*.7)).scale(s[0],s[1],s[2]),f,at);
  }
  rod(a:V,b:V,r:number,f:Finish={},seg=7,r2=r){
    const p=new THREE.Vector3(...a),q=new THREE.Vector3(...b),d=q.clone().sub(p),len=d.length();
    const g=new THREE.CylinderGeometry(r2,r,len,seg,1,false).applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0,1,0),d.normalize()));
    this.add(g,f,p.add(q).multiplyScalar(.5).toArray() as unknown as V);
  }
  tube(points:V[],r:number,f:Finish={},seg=7,closed=false,smooth=8){
    const curve=new THREE.CatmullRomCurve3(points.map(p=>new THREE.Vector3(...p)),closed,'centripetal');
    this.add(new THREE.TubeGeometry(curve,Math.max(2,points.length*smooth),r,seg,closed),f);
  }
  turn(at:V,profile:[number,number][],f:Finish={},seg=20){
    this.add(new THREE.LatheGeometry(profile.map(([r,y])=>new THREE.Vector2(Math.max(r,.0001),y)),seg),f,at);
  }
  plane(at:V,w:number,h:number,f:Finish,turn:V=[0,0,0],nw=1,nh=1){this.add(new THREE.PlaneGeometry(w,h,nw,nh),f,at,turn);}
  /** A grid patch through an arbitrary surface function; normals follow the surface. */
  patch(nu:number,nv:number,at:(u:number,v:number)=>V,f:Finish,flip=false){
    const pos:number[]=[],uv:number[]=[],idx:number[]=[];
    for(let j=0;j<=nv;j++)for(let i=0;i<=nu;i++){pos.push(...at(i/nu,j/nv));uv.push(i/nu,j/nv);}
    for(let j=0;j<nv;j++)for(let i=0;i<nu;i++){
      const a=j*(nu+1)+i,b=a+1,c=a+nu+1,d=c+1;
      if(flip)idx.push(a,c,b,b,c,d);else idx.push(a,b,c,b,d,c);
    }
    const g=new THREE.BufferGeometry();
    g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
    g.setIndex(idx);g.computeVertexNormals();this.add(g,f);
  }
  geometry(light?:Float32Array){
    const g=new THREE.BufferGeometry();
    g.setAttribute('position',new THREE.Float32BufferAttribute(this.position,3));
    g.setAttribute('normal',new THREE.Float32BufferAttribute(this.normal,3));
    g.setAttribute('tint',new THREE.Float32BufferAttribute(this.color,3));
    g.setAttribute('mat',new THREE.Float32BufferAttribute(this.mat,3));
    g.setAttribute('uv',new THREE.Float32BufferAttribute(this.uv,2));
    g.setIndex(this.index);
    if(light)g.setAttribute('irr',new THREE.Float32BufferAttribute(light,4));
    return g;
  }
}

// --- Precomputed light transfer -------------------------------------------------------------
// Colours change all through the journey, the carriage doesn't. Every vertex stores how much of the
// left sky, right sky, ceiling lamps and lit interior it can see; the shader supplies the colours.
export type Block=readonly [x0:number,y0:number,z0:number,x1:number,y1:number,z1:number];
const RAYS=72;
const directions=Array.from({length:RAYS},(_,i)=>{
  let v=0;for(let b=.5,n=i;n;b/=2,n>>=1)if(n&1)v+=b;
  const u=(i+.5)/RAYS,r=Math.sqrt(u),a=2*Math.PI*v;
  return [r*Math.cos(a),r*Math.sin(a),Math.sqrt(1-u)] as const;
});
const near=(d:number,m:number)=>d-m*Math.round(d/m);
function hits(blocks:readonly Block[],x:number,y:number,z:number,dx:number,dy:number,dz:number,max:number){
  const ix=1/(dx||1e-9),iy=1/(dy||1e-9),iz=1/(dz||1e-9),zMax=z+dz*max,lo=Math.min(z,zMax),hi=Math.max(z,zMax);
  let best=max;
  for(let i=0;i<blocks.length;i++){
    const b=blocks[i];
    if(b[5]<lo||b[2]>hi)continue;
    let a=(b[0]-x)*ix,c=(b[3]-x)*ix;let t0=a<c?a:c,t1=a<c?c:a;
    a=(b[1]-y)*iy;c=(b[4]-y)*iy;t0=Math.max(t0,a<c?a:c);t1=Math.min(t1,a<c?c:a);
    a=(b[2]-z)*iz;c=(b[5]-z)*iz;t0=Math.max(t0,a<c?a:c);t1=Math.min(t1,a<c?c:a);
    if(t1>=t0&&t0>.004&&t0<best)best=t0;
  }
  return best;
}
/** Furniture that blocks light, repeated for every bay within reach of the ray. */
export function seatBlocks(z0:number,z1:number):Block[]{
  const {W,B,Z0,BAYS}=CAR,list:Block[]=[];
  for(let i=0;i<=BAYS;i++){
    const z=Z0-i*B;if(z<z0-4||z>z1+4)continue;
    for(const s of [-1,1]){
      const a=s<0?-W:.5,b=s<0?-.5:W;
      list.push([a,.40,z-.05,b,1.2,z+.05]);
      if(i<BAYS)list.push([a,.33,z-.52,b,.45,z-.05]);
      if(i>0)list.push([a,.33,z+.05,b,.45,z+.52]);
      if(i<BAYS){
        const c=z-B/2;
        list.push([s<0?-W:1.03,.73,c-.29,s<0?-1.03:W,.76,c+.29]);
        list.push([s<0?-W:1.14,2.05,c-B/2,s<0?-1.14:W,2.075,c+B/2]);
      }
    }
  }
  return list;
}
export function bakeLight(j:Joinery,offsetZ=0,extra:readonly Block[]=[]){
  const {W,B,Z0,BAYS,ZE,DOOR,WIN}=CAR,n=j.count,out=new Float32Array(n*4),seen=new Map<string,number>();
  let low=Infinity,high=-Infinity;
  for(let i=2;i<j.position.length;i+=3){low=Math.min(low,j.position[i]+offsetZ);high=Math.max(high,j.position[i]+offsetZ);}
  const blocks=[...seatBlocks(low,high),...extra];
  for(let i=0;i<n;i++){
    const px=j.position[i*3],py=j.position[i*3+1],pz=j.position[i*3+2]+offsetZ;
    const nx=j.normal[i*3],ny=j.normal[i*3+1],nz=j.normal[i*3+2];
    const id=`${Math.round(px*200)},${Math.round(py*200)},${Math.round(pz*200)},${Math.round(nx*9)},${Math.round(ny*9)},${Math.round(nz*9)}`;
    const known=seen.get(id);
    if(known!==undefined){out.copyWithin(i*4,known*4,known*4+4);continue;}
    seen.set(id,i);
    const x=px+nx*.012,y=py+ny*.012,z=pz+nz*.012;
    // Duff et al. basis, continuous over the curved upholstery.
    const s=nz>=0?1:-1,a=-1/(s+nz),b=nx*ny*a,tx=1+s*nx*nx*a,ty=s*b,tz=-s*nx,ux=b,uy=s+ny*ny*a,uz=-ny;
    let left=0,right=0,room=0;
    for(const [r0,r1,r2] of directions){
      const dx=tx*r0+ux*r1+nx*r2,dy=ty*r0+uy*r1+ny*r2,dz=tz*r0+uz*r1+nz*r2;
      const outside=z<DOOR||Math.abs(x)>W+.09;
      const reach=(plane:number,p:number,d:number)=>d===0?Infinity:Math.max((plane-p)/d,0);
      const ex=outside?Infinity:reach(dx>0?W:-W,x,dx),ey=reach(dy>0?CAR.CEIL:0,y,dy),ez=outside?dz>0?reach(DOOR,z,dz):Infinity:reach(dz>0?CAR.FRONT:DOOR,z,dz);
      const exit=Math.min(ex,ey,ez,60);
      const t=hits(blocks,x,y,z,dx,dy,dz,exit);
      if(t<exit){room+=.40;continue;}
      const hy=y+dy*t,hz=z+dz*t,hx=x+dx*t;
      const sky=dy>0?.86+.3*dy:.62;
      if(outside){
        if(exit===ey&&(Math.abs(hx)<1.66&&hz>CAR.TAIL)){room+=.6;continue;}
        if(exit===ez){room+=.45;continue;}
        if(dx<0)left+=sky;else right+=sky;continue;
      }
      if(exit===ex){
        const k=(Z0-hz)/B;
        if(k>0&&k<BAYS){
          const u=near(hz-(Z0-B/2),B),qx=Math.max(Math.abs(u)-WIN.w+WIN.r,0),qy=Math.max(Math.abs(hy-WIN.y)-WIN.h+WIN.r,0);
          if(Math.hypot(qx,qy)<WIN.r){const lace=Math.abs(u)>.36?.66:1;if(dx<0)left+=sky*lace;else right+=sky*lace;continue;}
        }
        room+=hy<.86?.5:.86;continue;
      }
      if(exit===ez){
        if(dz<0&&Math.abs(hx)<.5&&hy<2.05){left+=sky*.5;right+=sky*.5;}else room+=.7;
        continue;
      }
      room+=dy>0?.95:.34;
    }
    let lamp=0;
    if(z>ZE)for(let k=0;k<=BAYS;k+=2){
      const lz=Z0-k*B;if(Math.abs(lz-z)>5.4)continue;
      for(const o of [-.09,.09]){
        const lx=o-x,ly=2.44-y,dz=lz-z,d=Math.hypot(lx,ly,dz),c=(lx*nx+ly*ny+dz*nz)/d;
        if(c<=0||d<.05)continue;
        if(hits(blocks,x,y,z,lx/d,ly/d,dz/d,d)>=d)lamp+=c*(.45+.55*Math.max(ly/d,0))/(d*d+.12)*.5;
      }
    }else{const ly=2.3-y,lz=-15-z,d=Math.hypot(x,ly,lz),c=(-x*nx+ly*ny+lz*nz)/d;if(z>DOOR&&c>0)lamp+=c*.55/(d*d+.2);}
    out[i*4]=left/RAYS;out[i*4+1]=right/RAYS;out[i*4+2]=lamp;out[i*4+3]=room/RAYS;
  }
  return out;
}

/** 256² tileable noise: value fbm, cellular, fine grain, long streaks. */
export function noiseTexture(){
  const S=256,data=new Uint8Array(S*S*4);let seed=20130;
  const rnd=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
  const lattice=(nx:number,ny:number)=>{
    const g=Float32Array.from({length:nx*ny},rnd);
    return(x:number,y:number)=>{const fx=x/S*nx,fy=y/S*ny,a=Math.floor(fx),b=Math.floor(fy);let u=fx-a,v=fy-b;u=u*u*(3-2*u);v=v*v*(3-2*v);
      const q=(i:number,k:number)=>g[(k%ny)*nx+i%nx];return (q(a,b)*(1-u)+q(a+1,b)*u)*(1-v)+(q(a,b+1)*(1-u)+q(a+1,b+1)*u)*v;};
  };
  const cloud=[4,8,16,32,64].map(k=>lattice(k,k)),streak=[[4,64],[8,128],[16,256]].map(([a,b])=>lattice(a,b));
  const cells=Array.from({length:64},(_,i)=>[(i%8+rnd())*32,(Math.floor(i/8)+rnd())*32]);
  for(let y=0;y<S;y++)for(let x=0;x<S;x++){
    const i=(y*S+x)*4;let f=0,a=.5;for(const c of cloud){f+=a*c(x,y);a*=.5;}
    let d=1e9;for(const [cx,cy] of cells){const dx=near(x-cx,S),dy=near(y-cy,S);d=Math.min(d,dx*dx+dy*dy);}
    data[i]=255*f;data[i+1]=255*Math.min(1,Math.sqrt(d)/30);data[i+2]=255*rnd();
    data[i+3]=255*(.5*streak[0](x,y)+.3*streak[1](x,y)+.2*streak[2](x,y));
  }
  const t=new THREE.DataTexture(data,S,S);t.wrapS=t.wrapT=THREE.RepeatWrapping;
  t.minFilter=THREE.LinearMipmapLinearFilter;t.magFilter=THREE.LinearFilter;t.generateMipmaps=true;t.anisotropy=4;t.needsUpdate=true;return t;
}
