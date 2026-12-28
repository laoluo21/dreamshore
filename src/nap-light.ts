import * as THREE from 'three';
import {PERIOD,POOL,SUN,STREET} from './nap-plan.ts';

/**
 * 午安镇 · one lighting model for everything.
 *
 * The sun has not moved since 14:17, so its shadows are laid down once, in a map whose axes are
 * the ground itself: every point of the town slides down its own sunbeam to y=0 and asks whether
 * something higher got there first. The map is one period long and wraps, so the street that never
 * ends has shadows that never run out. The difference in height gives the width of the penumbra.
 */
export const CORE={z0:-37.5,z1:8} as const;
export const WIDE={z0:-72,z1:40} as const;
/** Baked light: 1 m plans, half-metre storeys up to 6 m and 1.6 m above; six slabs, one per direction a surface can face. */
export const VOLUME={nx:PERIOD,ny:22,nz:112,z0:-66,low:12,step:1.6,columns:12} as const;
export const FACADE_H=26;
const f=(v:number)=>{const s=v.toFixed(9);return v<0?`(${s})`:s;};
const v3=(v:readonly number[])=>`vec3(${v.map(f).join(',')})`;

export type NapUniforms=Record<string,THREE.IUniform>;
export function createUniforms():NapUniforms{
  const u=(value:unknown)=>({value});
  return {
    uTime:u(0),uWind:u(1),uSunE:u(new THREE.Color(3.35,3.08,2.62)),uAmbient:u(1),uFog:u(1),uEnv:u(1),uVolumeOn:u(0),uLap:u(0),uMirage:u(1),uStars:u(0),uMoon:u(0),uMoonAt:u(new THREE.Vector3(-.834,.545,.088)),uWet:u(0),uTaps:u(12),uCut:u(0),
    uAlbedo:u(null),uSurf:u(null),uMacro:u(null),uSigns:u(null),uFoliage:u(null),uSky:u(null),uShadow:u(null),uCover:u(null),uShadowW:u(null),uCoverW:u(null),uVolume:u(null),uVolumeScale:u(4),uFaceN:u(null),uFaceS:u(null),uTexel:u(new THREE.Vector2(1/8192,1/1792)),
    uWalk:u(null),uWalkBox:u(new THREE.Vector4(0,0,1,1)),uWalkOn:u(0),uLong:u(1),uWade:u(new THREE.Vector4(0,0,0,0)),uBlink:u(1),uJolt:u(0),
  };
}

export const SKY_GLSL=/*glsl*/`
uniform sampler2D uSky;uniform float uStars,uMoon,uLap;uniform vec3 uMoonAt;
const vec3 SUN=${v3(SUN)};
float hash21(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
vec3 skyBase(vec3 d){
  float e=max(d.y,0.),mu=max(dot(d,SUN),0.);
  vec3 c=mix(vec3(.105,.265,.640),vec3(.265,.520,.880),exp(-e*2.1));
  c=mix(c,vec3(.93,.985,1.02),exp(-e*7.5)*.92);
  c+=vec3(1.,.93,.80)*(pow(mu,6.)*.16+pow(mu,48.)*.35);
  float deep=clamp(uStars,0.,1.);c=mix(c,vec3(.012,.026,.085)+c*vec3(.10,.13,.20),deep*smoothstep(.02,.62,e));
  return c;
}
vec4 clouds(vec3 d,float lod){
  float az=atan(d.x,-d.z)/6.2831853,el=asin(clamp(d.y,0.,1.))/1.5707963;vec2 q=vec2(az,pow(el,.6666667));
  return textureLod(uSky,q,lod);
}
vec3 skyColor(vec3 d,float lod){
  vec3 c=skyBase(d);vec4 k=clouds(d,lod);float s=k.r*k.r*2.,a=k.g*k.g;
  vec3 lit=vec3(1.08,1.02,.94)*s*1.62+vec3(.50,.63,.83)*a*.80;
  float e=smoothstep(.0,.10,d.y);return mix(c,c*(1.-k.b)+lit*mix(1.,.62,uStars*.6),e);
}`;

