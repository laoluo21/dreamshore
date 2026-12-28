import * as THREE from 'three';
import {FullScreenQuad} from 'three/addons/postprocessing/Pass.js';
import {SUN,way} from './roche-plan.ts';
import {AIR_GLSL} from './roche-sky.ts';
import {HAZE_GLSL,CLOUD_GLSL,type Uniforms} from './roche-ground.ts';

/** 洛希极限 · the light near by. A quarter past four, the sun ahead to the left and still: its shadows are laid down once and only move along with whoever walks. */
/** what every near surface starts with. Light in, light out: the same sun and sky the far land was painted with. */
export const NEAR_GLSL=/* glsl */`precision highp float;precision highp sampler2DShadow;
uniform sampler2DShadow uSunA,uSunB,uSunC;uniform mat4 uSunMA,uSunMB,uSunMC,uCarM;uniform vec2 uSunTexel;uniform float uCarOn,uThin,uTime,uTaps;uniform sampler2D uEnv,uGrain;
${AIR_GLSL}${HAZE_GLSL}${CLOUD_GLSL}
const vec3 SUN_C=vec3(1.42,1.165,.86),SKY_C=vec3(.232,.268,.312);
float ign(vec2 p){return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715))));}
float hash(vec2 p){vec3 a=fract(vec3(p.xyx)*.1031);a+=dot(a,a.yzx+33.33);return fract((a.x+a.y)*a.z);}
/* the car has a small shadow map of its own, laid again whenever it moves */
float carSun(vec3 p){if(uCarOn<.5)return 1.;vec3 a=(uSunMC*vec4(p,1.)).xyz;vec2 e=abs(a.xy-.5);if(max(e.x,e.y)>.49||a.z>1.)return 1.;
  float far=clamp((a.z-.30)*3.,0.,1.),r=mix(1.1,5.,far)/640.;return (texture(uSunC,vec3(a.xy,a.z-.0010))*2.+texture(uSunC,vec3(a.xy+vec2(r,r*.4),a.z-.0010))+texture(uSunC,vec3(a.xy+vec2(-r*.4,r),a.z-.0010))+texture(uSunC,vec3(a.xy-vec2(r,r*.4),a.z-.0010))+texture(uSunC,vec3(a.xy+vec2(r*.4,-r),a.z-.0010)))/6.;}
float carSky(vec3 p){if(uCarOn<.5)return 1.;vec3 q=(uCarM*vec4(p,1.)).xyz;if(dot(q.xz,q.xz)>30.)return 1.;vec2 e=max(abs(q.xz-vec2(0.,-.12))-vec2(.62,1.45),0.);float d=length(e),h=max(q.y,0.);return 1.-.84*exp(-d*d*5.)*smoothstep(.80,.05,h)-.22*exp(-d*1.6)*smoothstep(1.4,0.,h);}
#ifndef VERTEX_STAGE
/* how much of the sun gets here */
float sunAt(vec3 p,vec3 n){
  vec3 q=p+n*.045+uSun*.02,a=(uSunMA*vec4(q,1.)).xyz,b=(uSunMB*vec4(q,1.)).xyz;vec2 e=abs(a.xy-.5);float inner=smoothstep(.495,.455,max(e.x,e.y)),s=1.,t=1.,turn=ign(gl_FragCoord.xy)*6.2832;
  if(inner>0.){s=0.;for(float i=0.;i<uTaps;i++){float k=i*2.3999632+turn;s+=texture(uSunA,vec3(a.xy+vec2(cos(k),sin(k))*sqrt((i+.5)/uTaps)*uSunTexel.x*2.1,a.z-.00012));}s/=uTaps;}
  if(inner<1.){vec2 f=abs(b.xy-.5);if(max(f.x,f.y)<.498){t=0.;for(float i=0.;i<4.;i++){float k=i*1.5708+turn;t+=texture(uSunB,vec3(b.xy+vec2(cos(k),sin(k))*uSunTexel.y*.9,b.z-.0009));}t*=.25;}}
  return mix(t,s,inner)*carSun(p);
}
vec3 bump(vec3 n,vec3 p,float h,float k){vec3 a=dFdx(p),b=dFdy(p),r1=cross(b,n),r2=cross(n,a);float det=dot(a,r1);vec3 g=sign(det)*(dFdx(h)*r1+dFdy(h)*r2);return normalize(abs(det)*n-k*g+n*1e-9);}
#endif
/* the open sky: brighter towards the sun, a little warm light back from the hill */
vec3 skyFill(vec3 n){float f=dot(normalize(uSun.xz),n.xz);return SKY_C*(.60+.40*n.y)*(1.+.34*f)+vec3(.062,.047,.030)*(.5-.5*n.y);}
vec3 mirror(vec3 d,float rough){vec2 q=where(vec3(d.x,abs(d.y)+.004,d.z));vec3 c=textureLod(uEnv,vec2(q.x/360.+.5,q.y/180.+.5),rough*6.).rgb;return d.y<0.?mix(c*.5,vec3(.10,.088,.07),smoothstep(0.,-.25,d.y)):c;}
float gloss(vec3 n,vec3 v,float rough){vec3 h=normalize(uSun-v);float a=rough*rough,nh=max(dot(n,h),0.),d=nh*nh*(a*a-1.)+1.;return min(a*a/(3.14159*d*d),60.)*.25/max(.25*(1.+a),.06)*.25;}
/* one surface: colour, normal, what sun and sky reach it */
vec3 shine(vec3 albedo,vec3 n,vec3 v,float sun,float sky,float rough,float metal){
  vec3 f0=mix(vec3(.040),albedo,metal),d=albedo*(1.-metal);float nl=max(dot(n,uSun),0.),nv=max(-dot(v,n),.02);vec3 F=f0+(max(vec3(1.-rough),f0)-f0)*pow(1.-nv,5.);
  return d*(SUN_C*nl*sun+skyFill(n)*sky)+SUN_C*nl*sun*gloss(n,v,max(rough,.08))*3.14*f0*(1.+4.*pow(1.-nv,4.))+mirror(reflect(v,n),rough)*F*sky*(rough>.7?.35:.75);}
/* a tile of 2.4 metres. r asphalt, g concrete, b straw and soil, a height */
vec4 grain(vec2 p){return texture(uGrain,p/2.4);}
`;

