import * as THREE from 'three';
import {NEAR_GLSL} from './roche-light.ts';
import type {Uniforms} from './roche-ground.ts';
import type {RocheLight} from './roche-light.ts';

/** 洛希极限 · a small workshop: whatever people have put up along the road is cut, bent and turned here, and painted with one material. */
export type P3=readonly [number,number,number];
/** what a thing is made of */
export const PAINT=0,STONE=1,STEEL=2,LAMP=4,SIGN=5,RUBBER=6,LACQUER=7,CHROME=8,CLOTH=9,WOOD=10,GLASS=12;
export interface Coat{c:P3;kind:number;rough?:number;metal?:number;glow?:number;shade?:number}
const V=(p:P3)=>new THREE.Vector3(p[0],p[1],p[2]);
export class Kit{
  readonly p:number[]=[];readonly n:number[]=[];readonly t:number[]=[];readonly c:number[]=[];readonly m:number[]=[];readonly i:number[]=[];
  frame=new THREE.Matrix4();private turn=new THREE.Matrix3();private coat_:Required<Coat>={c:[.5,.5,.5],kind:PAINT,rough:.9,metal:0,glow:0,shade:1};
  at(m?:THREE.Matrix4):this{if(m)this.frame.copy(m);else this.frame.identity();this.turn.getNormalMatrix(this.frame);return this;}
  /** stand at x y z, turned by yaw (then pitch, then roll) */
  put(x:number,y:number,z:number,yaw=0,pitch=0,roll=0,size=1):this{return this.at(new THREE.Matrix4().compose(new THREE.Vector3(x,y,z),new THREE.Quaternion().setFromEuler(new THREE.Euler(pitch,yaw,roll,'YXZ')),new THREE.Vector3(size,size,size)));}
  coat(v:Coat):this{this.coat_={rough:.9,metal:0,glow:0,shade:1,...v};return this;}
  shade(v:number):this{this.coat_.shade=v;return this;}
  get count(){return this.p.length/3;}
  point(p:THREE.Vector3,n:THREE.Vector3,u:number,v:number,shade=1):number{const a=p.clone().applyMatrix4(this.frame),b=n.clone().applyMatrix3(this.turn).normalize(),k=this.coat_;this.p.push(a.x,a.y,a.z);this.n.push(b.x,b.y,b.z);this.t.push(u,v);this.c.push(k.c[0],k.c[1],k.c[2],k.shade*shade);this.m.push(k.kind,k.rough,k.metal,k.glow);return this.count-1;}
  /** four corners, counter-clockwise from outside; uv in metres, or a window [u0,v0,u1,v1] of the sign sheet */
  quad(a:P3,b:P3,c:P3,d:P3,window?:readonly [number,number,number,number],shade?:readonly [number,number,number,number]):this{const A=V(a),B=V(b),C=V(c),D=V(d),n=new THREE.Vector3().subVectors(B,A).cross(new THREE.Vector3().subVectors(D,A));if(n.lengthSq()<1e-14)n.subVectors(C,B).cross(new THREE.Vector3().subVectors(D,B));n.normalize();const w=A.distanceTo(B),h=A.distanceTo(D),q=window??[0,0,w,h],s=shade??[1,1,1,1],o=this.point(A,n,q[0],q[1],s[0]);this.point(B,n,q[2],q[1],s[1]);this.point(C,n,q[2],q[3],s[2]);this.point(D,n,q[0],q[3],s[3]);this.i.push(o,o+1,o+2,o,o+2,o+3);return this;}
  /** a block with its edges taken off by e */
  box(x0:number,y0:number,z0:number,x1:number,y1:number,z1:number,e=0):this{
    const f=(ax:number,s:number)=>{const lo=[x0,y0,z0],hi=[x1,y1,z1],[u,v]=ax===0?[1,2]:ax===1?[2,0]:[0,1],P=(a:number,b:number):P3=>{const q=[0,0,0];q[ax]=s>0?hi[ax]:lo[ax];q[u]=a;q[v]=b;return q as unknown as P3;},a0=lo[u]+e,a1=hi[u]-e,b0=lo[v]+e,b1=hi[v]-e;if(s>0)this.quad(P(a0,b0),P(a1,b0),P(a1,b1),P(a0,b1));else this.quad(P(a0,b1),P(a1,b1),P(a1,b0),P(a0,b0));};
    for(const ax of [0,1,2]){f(ax,1);f(ax,-1);}
    if(e>0){for(const [ax,u,v] of [[0,1,2],[1,2,0],[2,0,1]] as const)for(const su of [-1,1])for(const sv of [-1,1]){const lo=[x0,y0,z0],hi=[x1,y1,z1],P=(w:number,k:number):P3=>{const q=[0,0,0];q[ax]=w;const U=su>0?hi[u]:lo[u],W=sv>0?hi[v]:lo[v];q[u]=k===0?U:U-su*e;q[v]=k===0?W-sv*e:W;return q as unknown as P3;},A=P(lo[ax]+e,0),B=P(hi[ax]-e,0),C=P(hi[ax]-e,1),D=P(lo[ax]+e,1);if(su*sv>0)this.quad(D,C,B,A);else this.quad(A,B,C,D);}
      for(const sx of [-1,1])for(const sy of [-1,1])for(const sz of [-1,1]){const X=sx>0?x1:x0,Y=sy>0?y1:y0,Z=sz>0?z1:z0,a:P3=[X,Y-sy*e,Z-sz*e],b:P3=[X-sx*e,Y,Z-sz*e],c:P3=[X-sx*e,Y-sy*e,Z];if(sx*sy*sz>0)this.quad(a,b,c,c);else this.quad(a,c,b,b);}}
    return this;}
  /** rows of points, joined into one skin with soft normals; flip when it comes out inside out */
  sheet(rows:readonly (readonly P3[])[],flip=false,shade?:(r:number,c:number)=>number,uv?:(r:number,c:number)=>readonly [number,number]):this{
    const R=rows.length,C=rows[0].length,q=rows.map(r=>r.map(V)),acc=q.map(r=>r.map(()=>new THREE.Vector3())),a=new THREE.Vector3(),b=new THREE.Vector3(),n=new THREE.Vector3();
    for(let r=0;r<R-1;r++)for(let c=0;c<C-1;c++)for(const [i,j,k] of [[[r,c],[r+1,c],[r,c+1]],[[r,c+1],[r+1,c],[r+1,c+1]]]){a.subVectors(q[j[0]][j[1]],q[i[0]][i[1]]);b.subVectors(q[k[0]][k[1]],q[i[0]][i[1]]);n.crossVectors(a,b);if(flip)n.negate();for(const [x,y] of [i,j,k])acc[x][y].add(n);}
    // a closed ring shares its first and last point
    const same=(x:THREE.Vector3,y:THREE.Vector3)=>x.distanceToSquared(y)<1e-10;if(C>2&&q.every(r=>same(r[0],r[C-1])))for(let r=0;r<R;r++){acc[r][0].add(acc[r][C-1]);acc[r][C-1].copy(acc[r][0]);}
    if(R>2&&q[0].every((p,c)=>same(p,q[R-1][c])))for(let c=0;c<C;c++){acc[0][c].add(acc[R-1][c]);acc[R-1][c].copy(acc[0][c]);}
    const o=this.count,run=new Array(C).fill(0);for(let r=0;r<R;r++){let w=0;for(let c=0;c<C;c++){if(c)w+=q[r][c].distanceTo(q[r][c-1]);if(r)run[c]+=q[r][c].distanceTo(q[r-1][c]);const t=uv?uv(r,c):[run[c],w];this.point(q[r][c],acc[r][c].lengthSq()>0?acc[r][c].normalize():n.set(0,1,0),t[0],t[1],shade?shade(r,c):1);}}
    for(let r=0;r<R-1;r++)for(let c=0;c<C-1;c++){const k=o+r*C+c;if(flip)this.i.push(k,k+1,k+C,k+1,k+C+1,k+C);else this.i.push(k,k+C,k+1,k+1,k+C,k+C+1);}return this;}
  /** a bar or a wire through these points */
  tube(points:readonly P3[],radius:number|((t:number)=>number),seg=8,caps=true):this{const q=points.map(V),n=q.length,rows:P3[][]=[],t=new THREE.Vector3(),a=new THREE.Vector3(),b=new THREE.Vector3();let side=new THREE.Vector3();
    for(let i=0;i<n;i++){t.subVectors(q[Math.min(n-1,i+1)],q[Math.max(0,i-1)]).normalize();if(i===0){side.set(Math.abs(t.y)>.9?1:0,Math.abs(t.y)>.9?0:1,0);}a.copy(side).addScaledVector(t,-side.dot(t)).normalize();side=a.clone();b.crossVectors(t,a);const r=typeof radius==='number'?radius:radius(i/(n-1)),row:P3[]=[];for(let k=0;k<=seg;k++){const w=(k%seg)/seg*Math.PI*2,c=Math.cos(w)*r,s=Math.sin(w)*r;row.push([q[i].x+a.x*c+b.x*s,q[i].y+a.y*c+b.y*s,q[i].z+a.z*c+b.z*s]);}rows.push(row);}
    this.sheet(rows,true);if(caps)for(const [i,sgn] of [[0,-1],[n-1,1]] as const){t.subVectors(q[Math.min(n-1,i+1)],q[Math.max(0,i-1)]).normalize().multiplyScalar(sgn);const o=this.point(q[i],t,0,0);for(let k=0;k<=seg;k++)this.point(V(rows[i][k]),t,.05,0);for(let k=0;k<seg;k++)if(sgn>0)this.i.push(o,o+1+k,o+2+k);else this.i.push(o,o+2+k,o+1+k);}return this;}
  /** turned on the lathe about y: [radius, height] from bottom to top */
  lathe(profile:readonly (readonly [number,number])[],seg=16,hard=false):this{const ring=(r:number,y:number)=>{const row:P3[]=[];for(let k=0;k<=seg;k++){const w=(k%seg)/seg*Math.PI*2;row.push([Math.cos(w)*r,y,Math.sin(w)*r]);}return row;};if(hard)for(let i=0;i<profile.length-1;i++)this.sheet([ring(...profile[i]),ring(...profile[i+1])]);else this.sheet(profile.map(q=>ring(q[0],q[1])));return this;}
  /** a flat shape in the xy plane (counter-clockwise), given a thickness towards −z */
  plate(shape:readonly (readonly [number,number])[],depth:number,holes:readonly (readonly (readonly [number,number])[])[]=[],window?:(x:number,y:number)=>readonly [number,number]):this{const s=shape.map(q=>new THREE.Vector2(q[0],q[1])),h=holes.map(r=>r.map(q=>new THREE.Vector2(q[0],q[1]))),tri=THREE.ShapeUtils.triangulateShape(s,h),all=[...s,...h.flat()],f=new THREE.Vector3(0,0,1),o=this.count;for(const q of all){const w=window?window(q.x,q.y):[q.x,q.y];this.point(new THREE.Vector3(q.x,q.y,0),f,w[0],w[1]);}for(const [a,b,c] of tri)this.i.push(o+a,o+b,o+c);if(depth>0){f.z=-1;const o2=this.count;for(const q of all)this.point(new THREE.Vector3(q.x,q.y,-depth),f,q.x,q.y);for(const [a,b,c] of tri)this.i.push(o2+a,o2+c,o2+b);for(const r of [s,...h])for(let i=0;i<r.length;i++){const a=r[i],b=r[(i+1)%r.length];this.quad([a.x,a.y,0],[a.x,a.y,-depth],[b.x,b.y,-depth],[b.x,b.y,0]);}}return this;}
  geometry(){const g=new THREE.BufferGeometry(),f=(a:number[],k:number)=>new THREE.BufferAttribute(new Float32Array(a),k);g.setAttribute('position',f(this.p,3));g.setAttribute('normal',f(this.n,3));g.setAttribute('uv',f(this.t,2));g.setAttribute('aCol',f(this.c,4));g.setAttribute('aMat',f(this.m,4));g.setIndex(this.i);g.computeBoundingSphere();g.computeBoundingBox();return g;}
}

