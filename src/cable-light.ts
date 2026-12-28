import * as THREE from 'three';
import {WATER} from './cable-plan.ts';
import {EVENING,LIGHTS} from './cable-pieces.ts';

/**
 * 微光索道 · one lighting model for everything.
 *
 * It is 19:44. The sun has gone down behind the towers and nothing here is lit directly any more:
 * all light is sky, haze, and other people's windows. So the light is not computed but remembered:
 * a path tracer has gone through the whole canyon once and written down, for three nested boxes of
 * air, how much light arrives from each of six directions. Whatever moves only has to ask.
 */
export interface Box{min:readonly [number,number,number];step:readonly [number,number,number];n:readonly [number,number,number];columns:number}
const box=(min:[number,number,number],step:[number,number,number],n:[number,number,number],columns:number):Box=>({min,step,n,columns});
/** Upstairs first, box by box: the stairwell, the roof, the bridge, the arcade. Then the walkway in quarter metres, the canyon in metres, the city in strides of five. */
export const VOLUMES={stair:box([-.78,.80,-40.72],[.3,.3,.3],[13,44,31],24),roof:box([-15.4,10.7,-55.4],[.4,.4,.4],[40,9,45],9),span:box([-19.4,10.4,-47.7],[.3,.3,.3],[21,11,127],22),lane:box([-20,10.6,-10.2],[.3,.3,.3],[14,11,43],22),home:box([-20.25,10.6,21.2],[.3,.3,.3],[9,11,12],33),ledge:box([-17.95,10.5,1.9],[.3,.3,.3],[7,11,154],33),cross:box([-17.9,10.2,45.9],[.45,.45,.45],[40,8,5],8),tower:box([-.3,-.2,46],[.3,.3,.3],[11,47,18],24),
  walk:box([-4.6,-.25,-34],[.25,.25,.25],[45,20,324],24),canyon:box([-37,-15.6,-53],[1,1.2,1],[42,40,104],20),city:box([-130,-17.5,-140],[5,5,5],[38,26,48],26)} as const;
export const VOLUME_NAMES=['walk','canyon','city'] as const;
/** The small boxes upstairs share two textures: which one, and how many cells from its corner. In there the six directions lie one above another, `high` cells apart. */
export const UPSTAIRS=['stair','roof','span','lane','home','ledge','cross','tower'] as const;
export const SHARED={D:{size:[42,66,204],high:11},E:{size:[13,282,49],high:47}} as const;
export const SHARED_AT={stair:['E',0,0],roof:['D',0,154],span:['D',0,0],lane:['D',28,0],home:['D',28,43],ledge:['D',21,0],cross:['D',0,199],tower:['E',0,31]} as const satisfies Record<typeof UPSTAIRS[number],readonly ['D'|'E',number,number]>;
/** A surface asks the air a little way in front of itself: how far, in each box. */
export const VOLUME_OFFSET={stair:.17,roof:.23,span:.17,lane:.17,home:.12,ledge:.17,cross:.25,tower:.17,walk:.16,canyon:.62,city:2.6} as const;
/** The brightest value a box can hold; stored as square roots. */
export const VOLUME_SCALE=6;
/** Where the last light comes from: 26° left of the walkway, low between the towers. */
export const GLOW:[number,number,number]=(()=>{const a=26.5*Math.PI/180,e=11*Math.PI/180;return [-Math.sin(a)*Math.cos(e),Math.sin(e),-Math.cos(a)*Math.cos(e)];})();
const f=(v:number)=>{const s=v.toFixed(6);return v<0?`(${s})`:s;};
const v3=(v:readonly number[])=>`vec3(${v.map(f).join(',')})`;

export type CableUniforms=Record<string,THREE.IUniform>;
export function createUniforms():CableUniforms{
  const u=(value:unknown)=>({value});
  return {
    uTime:u(0),uWind:u(1),uAmbient:u(1),uFog:u(1),uVolumeOn:u(0),uScale:u(VOLUME_SCALE),uCut:u(0),uProbeOn:u(0),uMirror:u(0),
    uAlbedo:u(null),uSurf:u(null),uMacro:u(null),uSigns:u(null),uSky:u(null),uVolA:u(null),uVolB:u(null),uVolC:u(null),uVolD:u(null),uVolE:u(null),uProbe:u(null),uProbeAt:u(new THREE.Vector3(-8,3,-6)),
    uCar:u(new THREE.Vector4(-7,1,-8,1)),uCarLamp:u(1),uCookie:u(null),uCarBack:u(new THREE.Matrix4()),uCarVol:u(null),uSway:u(new THREE.Vector2()),
    uLampAt:u([0,1,2,3].map(()=>new THREE.Vector4(0,-99,0,.1))),uLampC:u([0,1,2,3].map(()=>new THREE.Color(0,0,0))),
    uAnswer:u(new THREE.Vector4(0,0,0,0)),/** Looking through the telescope on the footbridge, 0 … 1. */uScope:u(0),
  };
}

export const SKY_GLSL=/*glsl*/`
uniform sampler2D uSky;
const vec3 GLOW=${v3(GLOW)};
float hash21(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
/* the whole sky is one painting: azimuth across (bent, so that most of the canvas goes to the gap), elevation up, square roots of quarter radiance */
vec3 skyColor(vec3 d,float lod){float a=atan(d.x,-d.z)/3.14159265+.1472222;a-=2.*floor((a+1.)*.5);vec2 q=vec2(.5+.5*sign(a)*pow(abs(a)+1e-7,.6),sqrt(asin(clamp(d.y,0.,1.))/1.5707963));vec3 c=textureLod(uSky,vec2(q.x,clamp(q.y,.004,.996)),lod).rgb;return c*c*vec3(3.20,2.86,2.72);}
/* what stands between here and there: warm towards the gap, mauve everywhere else, heavier near the water */
vec3 airColor(vec3 d,float deep){float g=max(dot(normalize(vec3(d.x,d.y*.55,d.z)),normalize(vec3(GLOW.x,.05,GLOW.z))),0.);
  vec3 c=mix(vec3(.0450,.0445,.0495),vec3(.0570,.0562,.0625),smoothstep(-.45,.06,d.y));c=mix(c,vec3(.0885,.0905,.1010),smoothstep(.06,.75,d.y));
  return c+vec3(.205,.134,.082)*(pow(g,48.)*1.0+pow(g,14.)*.20)*smoothstep(.03,.40,d.y)*sqrt(deep);}`;