const COMMON=/*glsl*/`
precision highp float;precision highp sampler2DArray;precision highp sampler3D;precision highp sampler2DShadow;
uniform float uTime,uAmbient,uFog,uEnv,uVolumeOn,uVolumeScale,uMirage,uWet,uTaps,uWalkOn,uCut,uBlink,uJolt;uniform vec3 uSunE;uniform vec2 uTexel;uniform vec4 uWalkBox;
uniform sampler2D uMacro,uCover,uCoverW,uFaceN,uFaceS,uWalk;uniform sampler2DShadow uShadow,uShadowW;uniform sampler3D uVolume;
in vec3 vWorld;in vec3 vNormal;in vec2 vUv;in vec4 vTint;flat in vec4 vMat;
layout(location=0) out vec4 outColor;
const float L=${f(PERIOD)};const vec2 SHEAR=vec2(${f(SUN[0]/SUN[1])},${f(SUN[2]/SUN[1])});
${SKY_GLSL}
vec3 toLinear(vec3 c){return pow(c,vec3(2.2));}
float ign(vec2 p){return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715))));}
/* light that reaches a point straight from the sun: x solid shadow, y leaves */
vec2 sunlight(vec3 p,vec3 n){
  float ndl=dot(n,SUN);if(ndl<=0.)return vec2(0.,1.);
  vec3 q=p+n*.028;vec2 g=q.xz-q.y*SHEAR;float x=g.x/L+.5;bool core=g.y>${f(CORE.z0+.4)}&&g.y<${f(CORE.z1-.4)};
  float v=core?(g.y-${f(CORE.z0)})/${f(CORE.z1-CORE.z0)}:(g.y-${f(WIDE.z0)})/${f(WIDE.z1-WIDE.z0)};if(v<.002||v>.998)return vec2(1.);
  vec2 st=vec2(x,v),tx=core?uTexel:vec2(${f(1/4096)},${f(1/2208)});float cell=core?.0254:.0508;
  /* how high is whatever stands in the way */
  float hb=0.,nb=0.;for(int i=0;i<6;i++){float a=float(i)*2.399+.7,r=sqrt((float(i)+.5)/6.)*8.;vec2 o=vec2(cos(a),sin(a))*r*tx;float h=(core?texture(uCover,st+o).g:texture(uCoverW,st+o).g)*32.;if(h>q.y+.10){hb+=h;nb+=1.;}}
  float gap=nb>0.?hb/nb-q.y:0.;float rad=clamp(gap*.0062,.0,.20)/cell;rad=max(rad,.62);
  q+=n*(rad*cell*.75);g=q.xz-q.y*SHEAR;st=vec2(g.x/L+.5,core?(g.y-${f(CORE.z0)})/${f(CORE.z1-CORE.z0)}:(g.y-${f(WIDE.z0)})/${f(WIDE.z1-WIDE.z0)});
  float ref=1.-(q.y+.035+rad*cell*.35)/32.,s=0.;int N=int(uTaps);float turn=ign(gl_FragCoord.xy)*1.6;
  if(nb<.5&&N>8)N=5;
  for(int i=0;i<N;i++){float a=float(i)*2.3999632+turn,r=sqrt((float(i)+.5)/float(N))*rad;vec2 o=vec2(cos(a),sin(a))*r*tx;s+=core?texture(uShadow,vec3(st+o,ref)):texture(uShadowW,vec3(st+o,ref));}
  s/=float(N);
  /* sun flecks: round, because the sun is; two layers of leaves never move together */
  float under=1.-smoothstep(4.2,10.4,p.y),leaf=1.;
  if(under>.01){vec2 w=vec2(sin(uTime*.83+g.x*.55+g.y*.8),sin(uTime*.67+g.x*.7-g.y*.5))*.045+vec2(sin(uTime*2.1+g.x*3.1),cos(uTime*1.7+g.y*2.9))*.011;float c=0.;
    for(int i=0;i<7;i++){float a=float(i)*2.3999632+turn*.5,r=sqrt((float(i)+.5)/7.)*(core?2.3:1.2);vec2 o=(vec2(cos(a),sin(a))*r)*tx+w*vec2(1./L,1./(core?${f(CORE.z1-CORE.z0)}:${f(WIDE.z1-WIDE.z0)}));c+=core?texture(uCover,st+o).r:texture(uCoverW,st+o).r;}
    leaf=1.-under*.965*smoothstep(.02,.98,c/7.);}
  return vec2(s,leaf);
}
/* people who are not there still have shadows on the third time round */
float walkers(vec3 p){if(uWalkOn<.01)return 1.;vec2 g=p.xz-p.y*SHEAR;vec2 q=(g-uWalkBox.xy)*uWalkBox.zw;if(q.x<0.||q.y<0.||q.x>1.||q.y>1.)return 1.;
  vec2 px=1.1/vec2(textureSize(uWalk,0));float s=0.;for(int i=0;i<5;i++){float a=float(i)*1.2566;vec2 k=texture(uWalk,q+(i==0?vec2(0.):vec2(cos(a),sin(a))*px)).rg;s+=k.r*step(p.y+.045,k.g*8.);}return 1.-uWalkOn*s*.2;}
vec3 fallbackAmbient(vec3 p,vec3 n){
  float up=n.y*.5+.5,street=smoothstep(-26.,-22.,p.z)*smoothstep(1.,-3.,p.z);
  float open=p.z>.1||p.z<-25.1?.45:mix(.55,1.,clamp(p.y/9.,0.,1.));
  vec3 sky=mix(vec3(.80,.90,1.06),vec3(.62,.80,1.12),up)*(.28+.72*up)*open;vec3 bounce=vec3(.62,.54,.42)*(1.-up)*street*exp(-p.y*.10);return (sky*.92+bounce)*.80;
}
vec3 ambient(vec3 p,vec3 n){
  if(uVolumeOn<.5)return fallbackAmbient(p,n)*uAmbient;
  vec3 q=p+n*.52;float h=q.y<6.?q.y*2.:${f(VOLUME.low)}+(q.y-6.)*${f(1/VOLUME.step)};vec3 c=vec3(q.x/L+.5,clamp(h,.5,${f(VOLUME.ny-.5)})/${f(VOLUME.ny)},clamp(q.z-${f(VOLUME.z0)},.5,${f(VOLUME.nz-.5)})/${f(VOLUME.nz)});
  vec3 n2=n*n,r=vec3(0.);float z=c.z/6.;
  vec3 a=texture(uVolume,vec3(c.xy,z+(n.x>0.?0.:1.)/6.)).rgb,b=texture(uVolume,vec3(c.xy,z+(n.y>0.?2.:3.)/6.)).rgb,d=texture(uVolume,vec3(c.xy,z+(n.z>0.?4.:5.)/6.)).rgb;
  r=(a*a*n2.x+b*b*n2.y+d*d*n2.z)*uVolumeScale;
  /* eyes get used to the dark */
  return r*(1.+1.7*exp(-dot(r,vec3(.3,.6,.1))*8.))*uAmbient;
}
/* what a tile, a window or a puddle sees: the other side of the street, the road, or the sky */
vec3 environment(vec3 p,vec3 r,float rough){
  if(uEnv<.5)return skyBase(normalize(vec3(r.x,abs(r.y)+.05,r.z)))*.55;
  float lod=rough*7.;vec3 up=vec3(r.x,max(r.y,.004),r.z);vec3 c=skyColor(normalize(up),lod*.8);
  bool street=p.z<=${f(STREET.south+.6)}&&p.z>=${f(STREET.north-.6)};
  if(uVolumeOn>.5){vec3 soft=ambient(p,r);
    /* under a roof a floor shows the room it is in, not the weather */
    if(!street){float open=smoothstep(.24,.44,dot(ambient(p,vec3(0.,1.,0.)),vec3(.3,.6,.1)));return mix(soft*1.12,c,open*smoothstep(-.02,.12,r.y));}
    c*=clamp(dot(soft,vec3(.3,.6,.1))*2.3+smoothstep(4.,9.,p.y),0.,1.);}
  else if(!street)return c*(p.y>3.?1.:.55);
  if(abs(r.z)>.0008){float plane=r.z>0.?${f(STREET.south)}:${f(STREET.north)},t=(plane-p.z)/r.z;if(t>0.&&t<900.){vec3 h=p+r*t;
    if(h.y>0.&&h.y<${f(FACADE_H)}){vec2 uv=vec2(h.x/L+.5,h.y/${f(FACADE_H)});vec4 k=r.z>0.?textureLod(uFaceS,vec2(1.-uv.x,uv.y),lod+log2(1.+t*.02)):textureLod(uFaceN,uv,lod+log2(1.+t*.02));float fogd=1.-exp(-pow(t*.0042*uFog,1.6));c=mix(c,mix(k.rgb/max(k.a,.02),vec3(.93,.985,1.02),fogd),k.a);}}}
  if(r.y<0.){float t=-p.y/r.y;vec3 h=p+r*t;float road=smoothstep(-5.2,-5.6,h.z)*smoothstep(-19.8,-19.4,h.z);vec3 g=mix(vec3(.92,.74,.55),vec3(.50,.485,.45),road);c=mix(c,g,smoothstep(0.,-.03,r.y)*step(h.z,.2)*step(-25.2,h.z));}
  return c;
}
float D_GGX(float nh,float a){float a2=a*a,d=nh*nh*(a2-1.)+1.;return a2/(3.14159*d*d);}
float V_Smith(float nv,float nl,float a){float k=a*.5;return .25/((nv*(1.-k)+k)*(nl*(1.-k)+k));}
/* diffuse, sun highlight and reflection; alpha keeps the share that ambient occlusion may darken */
vec4 light(vec3 p,vec3 n,vec3 geo,vec3 v,vec3 albedo,float rough,float metal,float cavity,float trans){
  vec2 s=sunlight(p,trans>0.&&dot(geo,SUN)<0.?-geo:geo);float vis=s.x*s.y*walkers(p);float ndl=dot(n,SUN);
  vec3 sun=uSunE*vis;vec3 amb=ambient(p,n)*cavity;vec3 dif=albedo*(1.-metal);
  float wrap=trans>0.?max(ndl,0.)*.78+max(-ndl,0.)*trans:max(ndl,0.);
  vec3 direct=dif*sun*wrap;if(trans>0.)direct+=dif*albedo*sun*max(-ndl,0.)*trans*.5;
  vec3 f0=mix(vec3(.042),albedo,metal);float nv=clamp(dot(n,v),.02,1.);vec3 h=normalize(v+SUN);vec3 du=dFdx(n),dv=dFdy(n);float a=max(rough*rough,.0025);a=sqrt(min(1.,a*a+min(.5*(dot(du,du)+dot(dv,dv)),.20)));rough=sqrt(a);
  if(ndl>0.&&vis>.001){float nh=max(dot(n,h),0.),vh=max(dot(v,h),0.);vec3 F=trans>0.?vec3(.010):f0+(1.-f0)*pow(1.-vh,5.);direct+=sun*min(D_GGX(nh,a)*V_Smith(max(nv,trans>0.?.35:0.),ndl,a)*3.14159,42.)*F*ndl;}
  vec3 r=reflect(-v,n);r=normalize(mix(r,n,rough*rough*.5));vec3 F=f0+(max(vec3(1.-rough),f0)-f0)*pow(1.-nv,5.);
  vec3 env=rough<.62&&trans<=0.?mix(environment(p,r,rough),amb,smoothstep(.40,.62,rough)):amb;env*=mix(1.,clamp(length(amb)*1.6,0.,1.),.72);if(trans>0.)F=vec3(.03);
  vec3 indirect=dif*amb+env*F*mix(.55,1.,cavity);vec3 c=direct+indirect;float w=dot(indirect,vec3(.3,.6,.1))/max(dot(c,vec3(.3,.6,.1)),1e-4);
  return vec4(c,clamp(w,0.,1.));
}
vec3 haze(vec3 c,vec3 p){if(!(dot(c,vec3(1.))<1e4))c=vec3(.4);vec3 d=p-cameraPosition;float l=length(d);vec3 dir=d/max(l,1e-3);float t=1.-exp(-pow(l*.0042*uFog,1.6));
  vec3 air=mix(vec3(.90,.975,1.03),vec3(1.10,1.05,.96),pow(max(dot(dir,SUN),0.),3.)*.8+.12)*mix(1.,.5,uStars*.5);return mix(c,air*.98,t);}
mat3 frame(vec3 n,vec3 p,vec2 uv){vec3 a=dFdx(p),b=dFdy(p);vec2 c=dFdx(uv),d=dFdy(uv);vec3 e=cross(b,n),g=cross(n,a);vec3 t=e*c.x+g*d.x,q=e*c.y+g*d.y;float s=inversesqrt(max(max(dot(t,t),dot(q,q)),1e-16));return mat3(t*s,q*s,n);}
`;
const VERT=/*glsl*/`
precision highp float;
in vec4 nrm;in vec4 tint;in vec4 mat;uniform float uTime,uWind;
out vec3 vWorld;out vec3 vNormal;out vec2 vUv;out vec4 vTint;flat out vec4 vMat;
vec3 breeze(vec3 p,float k){float a=uTime*1.15+p.x*.33+p.z*.21,b=uTime*2.7+p.x*1.9+p.y*1.3;return vec3(sin(a)*.6+sin(b)*.28,sin(a*1.3+p.x)*.18,cos(a*.83)*.55+cos(b*1.1)*.25)*.085*k*uWind;}
void main(){vec4 w=modelMatrix*vec4(position,1.);if(abs(nrm.w)>.004)w.xyz+=breeze(w.xyz,nrm.w);vWorld=w.xyz;vNormal=normalize(mat3(modelMatrix)*nrm.xyz+vec3(0.,1e-4,0.));vUv=uv;vTint=tint;vMat=mat;gl_Position=projectionMatrix*viewMatrix*w;
#ifdef NEARER
gl_Position.z+=projectionMatrix[3].z*.0006;
#endif
}`;

