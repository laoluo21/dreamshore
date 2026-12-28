import * as THREE from 'three';
import {MAP,MAP_GLSL,azAt,rowAt} from './roche-land.ts';
import {RAD,SEA} from './roche-plan.ts';
import {AIR_GLSL} from './roche-sky.ts';

/** 洛希极限 · the far ground and the water. The land was painted once with its sun and shade in it (tools/roche-limit/paint-land.c); here it only meets the air. */
export type Uniforms=Record<string,THREE.IUniform>;
/** Distance: what is left of a colour after so many metres, and what the air puts in its place. Needs AIR_GLSL. */
export const HAZE_GLSL=/* glsl */`
vec3 distant(vec3 c,vec3 v){/* v: from the lens to the point */
  float d=length(v);if(d<60.)return c;vec2 q=where(v/d);float t=1.-exp(-(d-60.)/uThin-.05*(1.-exp(-(d-60.)/600.))-.065*smoothstep(1050.,1500.,d));vec3 near=hazeAt(q.x)*mix(vec3(.66,.90,1.),vec3(.90,.97,1.03),smoothstep(1500.,7500.,d))*mix(.52,1.,smoothstep(-8.5,-2.4,q.y)),far=mix(hazeAt(q.x),clearAir(vec2(q.x,max(q.y,1.5))),.62*(1.-smoothstep(-3.,5.,q.x)*smoothstep(48.,39.,q.x))/* there the planet stands behind it */);
  return mix(c,mix(near,far,smoothstep(9000.,60000.,d)),t);}`;
/** shadows of the clouds wandering over the country: 1 in the sun */
export const CLOUD_GLSL=/* glsl */`
float puff(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
  vec4 h=fract(sin(vec4(dot(i,vec2(12.9898,78.233)),dot(i+vec2(1.,0.),vec2(12.9898,78.233)),dot(i+vec2(0.,1.),vec2(12.9898,78.233)),dot(i+vec2(1.,1.),vec2(12.9898,78.233))))*43758.5453);return mix(mix(h.x,h.y,f.x),mix(h.z,h.w,f.x),f.y);}
float overcast(vec2 p){vec2 q=(p+vec2(uTime*3.1,uTime*1.2))/900.;return 1.-.42*smoothstep(.52,.80,puff(q)*.62+puff(q*2.3+7.)*.28+puff(q*5.1)*.10)*smoothstep(260.,900.,length(p));}`;
export const FAR_VERT=/* glsl */`out vec3 vW;void main(){vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}`;

export interface GroundImages{land:THREE.Texture;heights:Int16Array}
export interface Ground{group:THREE.Group;near:THREE.Object3D[];far:THREE.Object3D[];shared:Uniforms;land:THREE.IUniform<THREE.Texture|null>;setImages(v:GroundImages):void;dispose():void}

