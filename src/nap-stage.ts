import * as THREE from 'three';
import {FullScreenQuad} from 'three/addons/postprocessing/Pass.js';
import type {GraphicsSettings} from './performance.ts';
import {CORE,WIDE,FACADE_H,createDropMaterials,createMaterials,createPeopleDrop,type NapMaterials,type NapUniforms} from './nap-light.ts';
import {SURFACES} from './nap-surfaces.ts';
import {CHUNK,type PackedMesh} from './nap-kit.ts';
import {HALF,PERIOD} from './nap-plan.ts';

/** 午安镇 · loads the prints, lays down the shadows, then photographs the street the way a 2002 compact camera would. */
export interface NapImages{albedo:THREE.Texture;height:THREE.Texture;macro:THREE.Texture;signs:THREE.Texture;foliage:THREE.Texture;sky:THREE.Texture;volume?:THREE.Data3DTexture}
const screen='out vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}';
const pass=(uniforms:Record<string,THREE.IUniform>,fragmentShader:string,extra:THREE.ShaderMaterialParameters={})=>new THREE.ShaderMaterial({glslVersion:THREE.GLSL3,uniforms,vertexShader:screen,fragmentShader:'precision highp float;precision highp sampler2DArray;in vec2 vUv;layout(location=0) out vec4 o;\n'+fragmentShader,depthTest:false,depthWrite:false,blending:THREE.NoBlending,...extra});
const u=(value:unknown):THREE.IUniform=>({value});

