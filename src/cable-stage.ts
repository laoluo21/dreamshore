import * as THREE from 'three';
import {FullScreenQuad} from 'three/addons/postprocessing/Pass.js';
import type {GraphicsSettings} from './performance.ts';
import {ENV_GLSL,SKY_GLSL,SLOPE_GLSL,createMaterials,type CableMaterials,type CableUniforms} from './cable-light.ts';
import {SHEET,SURFACES} from './cable-surfaces.ts';
import type {PackedMesh} from './cable-kit.ts';
import {POST,WATER} from './cable-plan.ts';

/** 微光索道 · develops the surfaces, takes one look round for the window panes, then photographs the canyon at dusk with a tired sensor. */
export interface CableImages{albedo:THREE.Texture;height:THREE.Texture;macro:THREE.Texture;signs?:THREE.Texture;sky:THREE.Texture;volumes:(THREE.Data3DTexture|undefined)[]}
const screen='out vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}';
const pass=(uniforms:Record<string,THREE.IUniform>,fragmentShader:string,extra:THREE.ShaderMaterialParameters={})=>new THREE.ShaderMaterial({glslVersion:THREE.GLSL3,uniforms,vertexShader:screen,fragmentShader:'precision highp float;precision highp sampler2DArray;precision highp samplerCube;in vec2 vUv;layout(location=0) out vec4 o;\n'+fragmentShader,depthTest:false,depthWrite:false,blending:THREE.NoBlending,...extra});
const u=(value:unknown):THREE.IUniform=>({value});
const f=(v:number)=>v<0?`(${v.toFixed(5)})`:v.toFixed(5);