const TILE=/* glsl */`precision highp float;in vec2 vUv;layout(location=0) out vec4 o;
vec3 h3(vec2 p){vec3 a=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973));a+=dot(a,a.yxz+33.33);return fract((a.xxy+a.yzz)*a.zyx);}
float vn(vec2 p,float n){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);float a=h3(mod(i,n)).x,b=h3(mod(i+vec2(1,0),n)).x,c=h3(mod(i+vec2(0,1),n)).x,d=h3(mod(i+vec2(1,1),n)).x;return mix(mix(a,b,f.x),mix(c,d,f.x),f.y);}
float cloud(vec2 u,float n){return vn(u*n,n)*.5+vn(u*n*2.+.3,n*2.)*.27+vn(u*n*4.+.7,n*4.)*.15+vn(u*n*8.,n*8.)*.08;}
vec3 stones(vec2 u,float n,float s){vec2 p=u*n,i=floor(p),f=fract(p);float a=9.,b=9.;float id=0.;for(int y=-1;y<2;y++)for(int x=-1;x<2;x++){vec2 g=vec2(x,y);vec3 r=h3(mod(i+g,n)+s);vec2 d=g+r.xy*.86+.07-f;float q=dot(d,d)*(.7+.9*r.z);if(q<a){b=a;a=q;id=r.z;}else b=min(b,q);}return vec3(sqrt(a),sqrt(b)-sqrt(a),id);}
/* straws thrown down one upon the other */
vec3 straws(vec2 u,float n,float s,float thick){vec2 p=u*n,i=floor(p),f=fract(p);vec3 best=vec3(0.);for(int y=-1;y<2;y++)for(int x=-1;x<2;x++){vec2 g=vec2(x,y);vec3 r=h3(mod(i+g,n)+s),q=h3(mod(i+g,n)+s+51.7);float a=r.z*6.2832;vec2 d=f-g-r.xy,t=vec2(cos(a),sin(a));float l=dot(d,t),w=dot(d,vec2(-t.y,t.x))+(q.x-.5)*.5*l*l;float len=.24+.40*q.y,k=smoothstep(thick,thick*.35,abs(w))*smoothstep(len,len*.8,abs(l));if(k*(.3+.7*q.z)>best.x*(.3+.7*best.y))best=vec3(k,q.z,1.-abs(w)/thick);}return best;}
void main(){vec2 u=vUv;
  vec3 a=stones(u,230.,0.),b=stones(u,96.,17.);float grit=mix(.30+.12*vn(u*512.,512.),.42+.50*a.z*a.z+.10*a.z,smoothstep(.62,.36,a.x));float big=step(.72,b.z)*smoothstep(.44,.30,b.x);grit=mix(grit,.55+.45*fract(b.z*7.),big);float worn=cloud(u,7.);grit*=.86+.28*worn;
  float conc=.50+.24*cloud(u,5.)+.16*(vn(u*160.,160.)-.5)+.08*(vn(u*420.,420.)-.5);vec3 pit=stones(u,58.,5.);conc*=1.-.62*step(.80,pit.z)*smoothstep(.20,.08,pit.x);conc*=.94+.10*vn(vec2(u.x*3.,u.y*220.),220.);
  float soil=.20+.16*cloud(u,11.)+.10*vn(u*300.,300.);vec3 s=vec3(0.);float lit=0.;for(int k=0;k<4;k++){vec3 q=straws(u+float(k)*.137,18.+float(k)*8.,float(k)*9.1,.036+.005*float(k));float drift=smoothstep(.40,.62,cloud(u+float(k)*.31,4.+float(k)));lit=mix(lit,.34+.46*q.y*(.55+.45*q.z),q.x);s.x=max(s.x,q.x*mix(.22,.85,drift));}
  float litter=mix(soil,lit,s.x);float h=smoothstep(.75,.2,a.x)*.5+big*.5;o=vec4(grit,conc,litter,h);}`;

