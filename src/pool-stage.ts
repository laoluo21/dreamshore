import * as THREE from 'three';
import {FullScreenQuad} from 'three/addons/postprocessing/Pass.js';
import type {GraphicsSettings} from './performance.ts';
import {Builder} from './pool-kit.ts';
import {buildHall} from './pool-hall.ts';
import {buildThings,type Piece} from './pool-things.ts';
import {buildOutside,lagoonGeometry} from './pool-outside.ts';
import {COMMON,ENV,EYES,HEAVEN,SUNLIGHT,createDrops,createMaterials,type PoolUniforms} from './pool-light.ts';
import {createWater} from './pool-water.ts';
import {AIR} from './pool-air.ts';
import {HUB_D,LEFT,RIGHT,WALK,Y,facade,inWalk} from './pool-plan.ts';

/** 天光泳池 · the order of things in a frame: waves, light through them, what lies under water, what the water mirrors, then the room itself, then the print. */
export interface PoolImages{light:THREE.Texture;air:THREE.Texture;sky:THREE.Texture;sign:THREE.Texture}
const screen='out vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}',u=(value:unknown):THREE.IUniform=>({value});
const pass=(uniforms:Record<string,THREE.IUniform>,fragmentShader:string,extra:THREE.ShaderMaterialParameters={})=>new THREE.ShaderMaterial({glslVersion:THREE.GLSL3,uniforms,vertexShader:screen,fragmentShader:'in vec2 vUv;layout(location=0) out vec4 o;\n'+fragmentShader,depthTest:false,depthWrite:false,blending:THREE.NoBlending,...extra});
/** The off-screen pictures reach this much further than the screen. */
export const GUARD=1.09;
/** Which pictures a thing appears in. */
export const IN={main:1,under:2,mirror:4,gloss:8,cast:16,palm:32,cube:64,ghost:128,bars:256} as const;