export const ENV_GLSL=/*glsl*/`
/* what a pane, a puddle or a rail sees */
vec3 environment(vec3 p,vec3 r,float rough){
  float lod=rough*6.;vec3 up=vec3(r.x,abs(r.y)*.98+.012,r.z);if(uProbeOn<.5)return skyColor(normalize(up),lod)*mix(.35,1.,smoothstep(-.05,.35,r.y));
  /* the probe was taken in mid-air: slide it to where the canyon walls really are */
  vec3 lo=vec3(-34.,-15.,-58.),hi=vec3(3.,60.,60.),a=(lo-p)/(r+sign(r+1e-9)*1e-4),b=(hi-p)/(r+sign(r+1e-9)*1e-4),m=max(a,b);float t=max(min(m.x,min(m.y,m.z)),0.);
  return textureLod(uProbe,normalize(p+r*t-uProbeAt),lod).rgb;
}`;
const COMMON=/*glsl*/`
precision highp float;precision highp sampler2DArray;precision highp sampler3D;precision highp samplerCube;
uniform float uTime,uAmbient,uFog,uVolumeOn,uScale,uCut,uProbeOn,uCarLamp,uMirror;uniform vec4 uCar;uniform vec3 uProbeAt;uniform vec4 uLampAt[4];uniform vec3 uLampC[4];uniform vec4 uAnswer;
uniform sampler2D uMacro,uCookie;uniform sampler3D uVolA,uVolB,uVolC,uVolD,uVolE,uCarVol;uniform samplerCube uProbe;
in vec3 vWorld;in vec3 vPlace;in vec3 vNormal;in vec2 vUv;in vec4 vTint;flat in vec4 vMat;flat in float vSeed;flat in vec4 vLit;
layout(location=0) out vec4 outColor;
${SKY_GLSL}
const vec3 LUM=vec3(.2126,.7152,.0722);
vec3 toLinear(vec3 c){return pow(c,vec3(2.2));}
float ign(vec2 p){return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715))));}
/* six slabs, one per direction a surface can face */
vec3 six(sampler3D v,vec3 c,vec3 n){vec3 k=n*n;float z=c.z/6.;
  vec3 a=texture(v,vec3(c.xy,z+(n.x>0.?0.:1.)/6.)).rgb,b=texture(v,vec3(c.xy,z+(n.y>0.?2.:3.)/6.)).rgb,d=texture(v,vec3(c.xy,z+(n.z>0.?4.:5.)/6.)).rgb;return (a*a*k.x+b*b*k.y+d*d*k.z)*uScale;}
vec3 fallbackAmbient(vec3 p,vec3 n){
  float up=n.y*.5+.5,deep=smoothstep(-16.,18.,p.y),roof=p.x>-.35&&p.z<2.5&&p.z>-19.4&&p.y<4.7?.16:1.;
  vec3 c=mix(vec3(.10,.092,.108),vec3(.40,.365,.385),up*up)*mix(.30,1.,deep);c+=vec3(.62,.36,.18)*max(dot(n,GLOW),0.)*.55*deep;return c*roof;
}
${VOLUME_NAMES.map((n,i)=>{const b=VOLUMES[n],s='ABC'[i],[x,y,z]=b.n;return `const vec3 M${s}=${v3(b.min)},S${s}=${v3([1/b.step[0]/x,1/b.step[1]/y,1/b.step[2]/z])},H${s}=${v3([.5/x,.5/y,.5/z])};
vec3 in${s}(vec3 p){return (p-M${s})*S${s};}vec3 take${s}(vec3 c,vec3 n){return six(uVol${s},clamp(c,H${s},1.-H${s}),n);}`;}).join('\n')}
/* the boxes upstairs: a stairwell, a roof, a bridge. Nobody down on the walkway pays for them */
vec3 layer(sampler3D v,vec3 c,vec3 n,vec2 o,float h,vec3 t){vec3 k=n*n;c.xz+=o;vec3 a=texture(v,(c+vec3(0.,n.x>0.?0.:h,0.))*t).rgb,b=texture(v,(c+vec3(0.,(n.y>0.?2.:3.)*h,0.))*t).rgb,d=texture(v,(c+vec3(0.,(n.z>0.?4.:5.)*h,0.))*t).rgb;return (a*a*k.x+b*b*k.y+d*d*k.z)*uScale;}
vec3 upstairs(vec3 p,vec3 n,inout float u){vec3 e=vec3(0.),c,g;float k;
${UPSTAIRS.map(n=>{const b=VOLUMES[n],[t,ox,oz]=SHARED_AT[n],{size,high}=SHARED[t],N=`vec3(${b.n.map(f).join(',')})`;return `  c=(p+n*${f(VOLUME_OFFSET[n])}-${v3(b.min)})*${v3(b.step.map(s=>1/s))};g=min(c,${N}-c);k=clamp(min(g.x,min(g.y,g.z))*.8,0.,1.)*(1.-u)${n==='stair'?'*(p.z<-33.5||p.y>4.7?1.:0.)':''};if(k>.001){e+=k*layer(uVol${t},clamp(c,vec3(.5),${N}-.5),n,vec2(${f(ox)},${f(oz)}),${f(high)},${v3(size.map(s=>1/s))});u+=k;}`;}).join('\n')}
  return e;}
float inside(vec3 c,vec3 edge){vec3 q=min(c,1.-c)/edge;return clamp(min(q.x,min(q.y,q.z)),0.,1.);}
#ifdef INSIDE
uniform mat4 uCarBack;
vec3 outdoors(vec3 p,vec3 n);
vec3 ambient(vec3 p,vec3 n){
  vec3 q=(uCarBack*vec4(p,1.)).xyz,m=mat3(uCarBack)*n;vec3 e=vec3(0.);
  /* two opal boxes in front, a tired one behind, a tube over the first side window, a warm bulb at the door */for(int i=0;i<4;i++){vec4 a=i==0?vec4(0.,1.93,1.,.46):i==1?vec4(0.,1.93,-.86,.34):i==2?vec4(.945,1.97,1.5,.33):vec4(.62,1.93,.40,.01);vec3 c=a.xyz;c.z+=clamp(q.z-c.z,-a.w,a.w);vec3 d=c-q;float l2=dot(d,d);vec3 w=d*inversesqrt(l2);e+=max(dot(m,w)*.88+.12,0.)*smoothstep(-.35,.25,w.y+.1)/(l2+.16)*(i==0?vec3(1.68,2.1,1.81):i==1?vec3(.68,.80,.66):i==2?vec3(.40,.50,.43):vec3(.52,.29,.10));}
  float corner=smoothstep(.0,.30,1.12-abs(q.x))*smoothstep(.0,.30,2.035-abs(q.z))*.5+.5;float bounce=mix(.30,.62,smoothstep(0.,1.6,q.y))*(.75+.25*m.y);
  float lit=uCarLamp;vec3 r=(e*.135+vec3(.70,.92,.72)*bounce*.235*corner)*lit*1.18;
  float sky=smoothstep(.55,1.1,q.y)*.30+.14;return r+outdoors(p,n)*sky;
}
vec3 outdoors(vec3 p,vec3 n){
#else
vec3 ambient(vec3 p,vec3 n){
#endif
  if(uVolumeOn<.5)return fallbackAmbient(p,n)*uAmbient;
  float u=0.;vec3 e=vec3(0.);if(p.x>-20.2&&p.x<3.3&&p.z>-55.6&&p.z<51.5&&(p.y>10.||p.z<-31.2||p.z>45.8))e=upstairs(p,n,u);
  vec3 r=vec3(0.);if(u<.999){vec3 a=inA(p+n*${f(VOLUME_OFFSET.walk)});float w=inside(a,vec3(.02,.03,.004));
  if(w>.999)r=takeA(a,n);
  else{vec3 b=inB(p+n*${f(VOLUME_OFFSET.canyon)});float k=inside(b,vec3(.05,.05,.03));r=k>.001?takeB(b,n):vec3(0.);if(k<.999)r=mix(takeC(inC(p+n*${f(VOLUME_OFFSET.city)}),n),r,k);if(w>.001)r=mix(r,takeA(a,n),w);}}
  r=r*(1.-u)+e;
  /* eyes get used to the dark */
  return (r*(1.+.9*exp(-dot(r,LUM)*22.))+vec3(.0042,.0038,.0043))*uAmbient;
}
${ENV_GLSL}
float D_GGX(float nh,float a){float a2=a*a,d=nh*nh*(a2-1.)+1.;return a2/(3.14159*d*d);}
float V_Smith(float nv,float nl,float a){float k=a*.5;return .25/((nv*(1.-k)+k)*(nl*(1.-k)+k));}
/* the light that travels: four tubes behind glass, going past. Between them and the floor stands a balustrade */
vec3 carLight(vec3 p,vec3 n){
  vec3 d=uCar.xyz+vec3(.15,-6.75,0.)-p;float l2=dot(d,d);if(l2>420.||uCarLamp<.001)return vec3(0.);
  float side=abs(d.x)/(length(d.xz)+.01);vec3 o=vec3(d.x,d.y,d.z-clamp(d.z,-1.5,1.5));vec3 w=normalize(o);float e=max(dot(n,w),0.)*(.35+.65*side)*4.4/(dot(o,o)+2.5);e*=smoothstep(420.,240.,l2)*smoothstep(-.75,-.1,w.y+.62)*smoothstep(.85,.3,w.y);
  if(p.x>-.2&&p.x<3.3&&p.z>-17.2&&p.z<46.&&p.y>-.2&&p.y<2.6){float t=(-.12-p.x)/d.x;if(t>0.){vec3 h=p+d*t;float blur=clamp(t/(1.-t+.01)*.55,.0,1.);vec2 q=vec2(fract((.77-h.z)/2.83),h.y/1.4);float c=h.y>1.33?1.:h.y<0.?0.:textureLod(uCookie,q,1.+blur*4.5).r;e*=c;}}
  return vec3(.80,1.,.86)*e*uCarLamp;
}
vec3 lamps(vec3 p,vec3 n,vec3 v,float rough,inout vec3 spec){vec3 s=vec3(0.);for(int i=0;i<4;i++){vec3 d=uLampAt[i].xyz-p;float l2=dot(d,d);if(l2>190.)continue;float l=sqrt(l2);vec3 w=d/l;float nl=dot(n,w);if(nl<=0.)continue;float fall=smoothstep(190.,60.,l2)/(l2+.04);s+=uLampC[i]*nl*fall;vec3 h=normalize(w+v);float a=max(rough*rough,.02);spec+=uLampC[i]*nl*fall*min(D_GGX(max(dot(n,h),0.),a)*V_Smith(max(dot(n,v),.05),nl,a)*3.14159,24.)*(.04+.96*pow(1.-max(dot(v,h),0.),5.));}return s;}
/* diffuse and reflection; alpha keeps the share that ambient occlusion may darken */
vec4 light(vec3 p,vec3 n,vec3 geo,vec3 v,vec3 albedo,float rough,float metal,float cavity,float trans){
  vec3 amb=ambient(p,n)*cavity;if(trans>0.)amb=mix(amb,ambient(p,-n),trans);
  vec3 spec=vec3(0.),moving=carLight(p,n)+lamps(p,n,v,rough,spec);
#ifdef INSIDE
  moving=vec3(0.);
#endif
  vec3 dif=albedo*(1.-metal*.85);
  vec3 f0=mix(vec3(.040),albedo,metal);float nv=clamp(dot(n,v),.02,1.);vec3 r=reflect(-v,n);r=normalize(mix(r,n,rough*rough*.5));vec3 F=f0+(max(vec3(1.-rough),f0)-f0)*pow(1.-nv,5.);
  vec3 soft=ambient(p,r),env=soft;if(rough<.60&&trans<=0.){env=mix(environment(p,r,rough),soft,smoothstep(.34,.60,rough));env=min(env,soft*14.+.02);}
  vec3 indirect=dif*amb+env*F*mix(.45,1.,cavity);vec3 c=indirect+dif*moving+spec*(1.-metal*.5);
  return vec4(c,clamp(dot(indirect,LUM)/max(dot(c,LUM),1e-4),0.,1.));
}
/* the houses stand in the water: a wet foot, and the green the last high tide left above it */
vec3 tide(float y){float wet=1.-smoothstep(-14.0,-12.2,y),moss=1.-smoothstep(-13.0,-9.4,y);return mix(vec3(1.),vec3(.60,.66,.54),moss)*mix(1.,.42,wet);}
vec3 haze(vec3 c,vec3 p){if(!(dot(c,vec3(1.))<1e4))c=vec3(.2);vec3 d=p-cameraPosition;float l=length(d);vec3 dir=d/max(l,1e-3);
  /* close things stay hard and dark; it is distance that dissolves them */
  float low=exp(-max(min(p.y,cameraPosition.y)+15.,0.)/9.)*1.9+.80,sun=max(dot(normalize(vec3(dir.x,dir.y*.5,dir.z)),normalize(vec3(GLOW.x,.10,GLOW.z))),0.),t=1.-exp(-pow(max(l-4.,0.)*.0055*uFog*low,1.6)*(1.+.9*pow(sun,70.)));
  /* in every picture car 12 is as black and as red at forty metres as it is at ten */
  vec2 own=p.xz-uCar.xz;t*=1.-.72*smoothstep(9.,5.2,dot(own,own))*step(uCar.y-8.6,p.y)*step(p.y,uCar.y+.2)*smoothstep(70.,30.,l);return mix(c,airColor(dir,t),t);}
mat3 frame(vec3 n,vec3 p,vec2 uv){vec3 a=dFdx(p),b=dFdy(p);vec2 c=dFdx(uv),d=dFdy(uv);vec3 e=cross(b,n),g=cross(n,a);vec3 t=e*c.x+g*d.x,q=e*c.y+g*d.y;float s=inversesqrt(max(max(dot(t,t),dot(q,q)),1e-16));return mat3(t*s,q*s,n);}
`;
const VERT=/*glsl*/`
precision highp float;
in vec4 nrm;in vec4 tint;in vec4 mat;uniform float uTime,uWind;
#ifdef STAMPED
in vec4 iM0;in vec4 iM1;in vec4 iM2;in vec4 iTint;in vec4 iLit;
#endif
out vec3 vWorld;out vec3 vPlace;out vec3 vNormal;out vec2 vUv;out vec4 vTint;flat out vec4 vMat;flat out float vSeed;flat out vec4 vLit;
vec3 breeze(vec3 p,float k){float a=uTime*.95+p.x*.33+p.z*.41,b=uTime*2.3+p.x*1.9+p.y*1.3+p.z;return vec3(sin(a)*.55+sin(b)*.22,sin(a*1.3+p.x)*.10,cos(a*.83)*.60+cos(b*1.1)*.26)*.11*k*uWind;}
void main(){
  vec4 w=vec4(position,1.);vec3 n=nrm.xyz;vec4 t=tint;
#ifdef STAMPED
  vec3 c0=vec3(iM0.x,iM1.x,iM2.x),c1=vec3(iM0.y,iM1.y,iM2.y),c2=vec3(iM0.z,iM1.z,iM2.z),o=vec3(iM0.w,iM1.w,iM2.w);w.xyz=c0*position.x+c1*position.y+c2*position.z+o;n=c0*n.x/dot(c0,c0)+c1*n.y/dot(c1,c1)+c2*n.z/dot(c2,c2);
  vSeed=fract(sin(dot(floor(o*8.+.5),vec3(12.9898,78.233,37.719)))*4375.85);vLit=iLit;bool glass=mat.x*255.>239.5&&mat.x*255.<240.5;
  if(t.r>.99&&t.b>.99&&t.g<.006){if(glass)t=iLit;else{t.rgb=t.r>.998?iTint.rgb:iTint.rgb*.62;t.a=min(1.,t.a*iTint.a*2.);}}else t.a=min(1.,t.a*iTint.a*2.);
#else
  vLit=vec4(0.);vSeed=fract(sin(dot(floor((position-vec3(uv,0.)*2.)*2.),vec3(12.9898,78.233,37.719)))*4375.85);
#endif
  vPlace=w.xyz;w=modelMatrix*w;if(abs(nrm.w)>.004)w.xyz+=breeze(w.xyz,nrm.w);vWorld=w.xyz;vNormal=normalize(mat3(modelMatrix)*n+vec3(0.,1e-5,0.));vUv=uv;vTint=t;vMat=mat;gl_Position=projectionMatrix*viewMatrix*w;
#ifdef NEARER
  gl_Position.z+=projectionMatrix[3].z*.0006;
#endif
}`;

