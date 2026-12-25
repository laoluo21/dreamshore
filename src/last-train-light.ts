import * as THREE from 'three';
import {CAR,noiseTexture} from './last-train-kit.ts';
import {LEG,lightDirection,moonlit,phaseAt,skyAt,speedAt,travelled,type RGB,type Sky} from './last-train-journey.ts';

const v3=()=>({value:new THREE.Vector3()});
const f1=(value=0)=>({value});
export type Uniforms=Record<string,THREE.IUniform>;
/** Repeats that all moving patterns share, so the distance can wrap without a seam. */
export const TRACK_WRAP=1440,POLE_GAP=36,POLE_X=-6.4;

export function createLight(print:THREE.Texture){
  const noise=noiseTexture(),blank=new THREE.DataTexture(new Uint8Array([0,0,0,0]),1,1);blank.needsUpdate=true;
  const u={
    uTime:f1(),uTravel:f1(),uSpeed:f1(),uRush:f1(),uMoon:f1(),uDisc:f1(),uStars:f1(),uMist:f1(),uExposure:f1(1),
    uLight:v3(),uLightCol:v3(),uGlow:v3(),uZen:v3(),uMid:v3(),uHor:v3(),uCloud:v3(),uShade:v3(),uDeep:v3(),uShallow:v3(),
    uSkyL:v3(),uSkyR:v3(),uLamp:v3(),uRoom:v3(),uTint:v3(),
    uClouds:{value:blank as THREE.Texture},uNoise:{value:noise as THREE.Texture},uPrint:{value:print},
  };
  const set=(k:keyof typeof u,c:RGB|THREE.Vector3,m=1)=>{const t=u[k].value as THREE.Vector3;if(c instanceof THREE.Vector3)t.copy(c).multiplyScalar(m);else t.set(c[0]*m,c[1]*m,c[2]*m);};
  const L=new THREE.Vector3(),R=new THREE.Vector3(),tmp=new THREE.Vector3(),warm=new THREE.Vector3(1.0,.59,.25);
  let sky:Sky;
  function advance(t:number,rushing=0,speed=speedAt(t)){
    const p=phaseAt(t);sky=skyAt(p);const s=sky,moon=moonlit(p);
    u.uTime.value=t;u.uTravel.value=((travelled(t)%TRACK_WRAP)+TRACK_WRAP)%TRACK_WRAP;
    u.uSpeed.value=speed;u.uRush.value=rushing;u.uMoon.value=moon?1:0;
    u.uStars.value=s.stars;u.uMist.value=s.mist;u.uExposure.value=s.exposure;
    set('uLight',lightDirection(p,s.elevation));set('uLightCol',s.light);set('uGlow',s.glow);
    u.uDisc.value=Math.min(1,(s.light[0]+s.light[2])/(moon?1.1:4));
    set('uZen',s.zenith);set('uMid',s.mid);set('uHor',s.horizon);set('uCloud',s.cloud);set('uShade',s.shade);
    set('uDeep',s.deep);set('uShallow',s.shallow);set('uTint',s.tint);
    // Window light: mostly the low sky, with a share of cloud on the lit side.
    const sum=(z:number,m:number,h:number,c:number,g:number,out:THREE.Vector3)=>out.set(0,1,2).set(
      s.zenith[0]*z+s.mid[0]*m+s.horizon[0]*h+s.cloud[0]*c+s.glow[0]*g,
      s.zenith[1]*z+s.mid[1]*m+s.horizon[1]*h+s.cloud[1]*c+s.glow[1]*g,
      s.zenith[2]*z+s.mid[2]*m+s.horizon[2]*h+s.cloud[2]*c+s.glow[2]*g);
    sum(.24,.42,.30,.10,moon?0:.34,L);sum(.24,.42,.30,.20,moon?.3:.02,R);
    // By day the carriage is exposed for the view, so the room itself falls into gentle shade.
    const night=Math.max(0,Math.min(1,(s.lamp-.55)/.4)),indoor=.50+.50*night*night*(3-2*night);
    // Eyes get used to coloured light, a carriage full of sunset is never quite as orange as the sky.
    for(const c of [L,R]){const y=c.x*.30+c.y*.55+c.z*.15;c.lerp(tmp.set(y,y,y),.20);}
    set('uSkyL',L,2.05*indoor);set('uSkyR',R,2.05*indoor);
    tmp.copy(warm).multiplyScalar(s.lamp*(1.55+1.15*night));set('uLamp',tmp);
    // One soft bounce of everything that came in.
    const day=.26*indoor;
    tmp.copy(L).add(R).multiplyScalar(day).addScaledVector(new THREE.Vector3(...s.light),.050*Math.min(1,s.elevation/12+.3)*(moon?.25:1)).addScaledVector(warm,s.lamp*(.20+.01*night));
    tmp.x*=1.05;tmp.z*=.90;set('uRoom',tmp);
  }
  advance(0);
  return {uniforms:u as Uniforms & typeof u,advance,get sky(){return sky;},LEG};
}
export type TrainLight=ReturnType<typeof createLight>;