export function createNapStage(scene:THREE.Scene,uniforms:NapUniforms,packs:readonly PackedMesh[]){
  const phone=!!scene.userData.appleMobile,half=THREE.HalfFloatType,materials:NapMaterials=createMaterials(uniforms,phone);
  uniforms.uTaps.value=phone?8:13;
  // ------------------------------------------------------------ the street, repeated for as far as the haze lets anyone see
  const street=new THREE.Group();street.name='nap-street';street.matrixAutoUpdate=false;
  interface Copy{mesh:THREE.Mesh;centre:number;k:number;bucket:PackedMesh['bucket']}
  const copies:Copy[]=[],REACH=phone?1:2;
  const material=(b:PackedMesh['bucket'])=>b==='solid'||b==='trim'?materials.solid:b==='far'?materials.leaf:materials[b];
  for(const p of packs){if(p.zone.startsWith('dyn'))continue;for(let k=-REACH;k<=REACH;k++){const mesh=new THREE.Mesh(p.geometry,material(p.bucket));mesh.position.x=k*PERIOD;mesh.matrixAutoUpdate=false;mesh.updateMatrix();mesh.updateMatrixWorld();
    mesh.renderOrder=p.bucket==='sign'?2:p.bucket==='pane'?4:p.bucket==='leaf'||p.bucket==='far'?1:p.bucket==='cloth'?1:0;mesh.name=`${p.zone}-${p.chunk}-${p.bucket}`;copies.push({mesh,centre:-HALF+(p.chunk+.5)*CHUNK+k*PERIOD,k,bucket:p.bucket});street.add(mesh);}}
  const dome=new THREE.Mesh(new THREE.SphereGeometry(1,24,16),materials.sky);dome.frustumCulled=false;dome.renderOrder=3;scene.add(street,dome);
  const range:Record<PackedMesh['bucket'],[number,number]>={solid:[0,560],sign:[0,560],glass:[0,560],trim:[0,phone?46:82],pane:[0,70],cloth:[0,phone?70:130],leaf:[0,phone?40:66],far:[phone?40:66,560]};
  function layout(x:number,all=false){for(const c of copies){const d=Math.max(0,Math.abs(c.centre-x)-CHUNK/2),r=range[c.bucket];c.mesh.visible=all?Math.abs(c.k)<=1&&c.bucket!=='far':d>=r[0]&&d<r[1]||c.bucket==='leaf'&&d<r[1];}}
  // ------------------------------------------------------------ prints
  const quad=new FullScreenQuad(),targets:THREE.WebGLRenderTarget[]=[];
  const draw=(renderer:THREE.WebGLRenderer,m:THREE.Material,to:THREE.WebGLRenderTarget|null,layer=0)=>{quad.material=m;renderer.setRenderTarget(to,layer);quad.render(renderer);};
  let images:NapImages|undefined,ready=false;const aniso=(r:THREE.WebGLRenderer,n:number)=>Math.min(n,r.capabilities.getMaxAnisotropy());
  function develop(renderer:THREE.WebGLRenderer,im:NapImages){
    const N=phone?256:512,layers=Object.keys(SURFACES).length,step=512/N;
    const array=(srgb:boolean)=>{const t=new THREE.WebGLArrayRenderTarget(N,N,layers,{depthBuffer:false,generateMipmaps:false,minFilter:THREE.LinearMipmapLinearFilter,magFilter:THREE.LinearFilter});t.texture.wrapS=t.texture.wrapT=THREE.RepeatWrapping;t.texture.colorSpace=srgb?THREE.SRGBColorSpace:THREE.NoColorSpace;t.texture.anisotropy=aniso(renderer,phone?4:8);targets.push(t as unknown as THREE.WebGLRenderTarget);return t;};
    const A=array(true),B=array(false),cell=u(new THREE.Vector2()),relief=u(1);
    const pa=pass({map:u(im.albedo),cell},`uniform sampler2D map;uniform vec2 cell;void main(){ivec2 p=ivec2(gl_FragCoord.xy)*${step},b=ivec2(cell)*512;vec3 c=vec3(0.);for(int j=0;j<${step};j++)for(int i=0;i<${step};i++)c+=texelFetch(map,b+p+ivec2(i,j),0).rgb;o=vec4(c/${(step*step).toFixed(1)},1.);}`);
    const pb=pass({map:u(im.height),cell,relief},`uniform sampler2D map;uniform vec2 cell;uniform float relief;float h(ivec2 q){return texelFetch(map,ivec2(cell)*512+((q%512)+512)%512,0).r;}
      void main(){ivec2 p=ivec2(gl_FragCoord.xy)*${step};int s=${step};float a=h(p+ivec2(-s,-s)),b=h(p+ivec2(0,-s)),c=h(p+ivec2(s,-s)),d=h(p+ivec2(-s,0)),m=h(p),e=h(p+ivec2(s,0)),f=h(p+ivec2(-s,s)),g=h(p+ivec2(0,s)),i=h(p+ivec2(s,s));
      vec2 n=vec2(a+2.*d+f-c-2.*e-i,a+2.*b+c-f-2.*g-i)*.125*relief/${step.toFixed(1)};n/=max(1.,length(n)/1.55);float av=(a+b+c+d+e+f+g+i+4.*m)/12.;o=vec4(n/3.2+.5,av,1.);}`);
    Object.values(SURFACES).forEach(([i,size,rel])=>{(cell.value as THREE.Vector2).set(i%6,3-Math.floor(i/6));relief.value=rel/(size/512)*1.;const last=i===layers-1;A.texture.generateMipmaps=B.texture.generateMipmaps=last;draw(renderer,pa,A as unknown as THREE.WebGLRenderTarget,i);draw(renderer,pb,B as unknown as THREE.WebGLRenderTarget,i);});
    const fw=phone?1024:2048,F=new THREE.WebGLRenderTarget(fw,fw/2,{depthBuffer:false,generateMipmaps:true,minFilter:THREE.LinearMipmapLinearFilter});F.texture.colorSpace=THREE.NoColorSpace;F.texture.anisotropy=aniso(renderer,4);targets.push(F);
    const pf=pass({map:u(im.foliage)},'uniform sampler2D map;void main(){o=vec4(texture(map,vec2(vUv.x,.5+vUv.y*.5)).rgb,texture(map,vec2(vUv.x,vUv.y*.5)).r);}');draw(renderer,pf,F);
    const sw=phone?3072:6144,S=new THREE.WebGLRenderTarget(sw,sw/6,{depthBuffer:false,generateMipmaps:true,minFilter:THREE.LinearMipmapLinearFilter});S.texture.wrapS=THREE.RepeatWrapping;targets.push(S);
    const ps=pass({map:u(im.sky)},'uniform sampler2D map;void main(){float y=clamp(vUv.y,.0006,.9994);o=vec4(texture(map,vec2(vUv.x,(2.+y)/3.)).r,texture(map,vec2(vUv.x,(1.+y)/3.)).r,texture(map,vec2(vUv.x,y/3.)).r,1.);}');draw(renderer,ps,S);
    uniforms.uAlbedo.value=A.texture;uniforms.uSurf.value=B.texture;uniforms.uFoliage.value=F.texture;uniforms.uSky.value=S.texture;uniforms.uSigns.value=im.signs;uniforms.uMacro.value=im.macro;im.signs.anisotropy=aniso(renderer,phone?4:8);
    if(im.volume){uniforms.uVolume.value=im.volume;uniforms.uVolumeOn.value=1;}
    for(const m of [pa,pb,pf,ps])m.dispose();for(const t of [im.albedo,im.height,im.foliage,im.sky])t.dispose();
  }
  // ------------------------------------------------------------ shadows that only have to be drawn once
  function layShadows(renderer:THREE.WebGLRenderer){
    const s=new THREE.Scene(),camera=new THREE.Camera(),colour=new THREE.Color(),alpha=renderer.getClearAlpha();renderer.getClearColor(colour);renderer.setClearColor(0x000000,0);
    const add=(range:{z0:number;z1:number},w:number,h:number)=>{
      const m=createDropMaterials(uniforms,range),depth=new THREE.DepthTexture(w,h,THREE.UnsignedShortType);depth.compareFunction=THREE.LessEqualCompare;depth.minFilter=depth.magFilter=THREE.LinearFilter;depth.wrapS=THREE.RepeatWrapping;
      const t=new THREE.WebGLRenderTarget(w,h,{format:THREE.RGFormat,depthTexture:depth,generateMipmaps:false,minFilter:THREE.LinearFilter});t.texture.wrapS=THREE.RepeatWrapping;targets.push(t);
      s.clear();for(const p of packs){if(p.bucket==='glass'||p.bucket==='pane'||p.bucket==='far'||p.zone.startsWith('dyn'))continue;const list=p.bucket==='sign'?[m.sign]:p.bucket==='leaf'?[m.leaf]:p.bucket==='cloth'?[m.cloth,m.leaf]:[m.solid];
        for(let k=-1;k<=1;k++){const c=-HALF+(p.chunk+.5)*CHUNK+k*PERIOD;if(Math.abs(c)>HALF+44)continue;for(const mat of list){const mesh=new THREE.Mesh(p.geometry,mat);mesh.position.x=k*PERIOD;mesh.frustumCulled=false;mesh.renderOrder=mat===m.leaf?2:1;s.add(mesh);}}}
      renderer.setRenderTarget(t);renderer.clear();renderer.render(s,camera);m.dispose();return {t,depth};
    };
    const max=renderer.capabilities.maxTextureSize,w=phone?4096:Math.min(8192,max),h=Math.round(w*(CORE.z1-CORE.z0)/PERIOD/4)*4,ww=phone?2048:4096,wh=Math.round(ww*(WIDE.z1-WIDE.z0)/PERIOD/4)*4;
    uniforms.uSigns.value??=new THREE.Texture();const a=add(CORE,w,h),b=add(WIDE,ww,wh);s.clear();
    uniforms.uShadow.value=a.depth;uniforms.uCover.value=a.t.texture;uniforms.uShadowW.value=b.depth;uniforms.uCoverW.value=b.t.texture;(uniforms.uTexel.value as THREE.Vector2).set(1/w,1/h);renderer.setClearColor(colour,alpha);
  }
  // ------------------------------------------------------------ both sides of the street, flattened, for every window to look at
  function photographFacades(renderer:THREE.WebGLRenderer){
    const w=phone?2048:4096,h=phone?256:512,keep={env:uniforms.uEnv.value,fog:uniforms.uFog.value,mir:uniforms.uMirage.value},hidden:THREE.Object3D[]=[];
    scene.traverse(o=>{if(o!==scene&&o!==street&&o.parent===scene&&o.visible){hidden.push(o);o.visible=false;}});const back=scene.background,colour=new THREE.Color(),alpha=renderer.getClearAlpha();renderer.getClearColor(colour);scene.background=null;renderer.setClearColor(0,0);
    uniforms.uEnv.value=0;uniforms.uFog.value=0;uniforms.uMirage.value=0;uniforms.uCut.value=1;layout(0,true);
    const shoot=(north:boolean)=>{const c=new THREE.OrthographicCamera(-HALF,HALF,FACADE_H,0,.1,46);c.position.set(0,0,north?-13.2:-11.8);c.rotation.y=north?0:Math.PI;c.updateMatrixWorld();const t=new THREE.WebGLRenderTarget(w,h,{type:half,generateMipmaps:true,minFilter:THREE.LinearMipmapLinearFilter});t.texture.wrapS=THREE.RepeatWrapping;targets.push(t);renderer.setRenderTarget(t);renderer.clear();renderer.render(scene,c);return t.texture;};
    const n=shoot(true),s=shoot(false);uniforms.uFaceN.value=n;uniforms.uFaceS.value=s;uniforms.uEnv.value=keep.env;uniforms.uFog.value=keep.fog;uniforms.uMirage.value=keep.mir;uniforms.uCut.value=0;hidden.forEach(o=>o.visible=true);scene.background=back;renderer.setClearColor(colour,alpha);
  }
  // ------------------------------------------------------------ the camera
  const frame=new THREE.WebGLRenderTarget(1,1,{type:half,samples:phone?0:4,depthTexture:new THREE.DepthTexture(1,1,THREE.UnsignedIntType)});
  const chain=Array.from({length:7},()=>new THREE.WebGLRenderTarget(1,1,{type:half,depthBuffer:false})),shade=[0,1].map(()=>new THREE.WebGLRenderTarget(1,1,{depthBuffer:false}));
  const meter=[0,1].map(()=>new THREE.WebGLRenderTarget(1,1,{type:half,depthBuffer:false,minFilter:THREE.NearestFilter,magFilter:THREE.NearestFilter}));let needle=0,metered=false;
  const inverse=u(new THREE.Matrix4()),project=u(new THREE.Matrix4()),texel=u(new THREE.Vector2()),aoTexel=u(new THREE.Vector2()),size=u(new THREE.Vector2(1,1));
  const occlusion=pass({uDepth:u(frame.depthTexture),uInverse:inverse,uProject:project,uTexel:texel,uTaps:u(phone?7:12)},`
    uniform sampler2D uDepth;uniform mat4 uInverse,uProject;uniform vec2 uTexel;uniform float uTaps;
    /* always from the middle of a depth texel: half-size pixels sit exactly on the corners, and rounding there draws stripes on the ground */
    vec3 at(vec2 q){q=(floor(clamp(q,vec2(0.),vec2(.99999))/uTexel)+.5)*uTexel;vec4 p=uInverse*vec4(q*2.-1.,texture(uDepth,q).x*2.-1.,1.);return p.xyz/p.w;}
    void main(){vec2 m=(floor(vUv/uTexel+.25)+.5)*uTexel;vec3 p=at(m);if(p.z<-90.){o=vec4(1.);return;}
      vec3 r=at(m+vec2(uTexel.x,0.))-p,l=p-at(m-vec2(uTexel.x,0.)),t=at(m+vec2(0.,uTexel.y))-p,b=p-at(m-vec2(0.,uTexel.y));/* at the rim of the picture there is only one neighbour */
      vec3 dx=m.x<uTexel.x||m.x<1.-uTexel.x&&abs(r.z)<abs(l.z)?r:l,dy=m.y<uTexel.y||m.y<1.-uTexel.y&&abs(t.z)<abs(b.z)?t:b,n=normalize(cross(dx,dy));
      float R=mix(.42,1.1,smoothstep(3.,30.,-p.z)),k=R*uProject[1][1]*.5/-p.z;k=min(k,.16);float j=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))*6.2831,s=0.;float asp=uProject[0][0]/uProject[1][1];
      for(float i=0.;i<uTaps;i++){float a=i*2.3999632+j,q=(i+.5)/uTaps;vec3 d=at(m+vec2(cos(a)*asp,sin(a))*q*k)-p;float e=length(d);s+=max(0.,dot(n,d)/max(e,1e-4)-.10)*smoothstep(R*1.5,R*.3,e);}
      o=vec4(clamp(1.-s/uTaps*2.5,0.,1.),0.,0.,1.);}`);
  const smooth_=pass({map:u(null),uDepth:u(frame.depthTexture),uInverse:inverse,uTexel:aoTexel,axis:u(new THREE.Vector2())},`
    uniform sampler2D map,uDepth;uniform mat4 uInverse;uniform vec2 uTexel,axis;float z(vec2 q){vec4 p=uInverse*vec4(0.,0.,texture(uDepth,q).x*2.-1.,1.);return p.z/p.w;}
    void main(){float c=z(vUv),s=0.,w=0.;for(float i=-3.;i<=3.;i++){vec2 q=vUv+axis*uTexel*i;float k=exp(-i*i*.16)*exp(-abs(z(q)-c)*(6./max(1.,-c*.25)));s+=texture(map,q).r*k;w+=k;}o=vec4(s/w,0.,0.,1.);}`);
  const down=pass({map:u(null),texel:u(new THREE.Vector2()),first:u(0)},`uniform sampler2D map;uniform vec2 texel;uniform float first;
    vec3 t(vec2 q){vec3 c=min(texture(map,vUv+q*texel).rgb,vec3(24.));return first>.5?c/(1.+max(c.r,max(c.g,c.b))*.06):c;}
    void main(){vec3 c=t(vec2(0.))*.25+(t(vec2(1.,1.))+t(vec2(-1.,1.))+t(vec2(1.,-1.))+t(vec2(-1.,-1.)))*.125+(t(vec2(2.,0.))+t(vec2(-2.,0.))+t(vec2(0.,2.))+t(vec2(0.,-2.)))*.0625;o=vec4(c,1.);}`);
  const up=pass({map:u(null),texel:u(new THREE.Vector2()),gain:u(1)},`uniform sampler2D map;uniform vec2 texel;uniform float gain;
    void main(){vec3 c=texture(map,vUv).rgb*4.;c+=(texture(map,vUv+texel*vec2(1.,0.)).rgb+texture(map,vUv-texel*vec2(1.,0.)).rgb+texture(map,vUv+texel*vec2(0.,1.)).rgb+texture(map,vUv-texel*vec2(0.,1.)).rgb)*2.;c+=texture(map,vUv+texel).rgb+texture(map,vUv-texel).rgb+texture(map,vUv+texel*vec2(1.,-1.)).rgb+texture(map,vUv-texel*vec2(1.,-1.)).rgb;o=vec4(c*gain/16.,1.);}`,{transparent:true,blending:THREE.CustomBlending,blendSrc:THREE.OneFactor,blendDst:THREE.OneFactor});
  const measure=pass({map:u(null),old:u(null),rate:u(1)},`uniform sampler2D map,old;uniform float rate;void main(){float s=0.,w=0.;for(int j=0;j<6;j++)for(int i=0;i<8;i++){vec2 q=(vec2(i,j)+.5)/vec2(8.,6.);float k=1.-.6*length(q-.5);s+=log(max(dot(texture(map,q).rgb,vec3(.25,.65,.10)),.002))*k;w+=k;}float l=exp(s/w);float p=texture(old,vec2(.5)).r;o=vec4(rate>.999?l:mix(p,l,l>p?rate*1.5:rate),0.,0.,1.);}`);
  const develop_=pass({uFrame:u(frame.texture),uDepth:u(frame.depthTexture),uBloom:u(chain[0].texture),uAo:u(shade[0].texture),uMeter:u(null),uInverse:inverse,uSize:size,uSoft:u(.12),uGain:u(1),uAoOn:u(1),uTime:uniforms.uTime,uStars:uniforms.uStars,uExposure:u(1),uHeat:u(1),uFade:u(0),uLid:u(new THREE.Color(1,.985,.95)),uTone:u(new THREE.Vector4(1,1,1,1))},`
    uniform sampler2D uFrame,uDepth,uBloom,uAo,uMeter;uniform mat4 uInverse;uniform vec2 uSize;uniform float uSoft,uGain,uAoOn,uTime,uStars,uExposure,uHeat,uFade;uniform vec3 uLid;uniform vec4 uTone;
    float grain(vec2 p){vec3 a=fract(vec3(p.xyx)*.1031);a+=dot(a,a.yzx+33.33);return fract((a.x+a.y)*a.z);}
    float range(vec2 q){vec4 p=uInverse*vec4(q*2.-1.,texture(uDepth,q).x*2.-1.,1.);return -p.z/p.w;}
    vec3 film(vec3 x){vec3 a=x*(x*2.50+.030),b=x*(x*2.38+.60)+.145;return clamp(a/b,0.,1.);}
    vec3 look(vec2 q){vec4 c=texture(uFrame,q);float ao=mix(1.,texture(uAo,q).r,uAoOn);vec3 k=max(c.rgb,vec3(0.))*mix(vec3(1.),pow(vec3(ao),vec3(.92,1.,1.06)),clamp(c.a,0.,1.));return k/(1.+max(k.r,max(k.g,k.b)));}
    void main(){
      vec2 c=vUv-.5;float r2=dot(c,c);vec2 q=vUv;
      /* air over hot asphalt */
      float d=range(vUv),hot=smoothstep(16.,120.,d)*step(d,900.)*uHeat;if(hot>.001){float y=vUv.y*uSize.y/uSize.x;vec2 w=vec2(sin(y*210.-uTime*5.1+sin(vUv.x*37.+uTime)*1.7),sin(y*167.-uTime*6.3+vUv.x*51.));q+=w*vec2(.00042,.00030)*hot;}
      vec2 px=1./uSize;vec3 col=look(q);
      /* a small sensor: soft corners, colour at half the resolution, one step of sharpening */
      vec3 n=look(q+vec2(px.x,0.)),s=look(q-vec2(px.x,0.)),e=look(q+vec2(0.,px.y)),f=look(q-vec2(0.,px.y));vec3 blur=(n+s+e+f)*.25;col+=(col-blur)*(.26-.62*smoothstep(.12,.5,r2));col=clamp(col,vec3(0.),vec3(.985));
      vec2 ca=c*r2*.0050;col.r=clamp(col.r+(look(q+ca).r-look(q).r)*.7,0.,.985);col.b=clamp(col.b+(look(q-ca).b-look(q).b)*.7,0.,.985);col/=max(1.-max(col.r,max(col.g,col.b)),.012);
      vec3 bloom=texture(uBloom,q).rgb*uGain;col=mix(col,bloom*vec3(1.05,1.,.94),uSoft);
      float key=texture(uMeter,vec2(.5)).r;float expo=clamp(pow(.46/max(key,.02),.54),.52,2.5);col*=expo*uExposure*(1.-r2*.50);
      col=film(col*1.02);float l=dot(col,vec3(.2126,.7152,.0722));
      col=mix(vec3(l),col,1.13-.10*uStars);
      col+=vec3(.004,.014,.019)*(1.-l)*(1.-l);col=mix(col,col*vec3(1.018,1.004,.955),smoothstep(.40,.95,l));col=mix(col,col*vec3(.985,1.,1.012),smoothstep(.5,.1,l));
      col=mix(vec3(dot(col,vec3(.2126,.7152,.0722))),col,uTone.a)*uTone.rgb;
      /* eyes closing: the lids meet a little below the middle, and the sun comes through them with leaves going over it */
      if(uFade>.001){float h=abs(vUv.y-.44)*2.+r2*.45,e=(1.-uFade)*1.5,m=max(smoothstep(e-.45,e+.05,h),smoothstep(.80,1.,uFade));vec2 g=vUv-vec2(.57,.74);g.x*=uSize.x/uSize.y;
        float a=sin(vUv.x*5.1+uTime*.31+sin(vUv.y*4.3-uTime*.23)*1.4)*sin(vUv.y*4.7-uTime*.27+sin(vUv.x*3.1+uTime*.19)*1.7),b=sin(vUv.x*9.7-uTime*.53+a)*sin(vUv.y*8.9+uTime*.41+a*2.);
        col=mix(col,uLid*(.50+1.05*exp(-dot(g,g)*1.9))*(.80+.17*a+.08*b),m);}
      col=mix(12.92*col,1.055*pow(max(col,vec3(0.)),vec3(1./2.4))-.055,step(.0031308,col));
      float g=grain(floor(gl_FragCoord.xy)+fract(uTime*7.31)*vec2(311.,197.))-.5;col+=g*(.026-.014*l);o=vec4(col,1.);
    }`);
  const last=new THREE.Vector2(),buffer=new THREE.Vector2(),theatre=new THREE.Scene(),flat=new THREE.Camera(),peopleDrop=createPeopleDrop(uniforms);let clock=performance.now(),cast:THREE.WebGLRenderTarget|undefined;
  const api={
    materials,street,layout,dome,exposure:develop_.uniforms.uExposure,heat:develop_.uniforms.uHeat,fade:develop_.uniforms.uFade,lid:develop_.uniforms.uLid.value as THREE.Color,tone:develop_.uniforms.uTone.value as THREE.Vector4,
    setImages(im:NapImages){images=im;},
    get prepared(){return ready;},
    prepare(renderer:THREE.WebGLRenderer){if(ready||!images)return ready;const auto=renderer.autoClear,previous=renderer.getRenderTarget();renderer.autoClear=true;try{develop(renderer,images);layShadows(renderer);photographFacades(renderer);ready=true;images=undefined;}finally{renderer.autoClear=auto;renderer.setRenderTarget(previous);}return ready;},
    /** Shadows of whoever the baked map knows nothing about: sleepers in a photograph, passers-by on the third lap. Metres, centred on (x,z); long: how much longer than two o'clock allows. */
    cast(renderer:THREE.WebGLRenderer,who:THREE.Object3D|undefined,x=0,z=0,w=56,d=42,strength=1,long=1){
      uniforms.uWalkOn.value=who?strength:0;uniforms.uLong.value=long;if(!who)return;
      const width=phone?1024:2048;if(!cast)targets.push(cast=new THREE.WebGLRenderTarget(width,Math.round(width*.75),{format:THREE.RGFormat,generateMipmaps:false,minFilter:THREE.LinearFilter}));
      (uniforms.uWalkBox.value as THREE.Vector4).set(x-w/2,z-d/2,1/w,1/d);uniforms.uWalk.value=null;const parent=who.parent,seen=who.visible,colour=new THREE.Color(),alpha=renderer.getClearAlpha(),previous=renderer.getRenderTarget(),auto=renderer.autoClear;renderer.getClearColor(colour);
      theatre.overrideMaterial=peopleDrop;theatre.add(who);who.visible=true;const culled:THREE.Object3D[]=[];who.traverse(o=>{if(o.frustumCulled){o.frustumCulled=false;culled.push(o);}});
      renderer.autoClear=true;renderer.setClearColor(0,0);renderer.setRenderTarget(cast);renderer.render(theatre,flat);renderer.setRenderTarget(previous);renderer.setClearColor(colour,alpha);renderer.autoClear=auto;
      culled.forEach(o=>o.frustumCulled=true);who.visible=seen;theatre.remove(who);parent?.add(who);uniforms.uWalk.value=cast.texture;
    },
    /** Reset the light meter, so that arriving is not a slow fade. */
    remeter(){metered=false;},
    render(renderer:THREE.WebGLRenderer,camera:THREE.PerspectiveCamera,graphics:GraphicsSettings,to?:THREE.WebGLRenderTarget){
      const previous=to??renderer.getRenderTarget(),auto=renderer.autoClear;renderer.autoClear=true;
      if(!api.prepare(renderer)){renderer.setRenderTarget(previous);renderer.clear();renderer.autoClear=auto;return;}
      if(to)buffer.set(to.width,to.height);else renderer.getDrawingBufferSize(buffer);
      if(!last.equals(buffer)){last.copy(buffer);frame.setSize(buffer.x,buffer.y);(size.value as THREE.Vector2).copy(buffer);const k=.5;for(const t of shade)t.setSize(Math.max(1,Math.round(buffer.x*k)),Math.max(1,Math.round(buffer.y*k)));(aoTexel.value as THREE.Vector2).set(1/shade[0].width,1/shade[0].height);(texel.value as THREE.Vector2).set(1/buffer.x,1/buffer.y);}
      const now=performance.now(),dt=Math.min(.25,(now-clock)/1000);clock=now;
      try{
        camera.updateMatrixWorld();dome.position.copy(camera.position);layout(camera.position.x);
        renderer.setRenderTarget(frame);renderer.render(scene,camera);
        (inverse.value as THREE.Matrix4).copy(camera.projectionMatrixInverse);(project.value as THREE.Matrix4).copy(camera.projectionMatrix);
        const ao=graphics.shadows!=='off';develop_.uniforms.uAoOn.value=ao?1:0;
        if(ao){draw(renderer,occlusion,shade[1]);smooth_.uniforms.map.value=shade[1].texture;(smooth_.uniforms.axis.value as THREE.Vector2).set(1,0);draw(renderer,smooth_,shade[0]);smooth_.uniforms.map.value=shade[0].texture;(smooth_.uniforms.axis.value as THREE.Vector2).set(0,1);draw(renderer,smooth_,shade[1]);develop_.uniforms.uAo.value=shade[1].texture;}
        const levels=graphics.bloom==='full'?7:6;let from:THREE.Texture=frame.texture,fw=buffer.x,fh=buffer.y,w=Math.round(buffer.x/2),h=Math.round(buffer.y/2);if(graphics.bloom!=='full'){w=Math.round(w/2);h=Math.round(h/2);}
        for(let i=0;i<levels;i++){chain[i].setSize(Math.max(1,w),Math.max(1,h));down.uniforms.map.value=from;(down.uniforms.texel.value as THREE.Vector2).set(1/fw,1/fh);down.uniforms.first.value=i===0?1:0;draw(renderer,down,chain[i]);from=chain[i].texture;fw=chain[i].width;fh=chain[i].height;w=Math.round(w/2);h=Math.round(h/2);}
        measure.uniforms.map.value=chain[levels-2].texture;measure.uniforms.old.value=meter[needle].texture;measure.uniforms.rate.value=metered?1-Math.exp(-dt*1.35):1;metered=true;needle^=1;draw(renderer,measure,meter[needle]);develop_.uniforms.uMeter.value=meter[needle].texture;
        renderer.autoClear=false;for(let i=levels-1;i>0;i--){up.uniforms.map.value=chain[i].texture;(up.uniforms.texel.value as THREE.Vector2).set(1/chain[i].width,1/chain[i].height);draw(renderer,up,chain[i-1]);}renderer.autoClear=true;
        develop_.uniforms.uGain.value=1/levels;develop_.uniforms.uSoft.value=graphics.bloom==='off'?.0:graphics.bloom==='full'?.105:.085;draw(renderer,develop_,previous);
      }finally{renderer.autoClear=auto;renderer.setRenderTarget(previous);}
    },
    dispose(){for(const t of [frame,...chain,...shade,...meter,...targets])t.dispose();for(const m of [occlusion,smooth_,down,up,measure,develop_])m.dispose();peopleDrop.dispose();materials.dispose();for(const p of packs)p.geometry.dispose();dome.geometry.dispose();quad.dispose();(uniforms.uVolume.value as THREE.Texture|null)?.dispose();(uniforms.uSigns.value as THREE.Texture|null)?.dispose();(uniforms.uMacro.value as THREE.Texture|null)?.dispose();if(images)for(const t of Object.values(images))t?.dispose();},
  };
  return api;
}
export type NapStage=ReturnType<typeof createNapStage>;
