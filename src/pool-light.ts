import * as THREE from 'three';
import {M,type MatName} from './pool-kit.ts';
import {MEAN,AIR} from './pool-air.ts';
import {HUB_D,SUN,WALK,WALK_END,inWalk} from './pool-plan.ts';

/**
 * 天光泳池 · how things look in the light.
 * Light that has been around the room comes out of the baked map; the sun itself, its shadows, the
 * net of light under water and the same net thrown up at the ceiling are worked out on the spot.
 */
const f=(x:number,n=5)=>{const s=x.toFixed(n);return s.includes('.')?s:s+'.';},v3=(a:readonly number[])=>`vec3(${a.map(x=>f(x)).join(',')})`,v2=(a:readonly number[])=>`vec2(${a.map(x=>f(x)).join(',')})`;
const s0=Math.sqrt(1-SUN[1]**2),k0=s0/1.333,WET=[SUN[0]/s0*k0,Math.sqrt(1-k0*k0),SUN[2]/s0*k0] as const;
export const SUN_WET=WET;
const u=(value:unknown):THREE.IUniform=>({value});
export function createUniforms(){
  return {uTime:u(0),uEye:u(new THREE.Vector3()),uClip:u(new THREE.Vector2(0,0)),uRefract:u(0),uView:u(new THREE.Vector2(1,1)),uProject:u(new THREE.Matrix4()),
    uLight:u(null),uAir:u(null),uSunMap:u(null),uSunHigh:u(null),uPalmMap:u(null),uSway:u(new THREE.Vector2()),uSunTaps:u(12),uWater:u(null),uCaustic:u(null),uBounce:u(null),uMirror:u(null),uMirrorOn:u(0),uGlossy:u(null),uGlossyOn:u(new THREE.Vector2()),
    uEnv:u(null),uEnvOn:u(0),uSky:u(null),uSign:u(null),uWind:u(1),uLamp:u(1),uDapple:u(.075),uUnder:u(null),uUnderOn:u(0),uWaves:u(null),uRings:u(Array.from({length:8},()=>new THREE.Vector4(0,0,-100,0))),uDive:u(0)} as Record<'uTime'|'uEye'|'uClip'|'uRefract'|'uView'|'uProject'|'uLight'|'uAir'|'uSunMap'|'uSunHigh'|'uPalmMap'|'uSway'|'uSunTaps'|'uWater'|'uCaustic'|'uBounce'|'uMirror'|'uMirrorOn'|'uGlossy'|'uGlossyOn'|'uEnv'|'uEnvOn'|'uSky'|'uSign'|'uWind'|'uLamp'|'uDapple'|'uUnder'|'uUnderOn'|'uWaves'|'uRings'|'uDive',THREE.IUniform>;
}
export type PoolUniforms=ReturnType<typeof createUniforms>;

/** Where the room is photographed from for its reflections: x, y, world z, and how far away things are there. */
export const EYES:readonly (readonly [number,number,number,number])[]=[[-.5,1.25,-3.9,4.5],[1.6,2.0,-9.5,6.5],[-2.6,1.9,-15.6,4.5],[3.6,2.2,-17.6,6],[-1.6,6.7,-15.0,6.5],[8.6,2.0,-8.2,4.5],[2.6,1.9,-.4,5],[2.9,3.4,-12.6,6],...([[8.2,-.6,1.3,4.0],[24.2,0,1.5,2.9],[38.6,0,1.4,2.6]] as const).map(([d,w,y,r])=>{const p=inWalk(d,w);return [p[0],y,-p[1],r] as const;})];
export const ENV={size:256,small:128,levels:4};

