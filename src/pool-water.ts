import * as THREE from 'three';
import {FullScreenQuad} from 'three/addons/postprocessing/Pass.js';
import {random} from './pool-kit.ts';
import {AIR} from './pool-air.ts';
import {SUN} from './pool-plan.ts';
import {COMMON,ENVIRONMENT,HEAVEN,RAISED,SUNLIGHT,type PoolUniforms} from './pool-light.ts';

/**
 * 天光泳池 · the water.
 * One patch of waves, eight metres square, that fits itself on all sides. The sun is bent through it by a
 * real mesh, so the bright net on the floor belongs to the ripples above it; the same waves throw the
 * light at the ceiling, wobble the mirror and shift what lies below.
 */
const f=(x:number,n=5)=>{const s=x.toFixed(n);return s.includes('.')?s:s+'.';},u=(value:unknown):THREE.IUniform=>({value});
const screen='out vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}';
export const WAVES=36;
/** Seen from above the same waves come this much closer together than in the patch; a diver looks through long ones. */
const CLOSER=1.3;
/** Direction (whole waves per patch), slope and speed of every wave: a dozen long ones that roll along the hall and cut every reflection into bars, and many small ones from everywhere. */
function spectrum(){
  const r=random(20),out:number[]=[];const T=AIR.tile,g=9.8;
  for(let i=0;i<WAVES;i++){const swell=i<12,t=swell?(i+.5)/12:(i-11.5)/24,n=swell?7+7.5*t:7*Math.pow(26/7,t)*(.92+.16*r()),a=swell?Math.PI*(.5+(i%3===1?1:0))+(r()-.5)*.62:i*2.39996+r()*.6,x=Math.round(Math.cos(a)*n),z=Math.round(Math.sin(a)*n)||(x?0:1),k=Math.hypot(x,z)*2*Math.PI/T,slope=swell?.0074:.0028*Math.exp(-(((Math.log(k/10))/.7)**2))+.0005;out.push(x,z,slope*(.75+.5*r()),Math.sqrt(g*k*Math.tanh(k*1.4)+7.2e-5*k*k*k)*.80);}
  return out;
}
export function createWater(uniforms:PoolUniforms,phone:boolean){
  const T=AIR.tile,quad=new FullScreenQuad(),wave=spectrum(),half=THREE.HalfFloatType;
  const waves=new THREE.WebGLRenderTarget(256,256,{type:half,depthBuffer:false,wrapS:THREE.RepeatWrapping,wrapT:THREE.RepeatWrapping,generateMipmaps:true,minFilter:THREE.LinearMipmapLinearFilter});
  const net=(n:number)=>new THREE.WebGLRenderTarget(n,n,{type:half,depthBuffer:false,wrapS:THREE.RepeatWrapping,wrapT:THREE.RepeatWrapping,generateMipmaps:true,minFilter:THREE.LinearMipmapLinearFilter});
  const caustic=net(phone?512:1024),bounce=net(phone?256:512);uniforms.uWaves.value=waves.texture;uniforms.uCaustic.value=caustic.texture;uniforms.uBounce.value=bounce.texture;
  const field=new THREE.ShaderMaterial({glslVersion:THREE.GLSL3,uniforms:{uTime:uniforms.uTime,uWave:u(Array.from({length:WAVES},(_,i)=>new THREE.Vector4(wave[i*4],wave[i*4+1],wave[i*4+2],wave[i*4+3]))),uPhase:u(Array.from({length:WAVES},(_,i)=>random(300+i)()*6.283))},vertexShader:screen,depthTest:false,depthWrite:false,blending:THREE.NoBlending,
    fragmentShader:`precision highp float;in vec2 vUv;layout(location=0) out vec4 o;uniform float uTime;uniform vec4 uWave[${WAVES}];uniform float uPhase[${WAVES}];
    void main(){vec3 s=vec3(0.);for(int i=0;i<${WAVES};i++){vec4 w=uWave[i];float k=length(w.xy),a=6.2831853*dot(w.xy,vUv)-w.w*uTime+uPhase[i];float c=cos(a)*w.z;s.x+=sin(a)*w.z*${f(T/6.2831853)}/k;s.yz+=c*w.xy/k;}o=vec4(s,1.);}`});
  // the sun through the waves, and off them
  const n=phone?208:320,grid=new THREE.BufferGeometry();{const p=new Float32Array((n+1)*(n+1)*3),x=new Uint32Array(n*n*6);let k=0;for(let j=0;j<=n;j++)for(let i=0;i<=n;i++){p[k++]=i/n;p[k++]=j/n;p[k++]=0;}k=0;for(let j=0;j<n;j++)for(let i=0;i<n;i++){const a=j*(n+1)+i;x[k++]=a;x[k++]=a+1;x[k++]=a+n+2;x[k++]=a;x[k++]=a+n+2;x[k++]=a+n+1;}grid.setAttribute('position',new THREE.BufferAttribute(p,3));grid.setIndex(new THREE.BufferAttribute(x,1));}
  const bend=(up:boolean)=>new THREE.ShaderMaterial({glslVersion:THREE.GLSL3,uniforms:{uWaves:uniforms.uWaves},side:THREE.DoubleSide,depthTest:false,depthWrite:false,transparent:true,blending:THREE.CustomBlending,blendSrc:THREE.OneFactor,blendDst:THREE.OneFactor,
    vertexShader:`uniform highp sampler2D uWaves;out vec2 vA;const vec3 S=vec3(${SUN.map(x=>f(-x)).join(',')});
    void main(){const float M=${up?'.30':'.12'};vec2 q=mix(vec2(-M),vec2(1.+M),position.xy);${up?`vec2 s=textureLod(uWaves,q,2.).yz*1.25;`:`/* (the swell from three sides, or the net would be all bars) */vec2 c=textureLod(uWaves,vec2(q.x+q.y,q.x-q.y)*2.+.71,1.2).yz,s=textureLod(uWaves,q*3.,1.3).yz*2.6+textureLod(uWaves,q.yx*3.+.37,1.3).zy*2.3+vec2(c.x+c.y,c.x-c.y)*1.7;`}vec3 N=normalize(vec3(-s.x,1.,-s.y));
      ${up?`vec3 r=reflect(S,N),r0=vec3(S.x,-S.y,S.z);float h=3.2;vec2 d=r.xz/r.y*h-r0.xz/r0.y*h;`:`vec3 r=refract(S,N,1./1.333),r0=refract(S,vec3(0.,1.,0.),1./1.333);float h=1.55;vec2 d=r.xz/-r.y*h-r0.xz/-r0.y*h;`}
      vA=q;gl_Position=vec4((q+d/${f(T)})*2.-1.,0.,1.);}`,
    fragmentShader:`precision highp float;in vec2 vA;layout(location=0) out vec4 o;uniform vec2 dummy;void main(){vec2 a=dFdx(vA),b=dFdy(vA);float k=abs(a.x*b.y-a.y*b.x)*${f((up?(phone?256:512):(phone?512:1024))**2,1)};o=vec4(min(k,40.));}`});
  const down=bend(false),off=bend(true),mesh=new THREE.Mesh(grid,down),stage=new THREE.Scene(),flat=new THREE.Camera();mesh.frustumCulled=false;stage.add(mesh);

  // ------------------------------------------------------------ the surface itself
  const vertex='uniform vec3 uEye;out vec3 vP;void main(){vP=position;gl_Position=projectionMatrix*viewMatrix*modelMatrix*vec4(position,1.);}';
  const shared=`${COMMON}in vec3 vP;layout(location=0) out vec4 outColour;uniform sampler2D uWaves;uniform vec2 uView,uClip;uniform mat4 uProject;uniform vec4 uRings[8];
    vec2 place(vec3 q){vec4 a=uProject*vec4(q,1.);return a.xy/a.w*.5+.5;}
    /** Slopes of the surface; w is how much ripple is too small to be seen from here. */
    vec4 ripple(vec2 p,float px){float near=uDive>.5?1.:${f(CLOSER)},a=log2(max(1.,px*near*${f(256/T)}));vec3 s=textureLod(uWaves,p/TILE*near,a).xyz;const mat2 R=mat2(.829,.559,-.559,.829);vec2 q=R*p*2.71+vec2(1.7,3.1);float b=log2(max(1.,px*${f(256/T*2.71)}));vec2 t=textureLod(uWaves,q/TILE+uTime*vec2(.006,.004),b).yz;s.yz+=(transpose(R)*t)*.36;
      float lost=.000030*smoothstep(.6,3.6,a)+.000150*smoothstep(2.6,5.,a)+.000009*smoothstep(.4,3.4,b);
      for(int i=0;i<8;i++){vec4 k=uRings[i];float age=uTime-k.z;if(age<0.||age>4.5||k.w<.001)continue;vec2 d=p-k.xy;float r=length(d)+1e-3,w=r-age*.62;float e=exp(-w*w*26.)*exp(-age*.95)*k.w*smoothstep(0.,.25,r);s.yz+=d/r*cos(w*26.)*e*.12;}
      return vec4(s,lost);}`;
  const surface=new THREE.ShaderMaterial({glslVersion:THREE.GLSL3,uniforms,defines:{BEAMS:phone?7:14},side:THREE.DoubleSide,vertexShader:vertex,fragmentShader:`${shared}uniform sampler2D uUnder,uMirror;uniform float uUnderOn,uMirrorOn;${SUNLIGHT}${ENVIRONMENT}${RAISED}
    /** The surface from below: a round window with the whole room in it, and round about nothing but the floor of the pool once more. */
    vec3 ceilingOfWater(vec3 P,vec3 I,vec3 N,float dist){
      float c=max(dot(I,N),.0),s2=1.7769*(1.-c*c);vec2 at=place(P);float F=1.;vec3 out_=vec3(0.),in_;
      if(s2<1.){float t=sqrt(1.-s2);F=min(1.,.02+.98*pow(1.-t,5.));vec3 T=normalize(1.333*I+(t-1.333*c)*N);T.y=max(T.y,.01);float l;/* (every ripple bends as if all things were six metres off: nobody can tell, and no edge frays) */vec3 Q=raised(P+T*6.,l);vec4 q=uProject*vec4(Q,1.);vec2 g=clamp(q.xy/q.w*.5+.5,vec2(.002),vec2(.998)),e=.75/vec2(textureSize(uUnder,0));out_=(textureLod(uUnder,g+e*vec2(1.,.4),0.).rgb+textureLod(uUnder,g+e*vec2(-.4,1.),0.).rgb+textureLod(uUnder,g-e*vec2(1.,.4),0.).rgb+textureLod(uUnder,g-e*vec2(-.4,1.),0.).rgb)*.25;}
      vec3 R=reflect(I,-N);R.y=min(R.y,-.02);float far=clamp(textureLod(uMirror,clamp(at,vec2(.002),vec2(.998)),1.).a-dist,.1,30.);vec3 T=P+R*far;in_=min(textureLod(uMirror,clamp(place(vec3(T.x,-T.y,T.z)),vec2(.002),vec2(.998)),1.).rgb,vec3(6.));
      float spark=pow(max(dot(refract(I,-N,1.333),SUN),0.),900.)*step(s2,1.);if(spark>.01)out_+=SUNE*9.*spark*sunlight(P+vec3(0.,.003,0.),vec3(0.,1.,0.),.5);
      return mix(out_,in_,F);}
    void main(){
      if(uClip.x!=0.&&uDive<.5||uClip.x>.5)discard;vec3 P=vP,V=uEye-P;float dist=length(V);V/=dist;float px=max(length(dFdx(P.xz)),length(dFdy(P.xz)))*.5;if(uDive>.5)px=max(px,.12);vec4 w=ripple(P.xz,px);{/* no wind gets into the walk of arches */vec2 k=onWalk(P.xz);float Z=-P.z,up=smoothstep(-.15,.35,min(dot(vec2(P.x+2.5,Z-11.97),vec2(-.937,.349)),dot(vec2(P.x+4.2,Z-9.6),vec2(-.8125,.583))))*(1.-smoothstep(18.6,19.4,Z)),calm=1.-max(.78*up,.87*smoothstep(-2.2,.8,k.x)*(1.-smoothstep(2.1,3.2,k.y)));w.yz*=calm;w.w*=calm*calm;}vec3 N=normalize(vec3(-w.y,1.,-w.z));
      if(uDive>.5){vec3 M=normalize(vec3(-w.y*1.25,1.,-w.z*1.25));outColour=vec4(murk(ceilingOfWater(P,-V,M,dist),uEye,P,ign(gl_FragCoord.xy)),dist);return;}
      float nv=max(dot(N,V),.015);
      float F=.02+.98*pow(1.-nv,mix(5.2,3.9,smoothstep(.55,.28,nv)));F=min(F,.72);F*=mix(1.,.62,smoothstep(.27,.42,nv));
      vec2 at=place(P);vec3 below=vec3(.0,.16,.26);
      if(uUnderOn>.5){float deep=textureLod(uUnder,at,0.).a;vec3 S=P+vec3(w.y,0.,w.z)*clamp(deep,0.,6.)*.27;vec2 uv=clamp(place(S),vec2(.0015),vec2(.9985));vec4 t=textureLod(uUnder,uv,0.);if(t.a<=0.)t=textureLod(uUnder,at,0.);below=t.rgb;}
      vec3 R=reflect(-V,N);R.y=abs(R.y);vec3 above;
      if(uMirrorOn>.5){float far=clamp(textureLod(uMirror,at,2.).a,.15,60.),spread=sqrt(w.w)*2.4;const int K=6;vec2 along=normalize(V.xz+1e-5),size=vec2(textureSize(uMirror,0)),ends[2];
        for(int i=0;i<2;i++){vec3 r=reflect(-V,normalize(N+vec3(along.x,0.,along.y)*(float(i)*2.-1.)*spread));r.y=max(abs(r.y),.012);vec3 T=P+r*far;ends[i]=clamp(place(vec3(T.x,-T.y,T.z)),vec2(.002),vec2(.998));}
        /* close by the picture in the water goes soft, further off it is drawn out into streaks */
        float lod=clamp(max(log2(max(1.,length((ends[1]-ends[0])*size)/float(K))),5.*smoothstep(.20,.50,nv)),0.,6.),k=0.;vec3 s=vec3(0.);
        for(int i=0;i<K;i++){float e=(float(i)+.5)/float(K),g=1.-.55*sq(e*2.-1.);s+=min(textureLod(uMirror,mix(ends[0],ends[1],e),lod).rgb,vec3(9.))*g;k+=g;}above=s/k;}
      else above=environment(P,R,.05);
      /* the sun itself, broken into sparks */
      vec3 H=normalize(V+SUN);float a2=.0016+w.w*6.,nh=max(dot(N,H),0.),d=nh*nh*(a2-1.)+1.;float spark=a2/(PI*d*d)*.25*F/max(nv,.1);float lit=spark>.02?sunlight(P+vec3(0.,.002,0.),vec3(0.,1.,0.),.5):0.;
      float open_=smoothstep(5.,12.,dist)*(1.-smoothstep(-2.,0.,onWalk(P.xz).x)*step(onWalk(P.xz).y,2.6));vec3 c=mix(below*mix(vec3(1.),vec3(.62,1.30,1.60),open_),above*mix(vec3(1.),vec3(1.10,1.40,1.30),open_),F);
      {/* the upper basin has some blue of its own */vec2 k=onWalk(P.xz);c+=vec3(.0,.034,.095)*smoothstep(-9.5,-6.,k.x)*(1.-smoothstep(-.5,2.,k.x))*(1.-smoothstep(1.4,2.6,k.y));}
      {/* and by the rail it is quieter than the sunlit wall behind would make it */vec2 d=(P.xz-vec2(-.95,-10.))/vec2(1.2,1.5);c*=1.-vec3(.46,.29,.20)*exp(-dot(d,d));}
      c+=SUNE*PI*min(spark,18.)*lit;outColour=vec4(c,dist);}`});
  // ------------------------------------------------------------ the lagoon outside: sand close by, blue further out
  const lagoon=new THREE.ShaderMaterial({glslVersion:THREE.GLSL3,uniforms,vertexShader:vertex,fragmentShader:`${shared}${HEAVEN}uniform sampler2D uMirror;uniform float uMirrorOn;
    void main(){
      if(uClip.x!=0.||uDive>.5)discard;vec3 P=vP,V=uEye-P;float dist=length(V);V/=dist;float px=max(length(dFdx(P.xz)),length(dFdy(P.xz)))*.5;vec4 w=ripple(P.xz*.62,px*.62);vec2 gust=vec2(vn(P.xz*.021+uTime*.05),vn(P.xz*.017-uTime*.04+7.));w.yz*=2.1+3.2*gust.x;w.w*=7.;vec3 N=normalize(vec3(-w.y,1.,-w.z));float nv=max(dot(N,V),.02);
      float F=.02+.98*pow(1.-nv,5.);F=min(F,.30-.18*smoothstep(20.,300.,dist));vec3 R=reflect(-V,N);R.y=abs(R.y)+.03+.30*smoothstep(20.,200.,dist);R=normalize(R);vec3 above=clearSky(R);
      if(uMirrorOn>.5&&dist<120.){vec4 m=textureLod(uMirror,clamp(place(P)+vec2(-w.y,-w.z)*vec2(.10,.35),vec2(.002),vec2(.998)),0.);above=mix(m.rgb,above,smoothstep(40.,120.,dist));}
      float sand=vn(P.xz*.045+3.)*.6+vn(P.xz*.13+9.)*.4,shore=smoothstep(.62,.20,sand)*.35;float far=smoothstep(10.,210.,length(P.xz-vec2(0.,-24.)));
      vec3 bed=mix(vec3(.045,.92,1.42),vec3(.008,.26,.98),pow(far,.50));bed=mix(bed,vec3(.02,.42,.62),shore*(1.-far));
      float net=pow(1.-abs(vn(P.xz*1.7+w.yz*9.+uTime*.21)-vn(P.xz*1.7-uTime*.19+17.)),9.);bed+=vec3(.12,.20,.18)*net*(1.-smoothstep(4.,42.,dist));
      vec3 H=normalize(V+SUN);float a2=.006+w.w*10.,nh=max(dot(N,H),0.),d=nh*nh*(a2-1.)+1.;float spark=min(a2/(PI*d*d)*.25*F/max(nv,.08),14.);
      vec3 c=mix(bed,above*vec3(.42,.93,1.04),F)+SUNE*2.2*spark;c+=vec3(.55,.62,.62)*smoothstep(.985,1.,vn(P.xz*vec2(.35,1.1)+uTime*.1)*.5+vn(P.xz*vec2(.8,2.3)-uTime*.16)*.5+.18*gust.x)*smoothstep(18.,60.,dist)*(1.-smoothstep(200.,700.,dist));
      c=mix(c,vec3(.014,.24,.84),smoothstep(260.,2200.,dist)*.85);outColour=vec4(c,dist);}`});
  return {
    surface,lagoon,waves,caustic,
    step(renderer:THREE.WebGLRenderer){quad.material=field;renderer.setRenderTarget(waves);quad.render(renderer);const c=new THREE.Color(),a=renderer.getClearAlpha();renderer.getClearColor(c);renderer.setClearColor(0,0);mesh.material=down;renderer.setRenderTarget(caustic);renderer.clear();renderer.render(stage,flat);mesh.material=off;renderer.setRenderTarget(bounce);renderer.clear();renderer.render(stage,flat);renderer.setClearColor(c,a);},
    dispose(){for(const t of [waves,caustic,bounce])t.dispose();for(const m of [field,down,off,surface,lagoon])m.dispose();grid.dispose();quad.dispose();},
  };
}