const SOLID=COMMON+/*glsl*/`
uniform sampler2DArray uAlbedo,uSurf;
void main(){
  vec3 geo=normalize(vNormal);vec3 v=normalize(cameraPosition-vWorld);int layer=int(vMat.x*255.+.5);float dist=distance(cameraPosition,vWorld);
  vec4 a=texture(uAlbedo,vec3(vUv,float(layer))),b=texture(uSurf,vec3(vUv,float(layer)));vec3 albedo=a.rgb*toLinear(vTint.rgb);float rough=vMat.y,metal=vMat.z;
  vec2 foot=fwidth(vUv)*512.;float lod=log2(max(max(foot.x,foot.y),1.));
  mat3 m=frame(geo,vWorld,vUv);vec2 nt=(b.xy*2.-1.)*1.6*smoothstep(5.,1.5,lod);if(layer==0)nt*=smoothstep(.10,.60,vMat.y); /* enamel and lacquer are smooth */rough=mix(rough,min(1.,rough+.22),smoothstep(1.,5.,lod)*(1.-metal));vec3 n=normalize(m*vec3(nt,1.));
  /* twenty summers: blotches everywhere, streaks below ledges, dust on whatever faces up */
  bool flatUp=abs(geo.y)>.6;vec2 mp=flatUp?vWorld.xz:vec2(vWorld.x+vWorld.z*.93,vWorld.y);vec3 k=texture(uMacro,mp*.043).rgb;float streak=texture(uMacro,flatUp?mp*.21+.3:vec2(mp.x*.31,mp.y*.021)).g;
  float g=vTint.a,dirt=flatUp?smoothstep(.30,.95,k.r*.62+streak*.40)*g:smoothstep(.86-g*.62,1.18-g*.42,streak*.78+k.r*.42);
  albedo*=1.+(k.b-.5)*.10+(k.r-.5)*.12;albedo=mix(albedo,albedo*(flatUp?vec3(.66,.61,.54):vec3(.60,.535,.445)),dirt*(flatUp?.75:.86));rough=mix(rough,min(1.,rough+.35),dirt);
  float cavity=mix(1.,.55+.45*smoothstep(.0,.55,b.z),.8);
  if(layer==8){ /* asphalt: polished by tyres, hot enough to carry a mirage */
    float lane=exp(-pow((abs(abs(vWorld.z+12.5)-3.4)-.85)*1.5,2.));albedo*=mix(1.,.86,lane);rough-=lane*.10;}
  vec4 c=light(vWorld,n,geo,v,albedo,clamp(rough,.06,1.),metal,cavity,0.);c.rgb+=albedo*vMat.w*vMat.w*14.*(vMat.z>.99?uBlink:1.);
  if(layer==8&&uMirage>.01){float el=v.y;float mir=smoothstep(.034,.012,el)*uMirage;
    if(mir>.001){float w=sin(vWorld.x*1.1+uTime*3.1)*.5+sin(vWorld.x*.37-uTime*2.2+vWorld.z*.9)*.5;vec3 r=normalize(vec3(-v.x,abs(v.y)+.010+.012*(w*.5+.5),-v.z));vec3 e=environment(vWorld+vec3(0.,.02,0.),r,.02);c.rgb=mix(c.rgb,e,mir*(.80+.12*w));c.a*=1.-mir;}}
  if(uWet>.01&&flatUp&&vWorld.y<.4&&vWorld.z<0.&&vWorld.z>-25.){float w=sin(vWorld.x*2.3+uTime*.7+sin(vWorld.z*1.9))*.5+sin(vWorld.z*3.1-uTime*.9)*.5;vec3 nn=normalize(vec3(w*.006,1.,w*.005));vec3 r=reflect(-v,nn);r.y=abs(r.y)+.002;float F=.05+.95*pow(1.-max(v.y,0.),4.);float road=smoothstep(-5.35,-5.6,vWorld.z)*smoothstep(-19.65,-19.4,vWorld.z);c.rgb=mix(c.rgb,c.rgb*.35+environment(vWorld,r,.01)*mix(F,1.,.62),uWet*road);c.a*=1.-uWet*road;}
  outColor=vec4(haze(c.rgb,vWorld),uCut>.5?1.:c.a*exp(-dist*.02));
}`;
const SIGN=COMMON+/*glsl*/`
uniform sampler2D uSigns;
void main(){
  vec4 a=texture(uSigns,vUv);if(a.a<.012)discard;vec3 n=normalize(vNormal),v=normalize(cameraPosition-vWorld);if(!gl_FrontFacing)n=-n;
  vec3 albedo=a.rgb*a.rgb*(a.rgb*.305306+.682171)+a.rgb*.012523;albedo*=toLinear(vTint.rgb);float d=texture(uMacro,vec2(vWorld.x+vWorld.z,vWorld.y*.4)*.16).g;albedo*=mix(1.,.72+.4*d,vTint.a);
  vec4 c=light(vWorld,n,n,v,albedo,vMat.y,0.,1.,0.);if(vMat.w>.004){vec3 g=albedo*2.6*(1.+.045*sin(uTime*53.+vWorld.x*9.+vWorld.y*7.));
    if(vMat.z>.5){vec2 q=floor(vUv*vec2(4096.)*1.4);float k=hash21(q+floor(uTime*24.)*vec2(17.,31.));g=vec3(k*k*1.9+.05)*(.8+.35*sin(vWorld.y*46.+uTime*9.));}
    if(uJolt>.01&&vWorld.z<-30.4&&vWorld.x>7.&&vWorld.x<16.){float k=hash21(floor(vWorld.xy*vec2(90.,130.))+floor(uTime*30.));g=mix(g,vec3(k*1.4),uJolt*step(.35,fract(vWorld.y*2.1+uTime*3.)));}
    c.rgb=mix(c.rgb,g,vMat.w);}
  outColor=vec4(haze(c.rgb,vWorld),a.a);
}`;
const GLASS=COMMON+/*glsl*/`
const vec3 CLOTH[6]=vec3[6](vec3(.72,.80,.62),vec3(.55,.70,.82),vec3(.86,.70,.58),vec3(.86,.84,.76),vec3(.78,.58,.62),vec3(.62,.72,.70));
void main(){
  vec3 geo=normalize(vNormal),v=normalize(cameraPosition-vWorld);float h=vMat.x,style=vMat.y,width=max(vMat.z*4.,.3),cover=vTint.a;vec3 tint=toLinear(vTint.rgb);
  vec3 t=normalize(cross(vec3(0.,1.,0.),geo));float nv=max(dot(geo,v),.06);vec2 slip=vec2(-dot(v,t),-v.y)/nv; /* metres sideways per metre inwards */
  float s=vUv.x+slip.x*.11/width,y=vUv.y+slip.y*.11/1.5;float half_=fract(h*7.31)<.55?abs(s-.5)*2.:(fract(h*3.7)<.5?s:1.-s);
  float edge=1.-cover+.015*sin(y*9.+h*40.),cl=smoothstep(edge-.006,edge+.006,half_)*step(.02,cover);
  float fold=sin((s*width*17.+h*30.)+sin(y*2.+h*9.)*.7);vec3 cloth=CLOTH[int(floor(style*5.99))];float motif=step(.86,texture(uMacro,vec2(s*width,y*1.5)*.9+h).b)*step(.5,fract(style*13.));cloth=mix(cloth,cloth*vec3(1.05,.62,.60),motif*.5);cloth*=.80+.20*fold;
  vec2 sun=sunlight(vWorld,geo);vec3 amb=ambient(vWorld,geo);float ndl=max(dot(geo,SUN),0.);
  vec3 inside=vec3(.030,.034,.034)*(length(amb)+.3)*(1.+1.2*smoothstep(.75,1.,vUv.y+slip.y*.5));
  /* a pale ceiling and the far wall, only just */
  vec2 room=vec2(fract(vUv.x+slip.x*2.6/width),vUv.y+slip.y*2.6/1.5);inside+=vec3(.05,.055,.05)*smoothstep(1.5,1.52,room.y)*length(amb)*.5;
  vec3 c=mix(inside,cloth*(uSunE*sun.x*sun.y*ndl*.42+amb*.34),cl)*mix(vec3(1.),tint*2.1+.12,.62);
  /* cheap float glass is never quite flat */
  vec3 k=texture(uMacro,vec2(vWorld.x+vWorld.z,vWorld.y)*.11+h).rgb-.5;vec3 n=normalize(geo+t*(k.r*.020+(h-.5)*.016)+vec3(0.,1.,0.)*(k.g*.012+(fract(h*5.1)-.5)*.012));vec3 r=reflect(-v,n);
  float mirror=mix(.085,.235,smoothstep(.0,.35,max(tint.b-tint.r,0.)*2.4)),F=mirror+(1.-mirror)*pow(1.-max(dot(n,v),0.),5.);vec3 e=environment(vWorld,r,.0)*mix(vec3(1.),normalize(tint+.10)*1.55,.45*(1.-pow(1.-nv,3.)));
  float dust=smoothstep(.55,.95,texture(uMacro,vec2(vWorld.x+vWorld.z,vWorld.y*.3)*.6).g)*.09;
  c=c*(1.-F)+e*F+vec3(.75,.70,.60)*(uSunE*sun.x*sun.y*ndl+amb)*dust*.35;vec3 hv=normalize(v+SUN);c+=uSunE*sun.x*sun.y*pow(max(dot(n,hv),0.),900.)*18.*step(.0,ndl);
  outColor=vec4(haze(c,vWorld),uCut>.5?1.:.35);
}`;
const PANE=COMMON+/*glsl*/`
void main(){
  vec3 geo=normalize(vNormal),v=normalize(cameraPosition-vWorld);if(dot(geo,v)<0.)geo=-geo;float h=vMat.x;vec3 k=texture(uMacro,vec2(vWorld.x+vWorld.z,vWorld.y)*.09+h).rgb-.5;vec3 t=normalize(cross(vec3(0.,1.,0.),geo)+vec3(1e-4,0.,0.));
  vec3 n=normalize(geo+t*k.r*.014+vec3(0.,1.,0.)*k.g*.010),r=reflect(-v,n);float nv=max(dot(n,v),0.),F=.075+.925*pow(1.-nv,5.);
  float dust=smoothstep(.5,1.,texture(uMacro,vec2(vWorld.x+vWorld.z,vWorld.y*.35)*.5).g)*.07+.012;vec2 s=sunlight(vWorld,geo);vec3 lit=uSunE*s.x*s.y*max(dot(geo,SUN),0.)+ambient(vWorld,geo);
  vec3 c=environment(vWorld,r,.0)*F+lit*vec3(.72,.68,.60)*dust;outColor=vec4(haze(c,vWorld)*1.,clamp(F+dust+.05,0.,1.));
}`;
const CLOTH=COMMON+/*glsl*/`
uniform sampler2DArray uAlbedo,uSurf;uniform sampler2D uFoliage;
void main(){
  vec3 geo=normalize(vNormal),v=normalize(cameraPosition-vWorld);float code=vMat.x*255.;vec3 albedo;float alpha=1.,trans,rough=.9;vec3 n;
  if(code>199.5){vec4 a=texture(uFoliage,vUv);vec2 q=fwidth(vUv)*vec2(2048.,1024.);vec3 face=normalize(cross(dFdx(vWorld),dFdy(vWorld)));float lod=max(0.,log2(max(q.x,q.y)));alpha=a.a*(1.+lod*.34)*smoothstep(.05,.30,abs(dot(face,v)));
#ifdef CUTOUT
    if(alpha<.45)discard;alpha=1.;
#else
    alpha=clamp((alpha-.45)/max(fwidth(alpha),.0001)+.5,0.,1.);if(alpha<.02)discard;
#endif
    albedo=a.rgb*a.rgb*(a.rgb*.305306+.682171)+a.rgb*.012523;albedo*=toLinear(vTint.rgb)*1.05;trans=.95;rough=.60;n=normalize(geo+(a.rgb-.4)*.5);
  }else{if(!gl_FrontFacing)geo=-geo;vec3 uvw=vec3(vUv,floor(code+.5));albedo=texture(uAlbedo,uvw).rgb*toLinear(vTint.rgb);mat3 m=frame(geo,vWorld,vUv);vec2 nt=texture(uSurf,uvw).xy*2.-1.;n=normalize(m*vec3(nt*1.2,1.));trans=.52;float d=texture(uMacro,vWorld.xz*.23).r;albedo*=mix(vec3(1.),vec3(.70,.64,.55),smoothstep(.35,.9,d)*vTint.a);}
  vec4 c=light(vWorld,n,geo,v,albedo,rough,0.,1.,trans);outColor=vec4(haze(c.rgb,vWorld),alpha);
}`;
const SKYF=/*glsl*/`
precision highp float;in vec3 vDir;layout(location=0) out vec4 outColor;uniform float uTime;
${SKY_GLSL}
float star(vec2 p,float n){vec2 c=floor(p*n),q=fract(p*n)-.5;float h=hash21(c);vec2 o=vec2(fract(h*57.),fract(h*113.))-.5;float d=length(q-o*.7);return step(.965,h)*smoothstep(.075,.0,d)*(.5+.5*sin(uTime*(1.+h*2.)+h*90.));}
void main(){vec3 d=normalize(vDir);vec3 c=skyColor(vec3(d.x,max(d.y,.0),d.z),0.);
  float mu=dot(d,SUN);c+=vec3(1.,.95,.86)*(smoothstep(.99990,.99997,mu)*60.+pow(max(mu,0.),900.)*3.);
  if(uStars>.01){float az=atan(d.x,-d.z),el=asin(clamp(d.y,0.,1.));vec2 p=vec2(az*cos(el),el);float a=clouds(d,0.).b;c+=vec3(.9,.95,1.1)*(star(p,46.)+star(p+3.1,83.)*.7+star(p+7.7,131.)*.45)*uStars*(1.-a)*smoothstep(.05,.4,d.y)*1.6;}
  if(uMoon>.01){float big=clamp(uMoon-1.,0.,1.);vec3 m=normalize(uMoonAt-vec3(0.,.15*big,0.));vec3 x=normalize(cross(vec3(0.,1.,0.),m)),y=cross(m,x);vec2 q=vec2(dot(d,x),dot(d,y))/(.055+.185*big);float r=length(q);if(r<1.02&&dot(d,m)>0.){float z=sqrt(max(0.,1.-r*r));vec3 n=normalize(x*q.x+y*q.y-m*z);float s=0.;vec2 u=q*1.7;float am=.5;for(int i=0;i<4;i++){vec2 c0=floor(u*2.+7.),f0=fract(u*2.+7.);float h=0.;h=mix(mix(hash21(c0),hash21(c0+vec2(1,0)),smoothstep(0.,1.,f0.x)),mix(hash21(c0+vec2(0,1)),hash21(c0+vec2(1,1)),smoothstep(0.,1.,f0.x)),smoothstep(0.,1.,f0.y));s+=am*h;am*=.5;u*=2.1;}float lit=mix(smoothstep(-.10,.55,dot(n,normalize(SUN+vec3(0.,-.2,.3)))),1.-.35*r*r,big);vec3 mc=mix(vec3(.62,.66,.70),vec3(1.12,1.10,1.02),smoothstep(.30,.68,s))*lit;float a=clouds(d,0.).b;c=mix(c,c*mix(1.,.35,min(uMoon-0.,1.)*.4)+mc*1.05,smoothstep(1.0,.985,r)*clamp(uMoon,0.,1.)*(1.-a*mix(.94,.90,big))*mix(.62,.86,big));}}
  outColor=vec4(c,0.);}`;