export function createFarGround(air:Uniforms,env:THREE.IUniform<THREE.Texture>,time:THREE.IUniform<number>,phone:boolean,hole:readonly [number,number,number,number]):Ground{
  const group=new THREE.Group(),near:THREE.Object3D[]=[],far:THREE.Object3D[]=[];group.name='roche-far-ground';
  const shared:Uniforms={...air,uThin:{value:9000},uTime:time},land:Uniforms={...shared,uLand:{value:null},uLand2:{value:.55},uHole:{value:new THREE.Vector4(...hole)}};
  const material=new THREE.ShaderMaterial({glslVersion:THREE.GLSL3,uniforms:land,vertexShader:FAR_VERT,fragmentShader:/* glsl */`precision highp float;in vec3 vW;layout(location=0) out vec4 o;uniform sampler2D uLand;uniform float uLand2;uniform float uThin,uTime;uniform vec4 uHole;
${AIR_GLSL}${HAZE_GLSL}${CLOUD_GLSL}${MAP_GLSL}
void main(){
  if(vW.x>uHole.x&&vW.x<uHole.z&&vW.z>uHole.y&&vW.z<uHole.w)discard;
  vec2 m=mapAt(vW.xz),dx=dFdx(m),dy=dFdy(m);dx.x-=floor(dx.x+.5);dy.x-=floor(dy.x+.5);
  vec3 c=textureGrad(uLand,m,dx,dy).rgb;c*=overcast(vW.xz)*uLand2;
  /* up close the paint is coarser than the wood it shows: crowns and gaps, as fine as the lens can hold */
  vec2 p=vW.xz+vec2(vW.y*.55,-vW.y*.45);float px=max(length(dFdx(vW)),length(dFdy(vW))),green=smoothstep(.0,.012,c.g-c.b)*smoothstep(3200.,2200.,length(vW.xz));
  float a=puff(p*.115)-.5,b=puff(p*.27+7.)-.5,e=puff(p*.61+3.)-.5;c*=1.+green*(a*.55*smoothstep(9.,3.,px)+b*.75*smoothstep(4.,1.2,px)+e*.70*smoothstep(1.8,.5,px));
  vec3 v=vW-cameraPosition;float D=length(v);c=distant(c,v);float az=where(v/D).x;/* mist lies on the far shores */c=mix(c,hazeAt(az)*1.08,smoothstep(9000.,26000.,D)*exp(-max(vW.y+238.,0.)/210.)*.38);c*=1.-.055*smoothstep(12000.,24000.,D)*smoothstep(-1.,6.,az)*smoothstep(46.,34.,az);
  o=vec4(c,0.);}`});
  // ------------------------------------------------------------ water
  const water=new THREE.ShaderMaterial({glslVersion:THREE.GLSL3,uniforms:{...shared,uEnv:env},vertexShader:FAR_VERT,fragmentShader:/* glsl */`precision highp float;in vec3 vW;layout(location=0) out vec4 o;uniform sampler2D uEnv;uniform float uThin,uTime;
${AIR_GLSL}${HAZE_GLSL}${CLOUD_GLSL}
vec3 mirror(vec3 d,float lod){vec2 q=where(d);return textureLod(uEnv,vec2(q.x/360.+.5,q.y/180.+.5),lod).rgb;}
void main(){
  vec3 v=vW-cameraPosition;float D=length(v);v/=D;vec2 p=vW.xz;
  /* near water shows its waves, far water only the lanes the wind draws on it */
  float w=smoothstep(4200.,900.,D);vec2 g=vec2(puff(p*.045+uTime*.35)-puff(p*.045+vec2(3.1,1.7)-uTime*.31),puff(p*.052+9.+uTime*.29)-puff(p*.052+vec2(17.3,4.)-uTime*.33))*.10*w;
  float lane=puff(vec2(dot(p,vec2(.94,.34))*.00042,dot(p,vec2(-.34,.94))*.0031)+uTime*.004)*.6+puff(vec2(dot(p,vec2(.98,.2))*.0011,dot(p,vec2(-.2,.98))*.0090)-uTime*.006)*.4;
  float down=max(-v.y,.004);vec3 r=normalize(vec3(v.x+g.x,down+.055+.10*lane,v.z+g.y));
  float f=.02+.98*pow(1.-clamp(down*.72+.115,0.,1.),5.);
  /* rough water does not show the planet: what comes back is mostly the pale band over the horizon */
  vec3 body=vec3(.150,.165,.135)*(.92+.16*lane),c=mix(body,mix(mirror(r,3.2),air(where(r)),.62)*vec3(1.,.925,.745),clamp(f*1.05+.18,0.,1.));
  float s=max(dot(normalize(vec3(v.x+g.x*2.,-v.y+.03,v.z+g.y*2.)),uSun),0.);c+=vec3(1.,.90,.74)*(pow(s,40.)*.10+pow(s,420.)*2.2*(.4+lane));
  c*=.955+.09*lane;c*=mix(1.,overcast(p),.5);
  c=distant(c,vW-cameraPosition)*vec3(1.01,.985,.955);c*=mix(vec3(1.),vec3(1.09,1.03,1.),smoothstep(3500.,9000.,D)*smoothstep(0.,7.,where(v).x)*smoothstep(46.,36.,where(v).x));o=vec4(c,0.);}`});
  const disc=new THREE.RingGeometry(1200,90000,96,40);{const p=disc.getAttribute('position');for(let i=0;i<p.count;i++){const x=p.getX(i),z=p.getY(i),r=Math.hypot(x,z),k=1200*Math.pow(75,(r-1200)/88800)/r;p.setXYZ(i,x*k,SEA,z*k);}disc.computeBoundingSphere();const ix=disc.getIndex()!;for(let i=0;i<ix.count;i+=3){const a=ix.getX(i);ix.setX(i,ix.getX(i+1));ix.setX(i+1,a);}}
  const sea=new THREE.Mesh(disc,water);sea.name='roche-sea';sea.renderOrder=2;group.add(sea);far.push(sea);
  const geometries:THREE.BufferGeometry[]=[disc];
  return {
    group,near,far,shared,land:land.uLand as THREE.IUniform<THREE.Texture|null>,
    setImages({land:picture,heights}){
      picture.colorSpace=THREE.SRGBColorSpace;picture.wrapS=THREE.RepeatWrapping;picture.anisotropy=phone?4:8;land.uLand.value=picture;
      const cols=MAP.cols+1,rows=MAP.rows,pos=new Float32Array(cols*rows*3);for(let j=0;j<rows;j++){const r=rowAt(j);for(let i=0;i<cols;i++){const a=azAt(i/MAP.cols%1)*RAD,k=(j*cols+i)*3;pos[k]=Math.sin(a)*r;pos[k+1]=heights[j*cols+i]/8;pos[k+2]=-Math.cos(a)*r;}}
      const position=new THREE.BufferAttribute(pos,3),sectors=16,wide=MAP.cols/sectors;let last=rows-1;for(let j=0;j<rows;j++)if(rowAt(j)>920){last=j;break;}
      for(let s=0;s<sectors;s++)for(const part of [0,1]){
        const index:number[]=[],end=part?rows-1:last;for(let j=0;j<end;j++)for(let i=s*wide;i<(s+1)*wide;i++){const a=j*cols+i,b=a+1,c=a+cols,d=c+1;if(Math.max(pos[a*3+1],pos[b*3+1],pos[c*3+1],pos[d*3+1])<SEA-.5)continue;if((i+j)%2)index.push(a,b,c,b,d,c);else index.push(a,b,d,a,d,c);}
        if(!index.length)continue;const g=new THREE.BufferGeometry();g.setAttribute('position',position);g.setIndex(new THREE.BufferAttribute(new Uint32Array(index),1));
        const box=new THREE.Box3(),v=new THREE.Vector3();for(const i of index)box.expandByPoint(v.fromBufferAttribute(position,i));g.boundingBox=box;g.boundingSphere=box.getBoundingSphere(new THREE.Sphere());
        const m=new THREE.Mesh(g,material);m.name='roche-far-land';geometries.push(g);group.add(m);(part?far:near).push(m);
      }
    },
    dispose(){for(const g of geometries)g.dispose();material.dispose();water.dispose();land.uLand.value?.dispose();},
  };
}