/* a window is a hole with somebody's evening behind it */
const WINDOW=/*glsl*/`
const vec3 CLOTH[8]=vec3[8](vec3(.50,.54,.46),vec3(.36,.46,.52),vec3(.58,.44,.36),vec3(.60,.57,.50),vec3(.50,.36,.36),vec3(.38,.44,.42),vec3(.62,.50,.30),vec3(.42,.40,.46));
vec4 windowGlass(vec3 geo,vec3 v,float dist){
  float seed=vSeed,cols=floor(vMat.y*255./16.+.001),rows=mod(vMat.y*255.+.5,16.);rows=floor(rows);vec2 size=max(vMat.zw*8.,.2);vec3 lit=vTint.rgb*vTint.rgb;float power=vTint.a*vTint.a*6.;
  if(power<.004){/* four lamps, four handfuls of windows */float w=fract(seed*97.31)*36.,i=floor(w);if(i<4.){float k=i<1.?uAnswer.x:i<2.?uAnswer.y:i<3.?uAnswer.z:uAnswer.w,e=fract(w)*.82;k=smoothstep(e,e+.10,k);if(k>.0){lit=mix(vec3(1.,.70,.36),vec3(1.,.55,.22),fract(seed*51.));power=k*(1.1+.7*fract(seed*71.));}}}
  vec2 q=vUv*vec2(cols,rows),cell=floor(min(q,vec2(cols,rows)-.001)),g=fract(q);vec2 pane=size/vec2(cols,rows),edge=min(g,1.-g)*pane,fw=max(fwidth(vUv)*size,vec2(1e-4));
  /* aluminium: every frame sits a few centimetres in front of its pane and is brighter on top */
  float bar=pane.x<.24?.011:.024;float fx=1.-smoothstep(bar-fw.x*.6,bar+fw.x*.6,edge.x),fy=1.-smoothstep(bar-fw.y*.6,bar+fw.y*.6,edge.y);vec2 rim=min(vUv,1.-vUv)*size;float fr=max(max(fx,fy),1.-smoothstep(.036-fw.x*.6,.036+fw.x*.6,min(rim.x,rim.y)));
  fr*=step(.5,cols);if(max(fw.x,fw.y)>.10)fr=mix(fr,min(1.,(bar*2.)*(cols/size.x+rows/size.y)),smoothstep(.06,.20,max(fw.x,fw.y)));
  vec3 t=normalize(cross(vec3(0.,1.,0.),geo)+vec3(1e-5,0.,0.));float nv=max(dot(geo,v),.05);vec2 slip=vec2(-dot(v,t),-v.y)/nv;vec2 p=vUv*size;
  vec3 amb=ambient(vWorld,geo);
  /* a room three metres deep: floor, ceiling, walls, whatever stands against the far one */
  vec3 dir=vec3(slip,1.);float W=size.x*.5+.5+seed,Hc=max(size.y*.5+.35,1.0);vec2 o=p-size*.5;float D=1.7+2.2*fract(seed*5.7);
  float tx=((slip.x>0.?W:-W)-o.x)/(abs(slip.x)<1e-3?1e-3:slip.x),ty=((slip.y>0.?Hc:-Hc-.5)-o.y)/(abs(slip.y)<1e-3?1e-3:slip.y),th=min(D,min(tx,ty));vec2 h=o+slip*th;
  float isBack=step(D-.001,th),isUp=step(ty-.001,th)*(1.-isBack);vec3 wall=mix(vec3(.62,.60,.54),vec3(.50,.58,.54),step(.55,fract(seed*9.1)));wall=mix(wall,vec3(.66,.52,.44),step(.80,fract(seed*3.3)));
  float shelf=isBack*step(h.y,-Hc*.1+.5*hash21(vec2(floor(h.x*2.3+seed*9.),3.)))*step(.35,hash21(vec2(floor(h.x*2.3+seed*9.),7.+seed)));
  vec3 surf=mix(wall,wall*.16,shelf);surf=mix(surf,wall*1.2,isUp*step(0.,slip.y));surf=mix(surf,vec3(.24,.17,.12),isUp*step(slip.y,0.));
  vec2 bulb=vec2((fract(seed*17.)-.5)*W*.9,Hc*.62);float near_=1./(.35+dot(vec2(h.x-bulb.x,(h.y-bulb.y)*.8),vec2(h.x-bulb.x,(h.y-bulb.y)*.8))*.55+pow(th-D*.55,2.)*.35);
  vec3 inside=surf*(amb*.13+lit*power*near_*.62);float tube=step(.5,fract(seed*23.));vec2 bq=o+slip*min(D*.55,th)-bulb;inside+=lit*power*6.*step(D*.55,th)*mix(smoothstep(.085,.05,length(bq)),smoothstep(.05,.02,abs(bq.y))*smoothstep(.62,.58,abs(bq.x)),tube);
  /* things on the sill, seen against the light: bottles, a cactus, a kettle, the back of a cat */
  float s1=0.;for(int i=0;i<4;i++){float k=float(i)*7.13+seed*31.,w=.035+.07*fract(k*3.7),hh=.10+.26*fract(k*5.3);vec2 c=vec2((fract(k*1.93)-.5)*size.x*.86,-size.y*.5);vec2 e=abs((p-size*.5+slip*.06)-c-vec2(0.,hh*.5))-vec2(w,hh*.5)*mix(1.,.62,smoothstep(.0,1.,(p.y+slip.y*.06)/hh));s1=max(s1,(1.-smoothstep(-.012,.012,max(e.x,e.y)))*step(.35,fract(k*7.7)));}
  inside*=1.-.90*s1;
  /* curtains */
  float cover=fract(seed*13.7)<.62?.18+.80*fract(seed*41.):0.,half_=fract(seed*7.31)<.5?abs(vUv.x-.5)*2.:(fract(seed*3.7)<.5?vUv.x:1.-vUv.x);float ed=1.-cover+.02*sin(vUv.y*9.+seed*40.),cl=smoothstep(ed-.008,ed+.008,half_)*step(.02,cover);
  float fold=.74+.26*sin((p.x+slip.x*.05)*24.+seed*30.+sin(p.y*2.+seed*9.)*.8);vec3 cloth=CLOTH[int(floor(fract(seed*19.)*7.99))]*fold;
  vec3 c=mix(inside,cloth*(amb*.42+lit*power*(.30+.35*exp(-dot(o-bulb,o-bulb)*.8))),cl*.96);
  /* cheap float glass is never quite flat */
  vec3 k=texture(uMacro,vec2(vWorld.x+vWorld.z,vWorld.y)*.13+seed).rgb-.5;float one=hash21(cell+seed*77.);vec3 n=normalize(geo+t*(k.r*.024+(one-.5)*.035)+vec3(0.,1.,0.)*(k.g*.016+(fract(one*5.1)-.5)*.03));vec3 r=reflect(-v,n);
  float F=.075+.925*pow(1.-max(dot(n,v),0.),5.);vec3 e=environment(vWorld,r,.02);float dust=smoothstep(.45,.95,texture(uMacro,vec2(vWorld.x+vWorld.z,vWorld.y*.3)*.5+seed).g)*.10+.035;
  c=c*(1.-F)*(1.-dust)+e*F+vec3(.60,.57,.50)*amb*dust;
  float shut=step(.90,hash21(cell*3.+seed*131.))*step(1.5,cols)*step(vTint.a,.02);c=mix(c,vec3(.30,.29,.27)*amb,shut*.8);
  vec3 metal=mix(vec3(.46,.46,.45),mix(vec3(.17,.22,.20),vec3(.24,.17,.13),step(.5,fract(seed*29.))),step(.62,fract(seed*11.)));c=mix(c,metal*(amb*(1.+.25*fy)),fr);
  return vec4(c,.35);
}`;
/* towers: every storey is a drawing of what people do to a balcony */
const HOUSES=/*glsl*/`
const vec3 HOME[${EVENING.length+1}]=vec3[${EVENING.length+1}](vec3(0.)${EVENING.map(n=>{const c=LIGHTS[n].c;return ','+v3([c>>16,c>>8&255,c&255].map(q=>(q/255)**2));}).join('')});
float seg(float x,float a,float b,float w){return clamp((x-a)/w+.5,0.,1.)-clamp((x-b)/w+.5,0.,1.);}
vec4 house(vec3 geo,vec3 v){
  float kind=floor(vMat.y*255.+.5),s=vSeed,s1=fract(s*13.71),s2=fract(s*37.93),s3=fract(s*71.17),s4=fract(s*113.3),s5=fract(s*211.7),wall=step(kind,.5)+step(3.5,kind);vec2 size=max(vMat.zw*8.,.25),p=vUv*size,w=max(fwidth(p),vec2(.014));float H=size.y,y=p.y;
  vec3 lit=vLit.rgb*vLit.rgb;float power=vLit.a*vLit.a*6.;if(kind>3.5){int i=int(floor(vTint.a*255.+.5));if(i>0&&i<${EVENING.length+1}){lit=HOME[i];power=1.5;}}
  power*=.62;if(power<.004){float q=fract(s*97.31)*40.,i=floor(q);if(i<4.){float k=i<1.?uAnswer.x:i<2.?uAnswer.y:i<3.?uAnswer.z:uAnswer.w,e=fract(q)*.82;k=smoothstep(e,e+.10,k);if(k>0.){lit=mix(vec3(1.,.70,.36),vec3(1.,.55,.22),fract(s*51.));power=k*1.5;}}}
  /* each household has painted its own square metre, once, in whatever was left over */
  vec3 tone=s5<.14?vec3(.86,1.02,.88):s5<.30?vec3(1.10,1.00,.80):s5<.46?vec3(.82,.94,1.10):s5<.54?vec3(1.12,.93,.86):vec3(1.);
  vec3 alb=toLinear(vTint.rgb)*1.28*mix(tone*(.70+.56*fract(s*5.3)),vec3(.94+.12*fract(s*5.3)),wall);float ao=1.,pane=0.,fr=0.,open_=0.,x0=0.,x1=size.x,y0=0.,y1=H;vec2 id=vec2(0.),mp=vec2(vPlace.x+vPlace.z*.93,vPlace.y);
  vec3 k=texture(uMacro,mp*.043).rgb;float streak=texture(uMacro,vec2(mp.x*.31,mp.y*.021)).g,dirt=smoothstep(.42,.95,streak*.75+k.r*.30);alb*=1.+(k.r-.5)*.42+(k.b-.5)*.24;
  if(wall>.5){/* bare wall: slab, pipes, the back of somebody's air conditioner */
    if(kind>4.5)ao*=.40;alb*=1.-.34*dirt;alb*=.92+.22*seg(y,0.,.13,w.y);ao*=1.-.34*seg(y,-.16,0.,w.y)-.30*smoothstep(H-.55,H,y);
    float column=fract(floor(vPlace.x*.7+vPlace.z*.7+.5)*.618),px=.12+.30*column,pipe=column<.72?seg(p.x,px,px+.12,w.x):0.;ao*=1.-.35*(column<.72?seg(p.x,px+.12,px+.19,w.x):0.);alb=mix(alb,mix(vec3(.30,.29,.28),vec3(.11,.10,.10),step(.36,column)),pipe*.85);
    if(s3<.30){float ax=size.x*(.34+.44*s4),b=seg(p.x,ax-.40,ax+.40,w.x),o=smoothstep(.20+w.x*.6,.20-w.x*.6,length(p-vec2(ax-.09,.62)));ao*=1.-.45*b*seg(y,.10,.34,w.y);alb=mix(alb,vec3(.34,.34,.33)*(1.-.72*o),b*seg(y,.34,.90,w.y));}
    bool row=kind>3.5&&kind<4.5;float n=row?max(1.,floor(size.x/1.5+.5)):1.,per=size.x/n,i=floor(p.x/per),mid=(i+.5)*per,half_=row?min(per*.33,.62):.27;y0=row?.92:1.40;y1=row?2.24:2.0;y0*=H/2.8;y1*=H/2.8;x0=mid-half_;x1=mid+half_;
    if(row||s4>.62){pane=seg(p.x,x0,x1,w.x)*seg(y,y0,y1,w.y);float rim=seg(p.x,x0-.07,x1+.07,w.x);alb*=1.+.45*rim*seg(y,y0-.10,y0,w.y);ao*=1.-.50*rim*seg(y,y0-.34,y0-.10,w.y)-.30*rim*seg(y,y1,y1+.10,w.y);
      float m=abs(p.x-mid);fr=max(max(1.-seg(p.x,x0+.05,x1-.05,w.x),1.-seg(y,y0+.05,y1-.05,w.y)),row?max(seg(m,-1.,.025,w.x),seg(y,mix(y0,y1,.66),mix(y0,y1,.66)+.04,w.y)):0.);id=vec2(i*2.+step(mid,p.x),step(mix(y0,y1,.66),y));if(row&&abs(i-floor(s4*n))>.5)power*=0.;
      float c=hash21(vec2(i,s*77.));if(row&&c<.34){float b=seg(fract(p.x/.15)*.15,.0,.03,w.x)*.8;fr=max(fr*.4,b);}}
  }else if(kind<2.5){/* parapet, glass, and the shadow of the one above */
    float par=(.80+.26*s1)*H/2.66,top=H*(.86+.04*s2),post=1.-seg(p.x,.07,size.x-.07,w.x);bool shut_=s2>.88&&power<.004;open_=s2>.64&&!shut_?1.:0.;if(power>.004)open_=0.;
    if(s3>.60){float hd=seg(y,top-.20,top+.05,w.y);alb=mix(alb,vec3(.15,.15,.16)*(.5+1.1*s1),hd);ao*=1.+.5*seg(y,top-.03,top+.05,w.y);top-=.20;}
    ao*=1.-.42*seg(y,.13,.19,w.y)-.62*seg(y,H*.905,H,w.y);alb*=1.+.46*seg(y,par-.07,par+.02,w.y)-.18*seg(y,0.,.13,w.y);
    float clad=floor(s4*4.),low=step(y,par-.07)*step(.14,y);if(clad>2.5)alb*=1.-.26*low*(1.-seg(fract(p.x/.24)*.24,0.,.12,w.x));else if(clad>1.5){float u=size.x/max(1.,floor(size.x/.95+.5)),e=(.5-abs(fract(p.x/u)-.5))*u;alb*=1.-.36*low*seg(e,-1.,.035,w.x);}
    alb=mix(alb,alb*vec3(.50,.46,.42),dirt*.62*smoothstep(par,.2,y));
    if(kind<1.5&&s3<.26){float ax=size.x*(.22+.5*s4),b=seg(p.x,ax-.38,ax+.38,w.x)*seg(y,.18,.66,w.y);alb=mix(alb,vec3(.40,.40,.38)*(1.-.7*smoothstep(.19+w.x*.6,.19-w.x*.6,length(p-vec2(ax-.09,.42)))),b);}
    float up=seg(y,par+.02,top,w.y);y0=par;y1=top;
    if(shut_){alb*=mix(1.,.62+.16*seg(fract(p.x/.30)*.30,0.,.15,w.x),up);}
    else{pane=up;float n=max(1.,floor(size.x/.64+.5)),per=size.x/n,u=p.x/per,m=(.5-abs(fract(u)-.5))*per,t=mix(par,top,.70);id=vec2(floor(u),step(t,y));fr=open_>.5?max(seg(m,-1.,.045,w.x)*step(1.5,mod(floor(u+.5)+floor(s4*3.),3.)),0.):max(max(seg(m,-1.,.026,w.x),seg(y,t,t+.045,w.y)),1.-seg(y,y0+.07,y1-.05,w.y));fr=max(fr,post);if(kind<1.5)power*=step(abs(p.x-size.x*(.25+.5*s4)),max(size.x*.27,.7));}
  }else{/* a room made of angle iron and whatever was going */
    float lo=.62*H/2.1;alb=mix(alb,alb*vec3(.62,.50,.42),dirt*.8);float rib=.80+.32*seg(fract(p.x/.22)*.22,0.,.11,w.x);alb*=mix(1.,rib,seg(y,0.,lo,w.y));alb*=1.+.35*seg(y,lo-.05,lo+.03,w.y);pane=seg(y,lo+.03,H,w.y);y0=lo;y1=H;open_=1.;
    float m=min(fract(p.x/.17),1.-fract(p.x/.17))*.17,a=(.5-abs(fract(p.x/size.x*3.)-.5))*size.x/3.;fr=max(max(seg(m,-1.,.011,w.x)*.85,seg(a,-1.,.03,w.x)),max(seg(y,H*.55,H*.55+.035,w.y),seg(y,H*.78,H*.78+.03,w.y)));id=floor(vec2(p.x/.62,y/.7));
    float c=hash21(vec2(floor(p.x/.36+s*9.),3.+s)),hh=lo+.12+.62*c*c;if(y<hh&&s3>.2)alb=mix(alb,mix(vec3(.11,.11,.12),CLOTH[int(floor(fract(c*7.7)*7.99))]*.30,.55),1.);pane*=1.-step(y,hh)*step(.2,s3)*step(lo,y)*.85;
  }
  if(vWorld.y<-9.)alb*=tide(vWorld.y+(texture(uMacro,p*.047).r-.5)*2.6);
  vec4 c=light(vWorld,geo,geo,v,alb,.92,0.,clamp(ao,.08,1.4),0.);
  if(pane>.002){vec3 amb=ambient(vWorld,geo);float h=hash21(id*vec2(1.7,7.3)+s*91.),h2=fract(h*7.31),h3=fract(h*23.7),nv=max(dot(geo,v),.04);vec2 mid=vec2((x0+x1)*.5+(s4-.5)*(x1-x0)*.5,y1-.25);float glow=exp(-dot(p-mid,p-mid)*.55);
    vec3 in_=amb*(.035+.07*h2)*1.15;vec3 cloth=mix(CLOTH[int(floor(h3*7.99))],vec3(.66,.68,.70),step(.70,fract(h*91.)))*amb*(.55+.34*sin(p.x*26.+h*9.)*smoothstep(.2,.05,w.x))*1.15;float cover=open_>.5?0.:step(.40,h2);in_=mix(in_,cloth,cover*.9);
    in_+=lit*power*mix(.24+.80*glow,(.16+.34*glow)*(.6+.8*h3),cover)*(open_>.5?1.:.55+.6*h);in_+=lit*power*2.6*smoothstep(.13+w.x,.05,length((p-mid)*vec2(1.,1.2)))*(1.-cover);
    if(open_<.5){vec3 t=normalize(cross(vec3(0.,1.,0.),geo)+vec3(1e-5,0.,0.));float F=min(1.,(.12+.88*pow(1.-nv,5.)));vec3 e=environment(vWorld,reflect(-v,normalize(geo+t*(h-.5)*.10+vec3(0.,1.,0.)*(h3-.5)*.08)),.10);in_=in_*(1.-F)+e*F*(.7+.7*h2)+amb*.045;
      /* a pane left ajar catches the one bright thing there is */in_+=mix(vec3(.080,.090,.110),vec3(.62,.36,.18),smoothstep(-.2,.6,dot(geo,normalize(vec3(-GLOW.x,0.,GLOW.z)))))*step(mix(.970,.885,smoothstep(.15,.5,geo.x)),h)*step(power,.004)*seg(fract(p.x*.9+y*.35),0.,.16,w.x);}
    else{for(int i=0;i<4;i++){float r=fract(s*(17.+float(i)*9.13));if(r<.72&&kind<1.5){float cx=size.x*(float(i)+.2+.6*fract(r*7.7))/4.,ww=.12+.15*fract(r*13.3),ln=.45+.55*fract(r*31.7);in_=mix(in_,CLOTH[int(floor(fract(r*11.3)*7.99))]*amb*.86*1.1,seg(p.x,cx-ww,cx+ww,w.x)*seg(y,y1-.12-ln,y1-.12,w.y));}}in_*=1.-.4*smoothstep(y1-.6,y1,y)*step(power,.004);}
    vec3 bar=mix(vec3(.50,.52,.53),mix(vec3(.13,.15,.14),vec3(.20,.13,.09),step(.5,s1)),max(step(.70,s3),step(2.5,kind)*step(kind,3.5)))*amb*1.05*1.1;in_=mix(in_,bar,clamp(fr,0.,1.));c.rgb=mix(c.rgb,in_,pane);c.a*=1.-pane*.6;}
  return c;
}`;
const SOLID=COMMON+WINDOW+HOUSES+/*glsl*/`
/* an old set that gets one channel: this evening, from the other side. Mostly snow */
vec3 tvScreen(vec2 q,float t){
  vec2 p=q*2.-1.;p*=1.+dot(p,p)*.05;float roll=step(.94,fract(t*.053))*fract(t*.8);vec2 g=vec2(p.x*.5+.5,fract(p.y*.5+.5+roll));
  vec3 c=mix(vec3(.62,.52,.40),vec3(.20,.22,.27),smoothstep(.1,.85,g.y));float tower=min(1.,step(g.x,.22)*step(g.y,.88)+step(.72,g.x)*step(g.y,.74)+step(abs(g.x-.36),.05)*step(g.y,.60));c*=mix(1.,.20,tower);
  c*=1.-.8*smoothstep(.009,.003,abs(g.y-(.62-(g.x-.5)*.08)));float x=fract(t*.021)*1.3-.15;vec2 b=abs(g-vec2(x,.52-(x-.5)*.08))-vec2(.052,.046);c=mix(c,vec3(.07),step(max(b.x,b.y),0.));c+=vec3(.8,.9,.7)*step(max(b.x+.010,b.y+.018),0.);
  float n=hash21(floor(g*vec2(190.,150.))+floor(fract(t*.37)*53.)*vec2(7.,13.)+floor(t*24.)*3.1),weak=.30+.34*smoothstep(-.2,.9,sin(t*.37)*sin(t*.23+1.));c=mix(c,vec3(n*n*1.2),weak);
  c*=.80+.20*sin(g.y*471.);return c*smoothstep(1.03,.90,max(abs(p.x),abs(p.y)))*vec3(.82,.96,1.12);
}
uniform sampler2DArray uAlbedo,uSurf;
void main(){
  vec3 geo=normalize(vNormal);vec3 v=normalize(cameraPosition-vWorld);float code=vMat.x*255.;float dist=distance(cameraPosition,vWorld);
  if(code>239.5&&code<240.5){vec4 w=windowGlass(geo,v,dist);outColor=vec4(haze(w.rgb,vWorld),uCut>.5?1.:w.a*exp(-dist*.02));return;}
  if(code>242.5){vec4 c=house(geo,v);outColor=vec4(haze(c.rgb,vWorld),uCut>.5?1.:c.a*exp(-dist*.02));return;}
  if(code>241.5){outColor=vec4(haze(tvScreen(vUv,uTime+vSeed*40.)*1.15,vWorld),uCut>.5?1.:0.);return;}
  if(code>240.5){vec3 g=toLinear(vTint.rgb)*vMat.w*vMat.w*40.;outColor=vec4(haze(g,vWorld),uCut>.5?1.:0.);return;}
  float layer=floor(code+.5);vec4 a=texture(uAlbedo,vec3(vUv,layer)),b=texture(uSurf,vec3(vUv,layer));vec3 albedo=a.rgb*toLinear(vTint.rgb);float rough=vMat.y,metal=vMat.z;
  vec2 foot=fwidth(vUv)*512.;float lod=log2(max(max(foot.x,foot.y),1.));
  mat3 m=frame(geo,vWorld,vUv);vec2 nt=(b.xy*2.-1.)*1.6*smoothstep(5.,1.5,lod);vec3 n=normalize(m*vec3(nt,1.));
  /* forty wet seasons: blotches everywhere, black runs below every ledge, moss on whatever faces up */
  bool flatUp=abs(geo.y)>.6;vec2 mp=flatUp?vPlace.xz:vec2(vPlace.x+vPlace.z*.93,vPlace.y);vec3 k=texture(uMacro,mp*.043).rgb,k2=texture(uMacro,mp*.0131+.37).rgb;float streak=texture(uMacro,flatUp?mp*.21+.3:vec2(mp.x*.27,mp.y*.019)).g;
  float g=vTint.a,dirt=flatUp?smoothstep(.30,.95,k.r*.62+streak*.40)*g:smoothstep(.80-g*.62,1.18-g*.46,streak*.70+k.r*.36+k2.r*.18);
  albedo*=1.+(k.b-.5)*.16+(k.r-.5)*.24+(k2.r-.5)*.30;albedo=mix(albedo,albedo*(flatUp?vec3(.50,.47,.40):vec3(.40,.355,.31)),dirt*(flatUp?.80:.88));rough=mix(rough,min(1.,rough+.25),dirt*.6);
  if(vWorld.y<-9.)albedo*=tide(vWorld.y+(k.r-.5)*2.6);
  float cavity=mix(1.,.50+.50*smoothstep(.0,.55,b.z),.85*smoothstep(5.,2.,lod)),wet=0.;
  /* wet stone: water stands in the joints and in every dish the feet have made */
  if(layer==2.||layer==20.){float pool=smoothstep(.50,.72,texture(uMacro,vWorld.xz*.071+.13).r+(.55-b.z)*.55+.10*streak);pool*=step(.5,geo.y);albedo*=mix(.62,.30,pool);rough=mix(.46,uMirror>.5?.9:.05,pool);n=normalize(mix(n,geo,pool*.94));cavity=mix(cavity,1.,pool);wet=pool;}
  else if(layer==18.&&vMat.y<.37&&geo.y>.5){/* a floor that is mopped every evening */wet=.50*(1.-dirt*.7);rough=uMirror>.5?.9:rough;}
  vec4 c=light(vWorld,n,geo,v,albedo,clamp(rough,.05,1.),metal,cavity,0.);c.rgb+=albedo*vMat.w*vMat.w*14.;
  outColor=vec4(haze(c.rgb,vWorld),uCut>.5?1.:wet>.01&&uMirror>.5?1.+wet:c.a*exp(-dist*.02));
}`;
const SIGN=COMMON+/*glsl*/`
uniform sampler2D uSigns;
void main(){
  vec4 a=texture(uSigns,vUv);if(a.a<.012)discard;vec3 n=normalize(vNormal),v=normalize(cameraPosition-vWorld);if(!gl_FrontFacing)n=-n;
  vec3 albedo=a.rgb*a.rgb*(a.rgb*.305306+.682171)+a.rgb*.012523;albedo*=toLinear(vTint.rgb);vec2 mp=vec2(vPlace.x+vPlace.z,vPlace.y);float d=texture(uMacro,vec2(mp.x*.31,mp.y*.03)).g*.6+texture(uMacro,mp*.11).r*.4;albedo*=mix(vec3(1.),vec3(.52,.47,.40),smoothstep(.30,.95,d)*vTint.a);
  vec4 c=light(vWorld,n,n,v,albedo,vMat.y,0.,1.,0.);if(vMat.w>.004)c.rgb+=albedo*vMat.w*vMat.w*7.;
  outColor=vec4(haze(c.rgb,vWorld),a.a);
}`;
const PANE=COMMON+/*glsl*/`
void main(){
  vec3 geo=normalize(vNormal),v=normalize(cameraPosition-vWorld);if(dot(geo,v)<0.)geo=-geo;float h=vMat.x;vec3 k=texture(uMacro,vec2(vPlace.x+vPlace.z,vPlace.y)*.09+h).rgb-.5;vec3 t=normalize(cross(vec3(0.,1.,0.),geo)+vec3(1e-4,0.,0.));
  vec3 n=normalize(geo+t*k.r*.014+vec3(0.,1.,0.)*k.g*.010),r=reflect(-v,n);float nv=max(dot(n,v),0.),F=.065+.935*pow(1.-nv,5.);
  float dust=smoothstep(.42,1.,texture(uMacro,vec2(vPlace.x+vPlace.z,vPlace.y*.35)*.5).g)*.10+.020;/* the windows of the car are fogged by the light and the breath inside, until one is in there oneself */float steam=step(.07,h)*step(h,.2)*smoothstep(1.4,4.2,distance(cameraPosition,uCar.xyz+vec3(0.,-5.6,0.)))*clamp(.27+.30*smoothstep(2.35,1.72,vWorld.y)+.55*k.r,0.,.62);vec3 lit=ambient(vWorld,geo)*.8+ambient(vWorld,-geo)*.5;
  vec3 c=environment(vWorld,r,.0)*F+lit*vec3(.62,.60,.54)*dust+vec3(.034,.035,.032)*uCarLamp*mix(1.,1.3,smoothstep(2.2,2.9,vWorld.y))*steam;outColor=vec4(haze(c,vWorld),clamp(F+dust+steam+.04,0.,1.));
}`;
const CLOTHF=COMMON+/*glsl*/`
uniform sampler2DArray uAlbedo,uSurf;
void main(){
  vec3 geo=normalize(vNormal),v=normalize(cameraPosition-vWorld);if(!gl_FrontFacing)geo=-geo;vec3 uvw=vec3(vUv,floor(vMat.x*255.+.5));vec3 albedo=texture(uAlbedo,uvw).rgb*toLinear(vTint.rgb);mat3 m=frame(geo,vWorld,vUv);vec2 nt=texture(uSurf,uvw).xy*2.-1.;vec3 n=normalize(m*vec3(nt*1.2,1.));
  float d=texture(uMacro,vPlace.xz*.23+vPlace.y*.1).r;albedo*=mix(vec3(1.),vec3(.56,.52,.46),smoothstep(.35,.9,d)*vTint.a);
  vec4 c=light(vWorld,n,geo,v,albedo,vMat.y,0.,1.,vMat.z);outColor=vec4(haze(c.rgb,vWorld),1.);
}`;
export const SLOPE_GLSL=/*glsl*/`
/* the canal hardly moves: long swells from nowhere, and the small rings of whatever drips on it */
vec2 slope(vec2 p,float k){vec2 g=vec2(0.);vec4 w[6]=vec4[6](vec4(.31,.12,.42,.050),vec4(-.22,.47,-.55,.034),vec4(.9,-.7,.8,.016),vec4(1.7,1.9,-1.1,.0075),vec4(-3.9,2.2,1.7,.0042),vec4(2.7,-5.6,2.1,.0030));for(int i=0;i<6;i++){float l=length(w[i].xy);g+=w[i].xy*cos(dot(w[i].xy,p)+uTime*w[i].z+float(i))*w[i].w*exp(-l*k);}
  for(int i=0;i<3;i++){vec2 c=floor(p/vec2(3.7))+vec2(i%2,i/2);float h=hash21(c+floor(uTime*.31+hash21(c)*9.)*17.),t=fract(uTime*.31+hash21(c)*9.);vec2 q=p-(c+vec2(h,fract(h*7.))*.8)*3.7;float l=length(q);g+=q/(l+.01)*sin(l*11.-t*26.)*exp(-pow(l-t*2.4,2.)*3.)*.045*(1.-t)*step(.45,h);}return g;}`;