export const NEAR_VERT='#define VERTEX_STAGE\n'+NEAR_GLSL;
/** every near thing that stands in the sun's way adds itself here, with a material that only writes depth */
export const dropMaterial=()=>new THREE.ShaderMaterial({glslVersion:THREE.GLSL3,vertexShader:'void main(){vec4 p=vec4(position,1.);\n#ifdef USE_INSTANCING\np=instanceMatrix*p;\n#endif\ngl_Position=projectionMatrix*viewMatrix*modelMatrix*p;}',fragmentShader:'precision highp float;layout(location=0) out vec4 o;void main(){o=vec4(1.);}',side:THREE.DoubleSide});

export function createRocheLight(ground:Uniforms,env:THREE.IUniform<THREE.Texture>,phone:boolean){
  const casters=new THREE.Scene();casters.matrixWorldAutoUpdate=true;
  const map=(n:number)=>{const depth=new THREE.DepthTexture(n,n,THREE.UnsignedIntType);depth.compareFunction=THREE.LessEqualCompare;depth.minFilter=depth.magFilter=THREE.LinearFilter;return new THREE.WebGLRenderTarget(n,n,{depthTexture:depth,format:THREE.RedFormat,type:THREE.UnsignedByteType,minFilter:THREE.NearestFilter,magFilter:THREE.NearestFilter});};
  const nA=phone?1536:2560,nB=phone?1024:1536,nC=phone?512:768,a=map(nA),b=map(nB),c=map(nC),SPAN=phone?74:92,WIDE=690,[sx,sy,sz]=way(SUN.az,SUN.el),sun=new THREE.Vector3(sx,sy,sz);
  const grain=new THREE.WebGLRenderTarget(phone?512:1024,phone?512:1024,{depthBuffer:false,generateMipmaps:true,minFilter:THREE.LinearMipmapLinearFilter,magFilter:THREE.LinearFilter,wrapS:THREE.RepeatWrapping,wrapT:THREE.RepeatWrapping,anisotropy:phone?4:8});
  const view=(half:number,depth:number)=>{const c=new THREE.OrthographicCamera(-half,half,half,-half,1,depth);c.position.copy(sun);c.lookAt(0,0,0);c.updateMatrixWorld();return c;};
  const camA=view(SPAN/2,520),camB=view(WIDE/2,1500),camC=view(2.5,64),bias=new THREE.Matrix4().set(.5,0,0,.5, 0,.5,0,.5, 0,0,.5,.5, 0,0,0,1);
  const uniforms:Uniforms={...ground,uEnv:env,uGrain:{value:grain.texture},uSunA:{value:a.depthTexture},uSunB:{value:b.depthTexture},uSunC:{value:c.depthTexture},uSunMC:{value:new THREE.Matrix4()},uSunMA:{value:new THREE.Matrix4()},uSunMB:{value:new THREE.Matrix4()},uSunTexel:{value:new THREE.Vector2(1/nA,1/nB)},uTaps:{value:phone?6:10},uCarM:{value:new THREE.Matrix4()},uCarOn:{value:0}};
  const last=new THREE.Vector3(1e9,0,0),v=new THREE.Vector3(),right=new THREE.Vector3(),up=new THREE.Vector3(),back=new THREE.Vector3();let wide=true,carMoved=false;const car=new THREE.Scene(),carAt=new THREE.Vector3();
  const aim=(c:THREE.OrthographicCamera,at:THREE.Vector3,span:number,n:number,far:number,out:THREE.Matrix4)=>{c.matrixWorld.extractBasis(right,up,back);const t=span/n,x=Math.round(at.dot(right)/t)*t,y=Math.round(at.dot(up)/t)*t,z=at.dot(back);c.position.set(0,0,0).addScaledVector(right,x).addScaledVector(up,y).addScaledVector(back,z+far*.5);c.updateMatrixWorld();c.updateProjectionMatrix();out.copy(bias).multiply(c.projectionMatrix).multiply(c.matrixWorldInverse);};
  const draw=(r:THREE.WebGLRenderer,c:THREE.Camera,to:THREE.WebGLRenderTarget,what=casters)=>{r.setRenderTarget(to);r.setClearColor(0xffffff,1);r.clear();r.render(what,c);};
  return {
    casters,uniforms,sun,
    /** the car's own casters; tell it where the car stands whenever that changes */
    car,setCar(at:THREE.Matrix4|null){uniforms.uCarOn.value=at?1:0;if(at){(uniforms.uCarM.value as THREE.Matrix4).copy(at).invert();carAt.setFromMatrixPosition(at).y+=.75;carMoved=true;}},
    /** the grain of road, wall and soil, drawn once */
    prepare(r:THREE.WebGLRenderer){const quad=new FullScreenQuad(new THREE.ShaderMaterial({glslVersion:THREE.GLSL3,vertexShader:'out vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}',fragmentShader:TILE,depthTest:false,depthWrite:false}));r.setRenderTarget(grain);quad.render(r);(quad.material as THREE.Material).dispose();quad.dispose();},
    /** something changed place: lay the shadows again */
    stale(){last.x=1e9;wide=true;},
    /** shadows for whoever stands at p; drawn again only after some steps */
    update(r:THREE.WebGLRenderer,p:THREE.Vector3){
      const moved=v.copy(p).sub(last).length()>SPAN*.13;if(!moved&&!wide&&!carMoved)return;const target=r.getRenderTarget(),color=r.getClearColor(new THREE.Color()),alpha=r.getClearAlpha(),auto=r.autoClear;r.autoClear=false;
      if(moved){last.copy(p);aim(camA,v.copy(p).addScaledVector(sun,14),SPAN,nA,520,uniforms.uSunMA.value as THREE.Matrix4);draw(r,camA,a);}
      if(wide){wide=false;aim(camB,v.set(130,-20,-95),WIDE,nB,1500,uniforms.uSunMB.value as THREE.Matrix4);draw(r,camB,b);}
      if(carMoved){carMoved=false;aim(camC,carAt,5,nC,64,uniforms.uSunMC.value as THREE.Matrix4);draw(r,camC,c,car);}
      r.setRenderTarget(target);r.setClearColor(color,alpha);r.autoClear=auto;
    },
    dispose(){c.depthTexture?.dispose();c.dispose();a.depthTexture?.dispose();b.depthTexture?.dispose();a.dispose();b.dispose();grain.dispose();},
  };
}
export type RocheLight=ReturnType<typeof createRocheLight>;