export const COMMON=/*glsl*/`
precision highp float;precision highp int;precision highp sampler2D;precision highp sampler2DShadow;
const float PI=3.14159265;const vec3 SUN=${v3(SUN)};const vec3 SUNE=${v3(AIR.sun)};const vec2 LEAN=${v2([SUN[0]/SUN[1],SUN[2]/SUN[1]])};const vec3 WET=${v3(WET)};const vec3 SIGMA=${v3(AIR.sigma)};const float TILE=${f(AIR.tile)};
uniform float uTime,uDive;uniform vec3 uEye;
float h11(float p){p=fract(p*.1031);p*=p+33.33;p*=p+p;return fract(p);}
float h21(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
vec2 h22(vec2 p){vec3 q=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973));q+=dot(q,q.yzx+33.33);return fract((q.xx+q.yz)*q.zy);}
float vn(vec2 p){vec2 i=floor(p),t=p-i;t=t*t*(3.-2.*t);return mix(mix(h21(i),h21(i+vec2(1.,0.)),t.x),mix(h21(i+vec2(0.,1.)),h21(i+vec2(1.,1.)),t.x),t.y);}
float ign(vec2 p){return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715))));}
float sq(float x){return x*x;}
float fresnel(float c,float f0){return f0+(1.-f0)*pow(clamp(1.-c,0.,1.),5.);}
`;
/** Where something above the water seems to be for an eye below it: the whole room shrinks into a round window overhead. path: how much of the way lies above the water. */
export const RAISED=/*glsl*/`
vec3 raised(vec3 P,out float path){float H=max(-uEye.y,.02),D=max(P.y,.002);vec2 h=P.xz-uEye.xz;float R=length(h);if(R<1e-4){path=D;return vec3(P.x,D,P.z);}
  float lo=0.,hi=min(R,H*1.1345),x=min(R*H/(H+D)*.8,hi*.98);for(int i=0;i<8;i++){float a=x*x+H*H,q=R-x,b=q*q+D*D,ia=inversesqrt(a),ib=inversesqrt(b),F=1.333*x*ia-q*ib,G=1.333*H*H*ia*ia*ia+D*D*ib*ib*ib;if(F>0.)hi=x;else lo=x;float n=x-F/G;x=n>lo&&n<hi?n:(lo+hi)*.5;}
  float q=R-x;path=sqrt(q*q+D*D);vec3 S=vec3(uEye.x+h.x/R*x,0.,uEye.z+h.y/R*x),d=S-uEye;float l=length(d);return uEye+d/l*(l+path);}
`;
export const HEAVEN=/*glsl*/`
uniform sampler2D uSky;
/* three grey bands made of one picture: sun-lit cloud, sky-lit cloud, opacity; see bake-sky.c */
vec3 clearSky(vec3 d){float e=max(d.y,0.);float q=exp(-e*3.1),w=exp(-e*11.);float mu=max(dot(d,SUN),0.);vec3 c=mix(vec3(.026,.215,1.42),vec3(.036,.56,1.52),q);c=mix(c,vec3(.34,1.02,1.75),w*.60);return c+vec3(1.,.95,.86)*(.16*pow(mu,12.)+.9*pow(mu,140.));}
vec3 heaven(vec3 d){
  vec3 c=clearSky(d);if(d.y<.001)return c;float a=atan(d.x,-d.z)/(2.*PI);vec2 p=vec2(fract(a),1.-pow(asin(min(d.y,1.))/(.5*PI),1./1.5));
  /* the seam: take the derivative from whichever side is quiet */
  float b=fract(a+.5)-.5;vec2 gx=vec2(dFdx(p.x),dFdx(p.y)),gy=vec2(dFdy(p.x),dFdy(p.y)),hx=vec2(dFdx(b),gx.y),hy=vec2(dFdy(b),gy.y);if(dot(hx,hx)+dot(hy,hy)<dot(gx,gx)+dot(gy,gy)){gx=hx;gy=hy;}
  vec4 k=textureGrad(uSky,vec2(p.x,1.-p.y),gx,gy);float lit=k.r*k.r*2.,amb=k.g*k.g,o=k.b;
  vec3 cloud=lit*vec3(1.30,1.46,1.60)+amb*vec3(.42,1.02,2.5);return c*(1.-o)+cloud*mix(vec3(1.),vec3(.82,.95,1.02),exp(-d.y*7.));}
`;
/** Everything that has to know whether the sun gets somewhere. */
export const SUNLIGHT=/*glsl*/`
float wide_(float x){return length(vec2(dFdx(x),dFdy(x)));}
uniform sampler2DShadow uSunMap;uniform sampler2D uSunHigh,uPalmMap,uWater,uCaustic,uBounce;uniform vec2 uSway;uniform float uSunTaps,uDapple;
#ifndef BEAMS
#define BEAMS 8
#endif

const vec4 BOX=vec4(${f(AIR.sunBox.x)},${f(AIR.sunBox.z)},${f(1/AIR.sunBox.w,7)},${f(1/AIR.sunBox.d,7)});const float LOW=${f(AIR.sunBox.y0)},HIGH=${f(AIR.sunBox.y1)};
const vec2 WALK0=${v2([WALK.x,-WALK.z])},WALKD=${v2([WALK.dir[0],-WALK.dir[1]])},WALKS=${v2([WALK.side[0],-WALK.side[1]])};
vec2 onWalk(vec2 p){p-=WALK0;return vec2(dot(p,WALKD),dot(p,WALKS));}
float vaultAt(float d){return d<${f(WALK.bay.flare)}?${f(WALK.bay.wide)}:d<${f(WALK.bay.to)}?mix(${f(WALK.bay.wide)},${f(WALK.bay.neck)},(d-${f(WALK.bay.flare)})*${f(1/(WALK.bay.to-WALK.bay.flare))}):${f(WALK.wide)};}
bool inWalk(vec3 P){vec2 k=onWalk(P.xz);if(k.x<1.2||k.x>${f(HUB_D+3.6)}||P.y>6.4)return false;if(k.x<${f(WALK.bay.from-.25)})return k.y>${f(WALK.den.left-.2)}&&k.y<${f(WALK.den.right+.10)}&&P.y<4.75;
  if(k.x>${f(WALK_END+.3)})return length(k-vec2(${f(HUB_D)},0.))<3.5;float R=vaultAt(k.x)+.25;return P.y<${f(WALK.spring)}?abs(k.y)<R:length(vec2(k.y,P.y-${f(WALK.spring)}))<R;}
/** In the walk of arches there are only a few holes to ask about: two slits across the vault, one over the last room. */
float walkSun(vec3 P){vec2 k=onWalk(P.xz);vec3 l=vec3(dot(SUN.xz,WALKD),dot(SUN.xz,WALKS),SUN.y);if(k.x<${f(WALK.bay.from-.25)})return 0.;
  if(k.x>${f(WALK_END+.55)}){vec2 c=vec2(${f(HUB_D)},0.);float o=1.;for(int i=0;i<2;i++){float h=${f(3.9+Math.sin(Math.acos(1.05/WALK.rotunda))*WALK.rotunda*.62)}+float(i)*.35,t=max(0.,(h-P.y)/l.z);o*=1.-smoothstep(-.016-.006*t,.016+.006*t,length(k+l.xy*t-c)-1.05);}return o;}
  float s=1.,R0=vaultAt(k.x);if(P.y<.001&&abs(k.y)>R0)return 0.;for(int i=0;i<2;i++){float R=R0+float(i)*${f(WALK.thick)},A=l.y*l.y+l.z*l.z,h=P.y-${f(WALK.spring)},B=k.y*l.y+h*l.z,Q=B*B-A*(k.y*k.y+h*h-R*R),t=Q>0.?(sqrt(Q)-B)/A:-1.,y=P.y+l.z*t-${f(WALK.spring)},a;
    if(t<0.||y<0.){t=max(0.,(R-k.y)/l.y);a=P.y+l.z*t-${f(WALK.spring)};}else a=atan(y,k.y+l.y*t)*R;float d=k.x+l.x*t,e=.012+.006*t,m=0.;
    for(int j=0;j<${WALK.slits.length};j++){vec2 S=${WALK.slits.map((q,i,a)=>i===a.length-1?v2(q):`j==${i}?${v2(q)}:`).join('')};m=max(m,smoothstep(-e,e,d-S.x)*smoothstep(-e,e,S.y-d));}
    s*=m*smoothstep(-e,e,a+${f(WALK.spring-WALK.foot)})*smoothstep(-e,e,${f(WALK.over)}*R-a);}
  return s;}
/** What the picture insists on, close to the level of the water: patches of sun behind the big column, along the curb and by the rail, and the shade of leaves on the round patch on the deck. */
float staged(vec2 p,float s,bool deck){float Z=-p.y;
  if(p.x<-.55&&p.x>-4.4&&Z>3.5&&Z<7.6&&length(vec2(p.x,Z)-vec2(-2.21,5.5))<1.75){float edge=p.x<${f(AIR.shade[1][0])}?mix(${f(AIR.shade[0][1])},${f(AIR.shade[1][1])},(p.x-(${f(AIR.shade[0][0])}))*${f(1/(AIR.shade[1][0]-AIR.shade[0][0]))}):mix(${f(AIR.shade[1][1])},${f(AIR.shade[2][1])},(p.x-(${f(AIR.shade[1][0])}))*${f(1/(AIR.shade[2][0]-AIR.shade[1][0]))});
    vec2 q=vec2(p.x*.83+Z*.56,-p.x*.56+Z*.83);float d=Z-edge+(vn(p*3.1+3.)-.5)*.42+(vn(q*vec2(17.,2.6)+5.)-.5)*.46+(vn(q*vec2(6.,21.)+9.)-.5)*.16,k=smoothstep(-.10,.13,d);
    if(deck){/* and it goes on to the rail, with the shadow of the short post across it */vec2 b=p-vec2(-.87,-5.05),r=vec2(-.941,.339);float t=clamp(dot(b,r),0.,.62);s=max(s,smoothstep(-1.75,-1.35,p.x)*smoothstep(.008,.030,length(b-r*t)));s*=.72;}s*=k;}
  if(!deck){/* by the rail the water stays deep and blue */vec2 q=(vec2(p.x,Z)-vec2(-1.75,8.6))/vec2(1.75,3.7);s*=1.-.70*(1.-smoothstep(.62,1.15,length(q)+.30*(vn(p*1.7)-.5)));}
  ${AIR.gobos.map(g=>`{vec2 d=p-${v2([g[0],-g[1]])},q=vec2(d.x*${f(Math.cos(-g[4]))}+d.y*${f(Math.sin(-g[4]))},-d.x*${f(Math.sin(-g[4]))}+d.y*${f(Math.cos(-g[4]))})/${v2([g[2],g[3]])};float r=length(q);if(r<1.4)s=max(s,${f(g[5])}*(1.-smoothstep(.62,1.12,r+.22*(vn(p*2.3+5.)-.5))));}`).join('')}
  if(deck){vec2 d=p-${v2([AIR.streak[0],-AIR.streak[1]])},q=vec2(d.x*${f(Math.cos(-AIR.streak[4]))}+d.y*${f(Math.sin(-AIR.streak[4]))},-d.x*${f(Math.sin(-AIR.streak[4]))}+d.y*${f(Math.cos(-AIR.streak[4]))})/${v2([AIR.streak[2],AIR.streak[3]])};float r=length(q);if(r<1.8)s=max(s,mix(.10,${f(AIR.streak[5])},smoothstep(-.7,.5,q.x))*(1.-smoothstep(.55,1.05,r+.75*(vn(p*8.+2.)-.5)+.45*(vn(p*23.)-.5))));}
  return s;}
/** A picture looked at from very close, without its grain. */
vec4 smoothly(sampler2D m,vec2 uv,int lod){vec2 size=vec2(textureSize(m,lod)),p=uv*size-.5,i=floor(p),t=p-i,q=1.-t,w0=q*q*q/6.,w1=(4.-6.*t*t+3.*t*t*t)/6.,w3=t*t*t/6.,g1=1.-w0-w1,a=(i-.5+w1/(w0+w1))/size,b=(i+1.5+w3/g1)/size;float l=float(lod);
  return mix(mix(textureLod(m,b,l),textureLod(m,vec2(a.x,b.y),l),w0.x+w1.x),mix(textureLod(m,vec2(b.x,a.y),l),textureLod(m,a,l),w0.x+w1.x),w0.y+w1.y);}
/** Share of the sun that reaches P on a surface facing N. */
float sunlight(vec3 P,vec3 N,float noise){
  if(P.z>4.68&&abs(P.x)<1.1&&P.y<2.7)return 0.;if(inWalk(P))return walkSun(P);
  vec2 q=(P.xz-LEAN*P.y-BOX.xy)*BOX.zw;vec2 e=abs(q-.5);float palm=1.;
  {vec2 w=q+uSway*max(0.,1.-P.y*.05);float in_=step(max(abs(w.x-.5),abs(w.y-.5)),.5);if(P.y<5.87||P.y>6.5)palm=1.-textureLod(uPalmMap,w,2.4).r*in_;if(P.y>4.9&&P.y<5.2&&N.y>.5)palm*=1.-.9*smoothstep(.04,.80,smoothly(uPalmMap,q,1).g)*in_;}
  if(max(e.x,e.y)>.4985)return palm;
  float nl=max(dot(N,vec3(LEAN.x,1.,LEAN.y)),.06);vec2 slope=clamp(-N.xz/nl,-9.,9.);
  float turn=noise*6.2831853,sum=0.,hits=0.;
  for(int i=0;i<7;i++){float r=.115*sqrt((float(i)+.5)/7.),a=float(i)*2.39996+turn;vec2 d=vec2(cos(a),sin(a))*r;float h=mix(LOW,HIGH,textureLod(uSunHigh,q+d*BOX.zw,0.).r)-P.y-dot(slope,d);if(h>.05){sum+=h;hits+=1.;}}
  float gap=hits>0.?sum/hits:.4,R=clamp(gap*.0050,.0045,.11),z=1.-(P.y-LOW)/(HIGH-LOW),lit=0.,n=hits>0.&&hits<7.||gap<1.2?uSunTaps:uSunTaps;
  for(float i=0.;i<n;i++){float r=R*sqrt((i+.5)/n),a=i*2.39996+turn;vec2 d=vec2(cos(a),sin(a))*r;lit+=texture(uSunMap,vec3(q+d*BOX.zw,z-(dot(slope,d)+.006+.010/nl*.25)/(HIGH-LOW)));}
  lit=lit/n*palm;
  /* two edges of light are drawn the way the picture has them: the one that runs down the column, and the one across the wall over the arch */
  if(P.x<-2.6&&P.y>.1){float Z=-P.z;if(Z>9.4&&Z<11.5&&P.x<-3.85&&P.x>-5.2&&P.y<4.45)lit*=smoothstep(.09,-.09,P.y-(.873+(Z-10.399)*.819))*(.50+.28*vn(vec2(Z*7.+P.y*5.,P.y*3.-Z*2.)));else if(P.y>4.1&&P.y<5.95&&Z>11.2&&Z<12.6)lit*=smoothstep(-.03,.05,P.x+3.855-(P.y-4.182)*.758)*1.35;}
  if(P.y>4.&&P.y<5.1&&P.x>.55&&P.x<1.9&&P.z<-12.&&P.z>-15.)lit*=1.4;
  /* on the wall with the sign the light is painted, not cast: its edge, and the fringe of leaves along it, lie where they were measured in the picture (921 x 1541, from where it was taken) */
  if(P.x<-.6&&P.x>-3.9&&P.y>.03&&P.y<3.9&&P.z<-18.6&&P.z>-23.6&&N.z>.15){vec2 s=vec2(460.5+1055.*P.x/-P.z,861.-1055.*(P.y-1.75)/-P.z)-vec2(427.8,773.3);float d=dot(s,vec2(.813,.582)),t=dot(s,vec2(-.582,.813));d+=6.5*smoothstep(0.,60.,t)*(1.-smoothstep(120.,190.,t));
    float leaf=vn(vec2(d*.34-t*.08,t*.075+d*.03))*.55+vn(vec2(d*.60-t*.19,t*.17)+9.)*.45;lit=smoothstep(-4.,5.+t*.04,d)*mix(.12+.62*smoothstep(.36,.66,leaf),1.,smoothstep(26.-t*.02,38.-t*.05,d));}
  return P.y>-.002&&P.y<.096?staged(P.xz,lit,P.y>.02):lit;}
/** Sun on the water at a point of the water level; blur in metres. */
float onWater(vec2 p,float blur){vec2 q=(p-BOX.xy)*BOX.zw;if(max(abs(q.x-.5),abs(q.y-.5))>.499)return inWalk(vec3(p.x,0.,p.y))?walkSun(vec3(p.x,0.,p.y)):1.;if(inWalk(vec3(p.x,0.,p.y)))return walkSun(vec3(p.x,0.,p.y));return textureLod(uWater,q,log2(max(1.,blur*${f(1024/AIR.sunBox.d)}))).r;}
/** The net of light under water: sunlight on a surface at P (y<0). */
vec3 wetSun(vec3 P,vec3 N){float c=dot(N,WET);if(c<=0.)return vec3(0.);float d=-P.y;vec2 s=P.xz+WET.xz/WET.y*d;bool house=!inWalk(vec3(s.x,0.,s.y));if(house&&inWalk(P))return vec3(0.);float m=onWater(s,.05);if(uDive>.5&&house){vec2 q=(s-BOX.xy)*BOX.zw;if(max(abs(q.x-.5),abs(q.y-.5))<.499)m=smoothstep(.06,.94,smoothly(uWater,q,1).r);}if(m<.004)return vec3(0.);
  vec2 t=s/TILE;float near=1.,k=uDive>.5?smoothly(uCaustic,t,1).r*.62+smoothly(uCaustic,t,3).r*.38:texture(uCaustic,t,.5).r*.55+texture(uCaustic,t,2.4).r*.45;float deep=smoothstep(.02,.9,d);k=mix(mix(1.,texture(uCaustic,t*2.7+.37,.8).r,.35),k,deep);{vec3 e=uEye-P;float h=smoothstep(.15,.30,e.y/length(e));if(uDive<.5){near=mix(.74,1.,h);k=mix(1.,k,mix(.34,.95,h)*(.55+.60*vn(s*.55+2.)));}else k=.25+.90*k;}
  return SUNE*(SUN.y*.975/WET.y*c*m*k*near)*exp(-SIGMA*d/WET.y);}
/** The same light once more, thrown up by the ripples at walls and ceilings. */
vec3 dapple(vec3 P,vec3 N){vec3 L=vec3(SUN.x,-SUN.y,SUN.z);float c=dot(N,L);if(c<=0.||P.y<.03)return vec3(0.);float t=P.y/SUN.y;vec2 s=P.xz+L.xz*t;bool out_=inWalk(P);if(out_!=inWalk(vec3(s.x,0.,s.y)))return vec3(0.);vec2 q=(s-BOX.xy)*BOX.zw;if(!out_&&max(abs(q.x-.5),abs(q.y-.5))>.499)return vec3(0.);
  float m=out_?walkSun(vec3(s.x,0.,s.y)):textureLod(uWater,q,log2(max(1.,(.10+.10*P.y)*${f(1024/AIR.sunBox.d)}))).g;if(m<.003)return vec3(0.);
  float k=texture(uBounce,s/TILE,smoothstep(1.,6.,P.y)*1.6).r;k=mix(1.,k,smoothstep(.1,1.6,P.y));return vec3(1.0,1.04,1.02)*SUNE*(c*m*k*uDapple*(.22+.48*abs(N.y))*(P.y>5.5&&!out_?.22:1.));}
/** What a diver sees between here and there: the water takes the red away first, and the sun stands in it in slanting curtains that belong to the net of light on the floor. */
vec3 murk(vec3 c,vec3 A,vec3 B,float noise){vec3 d=B-A;float l=length(d);d/=max(l,1e-4);float len=min(l,11.);vec3 beams=vec3(0.);const int K=BEAMS;
  for(int i=0;i<K;i++){float t=(float(i)+noise)/float(K);t=t*(.35+.65*t);float step_=(.35+1.3*(float(i)+noise)/float(K))/float(K);vec3 X=A+d*(len*t);if(X.y>-.004)break;vec2 s=X.xz-WET.xz/WET.y*X.y;/* (what falls between two steps is averaged, not guessed) */float grain=step_*len;float m=onWater(s,.10+grain*.45);if(m<.01)continue;float k=textureLod(uCaustic,s/TILE*.6+.21,max(2.2,log2(grain*70.))).r;k=max(0.,k*2.1-1.05);beams+=m*(.13+k*1.5)*step_*len*exp(-SIGMA*(len*t*.7-X.y/WET.y));}
  float mu=max(dot(d,WET),0.);return c*exp(-SIGMA*l)+vec3(.006,.150,.205)*(1.-exp(-l*vec3(.20,.17,.19)))+beams*SUNE*vec3(.016,.072,.086)*(.70+2.2*pow(mu,5.));}
/** Light that the water throws up at the big ceiling, where the picture has it: bright scales that swim a little. */
vec3 scales(vec2 p){float Z=-p.y,a=0.;const vec4 S[4]=vec4[4](vec4(-1.46,5.72,.46,.66),vec4(-2.80,7.42,.30,.50),vec4(1.42,8.42,.80,.30),vec4(-1.95,5.05,.40,.30));const vec4 K=vec4(.80,.52,.62,.40);
  for(int i=0;i<4;i++){vec2 q=(vec2(p.x,Z)-S[i].xy)/S[i].zw;float r=dot(q,q);if(r<2.2)a+=K[i]*(1.-smoothstep(-.10,1.45,r+1.1*(vn(vec2(p.x,Z)*vec2(3.1,5.3)+float(i)*7.)-.5)));}
  if(a<.004)return vec3(0.);vec2 q=vec2(p.x,Z)+.10*vec2(vn(vec2(p.x,Z)*vec2(4.1,7.)+uTime*.13)-.5,vn(vec2(p.x,Z)*vec2(3.3,6.)+9.-uTime*.11)-.5);
  float f=wide_(q.y*26.),s=pow(1.-abs(2.*vn(q*vec2(3.4,12.)+uTime*.05)-1.),2.2)*.55+pow(1.-abs(2.*vn(q*vec2(7.,27.)-uTime*.07+4.)-1.),2.6)*.45*(1.-smoothstep(.5,1.6,f));return mix(vec3(.50,.54,.62),vec3(.05,.40,.52),step(.2,p.x))*(a*a*s*1.15+a*.05);}
`;
export const ENVIRONMENT=/*glsl*/`
uniform sampler2D uEnv;uniform float uEnvOn;
const int EYES=${EYES.length};const vec4 EYE[${EYES.length}]=vec4[${EYES.length}](${EYES.map(e=>`vec4(${e.map(x=>f(x,3)).join(',')})`).join(',')});
vec2 octa(vec3 d){d/=abs(d.x)+abs(d.y)+abs(d.z);vec2 p=d.y>=0.?d.xz:(1.-abs(d.zx))*vec2(d.x>=0.?1.:-1.,d.z>=0.?1.:-1.);return p*.5+.5;}
vec3 envTile(int i,vec3 d,float level){vec2 grid=vec2(float(EYES),${f(ENV.levels)}),size=vec2(textureSize(uEnv,0))/grid,p=clamp(octa(d)*size,vec2(.5),size-.5);float a=floor(level),t=level-a;vec3 lo=textureLod(uEnv,(vec2(float(i),a)*size+p)/(grid*size),0.).rgb;if(t<.02)return lo;return mix(lo,textureLod(uEnv,(vec2(float(i),min(a+1.,${f(ENV.levels-1)}))*size+p)/(grid*size),0.).rgb,t);}
/** What a surface at P sees in direction R; blur 0 (mirror) … 1. */
vec3 environment(vec3 P,vec3 R,float blur){
  if(uEnvOn<.5)return vec3(.05,.20,.30);int a=0,b=0;float da=1e9,db=1e9;for(int i=0;i<EYES;i++){float d=dot(P-EYE[i].xyz,P-EYE[i].xyz);if(d<da){db=da;b=a;da=d;a=i;}else if(d<db){db=d;b=i;}}
  float level=blur*${f(ENV.levels-1)},w=da/(da+db+1e-4);w=smoothstep(.36,.5,w)*.5;vec3 c=vec3(0.);
  for(int j=0;j<2;j++){int i=j==0?a:b;float k=j==0?1.-w:w;if(k<.01)continue;vec3 o=P-EYE[i].xyz;float r=EYE[i].w,B=dot(o,R),D=B*B-dot(o,o)+r*r;vec3 d=D>0.?normalize(o+R*(-B+sqrt(D))):R;c+=envTile(i,d,level)*k;}
  return c;}
`;
const id=(n:MatName)=>`${M[n]}`;
const surfaceVertex=/*glsl*/`
in vec4 nrm;in vec4 tint;in vec4 mat;
#ifdef MAPPED
in vec2 lit;out vec2 vLit;
#endif
out vec3 vP;out vec3 vN;out vec3 vC;out vec2 vU;out float vPath;flat out vec3 vM;
uniform float uTime,uRefract,uWind;uniform vec3 uEye;${RAISED}
/** Where a point under water seems to be: the place on the surface where the light bends, and on from there in a straight line. */
vec3 bent(vec3 P,out float path){path=0.;if(P.y>=0.||uEye.y<=.001)return P;float H=uEye.y,D=-P.y;vec2 h=P.xz-uEye.xz;float R=length(h);if(R<1e-4){path=D;return P;}
  float x=R*H/(H+D*.62);for(int i=0;i<7;i++){float a=x*x+H*H,q=R-x,b=q*q+D*D,ia=inversesqrt(a),ib=inversesqrt(b),F=x*ia-1.333*q*ib,G=H*H*ia*ia*ia+1.333*D*D*ib*ib*ib;x=clamp(x-F/G,0.,R);}
  float q=R-x;path=sqrt(q*q+D*D);vec3 S=vec3(uEye.x+h.x/R*x,0.,uEye.z+h.y/R*x),d=S-uEye;float l=length(d);return uEye+d/l*(l+path);}
void main(){
  vec3 P=position;
#ifdef LEAVES
  float s=nrm.w;if(s>.001&&uWind>.001){float t=uTime,a=P.x*.37+P.z*.29;vec3 w=vec3(sin(t*.71+a)+.45*sin(t*1.63+a*2.3+P.y*.5),.35*sin(t*1.17+a*1.7),cos(t*.59+a*1.2)*.6+.4*sin(t*1.91+a*3.1));P+=w*s*(.014+.030*s)*uWind*(length(P.xz-uEye.xz)>19.||P.x>12.6?9.:1.)+.006*s*uWind*vec3(sin(t*4.7+P.x*9.+P.y*7.),sin(t*5.3+P.z*11.),0.);}
#endif
  vP=P;vN=nrm.xyz;vC=tint.rgb*tint.rgb*(tint.rgb*.305306+.682171)+tint.rgb*.012523;vU=uv;vM=vec3(mat.x*255.,mat.y,mat.z);vPath=0.;
#ifdef MAPPED
  vLit=lit;
#endif
  vec3 Q=P;if(uRefract>1.5)Q=raised(P,vPath);else if(uRefract>.5)Q=bent(P,vPath);
  gl_Position=projectionMatrix*viewMatrix*modelMatrix*vec4(Q,1.);
}`;
const surfaceFragment=/*glsl*/`
${COMMON}
in vec3 vP;in vec3 vN;in vec3 vC;in vec2 vU;in float vPath;flat in vec3 vM;layout(location=0) out vec4 outColour;
uniform vec2 uClip,uView;uniform float uRefract,uLamp,uMirrorOn;uniform mat4 uProject;uniform vec2 uGlossyOn;
uniform sampler2D uMirror;
#ifdef LEAVES
const float TOP=1.2;
#else
const float TOP=14.;
#endif
#ifdef MAPPED
in vec2 vLit;uniform sampler2D uLight,uGlossy;
#else
uniform sampler2D uAir,uSign;
#endif
${SUNLIGHT}
${ENVIRONMENT}
#ifndef MAPPED
${HEAVEN}
#endif
/* share of a window f around x that falls on lines of width w round the whole numbers */
float lines(float x,float w,float f){f=max(f,1e-4);float a=x+.5-.5*f;vec2 k=vec2(a,a+f),i=floor(k),I=i*w+clamp(k-i-.5+.5*w,0.,w);return clamp((I.y-I.x)/f,0.,1.);}
float wide(float x){return length(vec2(dFdx(x),dFdy(x)));}
struct Look{vec3 c;vec3 n;float gloss;float blur;float f0;float metal;vec3 glow;float joint;float across;};
#ifndef MAPPED
/** Light in the air: six directions on a grid. */
vec3 air(vec3 P,vec3 n){
  const vec3 A=${v3([AIR.probes.x,AIR.probes.y,AIR.probes.z])},D=${v3([AIR.probes.dx,AIR.probes.dy,AIR.probes.dz])},G=${v3([AIR.probes.nx,AIR.probes.ny,AIR.probes.nz])};vec3 g=clamp((vec3(P.x,P.y,-P.z)-A)/D,vec3(0.),G-1.);float j=floor(g.y),t=g.y-j,j1=min(j+1.,G.y-1.);vec3 w=n*n,s=vec3(0.);
  for(int a=0;a<3;a++){float face=float(a*2)+(n[a]<0.?1.:0.);float y=(face*G.z+g.z+.5)/(6.*G.z);vec3 p=mix(textureLod(uAir,vec2((j*G.x+g.x+.5)/(G.x*G.y),y),0.).rgb,textureLod(uAir,vec2((j1*G.x+g.x+.5)/(G.x*G.y),y),0.).rgb,t);s+=p*p*w[a];}
  return s*${f(AIR.probes.max)};}
/** Out in the open: blue from above, turquoise from the lagoon. */
bool open(vec3 P){return P.x*.5-(P.z+24.43)*.8660254>.30||P.x>12.9||P.z>5.6&&(abs(P.x)>1.2||P.y>2.7);}
vec3 daylight(vec3 P,vec3 n){if(open(P))return mix(vec3(.05,.34,.44),vec3(.17,.42,.98),n.y*.5+.5);return air(P,n);}
#endif
Look look(vec3 P,vec3 N,float dist){
  Look L=Look(vC,N,vM.y,.35,.04,0.,vec3(0.),0.,0.);int m=int(vM.x+.5);float plain=uClip.x>.5?0.:1.;vec3 T=abs(N.y)>.8?vec3(1.,0.,0.):normalize(vec3(N.z,0.,-N.x)),B=cross(N,T);
#ifdef MAPPED
  if(m==${id('tile')}){ /* tall white tiles, stacked */
    vec2 U=vU/vec2(.112,.150),f=vec2(wide(U.x),wide(U.y)),id=floor(U),r=h22(id+17.);float near=1.-smoothstep(.25,1.1,max(f.x,f.y)),j=mix(.06,lines(U.x,.070,f.x),plain);near*=plain;L.across=mix(.04,lines(U.y,.050,f.y),plain);
    L.c*=1.+(r.x-.5)*.055*near;L.joint=j;if(P.y>5.86&&P.y<6.5){L.joint*=.35;L.across*=.3;}vec2 q=fract(U)-.5;L.n=normalize(N+near*(T*((r.x-.5)*.022+.020*q.x*q.x*q.x*8.)+B*((r.y-.5)*.016)));L.gloss*=1.-.8*j;L.blur=.30;L.c*=${v3(MEAN.tile.map(x=>x/.93))};
  }else if(m==${id('deck')}){ /* rings of glazed slabs round the corner of the pool */
    float a=atan(-P.z-3.95,P.x+3.9),R=vU.y/.268,ring=floor(R),n=max(3.,floor(6.2831853*(ring+.5)*.268/.292+.5)),A=(a/6.2831853+.5)*n+h11(ring+3.);float fr=wide(R),fa=min(wide(A),n*length(vec2(length(dFdx(P.xz)),length(dFdy(P.xz))))/(6.2831853*max(.2,length(P.xz-vec2(-3.9,-3.95)))));
    if(length(P.xz-vec2(-3.9,-3.95))>7.6){vec2 q=P.xz/vec2(.30,.30);R=q.x;A=q.y;ring=floor(R);n=1e5;fr=wide(R);fa=wide(A);}
    vec2 id=vec2(ring,mod(floor(A),n)),r=h22(id+3.);float near=1.-smoothstep(.2,.9,max(fr,fa)),j=1.-(1.-lines(R,.027,fr))*(1.-.80*lines(A,.014,fa));
    L.c*=1.+(r.x-.5)*.10*near;L.c=mix(L.c,L.c*vec3(.24,.32,.42),j*.84);float w=vn(P.xz*3.1)+.5*vn(P.xz*7.3+9.);vec2 g=vec2(vn(P.xz*2.2+4.)-.5,vn(P.xz*2.2+31.)-.5)*.020+vec2(vn(P.xz*9.+7.)-.5,vn(P.xz*9.+51.)-.5)*.012;L.n=normalize(N+vec3((r.x-.5)*.020*near+g.x,0.,(r.y-.5)*.020*near+g.y));{float s=smoothstep(.50,.78,vn(P.xz*vec2(3.4,2.1)+11.))*plain*smoothstep(.75,1.25,length((P.xz-vec2(-2.35,-5.95))/vec2(1.9,1.0)));g+=s*(vec2(vn(P.xz*31.),vn(P.xz*31.+77.))-.5)*.085;}L.n=normalize(N+vec3((r.x-.5)*.020*near+g.x,0.,(r.y-.5)*.020*near+g.y));L.gloss*=(1.-.85*j)*mix(.80,1.,smoothstep(.45,.95,w));L.blur=.06;L.f0=.13;L.c*=${v3(MEAN.deck.map(x=>x/.90))};
  }else if(m==${id('mosaic')}){
    vec2 U=vU/.076,f=vec2(wide(U.x),wide(U.y)),id=floor(U),r=h22(id+5.);float near=1.-smoothstep(.25,1.1,max(f.x,f.y)),j=1.-(1.-lines(U.x,.060,f.x))*(1.-lines(U.y,.060,f.y));L.c*=1.+(r.x-.5)*.10*near;L.c=mix(L.c,L.c*vec3(.60,.74,.80),j*.8);L.gloss*=.5;L.blur=.5;L.c*=${v3(MEAN.mosaic.map(x=>x/.95))};
  }else if(m==${id('lacquer')}){
    vec2 g=vec2(vn(P.xz*.9+4.)-.5,vn(P.xz*.9+31.)-.5)*.016+vec2(vn(P.xz*3.7+7.)-.5,vn(P.xz*3.7+51.)-.5)*.007+vec2(vn(P.xz*vec2(5.,13.)+17.)-.5,vn(P.xz*vec2(4.,17.)+61.)-.5)*.010;L.n=normalize(N+vec3(g.x,0.,g.y));L.f0=.055;L.blur=.10;L.c*=.80;
  }else if(m==${id('stone')}){float s=vn(vU*21.)*.5+vn(vU*63.)*.5;L.c*=.94+.10*s;L.gloss*=.7;L.blur=.45;L.c*=${v3(MEAN.stone.map(x=>x/.99))};
  }else if(m==${id('plaster')}){float s=vn(vU*3.)*.6+vn(vU*17.)*.4;L.c*=.95+.10*s;L.gloss*=.4;L.blur=.6;L.c*=${v3(MEAN.plaster.map(x=>x/1.0))};
  }else{L.c*=.82;if(!inWalk(P)&&abs(N.y)<.1){float a=P.x*.8660254+(P.z+24.43)*.5,h=P.x*.5-(P.z+24.43)*.8660254;if(abs(h)<.05)L.c*=mix(vec3(1.,.80,.72),vec3(1.,1.34,1.46),smoothstep(-.5,8.5,a-P.y*.8));}}
#else
  if(m==${id('steel')}){L.metal=1.;L.c=mix(vec3(.25,.28,.31),L.c,.18);L.blur=clamp(max(mix(.34,.045,vM.y),length(fwidth(vN))*.75),0.,1.);
  }else if(m==${id('sign')}){vec4 s=texture(uSign,vU);L.c=s.rgb*.75;L.blur=.25;
  }else if(m==${id('stone')}){L.c*=.85+.3*vn(vU*40.);L.gloss*=.3;L.blur=.6;
  }else if(m==${id('fabric')}){float s=.5+.5*sin(vU.x*900.)*sin(vU.y*900.);float k=1.-smoothstep(.2,1.2,wide(vU.x*140.));L.c*=1.-.22*k*s;L.gloss=0.;
  }else if(m==${id('bark')}){float r=fract(vU.y*7.+.35*vn(vec2(vU.x*9.,vU.y*3.)));L.c*=.62+.42*smoothstep(0.,.35,r)*(.75+.5*vn(vU*vec2(40.,14.)));L.gloss=.05;L.blur=.7;
  }else if(m==${id('plaster')}){L.c*=.95+.08*vn(vU*13.);L.blur=.5;L.c*=vec3(.80,.87,.89);
  }else if(m==${id('sand')}){L.c*=.9+.2*vn(P.xz*31.);L.gloss=0.;
  }else if(m==${id('glow')}){L.glow=vec3(9.,8.6,7.6)*uLamp;L.c*=.3;
  }else if(m==${id('leaf')}){L.blur=.34;L.f0=.055;L.c*=.82+.30*vn(vU*vec2(3.,9.)+P.xz*2.);{vec3 a=normalize(cross(N,vec3(.31,.2,.93)));L.n=normalize(N+a*((vU.x-.5)*.75));}L.c*=1.-.35*exp(-sq((vU.x-.5)*14.));
  }else if(m==${id('print')}){ /* clouds that never move, printed and lit from behind */
    vec2 q=vU*vec2(.30,.24);L.glow=heaven(normalize(vec3(.62+q.x*.55,.34+q.y*.62,-.55-q.x*.2)))*1.9*(.86+.14*vn(vU*1.3));L.c*=.1;L.gloss*=.5;
  }else if(m==${id('block')}){ /* glass bricks with the day behind them */
    vec2 U=vU,q=fract(U)-.5,b=smoothstep(vec2(.5),vec2(.40),abs(q));float far=smoothstep(.12,.5,max(wide(U.x),wide(U.y))),k=mix(b.x*b.y,.60,far);vec2 r=mix(h22(floor(U)+7.),vec2(.5),far);float s=.72+.42*vn(U*1.7+3.)+.22*sin((q.x+q.y*.6)*9.+r.x*6.)*exp(-dot(q,q)*5.);L.glow=${v3(MEAN.block)}*vC*mix(vec3(.10,.16,.20),vec3(1.62)*s,k)*(.82+.36*r.y)*2.*vM.y;L.c=vec3(.08,.18,.21);L.blur=.12;
  }else L.c*=.84;
#endif
  return L;}
/** The reflecting plane at height h, seen from here: what is at the other end of the ray. */
vec3 planar(vec3 P,vec3 R,float spread,float noise){
  vec4 a=uProject*vec4(P.x,-P.y,P.z,1.);float far=clamp(textureLod(uMirror,a.xy/a.w*.5+.5,0.).a,.05,40.);vec3 s=vec3(0.);
  for(int i=0;i<4;i++){float k=(float(i)+.5)/4.-.5;vec3 q=P+normalize(R+vec3(0.,k*spread,0.))*far;vec4 b=uProject*vec4(q.x,-q.y,q.z,1.);vec2 uv=clamp(b.xy/b.w*.5+.5,vec2(.001),vec2(.999));s+=min(textureLod(uMirror,uv,1.6).rgb,vec3(6.));}
  return s*.25;}
void main(){
  vec3 P=vP;if(uClip.x!=0.&&(P.y-uClip.y)*uClip.x<0.)discard;
  vec3 V=uEye-P;float dist=length(V);V/=dist;vec3 G=normalize(vN);
#ifdef LEAVES
  if(dot(G,V)<0.)G=-G;
#endif
  float noise=ign(gl_FragCoord.xy);Look L=look(P,G,dist);vec3 N=L.n;float nv=max(dot(N,V),.02),nl=dot(N,SUN);int m=int(vM.x+.5);
#ifdef MAPPED
  vec3 E=textureLod(uLight,vLit,0.).rgb;
  if(m==${id('tile')}&&P.y<4.6&&P.x<-1.5){vec3 d=(P-vec3(-4.9,3.5,-18.8))/vec3(2.6,1.9,1.7);E*=1.+vec3(.55,.62,.66)*exp(-dot(d,d));}
  if(m==${id('tile')}&&P.y>5.86&&P.y<6.5)E*=vec3(.58,.86,.93);
  /* the last differences in tone, each where it was measured against the picture: low on the wall with the sign, the front of the balcony, the pillar on the left, the big column, the ceiling */
  if(m==${id('tile')}&&P.z<-3.&&P.z>-24.&&P.x<5.){vec3 d=(P-vec3(-3.1,.7,-21.))/vec3(1.1,1.2,2.4),e=(P-vec3(-4.6,1.8,-10.4))/vec3(1.7,1.9,1.9);E*=(1.-vec3(.50,.27,.10)*exp(-dot(d,d)))*(1.-vec3(.42,.31,.40)*exp(-dot(e,e)));
    if(P.y>3.9&&P.y<5.2&&P.z<-11.5&&P.z>-15.5)E*=1.-vec3(.42,.20,.18)*smoothstep(-2.8,-1.4,P.x)*(1.-smoothstep(.5,1.1,P.x));if(P.x>1.8&&P.z>-9.5)E*=mix(vec3(1.45,1.20,1.10),vec3(.64,.81,.80),smoothstep(.5,3.4,P.y));}
  if(P.y>5.8&&P.y<5.96&&G.y<-.5&&P.z<-3.){vec2 d=(P.xz-vec2(-1.16,-6.1))/vec2(1.5,1.4);float a=(P.x/-P.z+.2545)/.019;E*=1.+vec3(.55,.60,.66)*exp(-dot(d,d))+vec3(1.5,.62,.48)*exp(-a*a)*smoothstep(6.6,8.2,-P.z)*(1.-smoothstep(9.4,11.2,-P.z));}
  if(P.y>4.4&&P.y<4.5&&G.y<-.5&&P.z<-12.){vec2 d=(P.xz-vec2(-.4,-15.))/vec2(1.5,1.5);E*=1.-vec3(.50,.36,.32)*exp(-dot(d,d));}
  if(m==${id('deck')}&&P.x<.3){vec2 d=(P.xz-vec2(-1.45,-4.6))/vec2(1.7,.95);E*=1.+vec3(.10,.34,.62)*exp(-dot(d,d));}
  if(m==${id('paint')}){vec2 k=onWalk(P.xz);if(k.x>-.4&&k.x<1.16&&abs(k.y)<2.3&&P.y<4.7)E*=1.+vec3(1.,1.,1.1)*(1.-smoothstep(.95,1.16,k.x));}
#else
  vec3 E=daylight(P,N);
#endif
  bool wet=P.y<-.0005||uDive>.5&&uClip.x<0.&&uRefract<.5;vec3 sun=vec3(0.);if(wet&&uDive>.5){/* in the shade the light still swims */float k=texture(uBounce,P.xz/TILE+P.y*vec2(.11,.17)+N.xz*.2,1.5).r;E*=mix(1.,.62+.42*k,.75);}
  if(wet)sun=wetSun(P,N);else if(dot(G,SUN)>0.||nl>0.){sun=SUNE*(max(nl,0.)*sunlight(P+G*.004,G,noise));/* between the arches it comes back from sea and glass: aqua, not mint */if(P.z<-19.&&inWalk(P))sun*=vec3(.60,.90,1.22);}
#ifdef LEAVES
  vec3 c=L.c*(E+sun);
#else
  /* joints show in the sun; in the shade they are little more than a guess */
  {float s=clamp(sun.g*1.2,0.,1.),j=1.-(1.-L.joint)*(1.-L.across*mix(.35,1.,s));L.c=mix(L.c,L.c*vec3(.34,.44,.52),j*mix(.62,1.,s));}
  /* white is white in the sun, whatever the shade does to it, and light that only brushes a wall still counts */
  vec3 day=mix(L.c,vec3(dot(L.c,vec3(.22,.50,.28))),m==${id('paint')}||m==${id('mosaic')}?.22:.62)*(wet?1.:1.16*pow(max(nl,.03),-.40));
  vec3 c=(L.c*E+day*sun)*(wet?1.6*L.metal+1.-L.metal:1.-L.metal);
#endif
#ifndef LEAVES
  if(!wet)c+=L.c*dapple(P,N)*(1.-L.metal);
#ifdef MAPPED
  if(m==${id('lacquer')}&&P.y>5.5&&N.y<-.5)c+=scales(P.xz);
#endif
#else
  { /* light goes through leaves and cloth */
    float back=max(-dot(G,SUN),0.),shade=back>0.?sunlight(P-G*.01,-G,noise):0.;vec3 through=m==${id('leaf')}?L.c*vec3(1.75,1.50,.40)*.42:L.c*vec3(.60,.70,.74);c+=through*(daylight(P,-G)*.75+SUNE*back*shade);
    if(m==${id('curtain')}&&P.y>5.&&-P.z>20.){ /* sheers before a bright sky: blue light with soft folds in it */ float fold=abs(dot(G,V));c=vec3(.040,.235,.64)*mix(.62,1.12,smoothstep(5.2,8.6,P.y))*(.62+.40*fold+.34*vn(vec2(vU.x*7.,vU.y*.35)))+heaven(-V)*.06+vec3(.10,.13,.15)*shade*smoothstep(.62,1.,vn(vec2(vU.x*3.1+4.,vU.y*.12)));}}
#endif
  c+=L.glow;
  /* mirrors of all degrees */
  if(!wet&&L.gloss>.01){vec3 R=reflect(-V,N);float F=mix(fresnel(nv,L.f0)*L.gloss,1.,L.metal);vec3 mirror=vec3(0.);bool done=false;
#ifdef MAPPED
    if(m==${id('deck')}&&P.y<1.&&uMirrorOn>.5&&N.y>.5){mirror=planar(P,R,.05,noise);float h=dot(mirror,vec3(.3,.5,.2));mirror*=1.+1.5*smoothstep(.45,1.3,h);done=true;}
    if(m==${id('lacquer')}&&P.y<6.1&&N.y<-.5){float which=P.y>5.2?0.:1.;if((which<.5?uGlossyOn.x:uGlossyOn.y)>.5){vec4 pq=uProject*vec4(P,1.);vec2 q=pq.xy/pq.w*.5+.5+N.xz*vec2(1.2,1.6)*.35;mirror=textureLod(uGlossy,vec2(clamp(q.x,.002,.998),(clamp(q.y,.004,.996)+which)*.5),0.).rgb;done=true;F=min(1.,F*1.5);}}
#endif
    if(!done){mirror=environment(P,R,L.blur);
#ifndef MAPPED
      if(open(P))mirror=R.y>0.?clearSky(R)*.8:vec3(.05,.36,.60);
#endif
    }
    if(L.metal>.5){float g=dot(mirror,vec3(.34,.46,.20));g=.34*pow(max(g,1e-4)/.34,1.45);mirror=mix(vec3(g)*vec3(.93,1.,1.07),mirror,.16);}
#ifdef LEAVES
    mirror*=vec3(.75,.95,.62);
#endif
    c+=mirror*F*mix(vec3(1.),L.c*1.15,L.metal);
    float s=L.metal>.5?.10:mix(.16,.42,L.blur);vec3 H=normalize(V+SUN);float nh=max(dot(N,H),0.),a2=s*s*s*s,d=nh*nh*(a2-1.)+1.;c+=sun/max(nl,.05)*step(.0,nl)*F*min(a2/(PI*d*d)*.25/max(nv,.12)*PI*max(nl,0.),TOP);
  }
  if(uClip.x<0.&&uRefract<.5&&uDive<.5){float top=max(c.r,max(c.g,c.b));c*=1./(1.+max(0.,top-.35)*1.5);}
  float path=dist,through=uRefract>.5?vPath:wet&&uEye.y>0.?dist*-P.y/(uEye.y-P.y):0.;
  if(uDive>.5){if(wet)c=murk(c,uEye,P,noise);if(uRefract>1.5)path=vPath;}
  else if(through>0.){vec3 a=exp(-SIGMA*through);c=c*a+vec3(.002,.118,.150)*(1.-exp(-through*vec3(.30,.21,.23)));if(uRefract>.5)path=vPath;}
  outColour=vec4(c,path);
}`;
export function createMaterials(uniforms:PoolUniforms,beams=12){
  const make=(defines:Record<string,number>,extra:THREE.ShaderMaterialParameters={})=>new THREE.ShaderMaterial({glslVersion:THREE.GLSL3,uniforms,defines:{BEAMS:beams,...defines},vertexShader:surfaceVertex,fragmentShader:surfaceFragment,...extra});
  const mapped=make({MAPPED:1}),prop=make({}),leaf=make({LEAVES:1},{side:THREE.DoubleSide});
  /* panes: hardly there, except where they catch something bright */
  const glass=new THREE.ShaderMaterial({glslVersion:THREE.GLSL3,uniforms,transparent:true,depthWrite:false,side:THREE.DoubleSide,blending:THREE.CustomBlending,blendSrc:THREE.OneFactor,blendDst:THREE.OneMinusSrcAlphaFactor,
    vertexShader:`in vec4 nrm;out vec3 vP;out vec3 vN;out vec2 vU;uniform vec3 uEye;uniform float uRefract;${RAISED}void main(){vP=position;vN=nrm.xyz;vU=uv;float l;vec3 Q=position;if(uRefract>1.5)Q=raised(Q,l);gl_Position=projectionMatrix*viewMatrix*modelMatrix*vec4(Q,1.);}`,
    fragmentShader:`${COMMON}in vec3 vP;in vec3 vN;in vec2 vU;layout(location=0) out vec4 o;uniform vec2 uClip;${ENVIRONMENT}
    void main(){if(uClip.x!=0.&&(vP.y-uClip.y)*uClip.x<0.)discard;vec3 V=normalize(uEye-vP),N=normalize(vN);if(dot(N,V)<0.)N=-N;N=normalize(N+.004*vec3(sin(vP.x*3.1+vP.y*1.3),sin(vP.y*2.7),sin(vP.z*2.9+vP.y)));float F=fresnel(max(dot(N,V),0.),.075);vec3 c=environment(vP,reflect(-V,N),0.)*F*(uEye.y<vP.y&&abs(N.y)>.7?.12:1.);float cover=clamp(F*.8+.03,0.,1.);
      if(vP.y>5.5&&-vP.z>18.&&abs(N.y)<.3){ /* something pale upstairs shows in the first panes, drawn out into streaks */ float a=vP.x*.8660254+(vP.z+24.43)*.5;float s=smoothstep(.86,.98,a)*(1.-smoothstep(1.62,1.74,a))*(.70+.5*vn(vec2(a*9.,vP.y*.2)))*smoothstep(8.2,10.4,vP.y)+(.42*smoothstep(.35,.9,vn(vec2(a*6.5+2.,vP.y*.13)))*smoothstep(-.8,-.3,a)*(1.-smoothstep(1.8,3.0,a)));s*=.30;c+=vec3(.62,1.02,1.32)*s;cover=1.-(1.-cover)*(1.-s*.75);}
      o=vec4(c,cover);}`});
  return {mapped,prop,leaf,glass,dispose(){for(const m of [mapped,prop,leaf,glass])m.dispose();}};
}
export type PoolMaterials=ReturnType<typeof createMaterials>;
/** Seen from the sun: how high the first thing is that its light meets. */
export function createDrops(uniforms:PoolUniforms){
  const b=AIR.sunBox,common=`in vec4 nrm;out float vH;out vec2 vU;out vec3 vQ;const vec2 LEAN=${v2([SUN[0]/SUN[1],SUN[2]/SUN[1]])};void main(){vec3 P=(modelMatrix*vec4(position,1.)).xyz;vQ=P;vec2 q=(P.xz-LEAN*P.y-vec2(${f(b.x)},${f(b.z)}))/vec2(${f(b.w)},${f(b.d)});vH=(P.y-(${f(b.y0)}))/${f(b.y1-b.y0)};vU=uv;float h=TALL>0?clamp(vH*.2,0.,1.):vH;gl_Position=vec4(q*2.-1.,1.-2.*h,1.);}`;
  void uniforms;const [a0,a1,h0,h1]=AIR.leak;
  const solid=new THREE.ShaderMaterial({glslVersion:THREE.GLSL3,defines:{TALL:0},side:THREE.DoubleSide,vertexShader:common,fragmentShader:`precision highp float;in float vH;in vec2 vU;in vec3 vQ;layout(location=0) out vec4 o;void main(){vec2 w=vec2(vQ.x*.8660254+(vQ.z+24.43)*.5,-(vQ.x*.5-(vQ.z+24.43)*.8660254));if(w.x>${f(a0)}&&w.x<${f(a1)}&&vQ.y>${f(h0)}&&vQ.y<${f(h1)}&&w.y<.03&&w.y>-.45)discard;if(vQ.y>5.8&&vQ.y<6.5&&abs(vQ.x-(${f(AIR.corner[0])}))<${f(AIR.corner[2])}&&abs(-vQ.z-${f(AIR.corner[1])})<${f(AIR.corner[2])})discard;o=vec4(vH,0.,0.,1.);}`});
  const palm=new THREE.ShaderMaterial({glslVersion:THREE.GLSL3,defines:{TALL:1},side:THREE.DoubleSide,depthTest:false,depthWrite:false,vertexShader:common,fragmentShader:'precision highp float;in float vH;in vec2 vU;layout(location=0) out vec4 o;void main(){o=vec4(.86,0.,0.,1.);}'});
  const bars=new THREE.ShaderMaterial({glslVersion:THREE.GLSL3,defines:{TALL:1},side:THREE.DoubleSide,depthTest:false,depthWrite:false,transparent:true,blending:THREE.CustomBlending,blendSrc:THREE.OneFactor,blendDst:THREE.OneFactor,vertexShader:common,fragmentShader:'precision highp float;in float vH;in vec2 vU;layout(location=0) out vec4 o;void main(){o=vec4(0.,1.,0.,0.);}'});
  return {solid,palm,bars,dispose(){solid.dispose();palm.dispose();bars.dispose();}};
}