const WATERF=COMMON+SLOPE_GLSL+/*glsl*/`
void main(){vec3 v=normalize(cameraPosition-vWorld);float dist=distance(cameraPosition,vWorld);vec2 g=slope(vWorld.xz,dist*.012);vec3 n=normalize(vec3(-g.x,1.,-g.y));vec3 r=reflect(-v,n);r.y=abs(r.y)+.01;float F=.030+.97*pow(1.-max(dot(n,v),0.),5.);
  vec3 up=ambient(vWorld+vec3(0.,.8,0.),vec3(0.,1.,0.));float scum=smoothstep(.52,.80,texture(uMacro,vWorld.xz*.021+uTime*.0004).r*.7+texture(uMacro,vWorld.xz*.13).g*.35);vec3 c=mix(vec3(.030,.036,.032),vec3(.14,.13,.10),scum*.5)*up;float k=F*mix(1.,.45,scum);if(uMirror<.5)c+=environment(vWorld,r,.05)*k;
  outColor=vec4(haze(c,vWorld),uCut>.5?1.:uMirror>.5?2.:0.);
}`;
const SKYF=/*glsl*/`
precision highp float;in vec3 vDir;layout(location=0) out vec4 outColor;uniform float uTime;
${SKY_GLSL}
void main(){vec3 d=normalize(vDir);vec3 c=skyColor(vec3(d.x,max(d.y,.0),d.z),0.);vec3 a=airColor(d,1.);c=mix(a,c,smoothstep(-.02,.34,d.y)*.92);outColor=vec4(c,0.);}`;
const SKYV=/*glsl*/`precision highp float;out vec3 vDir;void main(){vDir=position;vec4 p=projectionMatrix*vec4(mat3(viewMatrix)*position,1.);gl_Position=p.xyww;}`;