/** what a thing on wheels has to know besides: how far it is in the dark, and which of its lamps are lit (head, tail, dials) */
export interface Moving{cave:THREE.IUniform<number>;own:THREE.IUniform<THREE.Matrix4>;lamps:THREE.IUniform<THREE.Vector3>;glsl:string}
/** the one material all of it is painted with; signs: the sheet with the lettering */
export function createSolid(light:RocheLight,signs:THREE.IUniform<THREE.Texture|null>,moving?:Moving){
  const uniforms:Uniforms={...light.uniforms,uSigns:signs,...(moving?{uCave:moving.cave,uOwn:moving.own,uLamps:moving.lamps}:{})};
  return new THREE.ShaderMaterial({glslVersion:THREE.GLSL3,uniforms,vertexShader:/* glsl */`in vec4 aCol,aMat;out vec3 vW,vN,vL;out vec2 vUv;out vec4 vC;flat out vec4 vM;void main(){vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;vL=${moving?'position':'w.xyz'};vN=mat3(modelMatrix)*normal;vUv=uv;vC=aCol;vM=aMat;gl_Position=projectionMatrix*viewMatrix*w;}`,
    fragmentShader:NEAR_GLSL+(moving?moving.glsl+'uniform float uCave;uniform mat4 uOwn;uniform vec3 uLamps;':'')+/* glsl */`
in vec3 vW,vN,vL;in vec2 vUv;in vec4 vC;flat in vec4 vM;layout(location=0) out vec4 o;uniform sampler2D uSigns;
void main(){
  vec3 v=vW-cameraPosition,n=normalize(vN);float D=length(v);v/=D;if(!gl_FrontFacing)n=-n;vec3 flat_=n;
  int k=int(vM.x+.5);vec3 c=vC.rgb;float rough=vM.y,metal=vM.z,near=smoothstep(26.,5.,D),sky=${moving?'1.':'carSky(vW)'},alpha=1.;
  vec4 g=grain(vUv),h=grain(vUv*.27+.31);float big=puff(vUv*vec2(.7,.9)+vL.xz*${moving?'1.7':'.11'}),low=puff(vec2(vUv.x*3.1,vUv.y*.7)+vL.zx*.2);
  if(k==1){/* old concrete: rain has drawn it, moss sits at the foot */
    c*=.52+.92*g.g;c*=.74+.42*big;c=mix(c,c*vec3(.42,.38,.33),smoothstep(.46,.74,low)*.75);c=mix(c,vec3(.046,.052,.021)*(.6+g.b),smoothstep(.60,.80,puff(vUv*vec2(1.7,3.)+7.))*.6);c=mix(c,vec3(.17,.105,.060)*(.5+g.b),smoothstep(.55,.80,h.b+.25*(big-.5))*.35);n=bump(n,vW,g.g*.006*near,1.);
  }else if(k==2){/* steel, dull, bleeding at the seams */
    float rust=smoothstep(.60,.78,puff(vUv*vec2(4.,2.4)+vL.xz*.3)*.7+h.b*.42);c*=.80+.36*g.g;c=mix(c,vec3(.150,.058,.022)*(.5+g.b),rust);rough=mix(rough,.95,rust);metal*=1.-rust;n=bump(n,vW,g.g*.002*near,1.);
  }else if(k==0){/* painted: chalky, chipped, dusty */
    float chip=smoothstep(.70,.76,puff(vUv*vec2(9.,7.)+vL.xz)*.62+g.g*.40);c*=.86+.22*g.g;c=mix(c,vec3(.13,.066,.034)*(.6+.7*g.b),chip*.9);c=mix(c,vec3(.20,.15,.10),.10+.14*big);rough=mix(rough,.95,chip);
  }else if(k==5){vec4 s=texture(uSigns,vUv);c=s.rgb*vC.rgb;c=mix(c,vec3(.17,.125,.085),(.10+.12*puff(vL.xz*3.+vL.y*2.))*step(vM.w,.01));if(vM.y>=.55)rough=.62;
  }else if(k==6){c*=.8+.4*g.r;
  }else if(k==9){float w=sin(vUv.x*1900.)*sin(vUv.y*1900.);c*=(1.+.14*w*smoothstep(3.,.8,D))*(.85+.3*g.g)*(.80+.34*big);
  }else if(k==10){float r=puff(vUv*vec2(1.2,26.)+3.)*.6+puff(vUv*vec2(3.,70.))*.4;c*=.62+.72*r;n=bump(n,vW,r*.0016*near,1.);
  }else if(k==7){/* car paint: a hard clear skin over it, and the dust of a long summer; bare metal where hands and boots have been */
    float wear=smoothstep(.735,.775,puff(vL.xz*vec2(23.,17.)+vL.y*19.)*.50+puff(vL.xz*61.+vL.y*53.)*.22+g.g*.22+.10*big),dust=smoothstep(.35,.95,flat_.y)*.34+.06+.22*smoothstep(.75,.35,vL.y)+.16*(big-.4);c*=.90+.18*g.g;c=mix(c,vec3(.115,.060,.034)*(.6+.8*g.b),wear*.8);c=mix(c,vec3(.235,.178,.118),clamp(dust,0.,.6)*(.55+.45*g.b));rough=mix(rough,.66,clamp(dust+wear,0.,1.));
  }else if(k==12){float dust=.10+.25*smoothstep(.45,.75,puff(vL.xz*6.+3.));c=mix(c,vec3(.22,.175,.125),dust*.5);rough=mix(rough,.5,dust*.4);}
  vec3 l;`+(moving?/* glsl */`
  vec3 day=vec3(0.),night=vec3(0.);if(uCave<1.)day=shine(c,n,v,sunAt(vW,flat_),vC.a,rough,metal);
  if(uCave>0.){vec3 p=(uOwn*vec4(vW,1.)).xyz,q=mat3(uOwn)*n,s;vec3 e=lamps(p,q,mat3(uOwn)*v,max(rough,.12),s)+mouth(p,q);night=c*(1.-metal*.7)*e*vC.a+s*mix(vec3(.05),c,metal)*(k==5?0.:1.6);}
  l=mix(day,night,uCave);
  if(k==4){float lit=vC.a>2.5?uLamps.z:vC.a>1.5?uLamps.y:uLamps.x;l=l*.6+c*(.05+vM.w*lit);}else if(k==5)l+=c*vM.w*uLamps.z;`:/* glsl */`
  if(k==4)l=c*(1.+vM.w);else l=shine(c,n,v,sunAt(vW,flat_),sky*vC.a,rough,metal)+c*vM.w;`)+/* glsl */`
  o=vec4(distant(l,vW-cameraPosition),alpha);}`});
}
export type Solid=ReturnType<typeof createSolid>;