export function createPoolStage(scene:THREE.Scene,uniforms:PoolUniforms){
  const phone=!!scene.userData.appleMobile,half=THREE.HalfFloatType,materials=createMaterials(uniforms,phone?6:12),water=createWater(uniforms,phone),root=new THREE.Group();root.name='skylight-pool';root.matrixAutoUpdate=false;scene.add(root);
  interface Item{mesh:THREE.Object3D;in:number}const items:Item[]=[];
  const place=(g:THREE.BufferGeometry,m:THREE.Material,where:number,order=0,name='')=>{const mesh=new THREE.Mesh(g,m);mesh.matrixAutoUpdate=false;mesh.renderOrder=order;mesh.name=name;root.add(mesh);items.push({mesh,in:where});return mesh;};
  // ------------------------------------------------------------ the house
  const builder=new Builder();buildHall(builder);const height=Math.ceil(builder.pack()/4)*4,house=builder.build(height);builder.sheets.length=0;
  place(house.shell!,materials.mapped,IN.main|IN.under|IN.mirror|IN.gloss|IN.cast|IN.cube,0,'shell');place(house.basin!,materials.mapped,IN.under|IN.mirror|IN.gloss|IN.cube,0,'basin');
  const things=buildThings({fine:phone?.8:1}),outside=buildOutside(phone?{fine:.8,rest:.65}:{});
  const add=(p:Piece,where:number)=>place(p.geometry,p.bucket==='glass'?materials.glass:p.bucket==='leaf'?materials.leaf:materials.prop,where,p.bucket==='glass'?6:p.bucket==='leaf'?1:0,`${p.zone}-${p.bucket}`);
  for(const p of things){const big=['glass','sails','curtain','up','plant','right','hall'].includes(p.zone);let w:number=IN.main|IN.cube;if(p.bucket==='glass'){add(p,IN.main);continue;}if(p.zone==='blind'){add(p,IN.cast);continue;}if(p.zone==='glass')w|=IN.bars;else if(p.zone!=='curtain')w|=IN.cast;if(big||p.zone==='sign'||p.zone==='entry'||p.zone==='walk')w|=IN.mirror;if(p.zone==='hall'||p.zone==='walk')w|=IN.under;if(p.zone==='glass'||p.zone==='curtain'||p.zone==='up'||p.zone==='sails')w|=IN.gloss;add(p,w);}
  for(const p of outside){let w:number=IN.main|IN.cube;if(p.zone==='picture'||p.zone==='grove'||p.zone==='skin')w|=IN.mirror;if(p.zone==='picture')w|=IN.gloss;if(p.zone==='grove')w|=IN.palm;add(p,w);}
  const dome=place(new THREE.SphereGeometry(1,48,32),new THREE.ShaderMaterial({glslVersion:THREE.GLSL3,uniforms,side:THREE.DoubleSide,depthWrite:false,vertexShader:'uniform vec3 uEye;uniform float uRefract;out vec3 vD;void main(){vD=position;vec3 d=position;if(uRefract>1.5){vec2 h=d.xz*.75;if(d.y<0.)h/=max(length(d.xz),1e-4);d=vec3(h.x,sqrt(max(0.,1.-dot(h,h))),h.y);}vec4 p=projectionMatrix*viewMatrix*modelMatrix*vec4(uEye+d*50.,1.);gl_Position=p.xyww;}',fragmentShader:`${COMMON}${HEAVEN}in vec3 vD;layout(location=0) out vec4 o;void main(){vec3 d=normalize(vD);vec3 c=heaven(d);o=vec4(c,60.);}`}),IN.main|IN.mirror|IN.gloss|IN.cube,3,'sky');dome.frustumCulled=false;
  place(lagoonGeometry(),water.lagoon,IN.main|IN.gloss|IN.cube,2,'lagoon').frustumCulled=false;
  // indoor water: the outline of the house, the walk and the round room at its end
  let basin:THREE.Mesh<THREE.BufferGeometry>;
  {const flat=(pts:readonly (readonly [number,number])[])=>{const s=new THREE.Shape(pts.map(p=>new THREE.Vector2(p[0],p[1]))),g=new THREE.ShapeGeometry(s,8);g.rotateX(-Math.PI/2);g.deleteAttribute('uv');g.deleteAttribute('normal');return g;};
    const c=HUB_D,B=WALK.bay,ring=Array.from({length:49},(_,i)=>{const a=-Math.PI*.80+i/48*Math.PI*1.60;return inWalk(c+Math.cos(a)*(WALK.rotunda+.1),Math.sin(a)*(WALK.rotunda+.1));});
    const hall=[...LEFT.points(0,LEFT.near(-6.2,7.3).s,.4),[-7,11] as const,[-8.6,14] as const,[-8.9,19.2] as const,inWalk(1.2,-3.3),inWalk(B.from-.2,-3.3),inWalk(B.from-.2,-2.6),inWalk(B.flare,-2.6),inWalk(B.to,-1.95),inWalk(c-3,-1.95),...ring,inWalk(c-3,1.95),inWalk(B.to,1.95),inWalk(B.flare,2.6),inWalk(B.from-.2,2.6),inWalk(B.from-.2,1.98),inWalk(8.3,1.98),facade(-5.9,-.12),facade(11.6,-.12),...RIGHT.points(0,RIGHT.length,.5)];
    basin=place(flat(hall),water.surface,IN.main,2,'water') as THREE.Mesh<THREE.BufferGeometry>;basin.frustumCulled=false;}
  // the big ceiling is polished so well that it still shows two tall blue panes nobody can find in the room
  const panes=new THREE.ShaderMaterial({glslVersion:THREE.GLSL3,side:THREE.DoubleSide,depthTest:false,depthWrite:false,vertexShader:'out vec2 vU;void main(){vU=uv;gl_Position=projectionMatrix*viewMatrix*modelMatrix*vec4(position,1.);}',fragmentShader:`${COMMON}in vec2 vU;layout(location=0) out vec4 o;void main(){float s=floor(vU.x),x=fract(vU.x);vec3 c=s<.5?mix(vec3(.10,1.5,3.1),vec3(.10,1.7,2.4),x):s<1.5?vec3(.12,.62,1.05):mix(vec3(.08,1.25,3.5),vec3(.12,1.75,3.3),vU.y);o=vec4(c,1.);}`});
  {const g=new THREE.BufferGeometry(),p:number[]=[],t:number[]=[],x:number[]=[];for(const [i,[x0,x1,y0,y1]] of [[-5.22,-4.22,1.83,3.57],[-3.60,-2.84,1.4,4.05],[-2.84,-2.15,1.6,3.97]].entries()){const f=p.length/3;for(const [a,b] of [[0,0],[1,0],[1,1],[0,1]]){p.push(a?x1:x0,b?y1:y0,-15);t.push(i+(a?.999:.001),b);}x.push(f,f+1,f+2,f,f+2,f+3);}g.setAttribute('position',new THREE.BufferAttribute(new Float32Array(p),3));g.setAttribute('uv',new THREE.BufferAttribute(new Float32Array(t),2));g.setIndex(x);place(g,panes,IN.ghost,9,'panes').frustumCulled=false;}
  const choose=(bit:number,extra?:(i:Item)=>boolean)=>{for(const i of items)i.mesh.visible=(i.in&bit)!==0&&(!extra||extra(i));};
  // ------------------------------------------------------------ prints
  const quad=new FullScreenQuad(),kept:THREE.WebGLRenderTarget[]=[],blank=new THREE.DataTexture(new Uint8Array([0,60,90,0]),1,1);blank.needsUpdate=true;
  /** Nothing may look at a picture while it is being painted. */
  const cover=()=>{uniforms.uMirror.value=uniforms.uGlossy.value=uniforms.uUnder.value=blank;};let images:PoolImages|undefined,ready=false;
  const draw=(renderer:THREE.WebGLRenderer,m:THREE.Material,to:THREE.WebGLRenderTarget|null)=>{quad.material=m;renderer.setRenderTarget(to);quad.render(renderer);};
  const eye=uniforms.uEye.value as THREE.Vector3,clipping=uniforms.uClip.value as THREE.Vector2;
  const mirrored=(h:number|null)=>{if(h===null)root.matrix.identity();else root.matrix.set(1,0,0,0, 0,-1,0,2*h, 0,0,1,0, 0,0,0,1);root.updateMatrixWorld(true);};
  function develop(renderer:THREE.WebGLRenderer,im:PoolImages){
    const m=AIR.map,L=new THREE.WebGLRenderTarget(1024,height,{type:half,depthBuffer:false});kept.push(L);
    const p=pass({map:u(im.light)},`precision highp float;uniform highp sampler2D map;void main(){ivec2 q=ivec2(gl_FragCoord.xy);vec3 c=texelFetch(map,q,0).rgb,e=texelFetch(map,q+ivec2(0,${height}),0).rgb;float bits=floor(e.r*255.+.5)*16.+floor(e.g*15.+.5);o=vec4(c*c*exp2(bits/4095.*${m.max.toFixed(1)}+${m.min.toFixed(1)}),1.);}`);draw(renderer,p,L);uniforms.uLight.value=L.texture;p.dispose();im.light.dispose();
    uniforms.uAir.value=im.air;uniforms.uSign.value=im.sign;
    const sw=phone?3072:6144,S=new THREE.WebGLRenderTarget(sw,sw/6,{depthBuffer:false,generateMipmaps:true,minFilter:THREE.LinearMipmapLinearFilter});S.texture.wrapS=THREE.RepeatWrapping;S.texture.anisotropy=4;kept.push(S);
    const s=pass({map:u(im.sky)},'precision highp float;uniform highp sampler2D map;void main(){float y=clamp(vUv.y,.0006,.9994);o=vec4(texture(map,vec2(vUv.x,(2.+y)/3.)).r,texture(map,vec2(vUv.x,(1.+y)/3.)).r,texture(map,vec2(vUv.x,y/3.)).r,1.);}');draw(renderer,s,S);uniforms.uSky.value=S.texture;s.dispose();im.sky.dispose();
  }
  function layShadows(renderer:THREE.WebGLRenderer){
    const n=phone?2048:4096,w=Math.round(n*AIR.sunBox.w/AIR.sunBox.d),drops=createDrops(uniforms),depth=new THREE.DepthTexture(w,n,THREE.UnsignedIntType);depth.compareFunction=THREE.LessEqualCompare;depth.minFilter=depth.magFilter=THREE.LinearFilter;
    const t=new THREE.WebGLRenderTarget(w,n,{format:THREE.RedFormat,type:half,depthTexture:depth,generateMipmaps:false,minFilter:THREE.LinearFilter}),leaves=new THREE.WebGLRenderTarget(1536,2048,{format:THREE.RGFormat,depthBuffer:false,generateMipmaps:true,minFilter:THREE.LinearMipmapLinearFilter});kept.push(t,leaves);
    const colour=new THREE.Color(),alpha=renderer.getClearAlpha();renderer.getClearColor(colour);renderer.setClearColor(0,0);const camera=new THREE.Camera(),culled=items.filter(i=>i.mesh.frustumCulled);culled.forEach(i=>{i.mesh.frustumCulled=false;});mirrored(null);
    // (the bars under the glass get a picture of their own: only the balcony floor is told about them)
    const auto=renderer.autoClear;renderer.autoClear=false;for(const [bit,mat,to] of [[IN.cast,drops.solid,t],[IN.palm,drops.palm,leaves],[IN.bars,drops.bars,leaves]] as const){choose(bit);scene.overrideMaterial=mat;renderer.setRenderTarget(to);if(bit!==IN.bars)renderer.clear();renderer.render(scene,camera);}renderer.autoClear=auto;
    scene.overrideMaterial=null;culled.forEach(i=>{i.mesh.frustumCulled=true;});renderer.setClearColor(colour,alpha);drops.dispose();
    uniforms.uSunMap.value=depth;uniforms.uSunHigh.value=t.texture;uniforms.uPalmMap.value=leaves.texture;
    // how much sun every spot of the water gets
    const W=new THREE.WebGLRenderTarget(Math.round(1024*AIR.sunBox.w/AIR.sunBox.d),1024,{format:THREE.RGFormat,depthBuffer:false,generateMipmaps:true,minFilter:THREE.LinearMipmapLinearFilter});kept.push(W);
    // (red: anywhere, green: only on the water in the house, which is what throws light at walls and ceilings)
    const look=`${COMMON}${SUNLIGHT}void main(){vec2 p=BOX.xy+vUv/BOX.zw;float s=0.;for(int i=0;i<4;i++)s+=sunlight(vec3(p.x,.004,p.y),vec3(0.,1.,0.),(float(i)+.5)/4.);s*=.25;
      o=vec4(s,s*INDOOR,0.,1.);}`,quiet={...uniforms,uWater:u(null),uCaustic:u(null),uBounce:u(null)},m=pass(quiet,look,{defines:{INDOOR:'0.'}}),h=pass(quiet,look,{defines:{INDOOR:'1.'},side:THREE.DoubleSide,vertexShader:`out vec2 vUv;void main(){vUv=(position.xz-vec2(${AIR.sunBox.x.toFixed(4)},${AIR.sunBox.z.toFixed(4)}))/vec2(${AIR.sunBox.w.toFixed(4)},${AIR.sunBox.d.toFixed(4)});gl_Position=vec4(vUv*2.-1.,0.,1.);}`}),alone=new THREE.Scene(),face=new THREE.Mesh(basin.geometry,h);face.frustumCulled=false;alone.add(face);
    draw(renderer,m,W);renderer.autoClear=false;renderer.setRenderTarget(W);renderer.render(alone,camera);renderer.autoClear=auto;uniforms.uWater.value=W.texture;m.dispose();h.dispose();
  }
  function lookAround(renderer:THREE.WebGLRenderer){
    const size=phone||scene.userData.smallEnv?ENV.small:ENV.size,cube=new THREE.WebGLCubeRenderTarget(size,{type:half,generateMipmaps:true,minFilter:THREE.LinearMipmapLinearFilter}),camera=new THREE.CubeCamera(.06,3400,cube),atlas=new THREE.WebGLRenderTarget(size*EYES.length,size*ENV.levels,{type:half,depthBuffer:false,generateMipmaps:false,minFilter:THREE.LinearFilter});kept.push(atlas);
    const m=pass({map:u(cube.texture),level:u(0),lod:u(0)},`precision highp float;uniform highp samplerCube map;uniform float level,lod;void main(){vec2 p=(vUv*${size.toFixed(1)}-.5)/${(size-1).toFixed(1)}*2.-1.;vec3 d=vec3(p.x,1.-abs(p.x)-abs(p.y),p.y);if(d.y<0.)d.xz=(1.-abs(d.zx))*vec2(d.x>=0.?1.:-1.,d.z>=0.?1.:-1.);d=normalize(d);d.x=-d.x;
      if(level<.5){o=min(textureLod(map,d,0.),vec4(20.));return;}vec3 t=normalize(cross(abs(d.y)<.9?vec3(0.,1.,0.):vec3(1.,0.,0.),d)),b=cross(d,t),s=vec3(0.);float w=0.,R=level<1.5?.11:level<2.5?.30:.70;for(int i=0;i<48;i++){float r=sqrt((float(i)+.5)/48.),a=float(i)*2.39996;vec3 q=normalize(d+(t*cos(a)+b*sin(a))*r*R);float k=1.-.6*r*r;s+=min(textureLod(map,q,lod).rgb,vec3(12.))*k;w+=k;}o=vec4(s/w,1.);}`);
    uniforms.uEnvOn.value=0;uniforms.uMirrorOn.value=0;uniforms.uUnderOn.value=0;(uniforms.uGlossyOn.value as THREE.Vector2).set(0,0);clipping.set(0,0);uniforms.uRefract.value=0;mirrored(null);choose(IN.cube);
    const auto=renderer.autoClear;for(const [i,e] of EYES.entries()){eye.set(e[0],e[1],e[2]);camera.position.copy(eye);camera.updateMatrixWorld(true);camera.update(renderer,scene);
      for(let l=0;l<ENV.levels;l++){m.uniforms.level.value=l;m.uniforms.lod.value=Math.max(0,Math.log2(size)-(l===1?5.6:l===2?4.4:3.4));quad.material=m;atlas.viewport.set(i*size,l*size,size,size);atlas.scissor.set(i*size,l*size,size,size);atlas.scissorTest=true;renderer.autoClear=false;renderer.setRenderTarget(atlas);quad.render(renderer);renderer.autoClear=auto;}}
    atlas.viewport.set(0,0,atlas.width,atlas.height);atlas.scissorTest=false;uniforms.uEnv.value=atlas.texture;uniforms.uEnvOn.value=1;m.dispose();cube.dispose();
  }
  // ------------------------------------------------------------ the camera
  const frame=new THREE.WebGLRenderTarget(1,1,{type:half,samples:4}),overhead=new THREE.WebGLRenderTarget(1,1,{type:half,samples:4}),under=new THREE.WebGLRenderTarget(1,1,{type:half}),mirror=new THREE.WebGLRenderTarget(1,1,{type:half,generateMipmaps:true,minFilter:THREE.LinearMipmapLinearFilter}),sheen=new THREE.WebGLRenderTarget(1,1,{type:half}),polish=[0,1].map(()=>new THREE.WebGLRenderTarget(1,1,{type:half,depthBuffer:false}));
  const chain=Array.from({length:7},()=>new THREE.WebGLRenderTarget(1,1,{type:half,depthBuffer:false})),meter=[0,1].map(()=>new THREE.WebGLRenderTarget(1,1,{type:half,depthBuffer:false,minFilter:THREE.NearestFilter,magFilter:THREE.NearestFilter}));let needle=0,metered=false;
  const down=pass({map:u(null),texel:u(new THREE.Vector2()),first:u(0)},`precision highp float;uniform sampler2D map;uniform vec2 texel;uniform float first;vec3 t(vec2 q){vec3 c=min(texture(map,vUv+q*texel).rgb,vec3(24.));return first>.5?c/(1.+max(c.r,max(c.g,c.b))*.06):c;}
    void main(){vec3 c=t(vec2(0.))*.25+(t(vec2(1.,1.))+t(vec2(-1.,1.))+t(vec2(1.,-1.))+t(vec2(-1.,-1.)))*.125+(t(vec2(2.,0.))+t(vec2(-2.,0.))+t(vec2(0.,2.))+t(vec2(0.,-2.)))*.0625;o=vec4(c,1.);}`);
  const up=pass({map:u(null),texel:u(new THREE.Vector2()),gain:u(1)},`precision highp float;uniform sampler2D map;uniform vec2 texel;uniform float gain;void main(){vec3 c=texture(map,vUv).rgb*4.;c+=(texture(map,vUv+texel*vec2(1.,0.)).rgb+texture(map,vUv-texel*vec2(1.,0.)).rgb+texture(map,vUv+texel*vec2(0.,1.)).rgb+texture(map,vUv-texel*vec2(0.,1.)).rgb)*2.;c+=texture(map,vUv+texel).rgb+texture(map,vUv-texel).rgb+texture(map,vUv+texel*vec2(1.,-1.)).rgb+texture(map,vUv-texel*vec2(1.,-1.)).rgb;o=vec4(c*gain/16.,1.);}`,{transparent:true,blending:THREE.CustomBlending,blendSrc:THREE.OneFactor,blendDst:THREE.OneFactor});
  const rub=pass({map:u(null),axis:u(new THREE.Vector2()),part:u(0)},`precision highp float;uniform sampler2D map;uniform vec2 axis;uniform float part;void main(){vec3 s=vec3(0.);float w=0.;for(float i=-4.;i<=4.;i++){float k=exp(-i*i*.11);vec2 q=vUv+axis*i;s+=min(texture(map,clamp(q,vec2(.003),vec2(.997))).rgb,vec3(8.))*k;w+=k;}o=vec4(s/w,1.);}`);
  const measure=pass({map:u(null),old:u(null),rate:u(1)},`precision highp float;uniform sampler2D map,old;uniform float rate;void main(){float s=0.,w=0.;for(int j=0;j<6;j++)for(int i=0;i<8;i++){vec2 q=(vec2(i,j)+.5)/vec2(8.,6.);float k=1.-.6*length(q-.5);s+=log(max(dot(texture(map,q).rgb,vec3(.25,.60,.15)),.002))*k;w+=k;}float l=exp(s/w),p=texture(old,vec2(.5)).r;o=vec4(rate>.999?l:mix(p,l,l>p?rate*1.4:rate),0.,0.,1.);}`);
  const print=pass({uFrame:u(frame.texture),uBloom:u(chain[0].texture),uMeter:u(null),uSize:u(new THREE.Vector2(1,1)),uSoft:u(.08),uGain:u(1),uTime:uniforms.uTime,uExposure:u(1),uFade:u(0),uLid:u(new THREE.Color(1,1,1)),uRaw:u(0),uBelow:u(0),uDrops:u(0)},`precision highp float;
    uniform sampler2D uFrame,uBloom,uMeter;uniform vec2 uSize;uniform float uSoft,uGain,uTime,uExposure,uFade,uRaw,uBelow,uDrops;uniform vec3 uLid;
    vec2 h2(vec2 p){vec3 q=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973));q+=dot(q,q.yzx+33.33);return fract((q.xx+q.yz)*q.zy);}
    /** Water still on the eyes: drops that run together and slide away. */
    vec2 drops(vec2 q,float a){vec2 s=vec2(0.);for(int k=0;k<3;k++){float n=k==0?4.:k==1?8.:15.;vec2 g=q*n;g.y+=a*(1.-uDrops)*(k==0?2.6:1.1);vec2 i=floor(g),r=h2(i+float(k)*31.),c=fract(g)-.5-(r-.5)*.62;float e=(.16+.20*r.y)*smoothstep(r.x*.75,r.x*.75+.25,uDrops+.12);float d=length(c*vec2(1.,.82));s-=c*(1.-smoothstep(e*.55,e+.001,d))*2.2/n;}return s;}
    float grain(vec2 p){vec3 a=fract(vec3(p.xyx)*.1031);a+=dot(a,a.yzx+33.33);return fract((a.x+a.y)*a.z);}
    vec3 film(vec3 x){return 1.-exp(-x*(1.06+.30*x));}
    void main(){vec2 c=vUv-.5;float r2=dot(c,c);vec2 p=vUv;float shape=uSize.x/uSize.y;
      if(uDrops>.004)p+=drops(vUv*vec2(shape,1.),1.7)*vec2(1./shape,1.)*min(1.,uDrops*3.);
      if(uBelow>.5)p+=vec2(sin(vUv.y*9.+uTime*1.1)+.5*sin(vUv.y*21.-uTime*1.7),.7*sin(vUv.x*8.*shape+uTime*.9))*.0011*(1.+3.*r2);p=clamp(p,vec2(.001),vec2(.999));
      vec3 col;if(uBelow>.5){/* nothing is quite sharp down here, and the colours part a little towards the edges */vec2 k=c*.0042*(.3+3.*r2),e=.85/uSize;col=vec3(0.);for(int i=0;i<4;i++){vec2 q=p+e*vec2(i<2?1.:-1.,(i&1)==0?1.:-1.);col+=vec3(texture(uFrame,q+k).r,texture(uFrame,q).g,texture(uFrame,q-k).b)*.25;}col=max(col,vec3(0.));}else col=max(texture(uFrame,p).rgb,vec3(0.));
      vec3 bloom=texture(uBloom,p).rgb*uGain;col=mix(col,bloom*vec3(.96,1.,1.04),uSoft);
      float key=texture(uMeter,vec2(.5)).r;col*=clamp(pow(KEY/max(key,.01),.36),.62,1.9)*uExposure*(1.-r2*.16);if(uRaw>.5){o=vec4(col,1.);return;}
      col=film(col);float l=dot(col,vec3(.2126,.7152,.0722));col=max(mix(vec3(l),col,1.10),vec3(0.));col=mix(col,uLid,uFade);
      col=mix(12.92*col,1.055*pow(max(col,vec3(0.)),vec3(1./2.4))-.055,step(.0031308,col));float g=grain(floor(gl_FragCoord.xy)+fract(uTime*7.31)*vec2(311.,197.))-.5;col+=g*(.014-.007*l);o=vec4(col,1.);}`,{defines:{KEY:'.24'}});
  const wide=new THREE.PerspectiveCamera(),last=new THREE.Vector2(),buffer=new THREE.Vector2();let clock=performance.now(),count=0;const drawn={mirror:-1,gloss:[-1,-1]};
  /** Eyes below the water: the floor once more for its underside, the room through its round window, then what is really there. */
  function dive(renderer:THREE.WebGLRenderer,camera:THREE.PerspectiveCamera,at:THREE.Vector3,scale:number,k:number,fit:(t:THREE.WebGLRenderTarget,w:number,h:number)=>void){
    drawn.mirror=-1;drawn.gloss.fill(-1);uniforms.uMirrorOn.value=0;uniforms.uUnderOn.value=0;(uniforms.uGlossyOn.value as THREE.Vector2).set(0,0);renderer.setClearColor(0x0b5a70,1);
    eye.set(at.x,-at.y,at.z);clipping.set(-1,-.0015);mirrored(0);choose(IN.under);fit(mirror,buffer.x*k,buffer.y*k);renderer.setRenderTarget(mirror);renderer.render(scene,wide);
    const culled=items.filter(i=>i.mesh.frustumCulled);culled.forEach(i=>{i.mesh.frustumCulled=false;});eye.copy(at);uniforms.uRefract.value=2;clipping.set(1,.0005);mirrored(null);choose(IN.main,i=>i.mesh!==basin);fit(overhead,buffer.x*scale,buffer.y*scale);renderer.setRenderTarget(overhead);renderer.render(scene,wide);uniforms.uRefract.value=0;culled.forEach(i=>{i.mesh.frustumCulled=true;});
    clipping.set(-1,.02);choose(IN.under|IN.main,i=>(i.in&IN.under)!==0||i.mesh===basin);uniforms.uMirror.value=mirror.texture;uniforms.uUnder.value=overhead.texture;renderer.setRenderTarget(frame);renderer.render(scene,camera);clipping.set(0,0);
  }
  const api={
    root,items,materials,water,exposure:print.uniforms.uExposure,fade:print.uniforms.uFade,lid:print.uniforms.uLid.value as THREE.Color,raw:print.uniforms.uRaw,drops:print.uniforms.uDrops,place,height,
    setImages(im:PoolImages){images=im;},get prepared(){return ready;},
    prepare(renderer:THREE.WebGLRenderer){if(ready||!images)return ready;const auto=renderer.autoClear,previous=renderer.getRenderTarget();renderer.autoClear=true;try{develop(renderer,images);layShadows(renderer);water.step(renderer);lookAround(renderer);ready=true;images=undefined;}finally{renderer.autoClear=auto;renderer.setRenderTarget(previous);}return ready;},
    remeter(){metered=false;},
    render(renderer:THREE.WebGLRenderer,camera:THREE.PerspectiveCamera,graphics:GraphicsSettings,to?:THREE.WebGLRenderTarget){
      const previous=to??renderer.getRenderTarget(),auto=renderer.autoClear;renderer.autoClear=true;if(!api.prepare(renderer)){renderer.setRenderTarget(previous);renderer.clear();renderer.autoClear=auto;return;}
      if(to)buffer.set(to.width,to.height);else renderer.getDrawingBufferSize(buffer);const full=graphics.reflection==='full',low=graphics.reflection==='off',fit=(t:THREE.WebGLRenderTarget,w:number,h:number)=>t.setSize(Math.max(2,Math.round(w)),Math.max(2,Math.round(h)));
      if(!last.equals(buffer)){last.copy(buffer);frame.setSize(buffer.x,buffer.y);(print.uniforms.uSize.value as THREE.Vector2).copy(buffer);drawn.mirror=-1;drawn.gloss.fill(-1);}
      const now=performance.now(),dt=Math.min(.25,(now-clock)/1000);clock=now;count++;const colour=new THREE.Color(),alpha=renderer.getClearAlpha();renderer.getClearColor(colour);
      try{
        camera.updateMatrixWorld();const at=new THREE.Vector3().setFromMatrixPosition(camera.matrixWorld);
        wide.copy(camera,false);wide.matrixWorld.copy(camera.matrixWorld);wide.matrixWorldInverse.copy(camera.matrixWorldInverse);wide.matrixAutoUpdate=false;wide.matrixWorldAutoUpdate=false;wide.projectionMatrix.copy(camera.projectionMatrix);const e=wide.projectionMatrix.elements;for(const k of [0,4,8,12,1,5,9,13])e[k]/=GUARD;wide.projectionMatrixInverse.copy(wide.projectionMatrix).invert();
        (uniforms.uProject.value as THREE.Matrix4).multiplyMatrices(wide.projectionMatrix,camera.matrixWorldInverse);(uniforms.uView.value as THREE.Vector2).copy(buffer);
        water.step(renderer);cover();
        const scale=low?.5:full?1:.75,below=at.y<0;uniforms.uDive.value=print.uniforms.uBelow.value=below?1:0;
        if(below)dive(renderer,camera,at,scale,low?.4:full?.85:.6,fit);else{
        // under water, as it looks from above
        renderer.setClearColor(0x04242e,1);uniforms.uMirrorOn.value=0;(uniforms.uGlossyOn.value as THREE.Vector2).set(0,0);uniforms.uUnderOn.value=0;
        eye.copy(at);uniforms.uRefract.value=1;clipping.set(-1,.0015);mirrored(null);choose(IN.under);fit(under,buffer.x*scale,buffer.y*scale);renderer.setRenderTarget(under);renderer.render(scene,wide);uniforms.uRefract.value=0;
        // the room upside down
        if(at.y>0){eye.set(at.x,-at.y,at.z);clipping.set(1,-.14);mirrored(0);choose(IN.mirror);const k=low?.4:full?.85:.6;fit(mirror,buffer.x*k,buffer.y*k);renderer.setRenderTarget(mirror);renderer.render(scene,wide);uniforms.uMirrorOn.value=1;}
        // ceilings polished like the inside of a shell; one of them each frame
        const planes=[Y.ceiling,Y.soffit],on=uniforms.uGlossyOn.value as THREE.Vector2,g=low?.22:full?.4:.3,gw=Math.round(buffer.x*g),gh=Math.round(buffer.y*g);if(polish[1].width!==gw||polish[1].height!==gh*2){fit(sheen,gw,gh);fit(polish[0],gw,gh);fit(polish[1],gw,gh*2);drawn.gloss.fill(-1);}
        for(let k=0;k<2;k++){const h=planes[k];if(at.y>=h-.02){drawn.gloss[k]=-1;continue;}if(!full&&drawn.gloss[k]>=0&&(count+k)%2)continue;drawn.gloss[k]=count;const mo=uniforms.uMirrorOn.value;uniforms.uMirrorOn.value=0;
          eye.set(at.x,2*h-at.y,at.z);clipping.set(-1,h-.004);mirrored(h);choose(k?IN.gloss:IN.gloss|IN.ghost);renderer.setRenderTarget(sheen);renderer.render(scene,wide);uniforms.uMirrorOn.value=mo;
          rub.uniforms.map.value=sheen.texture;(rub.uniforms.axis.value as THREE.Vector2).set(.0032*buffer.y/buffer.x,0);draw(renderer,rub,polish[0]);rub.uniforms.map.value=polish[0].texture;(rub.uniforms.axis.value as THREE.Vector2).set(0,.0060);polish[1].viewport.set(0,k*gh,gw,gh);polish[1].scissor.set(0,k*gh,gw,gh);polish[1].scissorTest=true;renderer.autoClear=false;draw(renderer,rub,polish[1]);renderer.autoClear=true;}
        polish[1].viewport.set(0,0,gw,gh*2);polish[1].scissorTest=false;on.set(drawn.gloss[0]>=0?1:0,drawn.gloss[1]>=0?1:0);
        // and the room
        eye.copy(at);clipping.set(0,0);mirrored(null);choose(IN.main);uniforms.uGlossy.value=polish[1].texture;uniforms.uMirror.value=mirror.texture;uniforms.uUnder.value=under.texture;uniforms.uUnderOn.value=1;renderer.setRenderTarget(frame);renderer.render(scene,camera);}
        const levels=graphics.bloom==='full'?7:6;let from:THREE.Texture=frame.texture,fw=buffer.x,fh=buffer.y,w=Math.round(buffer.x/2),h=Math.round(buffer.y/2);if(graphics.bloom!=='full'){w=Math.round(w/2);h=Math.round(h/2);}
        for(let i=0;i<levels;i++){fit(chain[i],w,h);down.uniforms.map.value=from;(down.uniforms.texel.value as THREE.Vector2).set(1/fw,1/fh);down.uniforms.first.value=i===0?1:0;draw(renderer,down,chain[i]);from=chain[i].texture;fw=chain[i].width;fh=chain[i].height;w=Math.round(w/2);h=Math.round(h/2);}
        measure.uniforms.map.value=chain[levels-2].texture;measure.uniforms.old.value=meter[needle].texture;measure.uniforms.rate.value=metered?1-Math.exp(-dt*1.2):1;metered=true;needle^=1;draw(renderer,measure,meter[needle]);print.uniforms.uMeter.value=meter[needle].texture;
        renderer.autoClear=false;for(let i=levels-1;i>0;i--){up.uniforms.map.value=chain[i].texture;(up.uniforms.texel.value as THREE.Vector2).set(1/chain[i].width,1/chain[i].height);draw(renderer,up,chain[i-1]);}renderer.autoClear=true;
        print.uniforms.uGain.value=1/levels;print.uniforms.uSoft.value=graphics.bloom==='off'?.03:graphics.bloom==='full'?.085:.07;draw(renderer,print,previous);
      }finally{renderer.setClearColor(colour,alpha);renderer.autoClear=auto;renderer.setRenderTarget(previous);for(const i of items)i.mesh.visible=true;}
    },
    dispose(){for(const t of [frame,overhead,under,mirror,sheen,...polish,...chain,...meter,...kept])t.dispose();for(const m of [down,up,rub,measure,print])m.dispose();materials.dispose();water.dispose();for(const i of items){const g=(i.mesh as THREE.Mesh).geometry;g?.dispose();}(dome.material as THREE.Material).dispose();panes.dispose();quad.dispose();blank.dispose();for(const k of ['uAir','uSign'] as const)(uniforms[k].value as THREE.Texture|null)?.dispose();if(images)for(const t of Object.values(images))t.dispose();},
  };
  return api;
}
export type PoolStage=ReturnType<typeof createPoolStage>;