/* steam from a pot, smoke from a roof, breath of the canal: soft cards that turn to you */
const PUFFV=/*glsl*/`
precision highp float;uniform float uTime,uWind,uBoost;in vec4 iA;in vec4 iB;out vec3 vWorld;out vec3 vPlace;out vec3 vNormal;out vec2 vUv;out vec4 vTint;flat out vec4 vMat;flat out float vSeed;
void main(){float life=iB.z,age=fract(uTime/life+iA.w),turn=floor(uTime/life+iA.w);float s=fract(sin((iA.w+turn*.37)*91.7)*4375.8);float hot=step(iB.w,-.5);float size=iB.x*mix(.45,1.7,age)*(1.+uBoost*hot);
  vec3 o=iA.xyz+vec3(sin(uTime*.31+iA.w*17.)*.10*iB.y*age,iB.y*age*(1.+uBoost*hot*.4),cos(uTime*.23+iA.w*9.)*.10*iB.y*age)+vec3((s-.5)*iB.x*.6,0.,(fract(s*7.)-.5)*iB.x*.6)+vec3(.05,0.,-.10)*uWind*life*age*age*iB.x;
  float a=s*6.28+age*1.2;vec2 c=mat2(cos(a),-sin(a),sin(a),cos(a))*position.xy;vec4 v=viewMatrix*vec4(o,1.);v.xy+=c*size;vWorld=o+vec3(0.,c.y*size,0.);vPlace=vWorld;vNormal=vec3(0.,1.,0.);vUv=position.xy+.5;vSeed=s;vMat=vec4(0.);
  vTint=vec4(1.,1.,1.,smoothstep(0.,.18,age)*smoothstep(1.,.45,age)*abs(iB.w)*(1.+uBoost*hot*1.6)*smoothstep(.35,1.4,-v.z));gl_Position=projectionMatrix*v;}`;