const SKYV=/*glsl*/`precision highp float;out vec3 vDir;void main(){vDir=position;vec4 p=projectionMatrix*vec4(mat3(viewMatrix)*position,1.);gl_Position=p.xyww;}`;

// ------------------------------------------------------------ the maps
const DROP=(z0:number,z1:number)=>/*glsl*/`
precision highp float;in vec4 nrm;in vec4 mat;in vec4 tint;out vec2 vUv;out float vY;flat out float vCode;flat out float vPick;
void main(){vec4 w=modelMatrix*vec4(position,1.);vUv=uv;vY=w.y;vCode=mat.x*255.;vPick=fract(sin(dot(floor(tint.rgb*255.+.5),vec3(12.9898,78.233,37.719)))*4375.85);vec2 g=w.xz-w.y*vec2(${f(SUN[0]/SUN[1])},${f(SUN[2]/SUN[1])});gl_Position=vec4(g.x/${f(PERIOD/2)},(g.y-${f(z0)})/${f((z1-z0)/2)}-1.,1.-w.y/16.,1.);}`;
const DROP_SOLID=/*glsl*/`precision highp float;in float vY;layout(location=0) out vec4 o;void main(){o=vec4(0.,clamp(vY/32.,0.,1.),0.,1.);}`;
const DROP_SIGN=/*glsl*/`precision highp float;in float vY;in vec2 vUv;uniform sampler2D uSigns;layout(location=0) out vec4 o;void main(){if(texture(uSigns,vUv).a<.6)discard;o=vec4(0.,clamp(vY/32.,0.,1.),0.,1.);}`;
const DROP_LEAF=/*glsl*/`precision highp float;in vec2 vUv;flat in float vCode;flat in float vPick;uniform sampler2D uFoliage;layout(location=0) out vec4 o;void main(){if(vCode<199.5||(vCode<202.5&&vPick>.27)||texture(uFoliage,vUv).a<.46)discard;o=vec4(1.,0.,0.,1.);}`;
const DROP_CLOTH=/*glsl*/`precision highp float;in float vY;flat in float vCode;layout(location=0) out vec4 o;void main(){if(vCode>199.5)discard;o=vec4(0.,clamp(vY/32.,0.,1.),0.,1.);}`;