export function createCableStage(scene:THREE.Scene,uniforms:CableUniforms,packs:readonly PackedMesh[]){
  const phone=!!scene.userData.appleMobile,half=THREE.HalfFloatType,materials:CableMaterials=createMaterials(uniforms);
  const city=new THREE.Group();city.name='cable-city';city.matrixAutoUpdate=false;
  const meshes:{mesh:THREE.Mesh;pack:PackedMesh}[]=[];
  for(const p of packs){if(/^(car|mv)/.test(p.zone))continue;const b=p.bucket==='trim'?'solid':p.bucket==='leaf'?'cloth':p.bucket,mesh=new THREE.Mesh(p.geometry,(p.stamps?materials.stamped:materials.plain)[b]);mesh.matrixAutoUpdate=false;mesh.renderOrder=b==='sign'?2:b==='pane'?4:b==='cloth'?1:0;mesh.name=`${p.zone}-${p.chunk}-${p.bucket}${p.name?'-'+p.name:''}`;meshes.push({mesh,pack:p});city.add(mesh);}
  const dome=new THREE.Mesh(new THREE.SphereGeometry(1,32,20),materials.sky);dome.frustumCulled=false;dome.renderOrder=3;
  const water=new THREE.Mesh(new THREE.PlaneGeometry(170,260,1,1).rotateX(-Math.PI/2).translate(-70,WATER,-20),materials.water);{const g=water.geometry,n=g.getAttribute('position').count;for(const [k,s] of [['nrm',[0,127,0,0]],['tint',[255,255,255,0]],['mat',[0,0,0,0]]] as const){const a=k==='nrm'?new Int8Array(n*4):new Uint8Array(n*4);for(let i=0;i<n*4;i++)a[i]=s[i%4];g.setAttribute(k,new THREE.BufferAttribute(a,4,true));}}water.matrixAutoUpdate=false;water.name='canal';
  scene.add(city,water,dome);
  const REACH=phone?48:90,at=new THREE.Vector3();
  function layout(camera:THREE.Camera,all=false){at.setFromMatrixPosition(camera.matrixWorld);/* a long lens brings the small things back */const far=REACH*Math.max(1,.65*(camera as THREE.PerspectiveCamera).projectionMatrix.elements[5]);for(const {mesh,pack} of meshes){if(pack.bucket!=='trim')continue;const s=pack.geometry.boundingSphere!;mesh.visible=all||s.center.distanceTo(at)-s.radius<far;}}
  // ------------------------------------------------------------ prints
  const quad=new FullScreenQuad(),targets:THREE.WebGLRenderTarget[]=[];
  const draw=(renderer:THREE.WebGLRenderer,m:THREE.Material,to:THREE.WebGLRenderTarget|null,layer=0)=>{quad.material=m;renderer.setRenderTarget(to,layer);quad.render(renderer);};
  let images:CableImages|undefined,ready=false;const aniso=(r:THREE.WebGLRenderer,n:number)=>Math.min(n,r.capabilities.getMaxAnisotropy());
  function develop(renderer:THREE.WebGLRenderer,im:CableImages){
    const N=phone?256:512,layers=Object.keys(SURFACES).length,step=512/N,[cols,rows]=SHEET;
    const array=(srgb:boolean)=>{const t=new THREE.WebGLArrayRenderTarget(N,N,layers,{depthBuffer:false,generateMipmaps:false,minFilter:THREE.LinearMipmapLinearFilter,magFilter:THREE.LinearFilter});t.texture.wrapS=t.texture.wrapT=THREE.RepeatWrapping;t.texture.colorSpace=srgb?THREE.SRGBColorSpace:THREE.NoColorSpace;t.texture.anisotropy=aniso(renderer,phone?4:8);targets.push(t as unknown as THREE.WebGLRenderTarget);return t;};
    const A=array(true),B=array(false),cell=u(new THREE.Vector2()),relief=u(1);
    const pa=pass({map:u(im.albedo),cell},`uniform sampler2D map;uniform vec2 cell;void main(){ivec2 p=ivec2(gl_FragCoord.xy)*${step},b=ivec2(cell)*512;vec3 c=vec3(0.);for(int j=0;j<${step};j++)for(int i=0;i<${step};i++)c+=texelFetch(map,b+p+ivec2(i,j),0).rgb;o=vec4(c/${(step*step).toFixed(1)},1.);}`);
    const pb=pass({map:u(im.height),cell,relief},`uniform sampler2D map;uniform vec2 cell;uniform float relief;float h(ivec2 q){return texelFetch(map,ivec2(cell)*512+((q%512)+512)%512,0).r;}
      void main(){ivec2 p=ivec2(gl_FragCoord.xy)*${step};int s=${step};float a=h(p+ivec2(-s,-s)),b=h(p+ivec2(0,-s)),c=h(p+ivec2(s,-s)),d=h(p+ivec2(-s,0)),m=h(p),e=h(p+ivec2(s,0)),f=h(p+ivec2(-s,s)),g=h(p+ivec2(0,s)),i=h(p+ivec2(s,s));
      vec2 n=vec2(a+2.*d+f-c-2.*e-i,a+2.*b+c-f-2.*g-i)*.125*relief/${step.toFixed(1)};n/=max(1.,length(n)/1.55);float av=(a+b+c+d+e+f+g+i+4.*m)/12.;o=vec4(n/3.2+.5,av,1.);}`);
    Object.values(SURFACES).forEach(([i,size,rel])=>{(cell.value as THREE.Vector2).set(i%cols,rows-1-Math.floor(i/cols));relief.value=rel/(size/512);const last=i===layers-1;A.texture.generateMipmaps=B.texture.generateMipmaps=last;draw(renderer,pa,A as unknown as THREE.WebGLRenderTarget,i);draw(renderer,pb,B as unknown as THREE.WebGLRenderTarget,i);});
    uniforms.uAlbedo.value=A.texture;uniforms.uSurf.value=B.texture;uniforms.uMacro.value=im.macro;uniforms.uSky.value=im.sky;uniforms.uSigns.value=im.signs??im.macro;if(im.signs)im.signs.anisotropy=aniso(renderer,phone?4:8);
    if(im.volumes.every(Boolean)){uniforms.uVolA.value=im.volumes[0];uniforms.uVolB.value=im.volumes[1];uniforms.uVolC.value=im.volumes[2];uniforms.uVolD.value=im.volumes[3];uniforms.uVolE.value=im.volumes[4];uniforms.uVolumeOn.value=1;}
    pa.dispose();pb.dispose();im.albedo.dispose();im.height.dispose();
  }
  /** One bay of the balustrade, as a stencil: the light of a passing car goes through this. */
  function cutStencil(renderer:THREE.WebGLRenderer){
    const t=new THREE.WebGLRenderTarget(512,256,{depthBuffer:false,generateMipmaps:true,minFilter:THREE.LinearMipmapLinearFilter});t.texture.wrapS=THREE.RepeatWrapping;t.texture.colorSpace=THREE.NoColorSpace;targets.push(t);
    const s=new THREE.Scene(),c=new THREE.Camera(),vertex=(d:boolean)=>`precision highp float;${d?'in vec4 iM0;in vec4 iM1;in vec4 iM2;':''}void main(){vec3 p=position;${d?'p=vec3(dot(iM0,vec4(p,1.)),dot(iM1,vec4(p,1.)),dot(iM2,vec4(p,1.)));':''}gl_Position=vec4((${f(POST.first+POST.pitch*2)}-p.z)/${f(POST.pitch)}*2.-1.,p.y/1.4*2.-1.,0.,1.);}`;
    const m=[false,true].map(d=>new THREE.ShaderMaterial({glslVersion:THREE.GLSL3,side:THREE.DoubleSide,depthTest:false,vertexShader:vertex(d),fragmentShader:'precision highp float;layout(location=0) out vec4 o;void main(){o=vec4(0.,0.,0.,1.);}'}));
    for(const p of packs){if(!p.zone.startsWith('rail')||p.bucket!=='solid'&&p.bucket!=='trim')continue;const mesh=new THREE.Mesh(p.geometry,m[p.stamps?1:0]);mesh.frustumCulled=false;s.add(mesh);}
    const colour=new THREE.Color(),alpha=renderer.getClearAlpha();renderer.getClearColor(colour);renderer.setClearColor(0xffffff,1);renderer.setRenderTarget(t);renderer.clear();renderer.render(s,c);renderer.setClearColor(colour,alpha);m.forEach(q=>q.dispose());uniforms.uCookie.value=t.texture;
  }
  /** What the panes, puddles and rails reflect: the canyon seen once from the middle of the air. */
  function lookRound(renderer:THREE.WebGLRenderer){
    const t=new THREE.WebGLCubeRenderTarget(phone?128:256,{type:half,generateMipmaps:true,minFilter:THREE.LinearMipmapLinearFilter});targets.push(t as unknown as THREE.WebGLRenderTarget);
    const c=new THREE.CubeCamera(.1,700,t);c.position.copy(uniforms.uProbeAt.value as THREE.Vector3);uniforms.uCut.value=1;for(const {mesh} of meshes)mesh.visible=true;dome.position.copy(c.position);dome.updateMatrixWorld();const hidden=scene.children.filter(k=>k!==city&&k!==water&&k!==dome&&k.visible);hidden.forEach(k=>k.visible=false);c.update(renderer,scene);hidden.forEach(k=>k.visible=true);uniforms.uCut.value=0;uniforms.uProbe.value=t.texture;uniforms.uProbeOn.value=1;
  }
  // ------------------------------------------------------------ the camera
  const frame=new THREE.WebGLRenderTarget(1,1,{type:half,samples:phone?0:4,depthTexture:new THREE.DepthTexture(1,1,THREE.UnsignedIntType)}),whole=new THREE.WebGLRenderTarget(1,1,{type:half,depthBuffer:false}),mirror=new THREE.WebGLRenderTarget(1,1,{type:half,depthBuffer:false});
  const chain=Array.from({length:7},()=>new THREE.WebGLRenderTarget(1,1,{type:half,depthBuffer:false})),shade=[0,1].map(()=>new THREE.WebGLRenderTarget(1,1,{depthBuffer:false}));
  const meter=[0,1].map(()=>new THREE.WebGLRenderTarget(1,1,{type:half,depthBuffer:false,minFilter:THREE.NearestFilter,magFilter:THREE.NearestFilter}));let needle=0,metered=false;
  const inverse=u(new THREE.Matrix4()),project=u(new THREE.Matrix4()),view=u(new THREE.Matrix4()),viewBack=u(new THREE.Matrix4()),eye=u(new THREE.Vector3()),texel=u(new THREE.Vector2()),aoTexel=u(new THREE.Vector2()),size=u(new THREE.Vector2(1,1));
  const occlusion=pass({uDepth:u(frame.depthTexture),uInverse:inverse,uProject:project,uTexel:texel,uTaps:u(phone?7:12)},`
    uniform sampler2D uDepth;uniform mat4 uInverse,uProject;uniform vec2 uTexel;uniform float uTaps;
    /* always from the middle of a depth texel: half-size pixels sit exactly on the corners, and rounding there draws stripes on the ground */
    vec3 at(vec2 q){q=(floor(clamp(q,vec2(0.),vec2(.99999))/uTexel)+.5)*uTexel;vec4 p=uInverse*vec4(q*2.-1.,texture(uDepth,q).x*2.-1.,1.);return p.xyz/p.w;}
    void main(){vec2 m=(floor(vUv/uTexel+.25)+.5)*uTexel;vec3 p=at(m);if(p.z<-130.){o=vec4(1.);return;}
      vec3 r=at(m+vec2(uTexel.x,0.))-p,l=p-at(m-vec2(uTexel.x,0.)),t=at(m+vec2(0.,uTexel.y))-p,b=p-at(m-vec2(0.,uTexel.y));/* at the rim of the picture there is only one neighbour */
      vec3 dx=m.x<uTexel.x||m.x<1.-uTexel.x&&abs(r.z)<abs(l.z)?r:l,dy=m.y<uTexel.y||m.y<1.-uTexel.y&&abs(t.z)<abs(b.z)?t:b,n=normalize(cross(dx,dy));
      float R=mix(.45,2.2,smoothstep(3.,45.,-p.z)),k=R*uProject[1][1]*.5/-p.z;k=min(k,.16);float j=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))*6.2831,s=0.;float asp=uProject[0][0]/uProject[1][1];
      for(float i=0.;i<uTaps;i++){float a=i*2.3999632+j,q=(i+.5)/uTaps;vec3 d=at(m+vec2(cos(a)*asp,sin(a))*q*k)-p;float e=length(d);s+=max(0.,dot(n,d)/max(e,1e-4)-.10)*smoothstep(R*1.5,R*.3,e);}
      o=vec4(clamp(1.-s/uTaps*2.7,0.,1.),0.,0.,1.);}`);
  const smooth_=pass({map:u(null),uDepth:u(frame.depthTexture),uInverse:inverse,uTexel:aoTexel,axis:u(new THREE.Vector2())},`
    uniform sampler2D map,uDepth;uniform mat4 uInverse;uniform vec2 uTexel,axis;float z(vec2 q){vec4 p=uInverse*vec4(0.,0.,texture(uDepth,q).x*2.-1.,1.);return p.z/p.w;}
    void main(){float c=z(vUv),s=0.,w=0.;for(float i=-3.;i<=3.;i++){vec2 q=vUv+axis*uTexel*i;float k=exp(-i*i*.16)*exp(-abs(z(q)-c)*(6./max(1.,-c*.25)));s+=texture(map,q).r*k;w+=k;}o=vec4(s/w,0.,0.,1.);}`);
  /** Standing water: follow each ray through the picture; where it leaves it, fall back on the look round. */
  const reflect=pass({uFrame:u(frame.texture),uDepth:u(frame.depthTexture),uInverse:inverse,uProject:project,uView:view,uBack:viewBack,uEye:eye,uTexel:texel,uSteps:u(phone?18:36),uTime:uniforms.uTime,uSky:uniforms.uSky,uProbe:uniforms.uProbe,uProbeOn:uniforms.uProbeOn,uProbeAt:uniforms.uProbeAt,uMacro:uniforms.uMacro},`
    uniform sampler2D uFrame,uDepth,uMacro;uniform samplerCube uProbe;uniform mat4 uInverse,uProject,uView,uBack;uniform vec3 uEye,uProbeAt;uniform vec2 uTexel;uniform float uSteps,uTime,uProbeOn;
    ${SKY_GLSL}${ENV_GLSL}${SLOPE_GLSL}
    const float WATERLINE=${f(WATER+.6)};
    float deep(vec2 q){vec4 p=uInverse*vec4(0.,0.,texture(uDepth,q).x*2.-1.,1.);return p.z/p.w;}
    void main(){vec2 m=(floor(vUv/uTexel)+.5)*uTexel;float a=texture(uFrame,m).a;if(a<1.004){o=vec4(0.);return;}
      vec4 h=uInverse*vec4(m*2.-1.,texture(uDepth,m).x*2.-1.,1.);vec3 p=h.xyz/h.w,w=(uBack*vec4(p,1.)).xyz,v=normalize(uEye-w);bool canal=w.y<WATERLINE;
      vec3 n;if(canal){vec2 g=slope(w.xz,distance(w,uEye)*.012);n=normalize(vec3(-g.x,1.,-g.y));}else{vec2 k=(texture(uMacro,w.xz*.9+uTime*.002).rg-.5)*.022;n=normalize(vec3(k.x,1.,k.y));}
      vec3 r=reflect(-v,n);r.y=abs(r.y)+.002;float F=(canal?.030:.035)+(canal?.97:.965)*pow(1.-max(dot(n,v),0.),5.);if(canal){float scum=smoothstep(.52,.80,texture(uMacro,w.xz*.021+uTime*.0004).r*.7+texture(uMacro,w.xz*.13).g*.35);F*=mix(1.,.45,scum);}bool mop=!canal&&a<1.56;vec3 c=environment(w,r,canal?.05:mop?.10:.03);
      vec3 d=mat3(uView)*r;float far=p.z+d.z*60.>-.06?(-.06-p.z)/d.z:60.;vec4 s0=uProject*vec4(p,1.),s1=uProject*vec4(p+d*far,1.);vec2 q0=s0.xy/s0.w*.5+.5,q1=s1.xy/s1.w*.5+.5;float k0=1./s0.w,k1=1./s1.w;
      vec2 e=q1-q0;float cut=1.;if(e.x>0.)cut=min(cut,(1.-q0.x)/e.x);else if(e.x<0.)cut=min(cut,-q0.x/e.x);if(e.y>0.)cut=min(cut,(1.-q0.y)/e.y);else if(e.y<0.)cut=min(cut,-q0.y/e.y);
      float j=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715)))),last=0.,hit=-1.;
      for(float i=0.;i<uSteps;i++){float t=pow((i+.35+j*.65)/uSteps,1.35)*cut;vec2 q=q0+e*t;float z=-1./mix(k0,k1,t),y=deep(q);if(z<y-.015&&z>y-(.35+.05*-z)){hit=t;break;}last=t;}
      if(hit>0.){float x=last,y=hit;for(int i=0;i<5;i++){float t=(x+y)*.5;if(-1./mix(k0,k1,t)<deep(q0+e*t))y=t;else x=t;}vec2 q=q0+e*y;vec2 g=smoothstep(vec2(0.),vec2(.07),q)*smoothstep(vec2(0.),vec2(.07),1.-q);vec4 s=texture(uFrame,q);if(s.a<1.02||canal)c=mix(c,min(s.rgb,vec3(mop?2.6:12.)),g.x*g.y);}
      o=vec4(c*F,1.);}`);
  const compose=pass({uFrame:u(frame.texture),uAo:u(shade[0].texture),uMirror_:u(mirror.texture),uAoOn:u(1),uMirrorOn:u(1)},`
    uniform sampler2D uFrame,uAo,uMirror_;uniform float uAoOn,uMirrorOn;
    void main(){vec4 c=texture(uFrame,vUv);float ao=mix(1.,texture(uAo,vUv).r,uAoOn),wet=clamp(c.a-1.,0.,1.),share=c.a>1.004?(1.-wet)*.7:clamp(c.a,0.,1.);
      vec3 k=max(c.rgb,vec3(0.))*mix(vec3(1.),pow(vec3(ao),vec3(.94,1.,1.04)),share);if(uMirrorOn>.5&&wet>.002){/* water is a mirror; a mopped floor only remembers what stands on it, drawn out towards you */
        vec4 m=vec4(0.);float px=1./float(textureSize(uMirror_,0).y),r=wet<.56?3.2:.85,s=wet<.56?0.:.8;for(float i=-3.;i<=3.;i++)m+=texture(uMirror_,vUv+vec2(mod(i,2.)*s,i*r)*px)*exp(-i*i*.18);if(m.a>.01)k+=m.rgb/m.a*wet;}o=vec4(k,1.);}`);
  const down=pass({map:u(null),texel:u(new THREE.Vector2()),first:u(0)},`uniform sampler2D map;uniform vec2 texel;uniform float first;
    vec3 t(vec2 q){vec3 c=min(texture(map,vUv+q*texel).rgb,vec3(24.));return first>.5?c/(1.+max(c.r,max(c.g,c.b))*.06):c;}
    void main(){vec3 c=t(vec2(0.))*.25+(t(vec2(1.,1.))+t(vec2(-1.,1.))+t(vec2(1.,-1.))+t(vec2(-1.,-1.)))*.125+(t(vec2(2.,0.))+t(vec2(-2.,0.))+t(vec2(0.,2.))+t(vec2(0.,-2.)))*.0625;o=vec4(c,1.);}`);
  const up=pass({map:u(null),texel:u(new THREE.Vector2()),gain:u(1)},`uniform sampler2D map;uniform vec2 texel;uniform float gain;
    void main(){vec3 c=texture(map,vUv).rgb*4.;c+=(texture(map,vUv+texel*vec2(1.,0.)).rgb+texture(map,vUv-texel*vec2(1.,0.)).rgb+texture(map,vUv+texel*vec2(0.,1.)).rgb+texture(map,vUv-texel*vec2(0.,1.)).rgb)*2.;c+=texture(map,vUv+texel).rgb+texture(map,vUv-texel).rgb+texture(map,vUv+texel*vec2(1.,-1.)).rgb+texture(map,vUv-texel*vec2(1.,-1.)).rgb;o=vec4(c*gain/16.,1.);}`,{transparent:true,blending:THREE.CustomBlending,blendSrc:THREE.OneFactor,blendDst:THREE.OneFactor});
  const measure=pass({map:u(null),old:u(null),rate:u(1)},`uniform sampler2D map,old;uniform float rate;void main(){float s=0.,w=0.;for(int j=0;j<6;j++)for(int i=0;i<8;i++){vec2 q=(vec2(i,j)+.5)/vec2(8.,6.);float k=1.-.6*length(q-.5);s+=log(max(dot(texture(map,q).rgb,vec3(.25,.65,.10)),.002))*k;w+=k;}float l=exp(s/w);float p=texture(old,vec2(.5)).r;o=vec4(rate>.999?l:mix(p,l,l>p?rate*1.5:rate),0.,0.,1.);}`);
  const develop_=pass({uFrame:u(whole.texture),uBloom:u(chain[0].texture),uMeter:u(null),uSize:size,uSoft:u(.12),uGain:u(1),uTime:uniforms.uTime,uExposure:u(1),uFade:u(0),uKey:u(.175),uLocal:u(.28),uPull:u(.55),uScope:uniforms.uScope},`
    uniform float uScope;uniform sampler2D uFrame,uBloom,uMeter;uniform vec2 uSize;uniform float uSoft,uGain,uTime,uExposure,uFade,uKey,uLocal,uPull;
    float grain(vec2 p){vec3 a=fract(vec3(p.xyx)*.1031);a+=dot(a,a.yzx+33.33);return fract((a.x+a.y)*a.z);}
    vec3 film(vec3 x){vec3 a=x*(x*2.35+.045),b=x*(x*2.28+.62)+.150;return clamp(a/b,0.,1.);}
    vec3 look(vec2 q){vec3 k=max(texture(uFrame,q).rgb,vec3(0.));return k/(1.+max(k.r,max(k.g,k.b)));}
    void main(){
      vec2 c=vUv-.5,q=vUv,px=1./uSize;float r2=dot(c,c);vec3 col=look(q);
      vec3 n=look(q+vec2(px.x,0.)),s=look(q-vec2(px.x,0.)),e=look(q+vec2(0.,px.y)),g=look(q-vec2(0.,px.y)),blur=(n+s+e+g)*.25;col+=(col-blur)*(.22-.5*smoothstep(.12,.5,r2));col=clamp(col,vec3(0.),vec3(.985));
      vec2 ca=c*r2*.0014;col.r=clamp(col.r+(look(q+ca).r-look(q).r)*.7,0.,.985);col.b=clamp(col.b+(look(q-ca).b-look(q).b)*.7,0.,.985);col/=max(1.-max(col.r,max(col.g,col.b)),.012);
      vec3 bloom=texture(uBloom,q).rgb*uGain;col=mix(col,bloom*vec3(1.05,1.,.95),uSoft);
      float key=texture(uMeter,vec2(.5)).r,expo=clamp(pow(uKey/max(key,.004),uPull),.55,3.4);
      /* what the eye does and a film cannot: look into the dark corner and at the sky at the same time */
      float around=dot(bloom,vec3(.25,.62,.13)),near=clamp(pow((around+.0025)/max(key,.004),-uLocal),.52,2.1);col*=near*expo*uExposure*(1.-r2*.42);
      /* a cheap sensor at the end of the day: the dark falls away early and loses its colour first; only what was painted red or orange keeps it */
      float bright=max(col.r,max(col.g,col.b)),own=smoothstep(.62,.88,1.-min(col.r,min(col.g,col.b))/max(bright,1e-4))*step(col.b,col.r);
      float k0=dot(col,vec3(.2126,.7152,.0722));col*=k0/(k0+.018);col=film(col);float l=dot(col,vec3(.2126,.7152,.0722));col=mix(vec3(l),col,mix(.52,1.08,max(smoothstep(.0,.16,l),.70*own)))*vec3(.955,1.,1.07);
      col+=vec3(.0021,.0018,.0022)*(1.-l)*(1.-l);col*=1.-uFade;
      if(uScope>0.){/* through a brass tube: a round picture, a little darker towards its rim */float d=length(c*uSize/min(uSize.x,uSize.y));col*=mix(1.,smoothstep(.480,.462,d)*(1.-.45*smoothstep(.24,.48,d)),uScope);}
      col=mix(12.92*col,1.055*pow(max(col,vec3(0.)),vec3(1./2.4))-.055,step(.0031308,col));
      float w=grain(floor(gl_FragCoord.xy)+fract(uTime*7.31)*vec2(311.,197.))-.5;col+=w*(.020-.010*l);o=vec4(col,1.);
    }`);
  const last=new THREE.Vector2(),buffer=new THREE.Vector2();let clock=performance.now();
  const api={
    materials,city,layout,dome,water,exposure:develop_.uniforms.uExposure,fade:develop_.uniforms.uFade,key:develop_.uniforms.uKey,local:develop_.uniforms.uLocal,pull:develop_.uniforms.uPull,
    setImages(im:CableImages){images=im;},
    get prepared(){return ready;},
    prepare(renderer:THREE.WebGLRenderer){if(ready||!images)return ready;const auto=renderer.autoClear,previous=renderer.getRenderTarget();renderer.autoClear=true;try{develop(renderer,images);cutStencil(renderer);lookRound(renderer);ready=true;images=undefined;}finally{renderer.autoClear=auto;renderer.setRenderTarget(previous);}return ready;},
    remeter(){metered=false;},
    render(renderer:THREE.WebGLRenderer,camera:THREE.PerspectiveCamera,graphics:GraphicsSettings){
      const previous=renderer.getRenderTarget(),auto=renderer.autoClear;renderer.autoClear=true;
      if(!api.prepare(renderer)){renderer.setRenderTarget(previous);renderer.clear();renderer.autoClear=auto;return;}
      renderer.getDrawingBufferSize(buffer);
      if(!last.equals(buffer)){last.copy(buffer);frame.setSize(buffer.x,buffer.y);whole.setSize(buffer.x,buffer.y);(size.value as THREE.Vector2).copy(buffer);const w=Math.max(1,Math.round(buffer.x*.5)),h=Math.max(1,Math.round(buffer.y*.5));for(const t of [...shade,mirror])t.setSize(w,h);(aoTexel.value as THREE.Vector2).set(1/w,1/h);(texel.value as THREE.Vector2).set(1/buffer.x,1/buffer.y);}
      const now=performance.now(),dt=Math.min(.25,(now-clock)/1000);clock=now;
      try{
        camera.updateMatrixWorld();dome.position.copy(camera.position);dome.updateMatrixWorld();layout(camera);uniforms.uMirror.value=1;
        renderer.setRenderTarget(frame);renderer.render(scene,camera);uniforms.uMirror.value=0;
        (inverse.value as THREE.Matrix4).copy(camera.projectionMatrixInverse);(project.value as THREE.Matrix4).copy(camera.projectionMatrix);(view.value as THREE.Matrix4).copy(camera.matrixWorldInverse);(viewBack.value as THREE.Matrix4).copy(camera.matrixWorld);(eye.value as THREE.Vector3).setFromMatrixPosition(camera.matrixWorld);
        const ao=graphics.shadows!=='off';compose.uniforms.uAoOn.value=ao?1:0;
        if(ao){draw(renderer,occlusion,shade[1]);smooth_.uniforms.map.value=shade[1].texture;(smooth_.uniforms.axis.value as THREE.Vector2).set(1,0);draw(renderer,smooth_,shade[0]);smooth_.uniforms.map.value=shade[0].texture;(smooth_.uniforms.axis.value as THREE.Vector2).set(0,1);draw(renderer,smooth_,shade[1]);compose.uniforms.uAo.value=shade[1].texture;}
        draw(renderer,reflect,mirror);draw(renderer,compose,whole);
        const levels=graphics.bloom==='full'?7:6;let from:THREE.Texture=whole.texture,fw=buffer.x,fh=buffer.y,w=Math.round(buffer.x/2),h=Math.round(buffer.y/2);if(graphics.bloom!=='full'){w=Math.round(w/2);h=Math.round(h/2);}
        for(let i=0;i<levels;i++){chain[i].setSize(Math.max(1,w),Math.max(1,h));down.uniforms.map.value=from;(down.uniforms.texel.value as THREE.Vector2).set(1/fw,1/fh);down.uniforms.first.value=i===0?1:0;draw(renderer,down,chain[i]);from=chain[i].texture;fw=chain[i].width;fh=chain[i].height;w=Math.round(w/2);h=Math.round(h/2);}
        measure.uniforms.map.value=chain[levels-2].texture;measure.uniforms.old.value=meter[needle].texture;measure.uniforms.rate.value=metered?1-Math.exp(-dt*1.1):1;metered=true;needle^=1;draw(renderer,measure,meter[needle]);develop_.uniforms.uMeter.value=meter[needle].texture;
        renderer.autoClear=false;for(let i=levels-1;i>0;i--){up.uniforms.map.value=chain[i].texture;(up.uniforms.texel.value as THREE.Vector2).set(1/chain[i].width,1/chain[i].height);draw(renderer,up,chain[i-1]);}renderer.autoClear=true;
        develop_.uniforms.uGain.value=1/levels;develop_.uniforms.uSoft.value=graphics.bloom==='off'?.0:graphics.bloom==='full'?.13:.10;draw(renderer,develop_,previous);
      }finally{renderer.autoClear=auto;renderer.setRenderTarget(previous);}
    },
    dispose(){for(const t of [frame,whole,mirror,...chain,...shade,...meter,...targets])t.dispose();for(const m of [occlusion,smooth_,reflect,compose,down,up,measure,develop_])m.dispose();materials.dispose();for(const p of packs)p.geometry.dispose();dome.geometry.dispose();water.geometry.dispose();quad.dispose();for(const k of ['uVolA','uVolB','uVolC','uVolD','uVolE','uSigns','uMacro','uSky','uCarVol'])(uniforms[k].value as THREE.Texture|null)?.dispose();if(images){for(const t of [images.albedo,images.height,images.macro,images.signs,images.sky,...images.volumes])t?.dispose();}},
  };
  return api;
}
export type CableStage=ReturnType<typeof createCableStage>;