const n=(x:number)=>x<0?'('+x.toFixed(4)+')':x.toFixed(4);
export const common=`
precision highp float;
uniform float uTime,uTravel,uSpeed,uRush,uMoon,uDisc,uStars,uMist;
uniform vec3 uLight,uLightCol,uGlow,uZen,uMid,uHor,uCloud,uShade,uDeep,uShallow,uSkyL,uSkyR,uLamp,uRoom;
uniform sampler2D uClouds,uNoise,uPrint;
float sat(float x){return clamp(x,0.,1.);}
float near(float d,float m){return d-m*floor(d/m+.5);}
float hash1(vec2 p){vec3 a=fract(vec3(p.xyx)*.1031);a+=dot(a,a.yzx+33.33);return fract((a.x+a.y)*a.z);}
vec3 hash3(vec3 p){p=fract(p*vec3(.1031,.1030,.0973));p+=dot(p,p.yxz+33.33);return fract((p.xxy+p.yxx)*p.zyx);}
`;
export const skyChunk=`
vec3 skyBase(vec3 d){
  float e=max(d.y,0.);
  vec3 c=mix(uHor,uMid,smoothstep(0.,.235,e));
  c=mix(c,uZen,smoothstep(.09,.82,e));
  float mu=max(dot(d,uLight),0.),low=1.-smoothstep(0.,.62,e);
  c+=uGlow*(.20*pow(mu,3.)*low+.30*pow(mu,14.)+.62*pow(mu,90.));
  return c;
}
vec3 nightSky(vec3 d){
  vec3 c=vec3(0.);
  float up=smoothstep(-.01,.14,d.y);
  // The galaxy leans over the track.
  vec3 axis=normalize(vec3(.66,.42,.30));float b=dot(d,axis),band=exp(-b*b*11.);
  vec2 q=vec2(atan(d.x,-d.z)*.55,b*1.35);
  float w=texture2D(uNoise,q*.42).r*.62+texture2D(uNoise,q*1.13+.37).r*.38;
  float rift=smoothstep(.44,.66,texture2D(uNoise,q*vec2(.33,.86)+.61).r+.17*exp(-b*b*70.));
  vec3 milk=mix(vec3(.050,.080,.165),vec3(.155,.105,.16),smoothstep(.4,.7,w));
  c+=milk*band*smoothstep(.30,.72,w)*1.55*(1.-.80*rift);
  for(int i=0;i<2;i++){
    float K=i==0?74.:128.;
    vec3 p=d*K,cell=floor(p),h=hash3(cell+float(i)*17.);
    vec3 r=fract(p)-.5-(h-.5)*.62;
    float pick=step(i==0?.915:.90-.10*band,h.z);
    float tw=.76+.24*sin(uTime*(1.4+h.x*2.6)+h.y*40.);
    float mag=pow(h.x,3.4);
    float core=smoothstep(i==0?.17:.16,.0,length(r));
    c+=mix(vec3(.66,.80,1.),vec3(1.,.83,.62),step(.70,h.y))*pick*core*core*tw*(i==0?.55+7.5*mag:.26+1.5*mag);
  }
  // Now and then one of them falls.
  float turn=floor(uTime/11.),age=fract(uTime/11.)*11.;
  if(age<1.1){
    float a=hash1(vec2(turn,3.))*1.9-.95,h=.42+.3*hash1(vec2(turn,9.));
    vec3 s=normalize(vec3(sin(a),h,-cos(a))),dir=normalize(vec3(.8,-.42,.12)-s*dot(s,vec3(.8,-.42,.12)));
    vec3 o=normalize(s+dir*age*.42);float along=dot(d-o,dir),off=length(d-o-dir*along);
    c+=vec3(.85,.93,1.)*smoothstep(-.17,0.,along)*step(along,.002)*smoothstep(.0026,.0,off)*sin(age*2.856)*3.2;
  }
  return c*up*uStars;
}
vec4 cloudPlane(vec3 d){
  float el=asin(clamp(d.y,0.,1.));
  vec2 uv=vec2(atan(d.x,-d.z)/6.2831853+.5+.012*sin(uTime*.0052),pow(el/1.2566371,.7407407));
  return texture2D(uClouds,uv)*step(uv.y,.998);
}
vec3 clouded(vec3 c,vec3 d){
  // A thin high veil, combed by the wind.
  vec2 p=d.xz/(max(d.y,0.)+.16);
  float veil=texture2D(uNoise,p*vec2(.040,.021)+vec2(uTime*.00022,0.)).a*.62+texture2D(uNoise,p*.013+.3).r*.55;
  veil=smoothstep(.56,.88,veil)*smoothstep(.10,.38,d.y)*.42;
  c=mix(c,uCloud*.46+uShade*.62,veil*(1.-.72*uStars));
  vec4 k=cloudPlane(d);
  float rim=pow(max(dot(d,uLight),0.),7.);
  vec3 lit=uCloud*k.r*(1.+.75*rim)+uShade*k.g;
  return mix(c,lit,k.b*mix(1.,.80,uStars));
}
vec3 skyColor(vec3 d){
  vec3 c=skyBase(d);
  if(uStars>.01)c+=nightSky(d);
  float mu=dot(d,uLight);
  if(uMoon>.5){
    // Much too large, as it always is in dreams.
    float r=acos(clamp(mu,-1.,1.))/.066;
    if(r<1.12){
      vec3 a=normalize(cross(vec3(0.,1.,0.),uLight)),b=cross(uLight,a);vec2 q=vec2(dot(d,a),dot(d,b))/.066;
      // Low plains, placed by hand so that the old man, or the rabbit, can be found in them.
      vec2 w=q+(vec2(texture2D(uNoise,q*.31+.2).r,texture2D(uNoise,q*.31+.7).r)-.5)*.42;
      float sea=0.;
      sea+=smoothstep(.40,.16,length((w-vec2(-.34,.36))*vec2(1.,1.12)));sea+=smoothstep(.30,.12,length(w-vec2(.20,.42)));
      sea+=smoothstep(.26,.08,length(w-vec2(.46,.12)));sea+=smoothstep(.44,.14,length((w-vec2(-.48,-.10))*vec2(1.2,.86)));
      sea+=.8*smoothstep(.22,.06,length(w-vec2(-.12,-.38)));sea+=.7*smoothstep(.15,.04,length(w-vec2(.68,.34)));
      sea=sat(sea)*(.72+.56*texture2D(uNoise,q*.9).r);
      vec3 face=mix(vec3(1.02,.97,.85),vec3(.60,.66,.78),sat(sea));
      face*=.70+.42*sat(1.-r*r*.55)+.16*(texture2D(uNoise,q*1.1).g-.5);
      c=mix(c,face*face*.66,smoothstep(1.02,.985,r)*uDisc);
    }
    c+=vec3(.26,.33,.46)*uDisc*(.20*exp(-max(r-1.,0.)*1.5)+.045*exp(-max(r-1.,0.)*.21))*step(1.,r+.02);
  }
  c=clouded(c,d);
  if(uMoon<.5){
    float veiled=1.-.93*cloudPlane(d).b;
    c+=(uLightCol*2.6+uGlow)*smoothstep(.99945,.99972,mu)*uDisc*veiled+uGlow*.8*pow(max(mu,0.),900.)*veiled;
  }
  return c;
}
/** Everything outside dissolves into the colour of the horizon behind it. */
vec3 aerial(vec3 c,vec3 toEye){
  float d=length(toEye);vec3 dir=toEye/d;dir.y=max(dir.y,0.)*.4;
  float a=1.-exp(-d*(.00055+uMist*.0052)-max(0.,d-240.)*.0022);
  return mix(c,skyBase(normalize(dir)),a);
}
`;
const {W,B,Z0,BAYS,ZE,DOOR,TAIL,WIN,CEIL}=CAR;
export const sunChunk=`
float rbox(vec2 p,vec2 h,float r){vec2 q=abs(p)-h+r;return length(max(q,0.))+min(max(q.x,q.y),0.)-r;}
/** Poles sweep the carriage with a thin shadow as they pass between it and the sun. */
float poles(vec3 P){
  if(uMoon>.5)return 1.;
  float t=(${n(POLE_X)}-P.x)/uLight.x;if(t<0.)return 1.;
  vec3 H=P+uLight*t;
  return 1.-.86*smoothstep(.21,.05,abs(near(H.z+uTravel,${n(POLE_GAP)})))*smoothstep(6.3,5.9,H.y)*(1.-uRush);
}
/** Visibility of the sun or moon: windows, lace, seat backs, seats and tables, solved exactly. */
float sunlit(vec3 P){
  vec3 L=uLight;float side=L.x>0.?1.:-1.;
  if(P.z<${n(DOOR)}||abs(P.x)>${n(W+.09)}){
    if(P.z>${n(DOOR)})return poles(P);
    float t=(${n(CEIL)}-P.y)/L.y;vec3 H=P+L*t;
    float roof=smoothstep(-.03,.03,1.66-abs(H.x))*smoothstep(-.03,.03,H.z-${n(TAIL)});
    return (P.y>${n(CEIL)}?1.:1.-roof)*poles(P);
  }
  if(P.z<${n(ZE+.1)}){
    float t=(${n(DOOR)}-P.z)/L.z;vec3 H=P+L*t;
    float s=.01+t*.02;return smoothstep(s,-s,abs(H.x)-.47)*smoothstep(s,-s,H.y-2.04)*poles(P);
  }
  float t=(side*${n(W+.06)}-P.x)/L.x;if(t<=0.)return 0.;
  vec3 H=P+L*t;float k=(${n(Z0)}-H.z)/${n(B)};
  if(k<0.||k>${n(BAYS)})return 0.;
  float z=(fract(k)-.5)*${n(B)},s=.005+t*.013;
  float a=smoothstep(s,-s,rbox(vec2(z,H.y-${n(WIN.y)}),vec2(${n(WIN.w)},${n(WIN.h)}),${n(WIN.r)}));
  if(a<=0.)return 0.;
  a*=1.-smoothstep(s+.006,-s-.004,abs(H.y-${n(WIN.bar)})-.014)*.9;
  a*=mix(1.,.40,smoothstep(.33-s,.39+s,abs(z)));
  float cell=floor((${n(Z0)}-P.z)/${n(B)}),zb=${n(Z0)}-(cell+(L.z<0.?1.:0.))*${n(B)},tc=(zb-P.z)/L.z;
  if(tc>0.&&tc<t){vec3 C=P+L*tc;float w=.008+tc*.013;a*=1.-smoothstep(w,-w,C.y-1.2)*smoothstep(-w,w,abs(C.x)-.5);}
  if(P.y<.75){
    float tt=(.76-P.y)/L.y;vec3 C=P+L*tt;float w=.008+tt*.013;
    if(tt<t){float bz=near(C.z-${n(Z0-B/2)},${n(B)});a*=1.-smoothstep(-w,w,abs(C.x)-1.03)*smoothstep(w,-w,abs(bz)-.29);}
    if(P.y<.42){tt=(.45-P.y)/L.y;C=P+L*tt;w=.008+tt*.013;if(tt<t){float bz=near(C.z-${n(Z0-B/2)},${n(B)});a*=1.-smoothstep(-w,w,abs(C.x)-.5)*smoothstep(-w,w,abs(bz)-${n(B/2-.51)});}}
  }
  return a*poles(P);
}
`;
export const roomChunk=`
vec3 shellSeen(vec3 P,vec3 R,float blur,vec3 room,float tx,float ty,float t){
  vec3 H=P+R*t;
  if(t==tx){
    float k=(${n(Z0)}-H.z)/${n(B)};vec3 wall=(H.y<.84?vec3(.25,.42,.32):vec3(.78,.72,.56))*room;
    if(k<0.||k>${n(BAYS)})return wall;
    float s=.012+blur*t*.34,z=(fract(k)-.5)*${n(B)};
    float w=smoothstep(s,-s,rbox(vec2(z,H.y-${n(WIN.y)}),vec2(${n(WIN.w)},${n(WIN.h)}),${n(WIN.r)}))*(1.-.45*smoothstep(.31,.42,abs(z)));
    vec3 d=normalize(vec3(R.x,max(R.y,.035),R.z));
    vec3 o=blur>.12?skyBase(d):clouded(skyBase(d),d);
    if(R.y<.02)o=mix(o,uDeep+uShallow*.4,.35);
    return mix(wall,o,w);
  }
  if(t==ty){
    if(R.y<0.)return vec3(.25,.075,.05)*room+vec3(.25,.075,.05)*uLightCol*uLight.y*sunlit(H+vec3(0.,.01,0.))*.8;
    vec3 c=vec3(.80,.75,.62)*room;
    float dz=near(H.z-${n(Z0)},${n(2*B)}),d=length(vec2(H.x,dz)),s=blur*t*.45;
    return H.z>${n(ZE)}?c+uLamp*5.5*smoothstep(.16+s,.12-s*.6,d)/(1.+s*9.):c;
  }
  if(R.z<0.&&abs(H.x)<.5&&H.y<2.05)return skyBase(normalize(vec3(R.x,max(R.y,.03),R.z)));
  return vec3(.6,.6,.48)*room;
}
/** What a polished surface inside the carriage sees. The room is a box with windows, lamps and seats. */
vec3 roomSeen(vec3 P,vec3 R,float blur){
  vec3 room=uRoom*1.5+uLamp*.16;
  float tx=((R.x>0.?${n(W)}:-${n(W)})-P.x)/(abs(R.x)<1e-4?1e-4:R.x);
  float ty=((R.y>0.?${n(CEIL-.12)}:0.)-P.y)/(abs(R.y)<1e-4?1e-4:R.y);
  float tz=((R.z>0.?6.:${n(DOOR)})-P.z)/(abs(R.z)<1e-4?1e-4:R.z);
  float t=max(min(tx,min(ty,tz)),0.);
  vec3 seat=vec3(.055,.15,.155)*room,linen=vec3(.62,.60,.54)*room;
  vec4 front=vec4(0.);
  // Seat ends along the aisle, then the first seat back the ray runs into. Edges blur with distance.
  if(abs(P.x)<.5&&abs(R.x)>1e-4){
    float te=((R.x>0.?.5:-.5)-P.x)/R.x;vec3 E=P+R*te;float s=.006+blur*te*.42,bz=abs(near(E.z-${n(Z0-B/2)},${n(B)}));
    float on=smoothstep(${n(Z0+.1)},${n(Z0)},E.z)*smoothstep(${n(ZE)},${n(ZE+.1)},E.z);
    float low=on*smoothstep(.46+s,.46-s,E.y)*smoothstep(-s,s,bz-${n(B/2-.52)}),back=on*smoothstep(1.2+s,1.2-s,E.y)*smoothstep(-s,s,bz-${n(B/2-.06)});
    front=vec4(mix(seat*.32,seat,smoothstep(.36-s,.36+s,E.y)),low);
    front=vec4(mix(front.rgb,mix(seat*1.5+vec3(.10,.10,.08)*room,linen,smoothstep(.98-s,.98+s,E.y)),back),max(low,back));
  }
  float cell=floor((${n(Z0)}-P.z)/${n(B)}),zb=${n(Z0)}-(cell+(R.z<0.?1.:0.))*${n(B)},tc=(zb-P.z)/(abs(R.z)<1e-4?1e-4:R.z);
  if(tc>0.&&tc<t&&front.a<.99){
    vec3 C=P+R*tc;float s=.006+blur*tc*.42,m=smoothstep(-s,s,abs(C.x)-.5)*smoothstep(1.2+s,1.2-s,C.y);
    front=vec4(mix(mix(seat,linen,smoothstep(.98-s,.98+s,C.y)),front.rgb,front.a/max(front.a+m*(1.-front.a),.001)),front.a+m*(1.-front.a));
  }
  return front.a>.99?front.rgb:mix(shellSeen(P,R,blur,room,tx,ty,t),front.rgb,front.a);
}
`;
/** Shared by every lit mesh inside the train. */
export const carriageVertex=`
attribute vec3 tint,mat;attribute vec4 irr;
varying vec3 vP,vN,vTint,vMat;varying vec4 vIrr;varying vec2 vUv2;
void main(){
  vec4 p=vec4(position,1.);vec3 n=normal;
  #ifdef USE_INSTANCING
  p=instanceMatrix*p;n=mat3(instanceMatrix)*n;
  #endif
  p=modelMatrix*p;vP=p.xyz;vN=mat3(modelMatrix)*n;vTint=tint;vMat=mat;vIrr=irr;vUv2=uv;
  gl_Position=projectionMatrix*viewMatrix*p;
}`;
export const carriageFragment=common+skyChunk+sunChunk+roomChunk+`
varying vec3 vP,vN,vTint,vMat;varying vec4 vIrr;varying vec2 vUv2;
uniform float uGlowScale;
void main(){
  vec3 V=normalize(cameraPosition-vP),N=normalize(vN);if(!gl_FrontFacing)N=-N;
  vec3 c=vTint;float gloss=vMat.y,kind=vMat.x,rough=.30,metal=0.;
  vec3 a=abs(N);
  vec2 q=a.y>.6?vP.xz:a.x>a.z?vP.zy:vP.xy;
  vec4 grain=texture2D(uNoise,q*.55),fine=texture2D(uNoise,q*3.1);
  vec3 bump=vec3(0.);
  if(kind<.5){c*=.93+.11*grain.r;}
  else if(kind<1.5){
    // Oxblood linoleum: marbled, seamed every other bay, worn pale down the middle.
    float marble=texture2D(uNoise,vP.xz*vec2(.41,.23)+grain.rg*.09).r;
    c*=.66+.72*marble;c=mix(c,c*vec3(1.5,1.35,1.2)+.012,.5*exp(-vP.x*vP.x*11.)*smoothstep(.32,.62,texture2D(uNoise,vP.xz*vec2(.9,.12)).r));
    c*=1.-.5*smoothstep(.62,.80,fine.r)*.5;
    float seam=abs(near(vP.z-${n(Z0)},${n(2*B)}));c*=1.-.55*smoothstep(.007,.003,seam);
    gloss*=.72+.5*marble;rough=.15+.16*fine.r;
    bump=vec3(grain.r-.5,0.,texture2D(uNoise,vP.xz*.21+.4).r-.5)*.020;
  }
  else if(kind<2.5){
    c*=.95+.07*fine.a;float g=smoothstep(.55,.1,vP.y)*.16+smoothstep(.55,.75,grain.r)*.05;c*=1.-g;
  }
  else if(kind<3.5){
    float crease=texture2D(uNoise,q*5.4).g;c*=.80+.30*crease;c=mix(c,c*1.8+.02,.24*smoothstep(.50,.72,grain.r));
    bump=(vec3(fine.r,crease,fine.g)-.5)*.13;rough=.34;
  }
  else if(kind<4.5){float w=.5+.5*sin(q.x*1500.)*sin(q.y*1500.);c*=.93+.08*w*smoothstep(3.,.5,length(cameraPosition-vP))+.03*fine.r;gloss=0.;}
  else if(kind<5.5){}
  else if(kind<6.5){float w=texture2D(uNoise,q.yx*vec2(.8,.8)+.2).a;c*=.62+.72*w;rough=.26;}
  else if(kind<7.5){metal=1.;rough=.17+.2*fine.r;c*=.88+.2*grain.r;}
  else if(kind>8.5){vec2 w=q*52.;float o=mod(floor(w.x)+floor(w.y),2.);vec2 f=fract(w)-.5;c*=.70+.42*(1.-dot(f,f)*2.4)*(.84+.16*o);gloss*=.6;}
  vec4 print=vec4(1.);
  if(vUv2.x>=0.){print=texture2D(uPrint,vUv2);if(kind>4.5&&kind<5.5){if(print.a<.35)discard;}c=mix(c,c*print.rgb,print.a);}
  N=normalize(N+bump);
  float open=dot(vIrr,vec4(1.));
  float sun=max(dot(N,uLight),0.);if(sun>0.)sun*=sunlit(vP+normalize(vN)*(gl_FrontFacing?.012:-.012));
  vec3 lamp=uLamp*(1.+.02*sin(uTime*31.)*sin(uTime*2.3));
  vec3 E=uSkyL*vIrr.x+uSkyR*vIrr.y+lamp*vIrr.z+uRoom*vIrr.w*1.35;
  // Sun on the red floor lifts everything that faces down.
  E+=uLightCol*vec3(.050,.026,.020)*vIrr.w*(.55-.45*N.y)*step(${n(ZE)},vP.z);
  vec3 col=c*(E+uLightCol*sun*mix(.46,.60,step(vP.z,${n(DOOR)})))*(1.-metal*.86);
  if(gloss>.02||metal>.5){
    float nv=max(dot(N,V),0.),F=mix(.035,.62,metal);F+=(1.-F)*pow(1.-nv,5.)*(metal>.5?1.:gloss*1.3);
    F*=metal>.5?1.:min(1.,gloss*1.7);
    vec3 R=reflect(-V,N);
    vec3 seen=vP.z<${n(DOOR)}?(R.y>0.?skyBase(R):uDeep+uShallow*.4):roomSeen(vP+N*.02,R,rough);
    vec3 H=normalize(V+uLight);float s=pow(max(dot(N,H),0.),mix(420.,34.,sqrt(rough)));
    seen+=uLightCol*s*sun*1.1/(rough*2.+.2);if(kind>.5&&kind<1.5)F=min(F,.55);
    col+=(metal>.5?c:vec3(1.))*seen*F*smoothstep(.0,.35,open);
  }
  col+=c*vMat.z*(kind>7.5&&kind<8.5?uLamp*uGlowScale:vec3(1.));
  gl_FragColor=vec4(col,1.);
}`;
export function carriageMaterial(u:Uniforms,options:THREE.ShaderMaterialParameters={}){
  return new THREE.ShaderMaterial({uniforms:{...u,uGlowScale:{value:6}},vertexShader:carriageVertex,fragmentShader:carriageFragment,...options});
}