const PUFFF=COMMON+/*glsl*/`
void main(){vec2 p=vUv-.5;float r=length(p)*2.,n=texture(uMacro,vUv*.23+vec2(vSeed,vSeed*3.1)).r*.65+texture(uMacro,vUv*.61+vSeed*5.).r*.35,a=pow(smoothstep(1.,.0,r),1.6)*smoothstep(.12,.72,n+.18*(1.-r))*vTint.a;if(a<.002)discard;
  vec3 v=normalize(cameraPosition-vWorld),e=ambient(vWorld,vec3(0.,1.,0.))*.5+ambient(vWorld,-v)*.35+ambient(vWorld,v)*.35;vec3 s=vec3(0.);e+=lamps(vWorld,v,v,1.,s)*.6;vec3 c=vec3(.86,.84,.80)*e;outColor=vec4(haze(c,vWorld)*a,a);}`;
/* fourteen birds that have seen all this before */
const BIRDV=/*glsl*/`
precision highp float;uniform float uTime;in vec4 iA;out vec3 vWorld;out vec3 vPlace;out vec3 vNormal;out vec2 vUv;out vec4 vTint;flat out vec4 vMat;flat out float vSeed;
void main(){float T=83.,t=mod(uTime+38.,T)/31.;vec3 A=vec3(-66.,20.,-66.),B=vec3(3.,45.,-52.);vec3 d=normalize(B-A);vec3 c=mix(A,B,t)+vec3(0.,sin(t*5.)*2.2,sin(t*3.)*3.);c+=iA.xyz*vec3(5.,2.2,5.)+vec3(sin(uTime*.6+iA.w*20.),cos(uTime*.7+iA.w*31.),sin(uTime*.5+iA.w*11.))*.7;
  float f=sin(uTime*(8.5+iA.w*2.)+iA.w*40.)*step(.25,fract(uTime*.13+iA.w));vec3 s=normalize(cross(d,vec3(0.,1.,0.))),p=position;p.y+=abs(p.x)*(f*.75+.12);c+=(s*p.x+vec3(0.,1.,0.)*p.y+d*p.z)*(.55+.2*iA.w)*step(t,1.);vWorld=c;vPlace=c;vNormal=vec3(0.,1.,0.);vUv=vec2(0.);vTint=vec4(1.);vMat=vec4(0.);vSeed=0.;gl_Position=projectionMatrix*viewMatrix*vec4(c,1.);}`;