const WATER=COMMON+/*glsl*/`
uniform sampler2DArray uAlbedo;uniform vec4 uWade;
const vec4 WV[8]=vec4[8](vec4(1.9,.9,1.5,.0120),vec4(-1.7,3.3,-2.1,.0064),vec4(5.6,3.9,2.9,.0040),vec4(-8.6,5.2,-3.6,.0026),vec4(6.9,-11.8,4.3,.0019),vec4(16.1,4.4,-5.0,.0014),vec4(-9.7,-17.0,5.6,.0011),vec4(20.4,-13.0,6.4,.0008));
/* slope and curvature of the surface; the curvature is what draws the net of light on the floor */
void ripples(vec2 p,out vec2 g,out vec3 H){p+=.11*vec2(sin(p.y*1.3+uTime*.31),sin(p.x*1.1-uTime*.27));g=vec2(0.);H=vec3(0.);for(int i=0;i<8;i++){vec4 w=WV[i];float a=dot(w.xy,p)+uTime*w.z,s=sin(a)*w.w,c=cos(a)*w.w;g+=w.xy*c;H-=vec3(w.x*w.x,w.y*w.y,w.x*w.y)*s;}
  if(uWade.z>.001){vec2 d=p-uWade.xy;float r=length(d)+.001,e=uWade.z*exp(-r*.75)*.05;g+=d/r*cos(r*8.-uTime*6.5)*e*2.2;}}
float net(vec2 p,float depth){vec2 g;vec3 H;ripples(p,g,H);float k=depth*.62;float det=(1.-k*H.x)*(1.-k*H.y)-k*k*H.z*H.z;return min(1./max(abs(det),.09),7.);}
void main(){
  vec3 v=normalize(cameraPosition-vWorld);float dist=distance(cameraPosition,vWorld);vec2 g;vec3 H;ripples(vWorld.xz,g,H);g*=1./(1.+dist*.05);vec3 n=normalize(vec3(-g.x,1.,-g.y));
  vec3 d=refract(-v,n,.7502);const float X0=${f(POOL.water.x0)},X1=${f(POOL.water.x1)},Z0=${f(POOL.water.z0)},Z1=${f(POOL.water.z1)},B=${f(POOL.shallow)},S=${f(POOL.surface)},DK=${f(POOL.deck)};
  float t=(B-S)/min(d.y,-.02);vec3 N=vec3(0.,1.,0.);float a=(d.x>0.?X1-vWorld.x:X0+2.4-vWorld.x)/(abs(d.x)<1e-4?1e-4:d.x),b=(d.z>0.?Z1-vWorld.z:Z0-vWorld.z)/(abs(d.z)<1e-4?1e-4:d.z);
  if(d.x>0.&&a<t){t=a;N=vec3(-1.,0.,0.);}if(b>0.&&b<t){t=b;N=vec3(0.,0.,-sign(d.z));}
  /* seven steps down at the shallow end */
  for(int i=0;i<7;i++){float h=DK+(B-DK)*float(i+1)/7.,x=X0+2.4*float(i)/7.;if(h<S){float q=(h-S)/min(d.y,-.02),X=vWorld.x+d.x*q;if(q<t&&X>=x&&X<=x+.3430){t=q;N=vec3(0.,1.,0.);}}
    float r=(x-vWorld.x)/(abs(d.x)<1e-4?1e-4:d.x),Y=S+d.y*r;if(d.x<0.&&r>0.&&r<t&&Y<=DK+(B-DK)*float(i)/7.&&Y>=h){t=r;N=vec3(1.,0.,0.);}}
  vec3 h=vWorld+d*t;vec2 uv=(abs(N.y)>.5?vec2(h.x,-h.z):abs(N.x)>.5?vec2(-h.z*N.x,h.y):vec2(h.x*N.z,h.y))/.8;float far=1.+t/max(dist,.5);
  vec3 albedo=textureGrad(uAlbedo,vec3(uv,21.),dFdx(vWorld.xz)*1.25*far,dFdy(vWorld.xz)*1.25*far).rgb;
  if(N.y>.5&&h.x>X0+3.4&&h.x<X1-1.2){float q=mod(h.z-Z0,2.9)-1.45;albedo=mix(albedo,albedo*vec3(.10,.24,.52),1.-smoothstep(.12,.14,abs(q)));}
  float depth=S-h.y;vec3 sr=normalize(vec3(SUN.x*.75,SUN.y,SUN.z*.75));sr=normalize(vec3(sr.x,sqrt(max(.05,1.-dot(sr.xz,sr.xz))),sr.z));vec3 up=vec3(h.x+sr.x/sr.y*depth,S,h.z+sr.z/sr.y*depth);
  vec2 s=sunlight(up,vec3(0.,1.,0.));float sun=s.x*s.y*walkers(up);vec3 absorb=vec3(.36,.062,.038),amb=ambient(vec3(vWorld.x,S+.3,vWorld.z),vec3(0.,1.,0.));
  vec3 E=uSunE*sun*(N.y>.5?SUN.y:max(dot(N,sr),0.)*.9)*mix(1.,net(up.xz,max(depth,.05)),.86)*exp(-absorb*depth*1.2)+amb*(N.y>.5?.92:.55)*exp(-absorb*depth);
  vec3 c=albedo*E*exp(-absorb*t)+vec3(.030,.20,.27)*(amb*.8+uSunE*.30*sun)*(1.-exp(-t*.42));
  vec3 r=reflect(-v,n);r.y=abs(r.y);float F=.02+.98*pow(1.-max(dot(n,v),0.),5.);c=mix(c,environment(vWorld,r,.0),F);
  vec2 top=sunlight(vWorld,vec3(0.,1.,0.));float nh=max(dot(n,normalize(v+SUN)),0.);c+=uSunE*top.x*top.y*min(pow(nh,1600.)*60.,26.)*(.04+F);
  outColor=vec4(haze(c,vWorld),uCut>.5?1.:.2);
}`;
/** People do not touch the baked shadow map: theirs is drawn when somebody needs it. */
export function createPeopleDrop(u:NapUniforms){return new THREE.ShaderMaterial({glslVersion:THREE.GLSL3,uniforms:u,side:THREE.DoubleSide,vertexShader:/*glsl*/`precision highp float;uniform vec4 uWalkBox;uniform float uLong;out float vY;void main(){vec4 w=modelMatrix*vec4(position,1.);vY=w.y;vec2 g=(w.xz-w.y*uLong*vec2(${f(SUN[0]/SUN[1])},${f(SUN[2]/SUN[1])})-uWalkBox.xy)*uWalkBox.zw;gl_Position=vec4(g*2.-1.,1.-w.y/8.,1.);}`,fragmentShader:'precision highp float;in float vY;layout(location=0) out vec4 o;void main(){o=vec4(1.,clamp(vY/8.,0.,1.),0.,1.);}'});}
export interface NapMaterials{solid:THREE.ShaderMaterial;water:THREE.ShaderMaterial;sign:THREE.ShaderMaterial;glass:THREE.ShaderMaterial;pane:THREE.ShaderMaterial;cloth:THREE.ShaderMaterial;leaf:THREE.ShaderMaterial;sky:THREE.ShaderMaterial;dispose():void}
export function createMaterials(u:NapUniforms,cutout=false):NapMaterials{
  const make=(name:string,fragmentShader:string,o:THREE.ShaderMaterialParameters={})=>{const m=new THREE.ShaderMaterial({glslVersion:THREE.GLSL3,vertexShader:VERT,fragmentShader,uniforms:u,...o});m.name='nap-'+name;return m;};
  const solid=make('solid',SOLID),glass=make('glass',GLASS),water=make('water',WATER);
  const keep={blendSrcAlpha:THREE.ZeroFactor,blendDstAlpha:THREE.OneFactor} as const;
  const sign=make('sign',SIGN,{transparent:true,/* paint lies a hair nearer than its wall, by a share of the distance: the slope factor of polygonOffset would pull a board seen edge-on through every wall in between */defines:{NEARER:''},blending:THREE.CustomBlending,blendSrc:THREE.SrcAlphaFactor,blendDst:THREE.OneMinusSrcAlphaFactor,...keep});
  const pane=make('pane',PANE,{transparent:true,depthWrite:false,side:THREE.DoubleSide,blending:THREE.CustomBlending,blendSrc:THREE.OneFactor,blendDst:THREE.OneMinusSrcAlphaFactor,...keep});
  const cloth=make('cloth',CLOTH,{side:THREE.DoubleSide,alphaToCoverage:!cutout,defines:cutout?{CUTOUT:''}:{}});
  const leaf=make('leaf',CLOTH,{side:THREE.DoubleSide,alphaToCoverage:!cutout,defines:cutout?{CUTOUT:''}:{}});
  const sky=new THREE.ShaderMaterial({glslVersion:THREE.GLSL3,vertexShader:SKYV,fragmentShader:SKYF,uniforms:u,side:THREE.BackSide,depthWrite:false,depthFunc:THREE.LessEqualDepth});sky.name='nap-sky';
  const all=[solid,glass,water,sign,pane,cloth,leaf,sky];return {solid,glass,water,sign,pane,cloth,leaf,sky,dispose(){all.forEach(m=>m.dispose());}};
}
/** Materials that write the ground-aligned height map. Leaves only leave their coverage. */
export function createDropMaterials(u:NapUniforms,range:{z0:number;z1:number}){
  const make=(fragmentShader:string,leaf=false)=>new THREE.ShaderMaterial({glslVersion:THREE.GLSL3,vertexShader:DROP(range.z0,range.z1),fragmentShader,uniforms:u,side:THREE.DoubleSide,transparent:true,depthWrite:!leaf,depthTest:!leaf,blending:THREE.CustomBlending,blendEquation:THREE.MaxEquation,blendSrc:THREE.OneFactor,blendDst:THREE.OneFactor});
  const all={solid:make(DROP_SOLID),sign:make(DROP_SIGN),leaf:make(DROP_LEAF,true),cloth:make(DROP_CLOTH)};
  return {...all,dispose(){Object.values(all).forEach(m=>m.dispose());}};
}