const BIRDF=COMMON+/*glsl*/`void main(){outColor=vec4(haze(vec3(.012,.012,.015),vWorld),0.);}`;
/* what still runs out of the pipes an hour after the rain */
const DRIPV=/*glsl*/`
precision highp float;uniform float uTime;in vec4 iA;in vec2 iB;out vec3 vWorld;out vec3 vPlace;out vec3 vNormal;out vec2 vUv;out vec4 vTint;flat out vec4 vMat;flat out float vSeed;
void main(){float t=fract(uTime/iB.x+iA.w)*iB.x,fall=sqrt(2.*iB.y/9.81),y=t<fall?iA.y-4.905*t*t:-99.,v=9.81*t;vec4 q=viewMatrix*vec4(iA.x,y,iA.z,1.);q.xy+=vec2(position.x*.006,position.y*(.012+v*.010));vWorld=vec3(iA.x,y,iA.z);vPlace=vWorld;vNormal=vec3(0.,1.,0.);vUv=position.xy+.5;vTint=vec4(1.);vMat=vec4(0.);vSeed=0.;gl_Position=projectionMatrix*q;}`;
const DRIPF=COMMON+/*glsl*/`void main(){vec3 v=normalize(cameraPosition-vWorld);vec3 c=ambient(vWorld,v)*1.6+ambient(vWorld,-v)*1.2;float a=smoothstep(.5,.1,abs(vUv.x-.5))*smoothstep(.5,.2,abs(vUv.y-.5))*.55;outColor=vec4(haze(c,vWorld)*a,a);}`;
export function createAirMaterials(u:CableUniforms){
  const boost={value:0},own={...u,uBoost:boost},soft={transparent:true,depthWrite:false,blending:THREE.CustomBlending,blendSrc:THREE.OneFactor,blendDst:THREE.OneMinusSrcAlphaFactor,blendSrcAlpha:THREE.ZeroFactor,blendDstAlpha:THREE.OneFactor} as const;
  const make=(name:string,vertexShader:string,fragmentShader:string,o:THREE.ShaderMaterialParameters={})=>{const m=new THREE.ShaderMaterial({glslVersion:THREE.GLSL3,uniforms:own,vertexShader,fragmentShader,...o});m.name='cable-'+name;return m;};
  const puff=make('puff',PUFFV,PUFFF,soft),bird=make('bird',BIRDV,BIRDF,{side:THREE.DoubleSide}),drip=make('drip',DRIPV,DRIPF,soft);return {puff,bird,drip,boost,dispose(){puff.dispose();bird.dispose();drip.dispose();}};
}

export type CableMaterialName='solid'|'sign'|'pane'|'cloth';
export type MaterialSet=Record<CableMaterialName,THREE.ShaderMaterial>;
export interface CableMaterials{plain:MaterialSet;stamped:MaterialSet;car:MaterialSet;inside:MaterialSet;water:THREE.ShaderMaterial;sky:THREE.ShaderMaterial;dispose():void}
export function createMaterials(u:CableUniforms):CableMaterials{
  const make=(name:string,fragmentShader:string,o:THREE.ShaderMaterialParameters={})=>{const m=new THREE.ShaderMaterial({glslVersion:THREE.GLSL3,vertexShader:VERT,fragmentShader,uniforms:u,...o});m.name='cable-'+name;return m;};
  const keep={blendSrcAlpha:THREE.ZeroFactor,blendDstAlpha:THREE.OneFactor} as const;
  const set=(stamped:boolean,d:Record<string,string>=stamped?{STAMPED:''}:{},s=stamped?'-stamped':'')=>{return {
    solid:make('solid'+s,SOLID,{defines:{...d}}),
    sign:make('sign'+s,SIGN,{transparent:true,/* paint lies a hair nearer than its wall, by a share of the distance */defines:{...d,NEARER:''},blending:THREE.CustomBlending,blendSrc:THREE.SrcAlphaFactor,blendDst:THREE.OneMinusSrcAlphaFactor,...keep}),
    pane:make('pane'+s,PANE,{defines:{...d},transparent:true,depthWrite:false,side:THREE.DoubleSide,blending:THREE.CustomBlending,blendSrc:THREE.OneFactor,blendDst:THREE.OneMinusSrcAlphaFactor,...keep}),
    cloth:make('cloth'+s,CLOTHF,{defines:{...d},side:THREE.DoubleSide}),
  };};
  const plain=set(false),stamped=set(true),inside=set(false,{INSIDE:''},'-inside'),car=plain,water=make('water',WATERF);
  const sky=new THREE.ShaderMaterial({glslVersion:THREE.GLSL3,vertexShader:SKYV,fragmentShader:SKYF,uniforms:u,side:THREE.BackSide,depthWrite:false,depthFunc:THREE.LessEqualDepth});sky.name='cable-sky';
  const all=[...Object.values(plain),...Object.values(stamped),...Object.values(inside),water,sky];return {plain,stamped,car,inside,water,sky,dispose(){all.forEach(m=>m.dispose());}};
}
export {WATER};
